import { describe, expect, it } from 'vitest';
import { type Message, MemoryGamesRepo, ROOM_LIMITS, type RoomEvent, type SheetSource, announceSheetSaved, handleRooms } from './rooms';

const ROOM = 'room-0000-0001';

function setup(dice: number[] = [7]) {
  const repo = new MemoryGamesRepo();
  const events: RoomEvent[] = [];
  const sheets: SheetSource = {
    async get(userId, characterId) {
      if (userId === 'p1' && characterId === 'char-0001') return { name: 'Lucien', data: { Name: 'Lucien', CharacterType: 1 } };
      return null;
    },
  };
  let i = 0;
  let clock = 1000;
  const deps = () => ({
    repo,
    sheets,
    broadcast: { send: async (_r: string, e: RoomEvent) => void events.push(e) },
    rng: () => dice[i++ % dice.length],
    now: (clock += 10),
    newId: () => ROOM,
  });
  const call = (userId: string | undefined, method: string, path: string, body?: unknown, query?: Record<string, string>) =>
    handleRooms({ method, path, userId, body: body === undefined ? undefined : JSON.stringify(body), query }, deps());
  return { repo, events, call };
}

async function withRoom(dice?: number[]) {
  const s = setup(dice);
  await s.call('host', 'POST', '/rooms', { name: 'Chicago by Night', displayName: 'ST' });
  await s.call('p1', 'POST', `/rooms/${ROOM}/join`, { displayName: 'Pat', characterId: 'char-0001' });
  return s;
}

