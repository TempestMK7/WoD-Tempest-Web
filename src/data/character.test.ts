import { describe, expect, it } from 'vitest';
import {
  clampToLimits,
  createCharacter,
  includedAbilities,
  maxResource,
  parseCharacter,
  serializeCharacter,
  xpAttributes,
  xpDisciplines,
  xpMerits,
  xpSkills,
  xpSpent,
} from './character';
import { MERITS } from './generated/merits';
import { SPECIFIC_ABILITIES } from './generated/abilities';
import { rollCommand, rollTerms, totalDice } from './roll';
import { parseRollCommand } from '../../shared/dice';
import { abilityCostPerDot } from './rules';
import { CharacterType, MainClass, Skill } from './types';

describe('new characters', () => {
  it('starts a vampire like the Unity app', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    expect(c.PowerRatings).toEqual({ BLOOD_POTENCY: 1 });
    expect(c.Resources).toEqual({ BLOOD: 0 });
    expect(c.Souls).toEqual({ HUMANITY: 7 });
    expect(c.Generation).toBe(13);
    expect(c.MaxHealth).toBe(1 + 0 + 5);
    expect(c.MaxWill).toBe(2);
    // 9 attributes at 1 dot = 9 * 5; Blood Potency 1 = 10.
    expect(xpSpent(c)).toBe(45 + 10);
  });

  it('gives werewolves three renown ratings and two souls', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    expect(Object.keys(c.PowerRatings)).toEqual(['GLORY', 'HONOR', 'WISDOM']);
    expect(c.Souls).toEqual({ HARANO: 0, HAUGLOSK: 0 });
    expect(maxResource(c, 'RAGE')).toBe(5);
  });

  it('gives humans no powers and a desperation pool of 2', () => {
    const c = createCharacter(CharacterType.HUMAN);
    expect(c.PowerRatings).toEqual({});
    expect(maxResource(c, 'DESPERATION')).toBe(2);
  });
});

describe('experience', () => {
  it('charges level * cost for each dot', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    c.Attributes.STRENGTH = 3; // 5 + 10 + 15
    expect(xpAttributes(c)).toBe(30 + 8 * 5);
    c.Skills.BRAWL = 2; // 3 + 6
    c.Specializations.push({ AssociatedSkill: Skill.BRAWL, Name: 'Grappling', IsFree: false });
    c.Specializations.push({ AssociatedSkill: Skill.BRAWL, Name: 'Free one', IsFree: true });
    expect(xpSkills(c)).toBe(9 + 3);
  });

  it('makes clan disciplines cheaper', () => {
    expect(abilityCostPerDot('POTENCE', null)).toBe(7);
    expect(abilityCostPerDot('POTENCE', MainClass.BRUJAH)).toBe(5);
    expect(abilityCostPerDot('AUSPEX', MainClass.BRUJAH)).toBe(7);
    expect(abilityCostPerDot('AUSPEX', MainClass.CAITIFF)).toBe(6);
    const c = { ...createCharacter(CharacterType.VAMPIRE), MainClass: MainClass.BRUJAH, GeneralAbilities: { POTENCE: 2 } };
    expect(xpDisciplines(c)).toBe(5 + 10);
  });

  it('counts merits at 3 per dot, but not flaws or free merits', () => {
    const merit = MERITS.find((m) => !m.isFlaw && m.max >= 2)!;
    const flaw = MERITS.find((m) => m.isFlaw)!;
    const c = createCharacter(CharacterType.VAMPIRE);
    c.Merits = [
      { SelectedMerit: merit.id, MeritValue: 2, NoteContents: null, IsFree: false },
      { SelectedMerit: merit.id, MeritValue: 2, NoteContents: null, IsFree: true },
      { SelectedMerit: flaw.id, MeritValue: flaw.min, NoteContents: null, IsFree: false },
    ];
    expect(xpMerits(c)).toBe(6);
  });
});

describe('limits from power ratings', () => {
  it('lowers Blood Potency, then Attributes, Skills and Disciplines, when Generation rises', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    c.Generation = 6; // Blood Potency up to 8
    c.PowerRatings.BLOOD_POTENCY = 8;
    c.Attributes.STRENGTH = 8;
    c.Skills.BRAWL = 7;
    c.GeneralAbilities = { POTENCE: 8, FORTITUDE: 3 };
    expect(clampToLimits(c)).toBe(c);
    const later = clampToLimits({ ...c, Generation: 8 }); // now up to 6
    expect(later.PowerRatings.BLOOD_POTENCY).toBe(6);
    expect([later.Attributes.STRENGTH, later.Skills.BRAWL]).toEqual([6, 6]);
    expect(later.GeneralAbilities).toEqual({ POTENCE: 6, FORTITUDE: 3 });
    const thin = clampToLimits({ ...c, Generation: 13 });
    expect([thin.PowerRatings.BLOOD_POTENCY, thin.Attributes.STRENGTH, thin.GeneralAbilities.POTENCE]).toEqual([5, 5, 5]);
  });

  it('keeps ratings another power still allows', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    c.PowerRatings = { BLOOD_POTENCY: 5, CONVICTION: 9 };
    c.Attributes.WITS = 9;
    expect(clampToLimits({ ...c, Generation: 13 }).Attributes.WITS).toBe(9);
  });
});

