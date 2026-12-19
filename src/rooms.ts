// Game rooms from the browser: the real service (API + WebSocket) and a local
// one (same room logic, in this browser only) for local mode and development.
import { MemoryGamesRepo, type Member, type Message, type MyRoom, type Room, type RoomEvent, handleRooms, isGuest } from '../server/src/rooms';

export { isGuest };
import { ApiError, type TokenSource, apiCall } from './api';
import { parseCharacter } from './data/character';
import type { CharacterData } from './data/types';
import type { CharacterStore } from './store';
import type { RollRequest } from '../shared/dice';

export type { Member, Message, MyRoom, Room, RoomEvent };

export interface RoomState {
  room: Room;
  me: Member;
  members: Member[];
  messages: Message[];
}

export type RoomLookup = ({ member: true } & RoomState) | { member: false; room: Pick<Room, 'roomId' | 'name' | 'hostName'> };

export type PostBody = { text: string } | { roll: RollRequest } | { rouse: true } | { willpower: string };

export interface RoomService {
  /** The signed-in player's id. */
  readonly userId: string;
  list(): Promise<MyRoom[]>;
  create(name: string, displayName: string): Promise<Room>;
  get(roomId: string): Promise<RoomLookup>;
  /** Guests also send the sheet (it lives on their device; the room keeps a copy for the host). */
  join(roomId: string, displayName: string, characterId: string | null, sheet?: CharacterData): Promise<Member>;
  /** Guests: refresh the room's copy of their sheet. */
  updateSheet(roomId: string, sheet: CharacterData): Promise<void>;
  leave(roomId: string): Promise<void>;
  remove(roomId: string, userId: string): Promise<void>;
  close(roomId: string): Promise<void>;
  /** Host: the experience total players' sheets show in this room (null clears it). Returns the new total. */
  setExperience(roomId: string, total: number | null): Promise<number | null>;
  post(roomId: string, body: PostBody): Promise<Message>;
  older(roomId: string, before: string): Promise<Message[]>;
  sheet(roomId: string, userId: string): Promise<CharacterData>;
  /** Live events for a room; `onStatus` tells whether the live connection is up. Returns a stop function. */
  subscribe(roomId: string, onEvent: (e: RoomEvent) => void, onStatus: (live: boolean) => void): () => void;
}

/** A player's sheet comes as it was last saved: fill in anything added to sheets since then. */
const openSheet = (r: { data: unknown }): CharacterData => parseCharacter(JSON.stringify(r.data));

export class ApiRoomService implements RoomService {
  constructor(
    private apiUrl: string,
    private liveUrl: string | null,
    private auth: TokenSource,
    readonly userId: string,
  ) {}

  private call<T>(method: string, path: string, body?: unknown) {
    return apiCall<T>(this.apiUrl, this.auth, method, path, body);
  }

  async list() {
    return (await this.call<{ rooms: MyRoom[] }>('GET', '/rooms')).rooms;
  }
  async create(name: string, displayName: string) {
    return (await this.call<{ room: Room }>('POST', '/rooms', { name, displayName })).room;
  }
  get(roomId: string) {
    return this.call<RoomLookup>('GET', `/rooms/${encodeURIComponent(roomId)}`);
  }
  async join(roomId: string, displayName: string, characterId: string | null, sheet?: CharacterData) {
    return (await this.call<{ me: Member }>('POST', `/rooms/${encodeURIComponent(roomId)}/join`, { displayName, characterId, sheet })).me;
  }
  async updateSheet(roomId: string, sheet: CharacterData) {
    await this.call('POST', `/rooms/${encodeURIComponent(roomId)}/sheet`, { sheet });
  }
  async leave(roomId: string) {
    await this.call('POST', `/rooms/${encodeURIComponent(roomId)}/leave`);
  }
  async remove(roomId: string, userId: string) {
    await this.call('POST', `/rooms/${encodeURIComponent(roomId)}/remove`, { userId });
  }
  async close(roomId: string) {
    await this.call('DELETE', `/rooms/${encodeURIComponent(roomId)}`);
  }
  async setExperience(roomId: string, total: number | null) {
    return (await this.call<{ experience: number | null }>('POST', `/rooms/${encodeURIComponent(roomId)}/experience`, { total })).experience;
  }
  async post(roomId: string, body: PostBody) {
    return (await this.call<{ message: Message }>('POST', `/rooms/${encodeURIComponent(roomId)}/messages`, body)).message;
  }
  async older(roomId: string, before: string) {
    return (await this.call<{ messages: Message[] }>('GET', `/rooms/${encodeURIComponent(roomId)}/messages?before=${encodeURIComponent(before)}`)).messages;
  }
  async sheet(roomId: string, userId: string) {
    return openSheet(await this.call('GET', `/rooms/${encodeURIComponent(roomId)}/sheets/${encodeURIComponent(userId)}`));
  }

