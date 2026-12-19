// Game rooms: a host makes a room, players join it with one of their
// characters, and everyone shares a chat log with server-rolled V5 dice.
// Independent of AWS (repos and the broadcaster are interfaces), so it runs
// in tests and in the browser's local mode too.
//
//   GET    /rooms                         rooms I host or joined
//   POST   /rooms                         { name, displayName } -> create (I am host)
//   GET    /rooms/{id}                    room, members, recent messages (or just name/host if not a member)
//   DELETE /rooms/{id}                    host: close the room
//   POST   /rooms/{id}/join               { displayName, characterId|null, sheet? } (guests send their sheet)
//   POST   /rooms/{id}/sheet              guests: { sheet } keeps the room's copy of their sheet current
//   POST   /rooms/{id}/leave              a player leaves
//   POST   /rooms/{id}/remove             host: { userId }
//   POST   /rooms/{id}/experience         host: { total } sets the experience total players' sheets show (0 or null clears it)
//   POST   /rooms/{id}/messages           { text } | { roll } | { rouse: true } | { willpower: messageId }
//   GET    /rooms/{id}/messages?before=   older messages
//   GET    /rooms/{id}/sheets/{userId}    a member's character sheet (host, or the player themself)

import {
  type DiceResult,
  type DieRng,
  type RollResult,
  normalizeRequest,
  parseRollCommand,
  roll,
  rollFormula,
  rollPlain,
  rouse,
  secureD10,
  secureDie,
  type Rng,
  willpowerReroll,
} from '../../shared/dice';
import type { Request, Response } from './characters';

export const ROOM_LIMITS = {
  roomsHosted: 20,
  membersPerRoom: 30,
  messageChars: 2000,
  sheetBytes: 100_000,
  roomNameChars: 80,
  displayNameChars: 60,
  messagesPerPage: 100,
  experience: 99_999,
};

export interface Room {
  roomId: string;
  name: string;
  hostId: string;
  hostName: string;
  createdAt: number;
  /** Experience total the host set for everyone; players' sheets show it while they are in the room. Null or missing: not set. */
  experience?: number | null;
}

export interface Member {
  roomId: string;
  userId: string;
  displayName: string;
  role: 'host' | 'player';
  characterId: string | null;
  characterName: string | null;
  joinedAt: number;
  /** Guests keep their sheet on their own device; the room holds a copy (JSON) so the host can see it. Never sent to other players. */
  guestSheet?: string;
}

/** Guests' ids start with this (see guest.ts; repeated here so this file runs in the browser too). */
export const isGuest = (userId: string) => userId.startsWith('guest_');

/** A member as other players see it (without a guest's sheet copy). */
export function publicMember(m: Member): Member {
  const { guestSheet: _g, ...rest } = m;
  return rest;
}

export interface MyRoom {
  roomId: string;
  name: string;
  role: 'host' | 'player';
  hostName: string;
  joinedAt: number;
}

export type MessageKind = 'chat' | 'roll' | 'system';

export interface Message {
  roomId: string;
  /** Sortable: time, then a random tail. */
  messageId: string;
  kind: MessageKind;
  userId: string | null;
  displayName: string;
  characterName: string | null;
  text: string;
  dice: DiceResult | null;
  /** On a roll: a Willpower reroll was already made from it. */
  willpowerUsed?: boolean;
  /** On a reroll: the roll it came from. */
  rerollOf?: string;
  createdAt: number;
}

export type RoomEvent =
  | { type: 'message'; message: Message }
  | { type: 'message-updated'; message: Message }
  | { type: 'members'; members: Member[] }
  | { type: 'experience'; experience: number | null }
  /** A player's sheet was saved. Says only whose: the host fetches the sheet itself. */
  | { type: 'sheet'; userId: string }
  | { type: 'closed' };

export interface GamesRepo {
  getRoom(roomId: string): Promise<Room | null>;
  putRoom(room: Room): Promise<void>;
  /** Changes only the room's experience total; false if the room is gone. */
  setRoomExperience(roomId: string, experience: number | null): Promise<boolean>;
  /** Removes the room and everything in it (members, messages, connections). */
  deleteRoom(roomId: string): Promise<void>;
  countHosted(userId: string): Promise<number>;
  myRooms(userId: string): Promise<MyRoom[]>;

