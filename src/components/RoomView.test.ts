// @vitest-environment jsdom
import { act, createElement } from 'react';
import { type Root, createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createCharacter } from '../data/character';
import { CharacterType } from '../data/types';
import type { Member, RoomEvent, RoomService } from '../rooms';
import type { CharacterStore } from '../store';
import { RoomView } from './RoomView';

const member = (userId: string, role: Member['role'], characterId: string | null): Member => ({
  roomId: 'room-0001', userId, displayName: userId, role, characterId, characterName: characterId, joinedAt: 1,
});
const members = [member('host', 'host', null), member('p1', 'player', 'char-0001'), member('p2', 'player', 'char-0002')];

let root: Root;
let page: HTMLElement;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Element.prototype.scrollTo ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  page = document.body.appendChild(document.createElement('div'));
  root = createRoot(page);
});
afterEach(async () => {
  await act(async () => root.unmount());
  page.remove();
  vi.unstubAllGlobals();
});

it("the host's open view of a sheet follows the player's saves", async () => {
  let notes = 'first';
  let emit: (e: RoomEvent) => void = () => {};
  let status: (live: boolean) => void = () => {};
  const sheet = vi.fn(async () => ({ ...createCharacter(CharacterType.VAMPIRE), Name: `Lucien ${notes}` }));
  const rooms = {
    userId: 'host',
    get: async () => ({
      member: true, room: { roomId: 'room-0001', name: 'Chicago', hostId: 'host', hostName: 'ST', createdAt: 1 }, me: members[0], members, messages: [],
    }),
    sheet,
    subscribe: (_r: string, onEvent: typeof emit, onStatus: typeof status) => {
      emit = onEvent;
      status = onStatus;
      onStatus(true);
      return () => {};
    },
  } as unknown as RoomService;
  const props = { roomId: 'room-0001', rooms, store: {} as CharacterStore, playerName: 'ST', describeError: String, onExit: () => {} };
  await act(async () => root.render(createElement(RoomView, props)));

  const button = (text: string) => [...page.querySelectorAll('button')].find((b) => b.textContent?.startsWith(text))!;
  await act(async () => button('Players (').click());
  await act(async () => button('View sheet').click());
  expect(page.innerHTML).toContain('Lucien first');

  notes = 'second';
  const before = sheet.mock.calls.length;
  await act(async () => emit({ type: 'sheet', userId: 'p2' })); // not the sheet that is open
  expect(sheet).toHaveBeenCalledTimes(before);
  await act(async () => emit({ type: 'sheet', userId: 'p1' }));
  expect(page.innerHTML).toContain('Lucien second');

  // Saves missed while disconnected show up on reconnecting.
  notes = 'third';
  await act(async () => status(false));
  await act(async () => status(true));
  expect(page.innerHTML).toContain('Lucien third');
});