  subscribe(roomId: string, onEvent: (e: RoomEvent) => void, onStatus: (live: boolean) => void) {
    if (!this.liveUrl) {
      onStatus(false);
      return () => {};
    }
    let stopped = false;
    let socket: WebSocket | null = null;
    let ping: number | undefined;
    let retry: number | undefined;
    let attempt = 0;

    const connect = async () => {
      const token = await this.auth.accessToken();
      if (stopped) return;
      if (!token) {
        onStatus(false);
        return;
      }
      const url = `${this.liveUrl}?room=${encodeURIComponent(roomId)}&token=${encodeURIComponent(token)}`;
      socket = new WebSocket(url);
      socket.onopen = () => {
        attempt = 0;
        onStatus(true);
        // API Gateway drops idle sockets after 10 minutes.
        ping = window.setInterval(() => socket?.readyState === WebSocket.OPEN && socket.send('{"action":"ping"}'), 5 * 60_000);
      };
      socket.onmessage = (ev) => {
        try {
          onEvent(JSON.parse(String(ev.data)) as RoomEvent);
        } catch {
          // ignore anything that is not an event
        }
      };
      socket.onclose = () => {
        window.clearInterval(ping);
        onStatus(false);
        if (stopped) return;
        // Reconnect with backoff (sockets also close after 2 hours by design).
        retry = window.setTimeout(connect, Math.min(30_000, 1000 * 2 ** attempt++));
      };
    };
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      window.clearInterval(ping);
      socket?.close();
    };
  }
}

const LOCAL_KEY = 'wodtempest.local-rooms.v1';
export const LOCAL_USER = 'local-player';

/**
 * Rooms in local mode: the same rules as the server, kept in this browser.
 * There is only one player (you), so it is for trying things out.
 */
export class LocalRoomService implements RoomService {
  readonly userId = LOCAL_USER;
  private repo = new MemoryGamesRepo();
  private listeners = new Map<string, Set<(e: RoomEvent) => void>>();

  constructor(private characters: CharacterStore) {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? 'null') as { rooms: [string, Room][]; members: [string, never][]; messages: [string, Message][] } | null;
      if (saved) {
        this.repo.rooms = new Map(saved.rooms);
        this.repo.members = new Map(saved.members);
        this.repo.messages = new Map(saved.messages);
      }
    } catch {
      // start empty
    }
  }

  private persist() {
    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify({ rooms: [...this.repo.rooms], members: [...this.repo.members], messages: [...this.repo.messages] }),
    );
  }

  private async call<T>(method: string, path: string, body?: unknown, query?: Record<string, string>): Promise<T> {
    const res = await handleRooms(
      { method, path, userId: this.userId, body: body === undefined ? undefined : JSON.stringify(body), query },
      {
        repo: this.repo,
        sheets: {
          get: async (_u, id) => {
            try {
              const c = await this.characters.get(id);
              return { name: c.name, data: c.data };
            } catch {
              return null;
            }
          },
        },
        broadcast: {
          send: async (roomId, event) => {
            // Deliver after the caller has its response, like the network would.
            setTimeout(() => this.listeners.get(roomId)?.forEach((l) => l(event)), 0);
          },
        },
      },
    );
    this.persist();
    const b = res.body as (T & { error?: string }) | undefined;
    if (res.status >= 400) throw new ApiError(b?.error ?? `Error ${res.status}`, res.status);
    return b as T;
  }

  async list() {
    return (await this.call<{ rooms: MyRoom[] }>('GET', '/rooms')).rooms;
  }
  async create(name: string, displayName: string) {
    return (await this.call<{ room: Room }>('POST', '/rooms', { name, displayName })).room;
  }
  get(roomId: string) {
    return this.call<RoomLookup>('GET', `/rooms/${roomId}`);
  }
  async join(roomId: string, displayName: string, characterId: string | null) {
    return (await this.call<{ me: Member }>('POST', `/rooms/${roomId}/join`, { displayName, characterId })).me;
  }
  async updateSheet() {
    // Local mode has no guests.
  }
  async leave(roomId: string) {
    await this.call('POST', `/rooms/${roomId}/leave`);
  }
  async remove(roomId: string, userId: string) {
    await this.call('POST', `/rooms/${roomId}/remove`, { userId });
  }
  async close(roomId: string) {
    await this.call('DELETE', `/rooms/${roomId}`);
  }
  async setExperience(roomId: string, total: number | null) {
    return (await this.call<{ experience: number | null }>('POST', `/rooms/${roomId}/experience`, { total })).experience;
  }
  async post(roomId: string, body: PostBody) {
    return (await this.call<{ message: Message }>('POST', `/rooms/${roomId}/messages`, body)).message;
  }
  async older(roomId: string, before: string) {
    return (await this.call<{ messages: Message[] }>('GET', `/rooms/${roomId}/messages`, undefined, { before })).messages;
  }
  async sheet(roomId: string, userId: string) {
    return openSheet(await this.call('GET', `/rooms/${roomId}/sheets/${userId}`));
  }
  subscribe(roomId: string, onEvent: (e: RoomEvent) => void, onStatus: (live: boolean) => void) {
    const set = this.listeners.get(roomId) ?? new Set();
    set.add(onEvent);
    this.listeners.set(roomId, set);
    onStatus(true);
    return () => set.delete(onEvent);
  }
}
