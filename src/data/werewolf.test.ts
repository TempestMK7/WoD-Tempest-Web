import { describe, expect, it } from 'vitest';
import { createCharacter, highestRenown, parseCharacter, serializeCharacter, totalRenown, xpGifts, xpRites, xpSpent } from './character';
import { parsePool, parsePools, poolAbility } from './pools';
import { CharacterType } from './types';
import { AUSPICES, GIFTS, GIFT_LISTS, RITES, TRIBES, getGift, giftOptions } from './werewolf';

describe('werewolf gifts data', () => {
  it('has unique keys and every listed gift exists', () => {
    expect(new Set(GIFTS.map((g) => g.key)).size).toBe(GIFTS.length);
    expect(new Set(RITES.map((r) => r.key)).size).toBe(RITES.length);
    for (const list of GIFT_LISTS) for (const key of list.gifts) expect(getGift(key), key).toBeDefined();
    const listed = new Set(GIFT_LISTS.flatMap((l) => l.gifts));
    for (const gift of GIFTS) expect(listed.has(gift.key), gift.key).toBe(true);
  });

  it('gives 12 Native Gifts, 12 per auspice and 5 of their own per tribe', () => {
    const count = (group: string) => GIFT_LISTS.filter((l) => l.group === group).reduce((t, l) => t + l.gifts.length, 0);
    expect(count('NATIVE')).toBe(12);
    for (const a of Object.keys(AUSPICES)) expect(count(a), a).toBe(12);
    for (const t of Object.keys(TRIBES)) expect(count(t), t).toBeGreaterThanOrEqual(10);
    expect(GIFTS).toHaveLength(127);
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
    expect(natives).toHaveLength(12);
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
  it('charges (number of Gifts) × 2 per Gift and 5 per Rite, skipping free ones', () => {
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
    expect(xpGifts(c)).toBe(8);
    expect(xpRites(c)).toBe(5);
    expect(xpSpent(c)).toBe(before + 13);
  });

  it('saves and loads them, and drops unknown or repeated entries', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    c.Tribe = 'SILVER_FANGS';
    c.Auspice = 'PHILODOX';
    c.Gifts = [{ Key: 'GEAS', IsFree: false }];
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
    const raw = JSON.parse(serializeCharacter(c));
    raw.Gifts = [{ Key: 'GEAS' }, { Key: 'GEAS' }, { Key: 'NOT_A_GIFT' }, 'junk'];
    raw.Tribe = 'NOPE';
    const loaded = parseCharacter(JSON.stringify(raw));
    expect(loaded.Gifts).toEqual([{ Key: 'GEAS', IsFree: false }]);
    expect(loaded.Tribe).toBeNull();
    delete raw.Gifts;
    delete raw.Rites;
    delete raw.Auspice;
    expect(parseCharacter(JSON.stringify(raw))).toMatchObject({ Gifts: [], Rites: [], Auspice: null });
  });
});
