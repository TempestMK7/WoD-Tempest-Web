// Character creation and derived values, ported from CharacterData.cs.
import { MERITS } from './generated/merits';
import { SPECIFIC_ABILITIES } from './generated/abilities';
import {
  abilityCostPerDot,
  associatedSouls,
  defaultPowers,
  defaultResource,
  disciplinesFor,
  experiencePerLevel,
  mainClassKey,
  soulStart,
  subClassKey,
} from './rules';
import {
  Attribute,
  type AttributeKey,
  type BaseMerit,
  type BaseSpecificAbility,
  type CharacterData,
  type CharacterLearned,
  type CharacterMerit,
  type CharacterTypeId,
  CharacterType,
  type GeneralAbilityKey,
  MainClass,
  type PowerKey,
  type ResourceKey,
  Skill,
  type SkillKey,
  type SoulKey,
  SubClass,
  keysOf,
} from './types';
import { AUSPICES, type AuspiceKey, RENOWN, type RenownKey, TRIBES, type TribeKey, getGift, getRite } from './werewolf';

const meritById = new Map<number, BaseMerit>(MERITS.map((m) => [m.id, m]));
const abilityById = new Map<number, BaseSpecificAbility>(SPECIFIC_ABILITIES.map((a) => [a.id, a]));

export function getBaseMerit(id: number): BaseMerit | undefined {
  return meritById.get(id);
}

export function getSpecificAbility(id: number): BaseSpecificAbility | undefined {
  return abilityById.get(id);
}

/** Sum of level * cost for every dot from 1 to rating (triangular XP cost). */
export function triangular(rating: number, costPerLevel: number): number {
  return (costPerLevel * rating * (rating + 1)) / 2;
}

export function createCharacter(type: CharacterTypeId): CharacterData {
  const powers = defaultPowers(type);
  const PowerRatings: CharacterData['PowerRatings'] = {};
  const Resources: CharacterData['Resources'] = {};
  const Souls: CharacterData['Souls'] = {};
  for (const p of powers) {
    PowerRatings[p] = 1;
    Resources[defaultResource(p)] = 0;
    for (const s of associatedSouls(p)) Souls[s] = soulStart(s);
  }
  const Attributes = Object.fromEntries(keysOf(Attribute).map((k) => [k, 1])) as Record<AttributeKey, number>;
  const Skills = Object.fromEntries(keysOf(Skill).map((k) => [k, 0])) as Record<SkillKey, number>;
  const c: CharacterData = {
    CharacterType: type,
    Name: '',
    MainClass: null,
    SubClass: null,
    MaxHealth: 0,
    SuperficialHealthDamage: 0,
    AggravatedHealthDamage: 0,
    MaxWill: 0,
    SuperficialWillDamage: 0,
    AggravatedWillDamage: 0,
    MaxExperience: 0,
    PowerRatings,
    Resources,
    Souls,
    Attributes,
    Skills,
    Specializations: [],
    GeneralAbilities: {},
    SpecificAbilities: [],
    Gifts: [],
    Rites: [],
    Merits: [],
    Notes: [],
    Generation: 13,
  };
  return recalculateHealth(c);
}

/** Returns a copy with MaxHealth / MaxWill recomputed. */
export function recalculateHealth(c: CharacterData): CharacterData {
  return {
    ...c,
    MaxHealth: c.Attributes.STAMINA + generalAbility(c, 'FORTITUDE') + 5,
    MaxWill: c.Attributes.COMPOSURE + c.Attributes.RESOLVE,
  };
}

export function powerRating(c: CharacterData, p: PowerKey): number {
  return c.PowerRatings[p] ?? 0;
}

export function highestPowerRating(c: CharacterData): number {
  return Math.max(0, ...Object.values(c.PowerRatings).map((v) => v ?? 0));
}

export function resourceCount(c: CharacterData, r: ResourceKey): number {
  return c.Resources[r] ?? 0;
}

export function soulCount(c: CharacterData, s: SoulKey): number {
  return c.Souls[s] ?? 0;
}

export function generalAbility(c: CharacterData, a: GeneralAbilityKey): number {
  return c.GeneralAbilities[a] ?? 0;
}

export function hasSpecialization(c: CharacterData, skill: SkillKey): boolean {
  return c.Specializations.some((s) => s.AssociatedSkill === Skill[skill]);
}

export function xpAttributes(c: CharacterData): number {
  return keysOf(Attribute).reduce((t, k) => t + triangular(c.Attributes[k] ?? 0, 5), 0);
}