  getMember(roomId: string, userId: string): Promise<Member | null>;
  putMember(member: Member, roomName: string, hostName: string): Promise<void>;
  deleteMember(roomId: string, userId: string): Promise<void>;
  listMembers(roomId: string): Promise<Member[]>;

  putMessage(message: Message): Promise<void>;
  getMessage(roomId: string, messageId: string): Promise<Message | null>;
  /** Newest first, at most `limit`, older than `before` when given. */
  listMessages(roomId: string, limit: number, before?: string): Promise<Message[]>;
  /** Sets willpowerUsed if it was not set yet; false if it already was. */
  markWillpowerUsed(roomId: string, messageId: string): Promise<boolean>;
}

/** Read access to characters, for joining with one and for viewing sheets. */
export interface SheetSource {
  get(userId: string, characterId: string): Promise<{ name: string; data: unknown } | null>;
}

export interface Broadcaster {
  send(roomId: string, event: RoomEvent): Promise<void>;
}

export interface RoomDeps {
  repo: GamesRepo;
  sheets: SheetSource;
  broadcast: Broadcaster;
  rng?: Rng;
  /** Any-sided die, for plain rolls like 3d6. */
  die?: DieRng;
  now?: number;
  newId?: () => string;
}

const ID = /^[A-Za-z0-9-]{8,64}$/;
const err = (status: number, message: string): Response => ({ status, body: { error: message } });

