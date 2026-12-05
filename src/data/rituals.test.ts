import { describe, expect, it } from 'vitest';
import { createCharacter, hasRitualDisciplines, parseCharacter, serializeCharacter, xpRituals, xpSpent } from './character';
import { parsePool, parsePools, poolAbility } from './pools';
import { RITUALS, getRitual, ritualCostText, ritualKind } from './rituals';
import { CharacterType } from './types';

describe('rituals and ceremonies data', () => {
  it('has 108 Blood Sorcery Rituals and 29 Ceremonies split between Oblivion and Necromancy', () => {
    expect(new Set(RITUALS.map((r) => r.key)).size).toBe(RITUALS.length);
    expect(RITUALS.filter((r) => r.discipline === 'BLOOD_SORCERY')).toHaveLength(108);
    expect(RITUALS.filter((r) => ritualKind(r) === 'Ceremony')).toHaveLength(29);
    expect(getRitual('MAW_OF_AHRIMAN')?.discipline).toBe('SHADOW');
    expect(getRitual('SHAMBLING_HORDES')?.discipline).toBe('NECROMANCY');
    for (const r of RITUALS) {
      expect(r.level, r.key).toBeGreaterThanOrEqual(1);
      expect(r.level, r.key).toBeLessThanOrEqual(5);
    }
  });

  it('rolls every pool with the right discipline', () => {
    for (const r of RITUALS) {
      if (!r.pool) continue;
      expect(parsePools(r.pool), r.key).toHaveLength(r.pool.split('|').length);
    }
    expect(parsePool('Resolve + Necromancy vs Composure + Resolve')).toMatchObject({ attributes: ['RESOLVE'], general: ['NECROMANCY'] });
    const c = createCharacter(CharacterType.VAMPIRE);
    expect(poolAbility(c, 'Summon Spirit', 'Ceremony', parsePool('Resolve + Oblivion')!).rolledGeneral).toEqual(['SHADOW']);
  });

  it('costs Blood points, never Rouse Checks, and needs no city or cult', () => {
    const text = JSON.stringify(RITUALS);
    expect(text).not.toMatch(/rouse/i);
    expect(text).not.toMatch(/Sabbat|Chicago|Milwaukee|Church of Caine|Bahari|Plague Oracles/);
    expect(ritualCostText(getRitual('BLOOD_WALK')!)).toBe('1 Blood');
    expect(ritualCostText(getRitual('EX_NIHILO')!)).toBe('3 Blood, 1 Willpower');
    expect(ritualCostText(getRitual('SANGUINE_TIDINGS')!)).toBe('Free');
    for (const r of RITUALS) if (r.requires && r.discipline === 'BLOOD_SORCERY') expect(r.requires, r.key).toBe('Koldunic Sorcery');
  });

  it('contains no rulebook page furniture', () => {
    expect(JSON.stringify(RITUALS)).not.toMatch(/order\s*#|errata|page \d/i);
  });
});

describe('purchasable abilities on a character', () => {
  it('show for Blood Potency with Blood Sorcery, Oblivion or Necromancy', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    expect(hasRitualDisciplines(c)).toBe(false);
    for (const d of ['BLOOD_SORCERY', 'SHADOW', 'NECROMANCY'] as const) {
      expect(hasRitualDisciplines({ ...c, GeneralAbilities: { [d]: 1 } }), d).toBe(true);
    }
    expect(hasRitualDisciplines({ ...c, GeneralAbilities: { AUSPEX: 3 } })).toBe(false);
    const wolf = createCharacter(CharacterType.WEREWOLF);
    expect(hasRitualDisciplines({ ...wolf, GeneralAbilities: { BLOOD_SORCERY: 2 } })).toBe(false);
  });

  it('cost level × 3 each unless free, and save and load', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    const before = xpSpent(c);
    c.Rituals = [
      { Key: 'BLOOD_WALK', IsFree: false },
      { Key: 'DAGONS_CALL', IsFree: false },
      { Key: 'EX_NIHILO', IsFree: true },
    ];
    expect(xpRituals(c)).toBe(3 + 9);
    expect(xpSpent(c)).toBe(before + 12);
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
    const raw = JSON.parse(serializeCharacter(c));
    raw.Rituals.push({ Key: 'BLOOD_WALK' }, { Key: 'NOPE' });
    expect(parseCharacter(JSON.stringify(raw)).Rituals).toEqual(c.Rituals);
    delete raw.Rituals;
    expect(parseCharacter(JSON.stringify(raw)).Rituals).toEqual([]);
  });
});