export function xpSkills(c: CharacterData): number {
  const skills = keysOf(Skill).reduce((t, k) => t + triangular(c.Skills[k] ?? 0, 3), 0);
  const specs = c.Specializations.filter((s) => !s.IsFree).length * 3;
  return skills + specs;
}

export function xpPowers(c: CharacterData): number {
  return (Object.keys(c.PowerRatings) as PowerKey[]).reduce(
    (t, p) => t + triangular(powerRating(c, p), experiencePerLevel(p)),
    0,
  );
}

export function xpRenown(c: CharacterData): number {
  return RENOWN.reduce((t, r) => t + triangular(powerRating(c, r), experiencePerLevel(r)), 0);
}

export function xpBloodPotency(c: CharacterData): number {
  return triangular(powerRating(c, 'BLOOD_POTENCY'), experiencePerLevel('BLOOD_POTENCY'));
}

export function xpGeneralAbilities(c: CharacterData): number {
  return (Object.keys(c.GeneralAbilities) as GeneralAbilityKey[]).reduce(
    (t, a) => t + triangular(generalAbility(c, a), abilityCostPerDot(a, c.MainClass)),
    0,
  );
}

export function xpDisciplines(c: CharacterData): number {
  return disciplinesFor('BLOOD_POTENCY').reduce(
    (t, a) => t + triangular(generalAbility(c, a), abilityCostPerDot(a, c.MainClass)),
    0,
  );
}

export function xpMerits(c: CharacterData): number {
  return c.Merits.reduce((t, m) => {
    if (m.IsFree) return t;
    const base = getBaseMerit(m.SelectedMerit);
    if (!base || base.isFlaw) return t;
    return t + m.MeritValue * 3;
  }, 0);
}

/** Each Gift costs (how many Gifts you have with it) × 2; Gifts marked free cost nothing but still count. */
export function xpGifts(c: CharacterData): number {
  return c.Gifts.reduce((t, g, i) => t + (g.IsFree ? 0 : (i + 1) * 2), 0);
}

/** 5 per Rite not marked free. */
export function xpRites(c: CharacterData): number {
  return c.Rites.filter((r) => !r.IsFree).length * 5;
}

export function xpSpent(c: CharacterData): number {
  return xpAttributes(c) + xpSkills(c) + xpPowers(c) + xpGeneralAbilities(c) + xpMerits(c) + xpGifts(c) + xpRites(c);
}

/** True when the character has any Renown (and so can use Gifts and Rites). */
export function hasRenown(c: CharacterData): boolean {
  return RENOWN.some((r) => r in c.PowerRatings);
}

export function totalRenown(c: CharacterData): number {
  return RENOWN.reduce((t, r) => t + powerRating(c, r), 0);
}

/** The character's highest Renown (Glory on a tie), for pools that say "Renown". */
export function highestRenown(c: CharacterData): RenownKey {
  return RENOWN.reduce((best, r) => (powerRating(c, r) > powerRating(c, best) ? r : best), RENOWN[0] as RenownKey);
}

function learnedList(raw: unknown, known: (key: string) => boolean): CharacterLearned[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CharacterLearned[] = [];
  for (const x of raw) {
    const key = typeof x?.Key === 'string' ? x.Key : null;
    if (!key || seen.has(key) || !known(key)) continue;
    seen.add(key);
    out.push({ Key: key, IsFree: x.IsFree === true });
  }
  return out;
}

export function maxResource(c: CharacterData, r: ResourceKey): number {
  switch (r) {
    case 'BLOOD': {
      const bp = powerRating(c, 'BLOOD_POTENCY');
      if (bp === 0) return 0;
      if (bp < 2) return 10;
      return bp * 5;
    }
    case 'RAGE':
      return hasRenown(c) ? 5 : 0;
    case 'DESPERATION':
      if (powerRating(c, 'CONVICTION') > 0) return 5;
      return Object.keys(c.PowerRatings).length === 0 ? 2 : 0;
    case 'GLAMOUR': return powerRating(c, 'WYRD') > 0 ? 10 : 0;
    case 'PLASM': return powerRating(c, 'SYNERGY') > 0 ? 10 : 0;
    case 'MANA': return powerRating(c, 'GNOSIS') > 0 ? 10 : 0;
    case 'SEKHEM':
      return (['AB', 'BA', 'KA', 'REN', 'SHEUT'] as PowerKey[]).some((p) => powerRating(c, p) > 0) ? 10 : 0;
    case 'AETHER': return powerRating(c, 'PRIMUM') > 0 ? 10 : 0;
    case 'PYROS': return powerRating(c, 'AZOTH') > 0 ? 10 : 0;
    case 'SATIETY': return powerRating(c, 'LAIR') > 0 ? 10 : 0;
  }
}

