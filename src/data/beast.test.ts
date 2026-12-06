import { describe, expect, it } from 'vitest';
import { ATAVISMS, LAIR_LEVELS, getAtavism, lairLevel, satietyCondition } from './beast';
import { BEAST_MERITS } from './beastMerits';
import {
  ALL_MERITS,
  availableMerits,
  createCharacter,
  familyOf,
  hasLair,
  maxChambers,
  maxResource,
  maxTraitRating,
  parseCharacter,
  serializeCharacter,
  xpAtavisms,
  xpSpent,
} from './character';
import { parsePools } from './pools';
import { rollTerms, satietyDice } from './roll';
import { mainClassField, subClassField } from './rules';
import { CharacterType, MainClass } from './types';

const beast = () => createCharacter(CharacterType.BEAST);
const roll = { type: 'attribute' as const, attribute: 'STRENGTH' as const, second: 'DEXTERITY' as const };

describe('Beast data', () => {
  it('has the core Atavisms and Merits, with unique keys and ids', () => {
    expect(ATAVISMS).toHaveLength(20);
    expect(new Set(ATAVISMS.map((a) => a.key)).size).toBe(20);
    expect(BEAST_MERITS).toHaveLength(66);
    expect(BEAST_MERITS.every((m) => m.id >= 4000 && !m.isFlaw && m.min <= m.max)).toBe(true);
    expect(new Set(ALL_MERITS.map((m) => m.id)).size).toBe(ALL_MERITS.length);
  });

  it('writes every pool in this sheet\'s traits', () => {
    for (const a of ATAVISMS.filter((x) => x.pool)) {
      expect(parsePools(a.pool), a.name).toHaveLength(a.pool.split('|').length);
    }
  });

  it('uses Resolve + Occult instead of Supernatural Tolerance, and no CoD-only stats', () => {
    const text = [...ATAVISMS.flatMap((a) => [a.pool, a.normal, a.low, a.spend]), ...BEAST_MERITS.map((m) => m.description)].join(' ');
    expect(text).not.toMatch(/Supernatural Tolerance|Presence|Expression|Socialize|Empathy|Weaponry|Crafts|Computer/);
    expect(getAtavism('SIRENS_TREACHEROUS_SONG')?.pool).toMatch(/vs\.? Resolve \+ Occult/);
  });

  it('follows the Lair table', () => {
    expect(LAIR_LEVELS).toHaveLength(10);
    expect(lairLevel(0)).toBeNull();
    expect(lairLevel(1)?.chambers).toBe(3);
    expect(lairLevel(10)).toEqual({ chambers: 7, traits: 7, traitsPerScene: 6, traitLimit: 10 });
    expect([0, 2, 5, 8, 10].map(satietyCondition)).toEqual(['Ravenous', 'Starving', 'Sated', 'Gorged', 'Slumbering']);
  });
});

describe('Beast characters', () => {
  it('starts with Lair 1, Satiety 5 and a Heart', () => {
    const c = beast();
    expect(hasLair(c)).toBe(true);
    expect(c.Resources.SATIETY).toBe(5);
    expect(maxResource(c, 'SATIETY')).toBe(10);
    expect(c.Chambers).toEqual([{ Name: 'Heart', Motif: '', Pathway: '' }]);
    expect(maxChambers(c)).toBe(3);
    c.PowerRatings.LAIR = 7;
    expect(maxChambers(c)).toBe(6);
    expect(maxTraitRating(c)).toBe(lairLevel(7)?.traitLimit);
  });

  it('picks a Family and Hunger in the header, and sees Beast Merits', () => {
    const c = beast();
    expect(mainClassField(c).label).toBe('Family');
    expect(subClassField(c).options.map((o) => o.label)).toEqual(['Tyrant', 'Collector', 'Nemesis', 'Predator', 'Ravager']);
    expect(availableMerits(c, false).some((m) => m.key === 'HUNGER_MANAGEMENT')).toBe(true);
    expect(availableMerits(createCharacter(CharacterType.VAMPIRE), false).some((m) => m.key === 'HUNGER_MANAGEMENT')).toBe(false);
  });

  it('charges less for Atavisms of its own Family', () => {
    const c = { ...beast(), MainClass: MainClass.ESHMAKI };
    expect(familyOf(c)).toBe('ESHMAKI');
    const before = xpSpent(c);
    c.Atavisms = [
      { Key: 'DRAGONFIRE', IsFree: false }, // Eshmaki
      { Key: 'UNBREAKABLE', IsFree: false }, // Namtaru
      { Key: 'LIMB_FROM_LIMB', IsFree: true },
    ];
    expect(xpAtavisms(c)).toBe(10 + 15);
    expect(xpSpent(c)).toBe(before + 25);
  });

  it('saves and loads Chambers and Atavisms, dropping unknown ones', () => {
    const c = beast();
    c.Chambers.push({ Name: 'Flooded subway', Motif: 'Dripping dark', Pathway: 'Old Line platform' });
    c.Atavisms = [{ Key: 'STORM_LASHED', IsFree: true }];
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
    const odd = JSON.parse(serializeCharacter(c));
    odd.Atavisms.push({ Key: 'NOPE', IsFree: false });
    odd.Chambers.push({ Name: 3 });
    const back = parseCharacter(JSON.stringify(odd));
    expect(back.Atavisms).toEqual(c.Atavisms);
    expect(back.Chambers.at(-1)).toEqual({ Name: '', Motif: '', Pathway: '' });
    // Older sheets have neither field.
    delete odd.Chambers;
    delete odd.Atavisms;
    expect(parseCharacter(JSON.stringify(odd))).toMatchObject({ Chambers: [], Atavisms: [] });
  });
});

describe('Beast dice', () => {
  it('turns one more die per 2 missing Satiety', () => {
    const c = beast();
    expect([10, 9, 8, 5, 1, 0].map((s) => satietyDice({ ...c, Resources: { SATIETY: s } }))).toEqual([0, 0, 1, 2, 4, 5]);
    expect(satietyDice(createCharacter(CharacterType.VAMPIRE))).toBe(0);
  });

  it('lets a Beast roll vampire, werewolf or hunter dice', () => {
    const c = beast();
    c.Attributes.STRENGTH = 3;
    c.Attributes.DEXTERITY = 3;
    c.Resources.SATIETY = 6; // 4 missing: 2 dice
    expect(rollTerms(c, roll)).toEqual({ system: 'v5', regular: 4, special: 2 });
    expect(rollTerms(c, { ...roll, beastDice: 'w5' })).toEqual({ system: 'w5', regular: 4, special: 2 });
    expect(rollTerms(c, { ...roll, beastDice: 'h5' })).toEqual({ system: 'h5', regular: 6, special: 0 });
  });

  it('adds Satiety dice to Hunger and Rage, up to 5', () => {
    const wolf = createCharacter(CharacterType.WEREWOLF);
    wolf.Attributes.STRENGTH = 4;
    wolf.Attributes.DEXTERITY = 4;
    wolf.Resources.RAGE = 2;
    expect(rollTerms(wolf, roll).special).toBe(2);
    wolf.PowerRatings.LAIR = 1;
    wolf.Resources.SATIETY = 4; // 3 more
    expect(rollTerms(wolf, roll).special).toBe(5);
    wolf.Resources.SATIETY = 0;
    expect(rollTerms(wolf, roll).special).toBe(5);
    // Only a Beast picks its dice.
    expect(rollTerms(wolf, { ...roll, beastDice: 'h5' }).system).toBe('w5');
  });
});