describe('rooms', () => {
  it('requires sign-in', async () => {
    expect((await setup().call(undefined, 'GET', '/rooms')).status).toBe(401);
  });

  it('creates a room with the creator as host and lists it', async () => {
    const { call } = setup();
    const r = await call('host', 'POST', '/rooms', { name: 'Chicago by Night', displayName: 'ST' });
    expect(r.status).toBe(200);
    const list = await call('host', 'GET', '/rooms');
    expect(list.body).toMatchObject({ rooms: [{ roomId: ROOM, name: 'Chicago by Night', role: 'host' }] });
    expect((await call('host', 'POST', '/rooms', { name: '' })).status).toBe(400);
  });

  it('shows only the name to someone who has not joined', async () => {
    const { call } = setup();
    await call('host', 'POST', '/rooms', { name: 'Chicago by Night', displayName: 'ST' });
    const r = await call('stranger', 'GET', `/rooms/${ROOM}`);
    expect(r.body).toEqual({ room: { roomId: ROOM, name: 'Chicago by Night', hostName: 'ST' }, member: false });
    expect((await call('stranger', 'POST', `/rooms/${ROOM}/messages`, { text: 'hi' })).status).toBe(403);
  });

  it('lets a player join with their own character and announces it', async () => {
    const { call, events } = await withRoom();
    const r = await call('p1', 'GET', `/rooms/${ROOM}`);
    const body = r.body as { members: { userId: string; characterName: string | null }[]; messages: Message[] };
    expect(body.members.map((m) => [m.userId, m.characterName])).toEqual([['host', null], ['p1', 'Lucien']]);
    expect(body.messages.at(-1)?.text).toBe('Pat joined as Lucien.');
    expect(events.some((e) => e.type === 'members')).toBe(true);
    // someone else's character id is refused
    expect((await call('p2', 'POST', `/rooms/${ROOM}/join`, { displayName: 'Sam', characterId: 'char-0001' })).status).toBe(404);
  });

  it('lets only the host set the experience total, and tells everyone', async () => {
    const { call, events } = await withRoom();
    const path = `/rooms/${ROOM}/experience`;
    expect((await call('p1', 'POST', path, { total: 150 })).status).toBe(403);
    expect((await call('stranger', 'POST', path, { total: 150 })).status).toBe(403);
    for (const total of [-1, 1.5, '150', ROOM_LIMITS.experience + 1]) expect((await call('host', 'POST', path, { total })).status).toBe(400);
    expect((await call('host', 'POST', path, { total: 150 })).body).toEqual({ experience: 150 });
    expect(events.at(-1)).toEqual({ type: 'experience', experience: 150 });
    expect((await call('p1', 'GET', `/rooms/${ROOM}`)).body).toMatchObject({ room: { name: 'Chicago by Night', hostName: 'ST', experience: 150 } });
    expect((await call('host', 'POST', path, { total: null })).body).toEqual({ experience: null });
    expect((await call('p1', 'GET', `/rooms/${ROOM}`)).body).toMatchObject({ room: { experience: null } });
  });

  it('posts chat and broadcasts it', async () => {
    const { call, events } = await withRoom();
    const r = await call('p1', 'POST', `/rooms/${ROOM}/messages`, { text: 'Hello' });
    expect(r.body).toMatchObject({ message: { kind: 'chat', text: 'Hello', displayName: 'Pat', characterName: 'Lucien' } });
    expect(events.at(-1)).toMatchObject({ type: 'message', message: { text: 'Hello' } });
  });

  it('rolls dice on the server from a request or a /r command', async () => {
    const { call } = await withRoom([10, 10, 1, 6]);
    const r = await call('p1', 'POST', `/rooms/${ROOM}/messages`, { roll: { pool: 4, hunger: 1, difficulty: 2, label: 'Strength + Brawl' } });
    const m = (r.body as { message: Message }).message;
    expect(m.kind).toBe('roll');
    expect(m.dice).toMatchObject({ kind: 'roll', regular: [10, 10, 1], hunger: [6], successes: 5, outcome: 'critical', margin: 3 });
    const cmd = await call('host', 'POST', `/rooms/${ROOM}/messages`, { text: '/r 1dv + 1dg Guard notices' });
    expect((cmd.body as { message: Message }).message).toMatchObject({ kind: 'roll', text: 'Guard notices', dice: { system: 'v5', regular: [expect.any(Number)], hunger: [expect.any(Number)] } });
    const wolf = await call('host', 'POST', `/rooms/${ROOM}/messages`, { text: '/r 1dw + 1dr' });
    expect((wolf.body as { message: Message }).message).toMatchObject({ text: '1dw + 1dr', dice: { system: 'w5' } });
    const plain = await call('host', 'POST', `/rooms/${ROOM}/messages`, { text: '/r 2d6 + 1' });
    expect((plain.body as { message: Message }).message.dice).toMatchObject({ kind: 'plain', groups: [{ sides: 6, dice: [expect.any(Number), expect.any(Number)] }] });
    expect((await call('host', 'POST', `/rooms/${ROOM}/messages`, { text: '/r nope' })).status).toBe(400);
  });

  it('clamps whatever pool a client sends', async () => {
    const { call } = await withRoom();
    const r = await call('p1', 'POST', `/rooms/${ROOM}/messages`, { roll: { pool: 500, hunger: 50 } });
    const dice = (r.body as { message: Message }).message.dice as { regular: number[]; hunger: number[] };
    expect(dice.regular.length + dice.hunger.length).toBe(30);
    expect(dice.hunger.length).toBe(5);
  });

  it('allows one Willpower reroll of your own roll', async () => {
    const { call, events } = await withRoom([2, 3, 9]);
    const first = (await call('p1', 'POST', `/rooms/${ROOM}/messages`, { roll: { pool: 3, hunger: 0 } })).body as { message: Message };
    expect((await call('host', 'POST', `/rooms/${ROOM}/messages`, { willpower: first.message.messageId })).status).toBe(403);
    const re = await call('p1', 'POST', `/rooms/${ROOM}/messages`, { willpower: first.message.messageId });
    expect(re.status).toBe(200);
    expect((re.body as { message: Message }).message).toMatchObject({ text: 'Willpower reroll', rerollOf: first.message.messageId, dice: { rerolled: true } });
    expect(events.some((e) => e.type === 'message-updated' && e.message.willpowerUsed)).toBe(true);
    expect((await call('p1', 'POST', `/rooms/${ROOM}/messages`, { willpower: first.message.messageId })).status).toBe(409);
  });

  it('makes Rouse checks', async () => {
    const { call } = await withRoom([4]);
    const r = await call('p1', 'POST', `/rooms/${ROOM}/messages`, { rouse: true });
    expect((r.body as { message: Message }).message.dice).toEqual({ kind: 'rouse', die: 4, passed: false });
  });

  it('shows sheets to the host and the player themself only', async () => {
    const { call } = await withRoom();
    await call('p2', 'POST', `/rooms/${ROOM}/join`, { displayName: 'Sam', characterId: null });
    expect((await call('host', 'GET', `/rooms/${ROOM}/sheets/p1`)).body).toMatchObject({ data: { Name: 'Lucien' } });
    expect((await call('p1', 'GET', `/rooms/${ROOM}/sheets/p1`)).status).toBe(200);
    expect((await call('p2', 'GET', `/rooms/${ROOM}/sheets/p1`)).status).toBe(403);
  });

  it('tells the rooms a character is played in when its sheet is saved, without the sheet', async () => {
    const { repo, events } = await withRoom();
    const sent: [string, RoomEvent][] = [];
    const deps = { repo, broadcast: { send: async (r: string, e: RoomEvent) => void sent.push([r, e]) } };
    events.length = 0;
    await announceSheetSaved('p1', 'char-0002', deps); // another character of theirs
    await announceSheetSaved('stranger', 'char-0001', deps);
    expect(sent).toEqual([]);
    await announceSheetSaved('p1', 'char-0001', deps);
    expect(sent).toEqual([[ROOM, { type: 'sheet', userId: 'p1' }]]);
  });

  it('lets the host remove players and close the room', async () => {
    const { call, events } = await withRoom();
    expect((await call('p1', 'POST', `/rooms/${ROOM}/remove`, { userId: 'host' })).status).toBe(403);
    expect((await call('host', 'POST', `/rooms/${ROOM}/remove`, { userId: 'p1' })).status).toBe(204);
    expect((await call('p1', 'POST', `/rooms/${ROOM}/messages`, { text: 'hi' })).status).toBe(403);
    expect((await call('p1', 'DELETE', `/rooms/${ROOM}`)).status).toBe(403);
    expect((await call('host', 'DELETE', `/rooms/${ROOM}`)).status).toBe(204);
    expect(events.at(-1)).toEqual({ type: 'closed' });
    expect((await call('host', 'GET', `/rooms/${ROOM}`)).status).toBe(404);
  });

  it('pages older messages', async () => {
    const { call } = await withRoom();
    for (let n = 0; n < ROOM_LIMITS.messagesPerPage + 5; n++) await call('p1', 'POST', `/rooms/${ROOM}/messages`, { text: `m${n}` });
    const first = (await call('p1', 'GET', `/rooms/${ROOM}`)).body as { messages: Message[] };
    expect(first.messages).toHaveLength(ROOM_LIMITS.messagesPerPage);
    expect(first.messages.at(-1)?.text).toBe(`m${ROOM_LIMITS.messagesPerPage + 4}`);
    const older = (await call('p1', 'GET', `/rooms/${ROOM}/messages`, undefined, { before: first.messages[0].messageId })).body as { messages: Message[] };
    expect(older.messages.length).toBeGreaterThan(0);
    expect(older.messages.at(-1)!.messageId < first.messages[0].messageId).toBe(true);
  });

  describe('guests', () => {
    const G = 'guest_0000-0001';
    const sheet = { CharacterType: 1, Name: 'Nadia', Notes: [] };

    it('cannot host a room', async () => {
      const { call } = setup();
      const r = await call(G, 'POST', '/rooms', { name: 'Mine', displayName: 'Guest' });
      expect(r.status).toBe(403);
    });

    it('joins with a sheet copy that only the host and the guest can see', async () => {
      const { call, events } = await withRoom();
      const j = await call(G, 'POST', `/rooms/${ROOM}/join`, { displayName: 'Gus', characterId: 'local-0001', sheet });
      expect(j.status).toBe(200);
      expect(j.body).toMatchObject({ me: { characterName: 'Nadia' } });
      expect(JSON.stringify(j.body)).not.toContain('guestSheet');
      // other players never receive the copy
      const view = await call('p1', 'GET', `/rooms/${ROOM}`);
      expect(JSON.stringify(view.body)).not.toContain('guestSheet');
      expect(JSON.stringify(events)).not.toContain('guestSheet');
      expect((await call('host', 'GET', `/rooms/${ROOM}/sheets/${G}`)).body).toMatchObject({ data: { Name: 'Nadia' } });
      expect((await call(G, 'GET', `/rooms/${ROOM}/sheets/${G}`)).status).toBe(200);
      expect((await call('p1', 'GET', `/rooms/${ROOM}/sheets/${G}`)).status).toBe(403);
    });

    it('needs the sheet to join with a character, but may join without one', async () => {
      const { call } = await withRoom();
      expect((await call(G, 'POST', `/rooms/${ROOM}/join`, { displayName: 'Gus', characterId: 'local-0001' })).status).toBe(400);
      expect((await call(G, 'POST', `/rooms/${ROOM}/join`, { displayName: 'Gus', characterId: null })).status).toBe(200);
    });

    it('keeps the copy current and announces a new name', async () => {
      const { call, events } = await withRoom();
      await call(G, 'POST', `/rooms/${ROOM}/join`, { displayName: 'Gus', characterId: 'local-0001', sheet });
      const before = events.length;
      expect((await call(G, 'POST', `/rooms/${ROOM}/sheet`, { sheet: { ...sheet, Notes: [{ Contents: 'x' }] } })).status).toBe(204);
      expect(events.slice(before)).toEqual([{ type: 'sheet', userId: G }]); // same name: only that the sheet was saved
      await call(G, 'POST', `/rooms/${ROOM}/sheet`, { sheet: { ...sheet, Name: 'Nadia the Bold' } });
      expect(events.slice(before + 1).map((e) => e.type)).toEqual(['members', 'sheet']);
      expect((await call('host', 'GET', `/rooms/${ROOM}/sheets/${G}`)).body).toMatchObject({ data: { Name: 'Nadia the Bold' } });
      // signed-in players do not use this
      expect((await call('p1', 'POST', `/rooms/${ROOM}/sheet`, { sheet })).status).toBe(400);
    });
  });
});
