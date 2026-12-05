// Where characters are kept: the server (signed in) or this browser (local mode,
// used when no backend is configured, e.g. in development).
import type { Auth } from './auth';
import { parseCharacter } from './data/character';
import type { CharacterData } from './data/types';

export interface CharacterSummary {
  characterId: string;
  name: string;
  characterType: number;
  mainClass: number | null;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface LoadedCharacter extends CharacterSummary {
  data: CharacterData;
}

export class StoreError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
  get isConflict() {
    return this.status === 409;
  }
  get needsSignIn() {
    return this.status === 401;
  }
}

export interface CharacterStore {
  list(): Promise<CharacterSummary[]>;
  get(id: string): Promise<LoadedCharacter>;
  /** `version` is the one you loaded (0 for a new character). Returns the new summary. */
  save(id: string, data: CharacterData, version: number): Promise<CharacterSummary>;
  remove(id: string): Promise<void>;
}

export function newCharacterId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export class ApiStore implements CharacterStore {
  constructor(
    private apiUrl: string,
    private auth: Auth,
  ) {}

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = await this.auth.accessToken();
    if (!token) throw new StoreError('Your sign-in has expired. Please sign in again.', 401);
    let r: Response;
    try {
      r = await fetch(`${this.apiUrl}${path}`, {
        method,
        headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new StoreError('Could not reach the server. Check your connection.', 0);
    }
    if (r.status === 204) return undefined as T;
    const json = (await r.json().catch(() => ({}))) as T & { error?: string };
    if (!r.ok) throw new StoreError(json.error ?? `The server said ${r.status}.`, r.status);
    return json;
  }

  async list() {
    return (await this.call<{ characters: CharacterSummary[] }>('GET', '/characters')).characters;
  }

  async get(id: string) {
    const r = await this.call<CharacterSummary & { data: unknown }>('GET', `/characters/${encodeURIComponent(id)}`);
    return { ...r, data: parseCharacter(JSON.stringify(r.data)) };
  }

  save(id: string, data: CharacterData, version: number) {
    return this.call<CharacterSummary>('PUT', `/characters/${encodeURIComponent(id)}`, { version, data });
  }

  async remove(id: string) {
    await this.call<void>('DELETE', `/characters/${encodeURIComponent(id)}`);
  }
}

/** Same behaviour as the server (including version checks), kept in localStorage. */
export class LocalStore implements CharacterStore {
  private key = 'wodtempest.local-characters.v1';

  private read(): Record<string, LoadedCharacter> {
    try {
      return JSON.parse(localStorage.getItem(this.key) ?? '{}') as Record<string, LoadedCharacter>;
    } catch {
      return {};
    }
  }

  private write(all: Record<string, LoadedCharacter>) {
    localStorage.setItem(this.key, JSON.stringify(all));
  }

  async list() {
    return Object.values(this.read())
      .map(({ data: _d, ...s }) => s)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async get(id: string) {
    const c = this.read()[id];
    if (!c) throw new StoreError('No such character.', 404);
    return { ...c, data: parseCharacter(JSON.stringify(c.data)) };
  }

  async save(id: string, data: CharacterData, version: number) {
    const all = this.read();
    const current = all[id];
    if ((current?.version ?? 0) !== version) throw new StoreError('This character was changed in another tab. Reload it to see the latest version.', 409);
    const now = Date.now();
    const next: LoadedCharacter = {
      characterId: id,
      name: data.Name,
      characterType: data.CharacterType,
      mainClass: data.MainClass,
      version: version + 1,
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
      data,
    };
    all[id] = next;
    this.write(all);
    const { data: _d, ...summary } = next;
    return summary;
  }

  async remove(id: string) {
    const all = this.read();
    delete all[id];
    this.write(all);
  }
}
