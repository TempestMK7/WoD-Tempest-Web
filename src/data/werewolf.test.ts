import { describe, expect, it } from 'vitest';
import {
  auspiceOf,
  availableMerits,
  createCharacter,
  highestRenown,
  maxResource,
  parseCharacter,
  serializeCharacter,
  totalRenown,
  tribeOf,
  xpGifts,
  xpRenown,
  xpRites,
  xpSpent,
} from './character';
import { parsePool, parsePools, poolAbility } from './pools';
import { mainClassField, subClassField } from './rules';
import { WEREWOLF_MERITS } from './werewolfMerits';
import { CharacterType, MainClass, SubClass } from './types';
import { AUSPICES, GIFTS, GIFT_LISTS, RITES, TRIBES, getGift, giftOptions } from './werewolf';

describe('werewolf gifts data', () => {
  it('has unique keys and every listed gift exists', () => {
    expect(new Set(GIFTS.map((g) => g.key)).size).toBe(GIFTS.length);
    expect(new Set(RITES.map((r) => r.key)).size).toBe(RITES.length);
    for (const list of GIFT_LISTS) for (const key of list.gifts) expect(getGift(key), key).toBeDefined();
    const listed = new Set(GIFT_LISTS.flatMap((l) => l.gifts));
    for (const gift of GIFTS) expect(listed.has(gift.key), gift.key).toBe(true);
  });

  it('lists the Native, auspice and tribe Gifts from the core book and supplements', () => {
    const count = (group: string) => GIFT_LISTS.filter((l) => l.group === group).reduce((t, l) => t + l.gifts.length, 0);
    expect(count('NATIVE')).toBe(20);
    // Core book 12 per auspice, plus supplement Gifts (W5 wiki lists).
    const auspice = { RAGABASH: 15, THEURGE: 19, PHILODOX: 18, GALLIARD: 16, AHROUN: 16 };
    for (const a of Object.keys(AUSPICES)) expect(count(a), a).toBe(auspice[a as keyof typeof auspice]);
    for (const t of Object.keys(TRIBES)) expect(count(t), t).toBeGreaterThanOrEqual(10);
    expect(GIFTS).toHaveLength(172);
  });

  it('can roll every pool it lists', () => {
    for (const item of [...GIFTS, ...RITES]) {
      if (!item.pool) continue;
      for (const part of item.pool.split('|')) expect(parsePool(part), `${item.name}: ${part}`).not.toBeNull();
    }
  });

  it('keeps the lowest Total Renown when a Gift is on two of your lists', () => {
    const halt = giftOptions('BLACK_FURIES', 'AHROUN').find((o) => o.gift.key === 'HALT_THE_COWARDS_FLIGHT');
    expect(halt).toMatchObject({ totalRenown: 2, groups: ['AHROUN', 'BLACK_FURIES'] });
    const natives = giftOptions(null, null);
    expect(natives).toHaveLength(20);
    expect(natives.filter((o) => o.gift.tag === 'wyrm').map((o) => o.gift.key)).toEqual(['SHREDDING_SKIN', 'BITE_OF_THE_LYCAN', 'URBAN_HUNTER']);
    expect(giftOptions('GLASS_WALKERS', 'THEURGE').some((o) => o.gift.key === 'CONTROL_MACHINE')).toBe(true);
  });

  it('contains no text from the book’s page furniture', () => {
    const text = JSON.stringify([GIFTS, RITES]);
    expect(text).not.toMatch(/order #|chapter six|werewolf: the apocalypse/i);
  });
});

describe('pools', () => {
  it('reads attributes, skills, Renown and what resists', () => {
    expect(parsePool('Charisma + Honor vs Composure + Resolve')).toMatchObject({
      attributes: ['CHARISMA'],
      powers: ['HONOR'],
      opposed: 'Composure + Resolve',
    });
    expect(parsePool('Wits + Survival')).toMatchObject({ attributes: ['WITS'], skills: ['SURVIVAL'] });
    expect(parsePool('Animal Ken + Bogus')).toBeNull();
    expect(parsePools('Manipulation + Wisdom | Charisma + Wisdom')).toHaveLength(2);
  });

  it('uses the highest Renown for "Renown"', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    c.PowerRatings.WISDOM = 3;
    expect(totalRenown(c)).toBe(5);
    expect(highestRenown(c)).toBe('WISDOM');
    const a = poolAbility(c, 'Rite of Shadow Passage', 'Rite', parsePool('Renown + Occult')!);
    expect(a.rolledPowers).toEqual(['WISDOM']);
    expect(a.rolledSkills).toEqual(['OCCULT']);
  });
});

