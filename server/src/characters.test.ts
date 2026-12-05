import { describe, expect, it } from 'vitest';
import { LIMITS, MemoryRepo, handle } from './characters';

const ID = '3f1c2b9e-0000-4000-8000-000000000001';
const sheet = (name = 'Lucien') => ({ CharacterType: 1, Name: name, MainClass: 112 });

describe('character API', () => {
  it('requires a signed-in player', async () => {
    const r = await handle({ method: 'GET', path: '/characters', userId: undefined, body: undefined }, new MemoryRepo());
    expect(r.status).toBe(401);
  });

  it('creates, lists, loads, updates and deletes', async () => {
    const repo = new MemoryRepo();
    const req = (method: string, path: string, body?: unknown) =>
      handle({ method, path, userId: 'u1', body: body === undefined ? undefined : JSON.stringify(body) }, repo, 1000);

    const created = await req('PUT', `/characters/${ID}`, { version: 0, data: sheet() });
    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({ characterId: ID, name: 'Lucien', characterType: 1, mainClass: 112, version: 1 });

    const list = await req('GET', '/characters');
    expect((list.body as { characters: unknown[] }).characters).toHaveLength(1);
    expect(JSON.stringify(list.body)).not.toContain('"data"');

    const got = await req('GET', `/characters/${ID}`);
    expect(got.body).toMatchObject({ version: 1, data: sheet() });

    const updated = await req('PUT', `/characters/${ID}`, { version: 1, data: sheet('Lucien II') });
    expect(updated.body).toMatchObject({ version: 2, name: 'Lucien II' });

    expect((await req('DELETE', `/characters/${ID}`)).status).toBe(204);
    expect((await req('GET', `/characters/${ID}`)).status).toBe(404);
  });

  it('refuses a stale version instead of overwriting', async () => {
    const repo = new MemoryRepo();
    const put = (version: number, name: string) =>
      handle({ method: 'PUT', path: `/characters/${ID}`, userId: 'u1', body: JSON.stringify({ version, data: sheet(name) }) }, repo);
    expect((await put(0, 'a')).status).toBe(200);
    expect((await put(1, 'b')).status).toBe(200);
    expect((await put(1, 'c')).status).toBe(409); // a second tab still on version 1
    expect((await put(0, 'd')).status).toBe(409); // creating over an existing one
  });

  it('keeps players apart', async () => {
    const repo = new MemoryRepo();
    await handle({ method: 'PUT', path: `/characters/${ID}`, userId: 'u1', body: JSON.stringify({ version: 0, data: sheet() }) }, repo);
    const other = await handle({ method: 'GET', path: `/characters/${ID}`, userId: 'u2', body: undefined }, repo);
    expect(other.status).toBe(404);
    const list = await handle({ method: 'GET', path: '/characters', userId: 'u2', body: undefined }, repo);
    expect((list.body as { characters: unknown[] }).characters).toHaveLength(0);
  });

  it('validates input', async () => {
    const repo = new MemoryRepo();
    const put = (path: string, body: string) => handle({ method: 'PUT', path, userId: 'u1', body }, repo);
    expect((await put('/characters/../x', '{}')).status).toBe(404);
    expect((await put('/characters/bad id!', '{}')).status).toBe(400);
    expect((await put(`/characters/${ID}`, 'nope')).status).toBe(400);
    expect((await put(`/characters/${ID}`, JSON.stringify({ version: 0, data: { Name: 'x' } }))).status).toBe(400);
    const huge = { version: 0, data: { CharacterType: 1, Name: 'x', Notes: 'a'.repeat(LIMITS.sheetBytes) } };
    expect((await put(`/characters/${ID}`, JSON.stringify(huge))).status).toBe(413);
  });

  it('caps how many characters a player keeps', async () => {
    const repo = new MemoryRepo();
    for (let i = 0; i < LIMITS.charactersPerPlayer; i++) {
      repo.items.set(`u1\u0000c${i}`, {
        userId: 'u1', characterId: `c${i}`, name: '', characterType: 1, mainClass: null, data: '{}', version: 1, createdAt: 0, updatedAt: 0,
      });
    }
    const r = await handle({ method: 'PUT', path: `/characters/${ID}`, userId: 'u1', body: JSON.stringify({ version: 0, data: sheet() }) }, repo);
    expect(r.status).toBe(409);
  });
});
