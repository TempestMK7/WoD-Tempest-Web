import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sheet } from './components/Sheet';
import { createCharacter } from './data/character';
import { CharacterType, type CharacterData } from './data/types';
import { ApiRoomService, LOCAL_USER, LocalRoomService } from './rooms';
import type { CharacterStore } from './store';

/** A sheet saved before these fields existed, as the server still stores it. */
function oldSave(type: CharacterData['CharacterType']): CharacterData {
  const raw: Partial<CharacterData> = { ...createCharacter(type), Name: 'Old save' };
  for (const k of ['Gifts', 'Rites', 'Rituals', 'Edges', 'Chambers', 'Atavisms', 'Contracts', 'FavoredRegalia'] as const) delete raw[k];
  return raw as CharacterData;
}

const render = (character: CharacterData) =>
  renderToString(createElement(Sheet, { character, onChange: () => {}, onBack: () => {}, embedded: true, readOnly: true }));

afterEach(() => vi.unstubAllGlobals());

describe("the host's view of a player's sheet", () => {
  it.each(Object.entries(CharacterType))('opens an older %s save from the API', async (_name, type) => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ data: oldSave(type) }), { status: 200, headers: { 'content-type': 'application/json' } }));
    const rooms = new ApiRoomService('https://api.test', null, { accessToken: async () => 'token' } as never, 'host');
    const data = await rooms.sheet('room', 'player');
    expect(data.Contracts).toEqual([]);
    expect(render(data)).toContain('Old save');
  });

  it('opens an older save in local mode', async () => {
    const store = { get: async () => ({ name: 'Old save', data: oldSave(CharacterType.VAMPIRE) }) } as unknown as CharacterStore;
    const rooms = new LocalRoomService(store);
    const room = await rooms.create('Test room', 'Host');
    await rooms.join(room.roomId, 'Host', 'character-1');
    expect(render(await rooms.sheet(room.roomId, LOCAL_USER))).toContain('Old save');
  });
});

describe("the room's experience total", () => {
  const sheet = (roomExperience: number | null) =>
    renderToString(
      createElement(Sheet, { character: { ...createCharacter(CharacterType.VAMPIRE), MaxExperience: 40 }, onChange: () => {}, onBack: () => {}, embedded: true, roomExperience }),
    );

  it("stands in for the character's own total while it is set", () => {
    expect(sheet(150)).toContain('total set by the host');
    expect(sheet(150)).not.toContain('Total experience earned');
    expect(sheet(null)).not.toContain('set by the host');
    expect(sheet(null)).toContain('value="40"');
  });
});