describe('learning gifts and rites', () => {
  it('charges (number of Gifts) × 3 per Gift and 10 per Rite, skipping free ones', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    const before = xpSpent(c);
    c.Gifts = [
      { Key: 'CATFEET', IsFree: true },
      { Key: 'GREMLINS', IsFree: true },
      { Key: 'FETCH_BOUNTY', IsFree: true },
      { Key: 'STAREDOWN', IsFree: false },
    ];
    c.Rites = [
      { Key: 'RAGE', IsFree: true },
      { Key: 'BINDING', IsFree: false },
    ];
    expect(xpGifts(c)).toBe(12);
    expect(xpRites(c)).toBe(10);
    expect(xpSpent(c)).toBe(before + 22);
  });

  it('saves and loads them, and drops unknown or repeated entries', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    c.MainClass = MainClass.SILVER_FANGS;
    c.SubClass = SubClass.PHILODOX;
    c.Gifts = [{ Key: 'GEAS', IsFree: false }];
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
    expect([tribeOf(c), auspiceOf(c)]).toEqual(['SILVER_FANGS', 'PHILODOX']);
    const raw = JSON.parse(serializeCharacter(c));
    raw.Gifts = [{ Key: 'GEAS' }, { Key: 'GEAS' }, { Key: 'NOT_A_GIFT' }, 'junk'];
    const loaded = parseCharacter(JSON.stringify(raw));
    expect(loaded.Gifts).toEqual([{ Key: 'GEAS', IsFree: false }]);
    delete raw.Gifts;
    delete raw.Rites;
    expect(parseCharacter(JSON.stringify(raw))).toMatchObject({ Gifts: [], Rites: [] });
  });

  it('moves the old Tribe / Auspice fields into MainClass / SubClass', () => {
    const raw = JSON.parse(serializeCharacter(createCharacter(CharacterType.WEREWOLF)));
    raw.Tribe = 'GLASS_WALKERS';
    raw.Auspice = 'THEURGE';
    const c = parseCharacter(JSON.stringify(raw));
    expect([c.MainClass, c.SubClass]).toEqual([MainClass.GLASS_WALKERS, SubClass.THEURGE]);
    expect(c).not.toHaveProperty('Tribe');
    raw.Tribe = 'NOPE';
    raw.Auspice = 7;
    expect(parseCharacter(JSON.stringify(raw))).toMatchObject({ MainClass: null, SubClass: null });
  });

  it('shows tribe and auspice choices only with Renown, beside clan ones with Blood Potency', () => {
    const wolf = createCharacter(CharacterType.WEREWOLF);
    expect(mainClassField(wolf).label).toBe('Tribe');
    expect(mainClassField(wolf).options).toHaveLength(11);
    expect(subClassField(wolf)).toMatchObject({ label: 'Auspice' });
    expect(tribeOf({ ...wolf, MainClass: MainClass.BRUJAH })).toBeNull();
    const both = createCharacter(CharacterType.VAMPIRE);
    both.PowerRatings.GLORY = 0;
    expect(mainClassField(both).label).toBe('Clan / Tribe');
    expect(subClassField(both).options).toHaveLength(18 + 5);
    expect(mainClassField(createCharacter(CharacterType.HUMAN)).options).toEqual([]);
  });

  it('lets Renown drop to 0 and keeps Rage while any Renown rating exists', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    c.PowerRatings = { GLORY: 0, HONOR: 0, WISDOM: 0 };
    expect(maxResource(c, 'RAGE')).toBe(5);
    expect(xpRenown(c)).toBe(0);
  });

  it('charges 10 × the new level for each Renown dot, per Renown', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    c.PowerRatings = { GLORY: 3, HONOR: 0, WISDOM: 0 };
    expect(xpRenown(c)).toBe(60);
    c.PowerRatings = { GLORY: 3, HONOR: 3, WISDOM: 3 };
    expect(xpRenown(c)).toBe(180);
  });
});

describe('werewolf merits', () => {
  it('lists unique Merits and Flaws for characters with Renown only', () => {
    expect(new Set(WEREWOLF_MERITS.map((m) => m.key)).size).toBe(WEREWOLF_MERITS.length);
    expect(JSON.stringify(WEREWOLF_MERITS)).not.toMatch(/order\s*#|\d{7,}/i);
    const wolf = createCharacter(CharacterType.WEREWOLF);
    const shown = availableMerits(wolf, false);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.every((m) => m.characterType === CharacterType.WEREWOLF)).toBe(true);
    expect(availableMerits(wolf, true).some((m) => m.key === 'MOON_THRALL')).toBe(true);
    expect(availableMerits(createCharacter(CharacterType.VAMPIRE), false).some((m) => m.key === 'CLEMENT_LUPUS')).toBe(false);
    wolf.PowerRatings = { GLORY: 0 };
    expect(availableMerits(wolf, false)).toHaveLength(shown.length);
  });

  it('leaves out Merits and Flaws the character already has', () => {
    const wolf = createCharacter(CharacterType.WEREWOLF);
    const caern = WEREWOLF_MERITS.find((m) => m.key === 'CAERN_ACCESS')!;
    const before = availableMerits(wolf, false).length;
    wolf.Merits = [{ SelectedMerit: caern.id, MeritValue: 1, NoteContents: null, IsFree: false }];
    const after = availableMerits(wolf, false);
    expect(after).toHaveLength(before - 1);
    expect(after.some((m) => m.id === caern.id)).toBe(false);
  });
});
