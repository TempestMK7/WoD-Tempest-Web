import { describe, expect, it } from 'vitest';
import { ALL_MERITS, availableMerits, createCharacter, creedOf, driveOf, maxResource, parseCharacter, serializeCharacter, xpEdges, xpSpent } from './character';
import { CREEDS, CREED_FIELDS, DRIVES, DRIVE_REDEMPTIONS, EDGES, HUNTER_MERITS, getEdge } from './hunter';
import { mainClassField, subClassField } from './rules';
import { parsePools } from './pools';
import { CharacterType, MainClass, SubClass } from './types';

describe('hunter data', () => {
  it('has the 12 core Edges, each with Perks and pools the roll window understands', () => {
    expect(EDGES).toHaveLength(12);
    expect(new Set(EDGES.map((e) => e.key)).size).toBe(EDGES.length);
    for (const e of EDGES) {
      expect(e.perks.length, e.key).toBeGreaterThanOrEqual(4);
      expect(new Set(e.perks.map((p) => p.key)).size, e.key).toBe(e.perks.length);
      expect(parsePools(e.pool).length, e.key).toBe(e.pool.split('|').length);
    }
  });

  it('gives Merits unique ids and keys, apart from the vampire ones', () => {
    expect(new Set(ALL_MERITS.map((m) => m.id)).size).toBe(ALL_MERITS.length);
    expect(new Set(HUNTER_MERITS.map((m) => m.key)).size).toBe(HUNTER_MERITS.length);
    for (const m of HUNTER_MERITS) {
      expect(m.min, m.key).toBeGreaterThanOrEqual(1);
      expect(m.max, m.key).toBeGreaterThanOrEqual(m.min);
    }
  });

  it('has no rulebook watermark text', () => {
    const text = JSON.stringify([EDGES, HUNTER_MERITS]);
    expect(text).not.toMatch(/order\s*#|\d{7,}/i);
  });
});

describe('merit lists by power rating', () => {
  const keys = (c: ReturnType<typeof createCharacter>, flaw: boolean) => new Set(availableMerits(c, flaw).map((m) => m.characterType));

  it('shows each game its own Merits and Flaws', () => {
    expect(keys(createCharacter(CharacterType.VAMPIRE), false)).toEqual(new Set([CharacterType.VAMPIRE]));
    expect(keys(createCharacter(CharacterType.HUNTER), true)).toEqual(new Set([CharacterType.HUNTER]));
    expect(availableMerits(createCharacter(CharacterType.WEREWOLF), false).some((m) => m.characterType === CharacterType.VAMPIRE)).toBe(false);
  });

  it('combines lists for a character with several powers, and gives mortals the Hunter list', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    c.PowerRatings.CONVICTION = 1;
    expect(keys(c, false)).toEqual(new Set([CharacterType.VAMPIRE, CharacterType.HUNTER]));
    expect(keys(createCharacter(CharacterType.HUMAN), false)).toEqual(new Set([CharacterType.HUNTER]));
  });
});

describe('edges on a character', () => {
  it('costs 6 per Edge and 3 per Perk, minus free ones', () => {
    const c = createCharacter(CharacterType.HUNTER);
    const before = xpSpent(c);
    c.Edges = [
      { Key: 'ARSENAL', IsFree: true, Perks: [{ Key: 'EXOTICS', IsFree: true, Note: null }, { Key: 'UNTRACEABLE', IsFree: false, Note: null }] },
      { Key: 'LIBRARY', IsFree: false, Perks: [] },
    ];
    expect(xpEdges(c)).toBe(9);
    expect(xpSpent(c)).toBe(before + 9);
  });

  it('saves and loads them, dropping unknown Edges and repeats of one-time Perks', () => {
    const c = createCharacter(CharacterType.HUNTER);
    c.Edges = [
      {
        Key: 'SENSE_THE_UNNATURAL',
        IsFree: false,
        Perks: [
          { Key: 'CREATURE_SPECIALIZATION', IsFree: false, Note: 'Vampires' },
          { Key: 'CREATURE_SPECIALIZATION', IsFree: false, Note: 'Ghosts' },
          { Key: 'RANGE', IsFree: false, Note: null },
        ],
      },
    ];
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
    const raw = JSON.parse(serializeCharacter(c));
    raw.Edges[0].Perks.push({ Key: 'RANGE' }, { Key: 'NOPE' });
    raw.Edges.push({ Key: 'NOT_AN_EDGE', Perks: [] }, { Key: 'SENSE_THE_UNNATURAL', Perks: [] });
    expect(parseCharacter(JSON.stringify(raw)).Edges).toEqual(c.Edges);
    delete raw.Edges;
    expect(parseCharacter(JSON.stringify(raw)).Edges).toEqual([]);
  });

  it('keeps Desperation for any character with a Conviction rating', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    expect(maxResource(c, 'DESPERATION')).toBe(0);
    c.PowerRatings.CONVICTION = 1;
    expect(maxResource(c, 'DESPERATION')).toBe(5);
    expect(getEdge('ARTIFACT')?.category).toBe('Endowment');
  });
});

describe('creed and drive', () => {
  it("are picked in the header from Conviction, beside other powers' choices", () => {
    const h = createCharacter(CharacterType.HUNTER);
    expect(mainClassField(h)).toMatchObject({ label: 'Creed' });
    expect(mainClassField(h).options).toHaveLength(5);
    expect(subClassField(h)).toMatchObject({ label: 'Drive' });
    expect(subClassField(h).options).toHaveLength(7);
    const both = createCharacter(CharacterType.WEREWOLF);
    both.PowerRatings.CONVICTION = 1;
    expect(mainClassField(both).label).toBe('Tribe / Creed');
    expect(subClassField(both).label).toBe('Auspice / Drive');
  });

  it('are stored in MainClass / SubClass and read back', () => {
    const h = createCharacter(CharacterType.HUNTER);
    h.MainClass = MainClass.INQUISITIVE;
    h.SubClass = SubClass.ATONEMENT;
    expect([creedOf(h), driveOf(h)]).toEqual(['INQUISITIVE', 'ATONEMENT']);
    expect(parseCharacter(serializeCharacter(h))).toEqual(h);
    expect(creedOf({ ...h, MainClass: MainClass.BRUJAH })).toBeNull();
    for (const k of Object.keys(CREEDS)) expect(CREED_FIELDS[k as keyof typeof CREEDS]).toBeTruthy();
    for (const k of Object.keys(DRIVES)) expect(DRIVE_REDEMPTIONS[k as keyof typeof DRIVES]).toBeTruthy();
  });
});