export function meritsOf(c: CharacterData): CharacterMerit[] {
  return c.Merits.filter((m) => getBaseMerit(m.SelectedMerit)?.isFlaw === false);
}

export function flawsOf(c: CharacterData): CharacterMerit[] {
  return c.Merits.filter((m) => getBaseMerit(m.SelectedMerit)?.isFlaw === true);
}

export function newMerit(base: BaseMerit): CharacterMerit {
  return { SelectedMerit: base.id, MeritValue: base.min, NoteContents: null, IsFree: false };
}

/** Powers the character gets for free from their current ratings (no purchase needed). */
export function includedAbilities(c: CharacterData): BaseSpecificAbility[] {
  return SPECIFIC_ABILITIES.filter((a) => {
    if (a.requiresPurchase) return false;
    for (const [p, need] of Object.entries(a.requiredPowers) as [PowerKey, number][]) {
      if (powerRating(c, p) < need) return false;
    }
    for (const [g, need] of Object.entries(a.requiredGeneral) as [GeneralAbilityKey, number][]) {
      if (generalAbility(c, g) < need) return false;
    }
    return true;
  });
}

export function availableMerits(type: CharacterTypeId, isFlaw: boolean): BaseMerit[] {
  return MERITS.filter((m) => m.characterType === type && m.isFlaw === isFlaw);
}

export function isVampire(c: CharacterData): boolean {
  return c.CharacterType === CharacterType.VAMPIRE;
}

/**
 * Parse a save file from either the web or the Unity version. Fills in any
 * missing fields so older or hand-edited files still open.
 */
export function parseCharacter(json: string): CharacterData {
  // Tribe / Auspice: string keys from saves made before they moved into MainClass / SubClass.
  const raw = JSON.parse(json) as Partial<CharacterData> & { Tribe?: unknown; Auspice?: unknown };
  if (typeof raw !== 'object' || raw === null || typeof raw.CharacterType !== 'number') {
    throw new Error('This file is not a character sheet.');
  }
  const base = createCharacter(raw.CharacterType as CharacterTypeId);
  const c: CharacterData = {
    ...base,
    ...raw,
    Name: raw.Name ?? '',
    MainClass: raw.MainClass ?? legacyId(MainClass, TRIBES, raw.Tribe),
    SubClass: raw.SubClass ?? legacyId(SubClass, AUSPICES, raw.Auspice),
    PowerRatings: raw.PowerRatings ?? base.PowerRatings,
    Resources: raw.Resources ?? base.Resources,
    Souls: raw.Souls ?? base.Souls,
    Attributes: { ...base.Attributes, ...(raw.Attributes ?? {}) },
    Skills: { ...base.Skills, ...(raw.Skills ?? {}) },
    Specializations: raw.Specializations ?? [],
    GeneralAbilities: raw.GeneralAbilities ?? {},
    SpecificAbilities: raw.SpecificAbilities ?? [],
    Merits: (raw.Merits ?? []).filter((m) => getBaseMerit(m.SelectedMerit)),
    Notes: raw.Notes ?? [],
    Gifts: learnedList(raw.Gifts, (k) => getGift(k) !== undefined),
    Rites: learnedList(raw.Rites, (k) => getRite(k) !== undefined),
  };
  delete (c as { Tribe?: unknown }).Tribe;
  delete (c as { Auspice?: unknown }).Auspice;
  return recalculateHealth(c);
}

function legacyId<Id extends number>(ids: Record<string, Id>, allowed: object, key: unknown): Id | null {
  return typeof key === 'string' && Object.hasOwn(allowed, key) ? ids[key] : null;
}

/** The character's werewolf tribe (stored in MainClass), or null. */
export function tribeOf(c: CharacterData): TribeKey | null {
  const k = mainClassKey(c.MainClass);
  return k && Object.hasOwn(TRIBES, k) ? (k as TribeKey) : null;
}

/** The character's werewolf auspice (stored in SubClass), or null. */
export function auspiceOf(c: CharacterData): AuspiceKey | null {
  const k = subClassKey(c.SubClass);
  return k && Object.hasOwn(AUSPICES, k) ? (k as AuspiceKey) : null;
}

export function serializeCharacter(c: CharacterData): string {
  return JSON.stringify(c);
}