function randomTail(): string {
  return Math.floor(Math.random() * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
}

export function messageId(now: number): string {
  return `${now.toString().padStart(15, '0')}-${randomTail()}`;
}

function defaultId(): string {
  const c = globalThis.crypto;
  if (c && 'randomUUID' in c) return c.randomUUID();
  return `${Date.now().toString(36)}-${randomTail()}-${randomTail()}`;
}

function parseBody(body: string | undefined): Record<string, unknown> | null {
  if (!body) return {};
  try {
    const v = JSON.parse(body);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** After a signed-in player saves a character: tells the rooms they are playing it in. */
export async function announceSheetSaved(userId: string, characterId: string, deps: Pick<RoomDeps, 'repo' | 'broadcast'>): Promise<void> {
  const rooms = await deps.repo.myRooms(userId);
  await Promise.all(
    rooms.map(async ({ roomId }) => {
      const member = await deps.repo.getMember(roomId, userId);
      if (member?.characterId === characterId) await deps.broadcast.send(roomId, { type: 'sheet', userId });
    }),
  );
}

export async function handleRooms(req: Request & { query?: Record<string, string | undefined> }, deps: RoomDeps): Promise<Response> {
  if (!req.userId) return err(401, 'Sign in first.');
  const userId = req.userId;
  const now = deps.now ?? Date.now();
  const { repo } = deps;

  const parts = req.path.replace(/\/+$/, '').split('/').filter(Boolean);
  if (parts[0] !== 'rooms' || parts.length > 4) return err(404, 'Not found.');
  const body = parseBody(req.body);
  if (body === null) return err(400, 'Body is not JSON.');

  // /rooms
  if (parts.length === 1) {
    if (req.method === 'GET') {
      const rooms = await repo.myRooms(userId);
      rooms.sort((a, b) => b.joinedAt - a.joinedAt);
      return { status: 200, body: { rooms } };
    }
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    const name = str(body.name, ROOM_LIMITS.roomNameChars);
    const displayName = str(body.displayName, ROOM_LIMITS.displayNameChars) || 'Storyteller';
    if (isGuest(userId)) return err(403, 'Sign in with Google to host a game. Guests can join games from an invite link.');
    if (!name) return err(400, 'Give the room a name.');
    if ((await repo.countHosted(userId)) >= ROOM_LIMITS.roomsHosted) {
      return err(409, `You can host at most ${ROOM_LIMITS.roomsHosted} rooms. Close one first.`);
    }
    const room: Room = { roomId: (deps.newId ?? defaultId)(), name, hostId: userId, hostName: displayName, createdAt: now };
    await repo.putRoom(room);
    await repo.putMember(
      { roomId: room.roomId, userId, displayName, role: 'host', characterId: null, characterName: null, joinedAt: now },
      room.name,
      room.hostName,
    );
    return { status: 200, body: { room } };
  }

  const roomId = parts[1];
  if (!ID.test(roomId)) return err(400, 'Bad room id.');
  const room = await repo.getRoom(roomId);
  if (!room) return err(404, 'This room does not exist (it may have been closed).');
  const me = await repo.getMember(roomId, userId);
  const isHost = room.hostId === userId;
  const action = parts[2];

  const system = async (text: string) => {
    const message: Message = {
      roomId, messageId: messageId(now), kind: 'system', userId: null, displayName: '', characterName: null, text, dice: null, createdAt: now,
    };
    await repo.putMessage(message);
    await deps.broadcast.send(roomId, { type: 'message', message });
  };
  const membersChanged = async () => deps.broadcast.send(roomId, { type: 'members', members: (await repo.listMembers(roomId)).map(publicMember) });

  /** A guest's sheet from a request body, as stored JSON, or an error. */
  const guestSheetFrom = (raw: unknown): { json: string; name: string } | Response => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof (raw as { CharacterType?: unknown }).CharacterType !== 'number') {
      return err(400, 'Send the character sheet to join with it.');
    }
    const json = JSON.stringify(raw);
    if (json.length > ROOM_LIMITS.sheetBytes) return err(413, 'This sheet is too large.');
    const n = (raw as { Name?: unknown }).Name;
    return { json, name: (typeof n === 'string' && n.trim() ? n.trim() : 'Unnamed').slice(0, ROOM_LIMITS.displayNameChars) };
  };

  // /rooms/{id}
  if (!action) {
    if (req.method === 'GET') {
      if (!me) return { status: 200, body: { room: { roomId, name: room.name, hostName: room.hostName }, member: false } };
      const [members, messages] = await Promise.all([repo.listMembers(roomId), repo.listMessages(roomId, ROOM_LIMITS.messagesPerPage)]);
      return { status: 200, body: { room, member: true, me: publicMember(me), members: members.map(publicMember), messages: messages.reverse() } };
    }
    if (req.method === 'DELETE') {
      if (!isHost) return err(403, 'Only the host can close the room.');
      await deps.broadcast.send(roomId, { type: 'closed' });
      await repo.deleteRoom(roomId);
      return { status: 204 };
    }
    return err(405, 'Method not allowed.');
  }

  if (action === 'join') {
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    const displayName = str(body.displayName, ROOM_LIMITS.displayNameChars) || 'Player';
    const characterId = body.characterId == null ? null : str(body.characterId, 64);
    let characterName: string | null = null;
    let guestSheet: string | undefined;
    if (characterId && isGuest(userId)) {
      const sheet = guestSheetFrom(body.sheet);
      if ('status' in sheet) return sheet;
      guestSheet = sheet.json;
      characterName = sheet.name;
    } else if (characterId) {
      const sheet = await deps.sheets.get(userId, characterId);
      if (!sheet) return err(404, 'That character was not found.');
      characterName = sheet.name || 'Unnamed';
    }
    if (!me) {
      const members = await repo.listMembers(roomId);
      if (members.length >= ROOM_LIMITS.membersPerRoom) return err(409, 'This room is full.');
    }
    const member: Member = {
      roomId,
      userId,
      displayName: me?.role === 'host' ? me.displayName : displayName,
      role: isHost ? 'host' : 'player',
      characterId,
      characterName,
      joinedAt: me?.joinedAt ?? now,
      ...(guestSheet ? { guestSheet } : {}),
    };
    await repo.putMember(member, room.name, room.hostName);
    if (!me) await system(`${member.displayName} joined${characterName ? ` as ${characterName}` : ''}.`);
    else if (me.characterId !== characterId) await system(`${member.displayName} is now playing ${characterName ?? 'no character'}.`);
    await membersChanged();
    return { status: 200, body: { me: publicMember(member) } };
  }

  if (!me) return err(403, 'Join this room first.');

  if (action === 'leave') {
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    if (isHost) return err(400, 'The host cannot leave; close the room instead.');
    await repo.deleteMember(roomId, userId);
    await system(`${me.displayName} left.`);
    await membersChanged();
    return { status: 204 };
  }

  if (action === 'remove') {
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    if (!isHost) return err(403, 'Only the host can remove players.');
    const target = str(body.userId, 128);
    if (!target || target === userId) return err(400, 'Pick a player to remove.');
    const member = await repo.getMember(roomId, target);
    if (!member) return err(404, 'That player is not in the room.');
    await repo.deleteMember(roomId, target);
    await system(`${member.displayName} was removed by the host.`);
    await membersChanged();
    return { status: 204 };
  }

  if (action === 'experience') {
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    if (!isHost) return err(403, 'Only the host can set the room’s experience.');
    const total = body.total ?? 0;
    if (typeof total !== 'number' || !Number.isInteger(total) || total < 0 || total > ROOM_LIMITS.experience) {
      return err(400, `Experience must be a whole number from 0 to ${ROOM_LIMITS.experience}.`);
    }
    const experience = total === 0 ? null : total;
    if (!(await repo.setRoomExperience(roomId, experience))) return err(404, 'This room does not exist (it may have been closed).');
    await deps.broadcast.send(roomId, { type: 'experience', experience });
    return { status: 200, body: { experience } };
  }

  if (action === 'sheet') {
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    if (!isGuest(userId)) return err(400, 'Signed-in players’ sheets are saved with their account.');
    if (!me.characterId) return err(400, 'Pick a character first.');
    const sheet = guestSheetFrom(body.sheet);
    if ('status' in sheet) return sheet;
    const renamed = sheet.name !== me.characterName;
    await repo.putMember({ ...me, guestSheet: sheet.json, characterName: sheet.name }, room.name, room.hostName);
    if (renamed) await membersChanged();
    await deps.broadcast.send(roomId, { type: 'sheet', userId });
    return { status: 204 };
  }

  if (action === 'sheets') {
    if (req.method !== 'GET') return err(405, 'Method not allowed.');
    const target = parts[3];
    if (!target) return err(404, 'Not found.');
    if (target !== userId && !isHost) return err(403, 'Only the host can view other players’ sheets.');
    const member = await repo.getMember(roomId, target);
    if (!member?.characterId) return err(404, 'That player has no character in this room.');
    if (member.guestSheet) return { status: 200, body: { userId: target, characterId: member.characterId, data: JSON.parse(member.guestSheet) } };
    const sheet = await deps.sheets.get(target, member.characterId);
    if (!sheet) return err(404, 'That character no longer exists.');
    return { status: 200, body: { userId: target, characterId: member.characterId, data: sheet.data } };
  }

  if (action === 'messages') {
    if (req.method === 'GET') {
      const before = req.query?.before;
      const messages = await repo.listMessages(roomId, ROOM_LIMITS.messagesPerPage, before && /^[0-9a-z-]{8,40}$/.test(before) ? before : undefined);
      return { status: 200, body: { messages: messages.reverse() } };
    }
    if (req.method !== 'POST') return err(405, 'Method not allowed.');
    return postMessage(body, room, me, deps, now);
  }

  return err(404, 'Not found.');
}

async function postMessage(body: Record<string, unknown>, room: Room, me: Member, deps: RoomDeps, now: number): Promise<Response> {
  const rng = deps.rng ?? secureD10;
  const base = {
    roomId: room.roomId,
    messageId: messageId(now),
    userId: me.userId,
    displayName: me.displayName,
    characterName: me.characterName,
    createdAt: now,
  };
  let message: Message;

  if (typeof body.willpower === 'string') {
    const prev = await deps.repo.getMessage(room.roomId, body.willpower);
    if (!prev || prev.kind !== 'roll' || prev.dice?.kind !== 'roll') return err(404, 'That roll was not found.');
    if (prev.userId !== me.userId) return err(403, 'You can only reroll your own dice.');
    if (prev.rerollOf) return err(409, 'A reroll cannot be rerolled.');
    if (!(await deps.repo.markWillpowerUsed(room.roomId, prev.messageId))) return err(409, 'Willpower was already used on that roll.');
    const updated = { ...prev, willpowerUsed: true };
    await deps.broadcast.send(room.roomId, { type: 'message-updated', message: updated });
    const dice = willpowerReroll(prev.dice as RollResult, rng);
    message = { ...base, kind: 'roll', text: 'Willpower reroll', dice, rerollOf: prev.messageId };
  } else if (body.rouse === true) {
    message = { ...base, kind: 'roll', text: 'Rouse check', dice: rouse(rng) };
  } else if (body.roll && typeof body.roll === 'object') {
    const request = normalizeRequest(body.roll as Record<string, number>);
    message = { ...base, kind: 'roll', text: request.label || rollFormula(request), dice: roll(request, rng) };
  } else {
    const text = str(body.text, ROOM_LIMITS.messageChars);
    if (!text) return err(400, 'Write something first.');
    const command = parseRollCommand(text);
    if (command && 'error' in command) return err(400, command.error);
    if (command && 'rouse' in command) message = { ...base, kind: 'roll', text: 'Rouse check', dice: rouse(rng) };
    else if (command && 'roll' in command) message = { ...base, kind: 'roll', text: command.roll.label, dice: roll(command.roll, rng) };
    else if (command && 'plain' in command) message = { ...base, kind: 'roll', text: command.plain.label, dice: rollPlain(command.plain, deps.die ?? secureDie) };
    else message = { ...base, kind: 'chat', text, dice: null };
  }

  await deps.repo.putMessage(message);
  await deps.broadcast.send(room.roomId, { type: 'message', message });
  return { status: 200, body: { message } };
}

/** In-memory repo for tests and the browser's local mode. */
export class MemoryGamesRepo implements GamesRepo {
  rooms = new Map<string, Room>();
  members = new Map<string, Member & { roomName: string; hostName: string }>();
  messages = new Map<string, Message>();

  private mk = (r: string, u: string) => `${r}\u0000${u}`;

  async getRoom(roomId: string) {
    return this.rooms.get(roomId) ?? null;
  }
  async putRoom(room: Room) {
    this.rooms.set(room.roomId, room);
  }
  async setRoomExperience(roomId: string, experience: number | null) {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    this.rooms.set(roomId, { ...room, experience });
    return true;
  }
  async deleteRoom(roomId: string) {
    this.rooms.delete(roomId);
    for (const [k, m] of this.members) if (m.roomId === roomId) this.members.delete(k);
    for (const [k, m] of this.messages) if (m.roomId === roomId) this.messages.delete(k);
  }
  async countHosted(userId: string) {
    return [...this.rooms.values()].filter((r) => r.hostId === userId).length;
  }
  async myRooms(userId: string) {
    return [...this.members.values()]
      .filter((m) => m.userId === userId)
      .map((m) => ({ roomId: m.roomId, name: m.roomName, role: m.role, hostName: m.hostName, joinedAt: m.joinedAt }));
  }
  async getMember(roomId: string, userId: string) {
    const m = this.members.get(this.mk(roomId, userId));
    if (!m) return null;
    const { roomName: _r, hostName: _h, ...member } = m;
    return member;
  }
  async putMember(member: Member, roomName: string, hostName: string) {
    this.members.set(this.mk(member.roomId, member.userId), { ...member, roomName, hostName });
  }
  async deleteMember(roomId: string, userId: string) {
    this.members.delete(this.mk(roomId, userId));
  }
  async listMembers(roomId: string) {
    return [...this.members.values()]
      .filter((m) => m.roomId === roomId)
      .map(({ roomName: _r, hostName: _h, ...m }) => m)
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }
  async putMessage(message: Message) {
    this.messages.set(this.mk(message.roomId, message.messageId), message);
  }
  async getMessage(roomId: string, messageId: string) {
    return this.messages.get(this.mk(roomId, messageId)) ?? null;
  }
  async listMessages(roomId: string, limit: number, before?: string) {
    return [...this.messages.values()]
      .filter((m) => m.roomId === roomId && (!before || m.messageId < before))
      .sort((a, b) => (a.messageId < b.messageId ? 1 : -1))
      .slice(0, limit);
  }
  async markWillpowerUsed(roomId: string, messageId: string) {
    const m = this.messages.get(this.mk(roomId, messageId));
    if (!m || m.willpowerUsed) return false;
    this.messages.set(this.mk(roomId, messageId), { ...m, willpowerUsed: true });
    return true;
  }
}