describe('save files', () => {
  it('fills in missing fields when loading a sheet', () => {
    // Older sheets may lack fields added later.
    const unity = JSON.stringify({
      CharacterType: 1,
      Name: 'Lucien',
      MainClass: 112,
      SubClass: null,
      MaxHealth: 7,
      SuperficialHealthDamage: 1,
      AggravatedHealthDamage: 0,
      MaxWill: 4,
      SuperficialWillDamage: 0,
      AggravatedWillDamage: 0,
      MaxExperience: 300,
      PowerRatings: { BLOOD_POTENCY: 2 },
      Resources: { BLOOD: 6 },
      Souls: { HUMANITY: 6 },
      Attributes: { STRENGTH: 2, DEXTERITY: 3, STAMINA: 2, CHARISMA: 3, MANIPULATION: 2, COMPOSURE: 2, INTELLIGENCE: 2, WITS: 2, RESOLVE: 2 },
      Skills: { ATHLETICS: 1, PERSUASION: 3 },
      Specializations: [{ AssociatedSkill: 16, Name: 'Seduction', IsFree: true }],
      GeneralAbilities: { AUSPEX: 1, PRESENCE: 2 },
      SpecificAbilities: [],
      Merits: [{ SelectedMerit: 1002, MeritValue: 2, NoteContents: 'Striking', IsFree: false }],
      Notes: [{ Contents: 'Owes a boon' }],
      Generation: 11,
    });
    const c = parseCharacter(unity);
    expect(c.Name).toBe('Lucien');
    expect(c.MainClass).toBe(MainClass.TOREADOR);
    expect(c.Skills.PERSUASION).toBe(3);
    expect(c.Skills.TECHNOLOGY).toBe(0); // missing keys are filled in
    expect(c.MaxHealth).toBe(2 + 0 + 5);
    expect(c.MaxWill).toBe(4);
    expect(parseCharacter(serializeCharacter(c))).toEqual(c);
  });

  it('rejects files that are not characters', () => {
    expect(() => parseCharacter('{"hello":1}')).toThrow();
    expect(() => parseCharacter('not json')).toThrow();
  });
});

describe('included abilities', () => {
  it('unlocks powers from discipline ratings', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    expect(includedAbilities(c)).toEqual([]);
    c.GeneralAbilities = { ANIMALISM: 1 };
    const got = includedAbilities(c);
    expect(got.length).toBeGreaterThan(0);
    expect(got.every((a) => a.header === 'Animalism')).toBe(true);
  });

  it('has the converted data', () => {
    expect(SPECIFIC_ABILITIES).toHaveLength(187);
    expect(MERITS).toHaveLength(149);
    expect(new Set(SPECIFIC_ABILITIES.map((a) => a.id)).size).toBe(187);
  });
});

describe('roll commands', () => {
  it('splits vampire dice into hunger dice by missing blood', () => {
    const c = createCharacter(CharacterType.VAMPIRE);
    c.Attributes.STRENGTH = 3;
    c.Skills.BRAWL = 2;
    c.Resources.BLOOD = 6; // max 10, 4 missing, 2 blood per hunger die
    const o = { type: 'skill' as const, attribute: 'STRENGTH' as const, second: 'BRAWL' as const };
    expect(totalDice(c, o)).toBe(5);
    expect(rollCommand(c, o)).toBe('/r 3dv + 2dg');
    c.Resources.BLOOD = 10;
    expect(rollCommand(c, o)).toBe('/r 5dv');
  });

  it('turns one die into a rage die per point of current Rage', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    const o = { type: 'attribute' as const, attribute: 'STRENGTH' as const, second: 'DEXTERITY' as const, crinos: true };
    expect(rollCommand(c, o)).toBe('/r 6dw');
    c.Resources.RAGE = 2;
    expect(rollCommand(c, o)).toBe('/r 4dw + 2dr');
    c.Resources.RAGE = 5;
    expect(rollCommand(c, { type: 'attribute', attribute: 'STRENGTH', second: 'DEXTERITY' })).toBe('/r 2dr');
  });

  it('adds desperation dice for hunters when ticked', () => {
    const c = createCharacter(CharacterType.HUNTER);
    c.Resources.DESPERATION = 3;
    const o = { type: 'attribute' as const, attribute: 'WITS' as const, second: 'RESOLVE' as const };
    expect(rollCommand(c, o)).toBe('/r 2dh');
    expect(rollCommand(c, { ...o, desperation: true })).toBe('/r 2dh + 3dd');
  });

  it('writes commands the chat rolls the same way', () => {
    const c = createCharacter(CharacterType.WEREWOLF);
    c.Resources.RAGE = 2;
    const o = { type: 'attribute' as const, attribute: 'STRENGTH' as const, second: 'DEXTERITY' as const };
    const parsed = parseRollCommand(rollCommand(c, o));
    expect(parsed).toMatchObject({ roll: { ...rollTerms(c, o) } });
  });
});
