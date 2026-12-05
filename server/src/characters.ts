// The character API, independent of AWS so it can be tested with an in-memory store.
//
//   GET    /characters        list the signed-in player's characters (summaries only)
//   GET    /characters/{id}   one character with its sheet
//   PUT    /characters/{id}   create (version 0) or replace (the version you loaded)
//   DELETE /characters/{id}   delete

export const LIMITS = {
  /** Most characters one player may store. */
  charactersPerPlayer: 200,
  /** Largest sheet accepted, in bytes of JSON. A full vampire is a few KB. */
  sheetBytes: 100_000,
  nameChars: 200,
};

export interface StoredCharacter {
  userId: string;
  characterId: string;
  name: string;
  characterType: number;
  mainClass: number | null;
  /** The sheet as JSON text (kept as a string so DynamoDB never reshapes it). */
  data: string;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export type CharacterSummary = Omit<StoredCharacter, 'userId' | 'data'>;

export interface CharacterRepo {
  list(userId: string): Promise<CharacterSummary[]>;
  count(userId: string): Promise<number>;
  get(userId: string, characterId: string): Promise<StoredCharacter | null>;
  /** Writes only if the stored version equals `expectedVersion` (0 = must not exist yet). Returns false otherwise. */
  put(item: StoredCharacter, expectedVersion: number): Promise<boolean>;
  remove(userId: string, characterId: string): Promise<void>;
}

export interface Request {
  method: string;
  path: string;
  /** The player's id (the token's `sub`), checked by the API's JWT authorizer. */
  userId: string | undefined;
  body: string | undefined;
}

export interface Response {
  status: number;
  body?: unknown;
}

const ID = /^[A-Za-z0-9-]{8,64}$/;

const err = (status: number, message: string): Response => ({ status, body: { error: message } });

export function summary(item: StoredCharacter): CharacterSummary {
  const { userId: _u, data: _d, ...rest } = item;
  return rest;
}

export async function handle(req: Request, repo: CharacterRepo, now = Date.now()): Promise<Response> {
  if (!req.userId) return err(401, 'Sign in first.');
  const userId = req.userId;

  const parts = req.path.replace(/\/+$/, '').split('/').filter(Boolean);
  if (parts[0] !== 'characters' || parts.length > 2) return err(404, 'Not found.');

  if (parts.length === 1) {
    if (req.method !== 'GET') return err(405, 'Method not allowed.');
    const items = await repo.list(userId);
    items.sort((a, b) => b.updatedAt - a.updatedAt);
    return { status: 200, body: { characters: items } };
  }

  const characterId = parts[1];
  if (!ID.test(characterId)) return err(400, 'Bad character id.');

  switch (req.method) {
    case 'GET': {
      const item = await repo.get(userId, characterId);
      if (!item) return err(404, 'No such character.');
      return { status: 200, body: { ...summary(item), data: JSON.parse(item.data) } };
    }
    case 'DELETE': {
      await repo.remove(userId, characterId);
      return { status: 204 };
    }
    case 'PUT':
      return put(req.body, userId, characterId, repo, now);
    default:
      return err(405, 'Method not allowed.');
  }
}

async function put(body: string | undefined, userId: string, characterId: string, repo: CharacterRepo, now: number): Promise<Response> {
  if (!body) return err(400, 'Missing body.');
  if (body.length > LIMITS.sheetBytes + 1000) return err(413, 'This sheet is too large.');
  let parsed: { version?: unknown; data?: unknown };
  try {
    parsed = JSON.parse(body);
  } catch {
    return err(400, 'Body is not JSON.');
  }
  const version = parsed.version;
  const data = parsed.data as Record<string, unknown> | undefined;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) return err(400, 'version must be a whole number.');
  if (!data || typeof data !== 'object' || Array.isArray(data)) return err(400, 'data must be a character sheet.');
  if (typeof data.CharacterType !== 'number') return err(400, 'data.CharacterType is missing.');
  const name = typeof data.Name === 'string' ? data.Name.slice(0, LIMITS.nameChars) : '';
  const mainClass = typeof data.MainClass === 'number' ? data.MainClass : null;
  const text = JSON.stringify(data);
  if (text.length > LIMITS.sheetBytes) return err(413, 'This sheet is too large.');

  let createdAt = now;
  if (version === 0) {
    if ((await repo.count(userId)) >= LIMITS.charactersPerPlayer) {
      return err(409, `You can keep at most ${LIMITS.charactersPerPlayer} characters. Delete one first.`);
    }
  } else {
    const existing = await repo.get(userId, characterId);
    if (existing) createdAt = existing.createdAt;
  }

  const item: StoredCharacter = {
    userId,
    characterId,
    name,
    characterType: data.CharacterType,
    mainClass,
    data: text,
    version: version + 1,
    createdAt,
    updatedAt: now,
  };
  const ok = await repo.put(item, version);
  if (!ok) return err(409, 'This character was changed somewhere else (another tab or device). Reload it to see the latest version.');
  return { status: 200, body: summary(item) };
}

/** An in-memory repo for tests and local experiments. */
export class MemoryRepo implements CharacterRepo {
  items = new Map<string, StoredCharacter>();
  private key = (u: string, c: string) => `${u}\u0000${c}`;
  async list(userId: string) {
    return [...this.items.values()].filter((i) => i.userId === userId).map(summary);
  }
  async count(userId: string) {
    return [...this.items.values()].filter((i) => i.userId === userId).length;
  }
  async get(userId: string, characterId: string) {
    return this.items.get(this.key(userId, characterId)) ?? null;
  }
  async put(item: StoredCharacter, expectedVersion: number) {
    const current = this.items.get(this.key(item.userId, item.characterId));
    if ((current?.version ?? 0) !== expectedVersion) return false;
    this.items.set(this.key(item.userId, item.characterId), item);
    return true;
  }
  async remove(userId: string, characterId: string) {
    this.items.delete(this.key(userId, characterId));
  }
}
