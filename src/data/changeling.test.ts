import { describe, expect, it } from 'vitest';
import { CONTRACTS, SEEMINGS, SEEMING_INFO, WYRD_LEVELS, getContract, isCourt, isRegalia, wyrdLevel } from './changeling';
import {
  clarityMax,
  contractXpFor,
  courtOf,
  createCharacter,
  favoredRegalia,
  hasWyrd,
  maxResource,
  parseCharacter,
  seemingOf,
  serializeCharacter,
  soulCount,
  xpContracts,
  xpSpent,
} from './character';
import { parsePools } from './pools';
import { mainClassField, subClassField } from './rules';
import { CharacterType, MainClass, SubClass } from './types';

const changeling = () => createCharacter(CharacterType.CHANGELING);

describe('Changeling data', () => {
  it('has every core Contract once', () => {
    expect(CONTRACTS).toHaveLength(110);
    expect(new Set(CONTRACTS.map((x) => x.key)).size).toBe(CONTRACTS.length);
    for (const g of ['CROWN', 'JEWELS', 'MIRROR', 'SHIELD', 'STEED', 'SWORD', 'SPRING', 'SUMMER', 'AUTUMN', 'WINTER'] as const) {
      const group = CONTRACTS.filter((x) => x.group === g);
      expect(group, g).toHaveLength(10);
      expect(group.filter((x) => x.royal), g).toHaveLength(5);
    }
    expect(CONTRACTS.filter((x) => x.group === 'GOBLIN')).toHaveLength(10);
  });

  it('gives seeming benefits only to Arcadian Contracts', () => {
    for (const x of CONTRACTS) {
      const keys = Object.keys(x.seemings);
      if (isRegalia(x.group)) expect(keys.length, x.name).toBeGreaterThan(0);
      else expect(keys, x.name).toEqual([]);
      expect(keys.every((k) => k in SEEMINGS), x.name).toBe(true);
      expect(x.effect.length, x.name).toBeGreaterThan(20);
    }
  });

  it('writes every pool in this sheet\'s traits', () => {
    for (const x of CONTRACTS.filter((y) => y.pool)) {
      expect(parsePools(x.pool), x.name).toHaveLength(x.pool.split('|').length);
    }
  });

  it('has no CoD-only stats or Supernatural Tolerance', () => {
    const text = CONTRACTS.flatMap((x) => [x.pool, x.effect, x.critical, x.failure, x.loophole, ...Object.values(x.seemings)]).join(' ');
    expect(text).not.toMatch(/Supernatural Tolerance|Presence|Expression|Socialize|Empathy|Weaponry|Crafts|Computer|Tilt|bashing|Defense|Experiences/);
    expect(CONTRACTS.filter((x) => isCourt(x.group)).every((x) => !/Mantle/.test(x.pool))).toBe(true);
  });

  it('follows the Wyrd table', () => {
    expect(WYRD_LEVELS).toHaveLength(10);
    expect(wyrdLevel(0)).toBeNull();
    expect(wyrdLevel(1)).toEqual({ glamour: 10, perTurn: 1, traitLimit: 5 });
    expect(wyrdLevel(10)).toEqual({ glamour: 75, perTurn: 15, traitLimit: 10 });
  });
});

describe('Changeling characters', () => {
  it('starts with Wyrd 1, Glamour 5 and full Clarity', () => {
    const c = changeling();
    expect(hasWyrd(c)).toBe(true);
    expect(c.Resources.GLAMOUR).toBe(5);
    expect(maxResource(c, 'GLAMOUR')).toBe(10);
    expect(soulCount(c, 'CLARITY')).toBe(clarityMax(c));
    c.PowerRatings.WYRD = 6;
    expect(maxResource(c, 'GLAMOUR')).toBe(20);
  });

  it('picks a Seeming and Court in the header', () => {
    const c = changeling();
    expect(mainClassField(c).label).toBe('Seeming');
    expect(mainClassField(c).options.map((o) => o.label)).toEqual(Object.values(SEEMINGS));
    expect(subClassField(c).label).toBe('Court');
    expect(subClassField(c).options.map((o) => o.label)).toEqual(['Spring', 'Summer', 'Autumn', 'Winter']);
    const fairest = { ...c, MainClass: MainClass.FAIREST, SubClass: SubClass.WINTER };
    expect(seemingOf(fairest)).toBe('FAIREST');
    expect(courtOf(fairest)).toBe('WINTER');
    // A Beast's Family is not a seeming, even though both live in MainClass.
    expect(seemingOf({ ...c, MainClass: MainClass.ANAKIM })).toBeNull();
  });

  it('charges less for favored Regalia', () => {
    const c = { ...changeling(), MainClass: MainClass.FAIREST, FavoredRegalia: 'SWORD' };
    expect(favoredRegalia(c)).toEqual([SEEMING_INFO.FAIREST.regalia, 'SWORD']);
    const crownCommon = CONTRACTS.find((x) => x.group === 'CROWN' && !x.royal)!;
    const crownRoyal = CONTRACTS.find((x) => x.group === 'CROWN' && x.royal)!;
    const mirrorCommon = CONTRACTS.find((x) => x.group === 'MIRROR' && !x.royal)!;
    const springRoyal = CONTRACTS.find((x) => x.group === 'SPRING' && x.royal)!;
    const goblin = CONTRACTS.find((x) => x.group === 'GOBLIN')!;
    expect([crownCommon, crownRoyal, mirrorCommon, springRoyal, goblin].map((x) => contractXpFor(c, x.key))).toEqual([5, 10, 10, 15, 5]);
    const before = xpSpent(c);
    c.Contracts = [
      { Key: crownCommon.key, IsFree: false },
      { Key: mirrorCommon.key, IsFree: false },
      { Key: goblin.key, IsFree: true },
    ];
    expect(xpContracts(c)).toBe(15);
    expect(xpSpent(c)).toBe(before + 15);
  });

  it('saves and loads Contracts and the favored Regalia, dropping unknown ones', () => {
    const c = changeling();
    c.Contracts = [{ Key: CONTRACTS[0].key, IsFree: true }];
    c.FavoredRegalia = 'STEED';
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
    const odd = JSON.parse(serializeCharacter(c));
    odd.Contracts.push({ Key: 'NOPE', IsFree: false });
    odd.FavoredRegalia = 'SPOON';
    const back = parseCharacter(JSON.stringify(odd));
    expect(back.Contracts).toEqual(c.Contracts);
    expect(back.FavoredRegalia).toBeNull();
    delete odd.Contracts;
    delete odd.FavoredRegalia;
    expect(parseCharacter(JSON.stringify(odd))).toMatchObject({ Contracts: [], FavoredRegalia: null });
    expect(getContract('NOPE')).toBeUndefined();
  });
});
