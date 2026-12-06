// Character creation and derived values, ported from CharacterData.cs.
import { MERITS } from './generated/merits';
import { WEREWOLF_MERITS } from './werewolfMerits';
import { BEAST_MERITS } from './beastMerits';
import { ATAVISM_XP_IN_FAMILY, ATAVISM_XP_OUT_OF_FAMILY, FAMILIES, type FamilyKey, HUNGERS, type HungerKey, getAtavism, lairLevel } from './beast';
import { COURTS, type CourtKey, REGALIA, type RegaliaKey, SEEMINGS, SEEMING_INFO, type SeemingKey, contractXp, getContract, wyrdLevel } from './changeling';
import { CREEDS, type CreedKey, DRIVES, type DriveKey, EDGE_XP, HUNTER_MERITS, PERK_XP, getEdge, getPerk } from './hunter';
import { SPECIFIC_ABILITIES } from './generated/abilities';
import { RITUAL_DISCIPLINES, RITUAL_XP_PER_LEVEL, getRitual } from './rituals';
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
  type CharacterChamber,
  type CharacterEdge,
  type CharacterLearned,
  type CharacterPerk,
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

/** Every Merit and Flaw: the vampire list from Unity, then the hand-written ones. */
export const ALL_MERITS: BaseMerit[] = [...MERITS, ...WEREWOLF_MERITS, ...HUNTER_MERITS, ...BEAST_MERITS];
const meritById = new Map<number, BaseMerit>(ALL_MERITS.map((m) => [m.id, m]));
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
    // A new Beast starts mid-way (the book allows 2–7 at creation).
    Resources[defaultResource(p)] = p === 'LAIR' || p === 'WYRD' ? 5 : 0;
    for (const s of associatedSouls(p)) Souls[s] = soulStart(s);
  }
  // Clarity starts full: Wits + Composure boxes, both 1 on a new sheet.
  if ('CLARITY' in Souls) Souls.CLARITY = 2;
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
    Rituals: [],
    Edges: [],
    Chambers: powers.includes('LAIR') ? [{ Name: 'Heart', Motif: '', Pathway: '' }] : [],
    Atavisms: [],
    Contracts: [],
    FavoredRegalia: null,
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

/** Highest Blood Potency the character's Generation allows. */
export function maxBloodPotency(c: CharacterData): number {
  return Math.max(14 - c.Generation, 5);
}

/** Highest dot for Attributes and Skills: the highest power rating, at least 5. */
export function maxTraitRating(c: CharacterData): number {
  return Math.max(highestPowerRating(c), 5);
}

/** Highest dot for Disciplines: Blood Potency, at least 5. */
export function maxDisciplineRating(c: CharacterData): number {
  return Math.max(powerRating(c, 'BLOOD_POTENCY'), 5);
}

/**
 * Lowers anything above what the character's ratings now allow: Blood Potency
 * above its Generation's limit, then Attributes, Skills and Disciplines above
 * their power-based limits. Returns the same object when nothing changes.
 */
export function clampToLimits(c: CharacterData): CharacterData {
  let out = c;
  const bp = powerRating(c, 'BLOOD_POTENCY');
  if ('BLOOD_POTENCY' in c.PowerRatings && bp > maxBloodPotency(c)) {
    out = { ...out, PowerRatings: { ...out.PowerRatings, BLOOD_POTENCY: maxBloodPotency(c) } };
  }
  const traitMax = maxTraitRating(out);
  const clampRecord = <K extends string>(r: Partial<Record<K, number>>, max: number) => {
    let changed = false;
    const next = { ...r };
    for (const k of Object.keys(r) as K[]) {
      if ((r[k] ?? 0) > max) { next[k] = max; changed = true; }
    }
    return changed ? next : r;
  };
  const Attributes = clampRecord(out.Attributes, traitMax) as CharacterData['Attributes'];
  const Skills = clampRecord(out.Skills, traitMax) as CharacterData['Skills'];
  const disciplines = new Set<string>(disciplinesFor('BLOOD_POTENCY'));
  const discMax = maxDisciplineRating(out);
  let GeneralAbilities = out.GeneralAbilities;
  for (const k of Object.keys(GeneralAbilities) as GeneralAbilityKey[]) {
    if (disciplines.has(k) && (GeneralAbilities[k] ?? 0) > discMax) GeneralAbilities = { ...GeneralAbilities, [k]: discMax };
  }
  if (Attributes !== out.Attributes || Skills !== out.Skills || GeneralAbilities !== out.GeneralAbilities) {
    out = { ...out, Attributes, Skills, GeneralAbilities };
  }
  return out;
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

/** XP for some of the character's power ratings. */
export function xpPowerList(c: CharacterData, keys: readonly PowerKey[]): number {
  return keys.reduce((t, p) => t + triangular(powerRating(c, p), experiencePerLevel(p)), 0);
}

/** Each Renown dot costs 10 × its new level, counted separately for Glory, Honor and Wisdom. */
export function xpRenown(c: CharacterData): number {
  return xpPowerList(c, RENOWN);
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

/** Edges cost 6 xp and Perks 3 xp each, unless marked free. */
export function xpEdges(c: CharacterData): number {
  return c.Edges.reduce(
    (t, e) => t + (e.IsFree ? 0 : EDGE_XP) + e.Perks.reduce((u, p) => u + (p.IsFree ? 0 : PERK_XP), 0),
    0,
  );
}

export function hasConviction(c: CharacterData): boolean {
  return 'CONVICTION' in c.PowerRatings;
}

export function xpMerits(c: CharacterData): number {
  return c.Merits.reduce((t, m) => {
    if (m.IsFree) return t;
    const base = getBaseMerit(m.SelectedMerit);
    if (!base || base.isFlaw) return t;
    return t + m.MeritValue * 3;
  }, 0);
}

export const GIFT_XP_PER_GIFT = 3;
export const RITE_XP = 10;

/** Each Gift costs (how many Gifts you have with it) × 3; Gifts marked free cost nothing but still count. */
export function xpGifts(c: CharacterData): number {
  return c.Gifts.reduce((t, g, i) => t + (g.IsFree ? 0 : (i + 1) * GIFT_XP_PER_GIFT), 0);
}

/** 10 per Rite not marked free. */
export function xpRites(c: CharacterData): number {
  return c.Rites.filter((r) => !r.IsFree).length * RITE_XP;
}

/** Each Ritual or Ceremony costs its level × 3, unless marked free. */
export function xpRituals(c: CharacterData): number {
  return c.Rituals.reduce((t, r) => t + (r.IsFree ? 0 : (getRitual(r.Key)?.level ?? 0) * RITUAL_XP_PER_LEVEL), 0);
}

/** Purchasable Abilities show for a vampire with any Blood Sorcery, Oblivion or Necromancy. */
export function hasRitualDisciplines(c: CharacterData): boolean {
  return powerRating(c, 'BLOOD_POTENCY') > 0 && RITUAL_DISCIPLINES.some((d) => generalAbility(c, d) > 0);
}

/** True when the character has a Lair rating (and so a Lair, Satiety and Atavisms). */
export function hasLair(c: CharacterData): boolean {
  return 'LAIR' in c.PowerRatings;
}

/** Most Chambers the Lair holds (the Heart included); 0 without Lair. */
export function maxChambers(c: CharacterData): number {
  return lairLevel(powerRating(c, 'LAIR'))?.chambers ?? 0;
}

/** The character's Beast Family (stored in MainClass), or null. */
export function familyOf(c: CharacterData): FamilyKey | null {
  const k = mainClassKey(c.MainClass);
  return k && Object.hasOwn(FAMILIES, k) ? (k as FamilyKey) : null;
}

/** The character's Beast Hunger (stored in SubClass), or null. */
export function beastHungerOf(c: CharacterData): HungerKey | null {
  const k = subClassKey(c.SubClass);
  return k && Object.hasOwn(HUNGERS, k) ? (k as HungerKey) : null;
}

/** XP for one Atavism: cheaper for the character's own Family. */
export function atavismXp(c: CharacterData, key: string): number {
  const atavism = getAtavism(key);
  if (!atavism) return 0;
  return atavism.family === familyOf(c) ? ATAVISM_XP_IN_FAMILY : ATAVISM_XP_OUT_OF_FAMILY;
}

/** Atavisms not marked free: in-Family 10 xp, any other Family 15 xp. */
export function xpAtavisms(c: CharacterData): number {
  return c.Atavisms.reduce((t, x) => t + (x.IsFree ? 0 : atavismXp(c, x.Key)), 0);
}

/** True when the character has a Wyrd rating (and so Glamour, Clarity and Contracts). */
export function hasWyrd(c: CharacterData): boolean {
  return 'WYRD' in c.PowerRatings;
}

/** The character's Changeling seeming (stored in MainClass), or null. */
export function seemingOf(c: CharacterData): SeemingKey | null {
  const k = mainClassKey(c.MainClass);
  return k && Object.hasOwn(SEEMINGS, k) ? (k as SeemingKey) : null;
}

/** The character's Changeling Court (stored in SubClass), or null for courtless. */
export function courtOf(c: CharacterData): CourtKey | null {
  const k = subClassKey(c.SubClass);
  return k && Object.hasOwn(COURTS, k) ? (k as CourtKey) : null;
}

/** Favored Regalia: the seeming's own, plus the one the player chose. */
export function favoredRegalia(c: CharacterData): RegaliaKey[] {
  const out: RegaliaKey[] = [];
  const seeming = seemingOf(c);
  if (seeming) out.push(SEEMING_INFO[seeming].regalia);
  const chosen = c.FavoredRegalia;
  if (chosen && Object.hasOwn(REGALIA, chosen) && !out.includes(chosen as RegaliaKey)) out.push(chosen as RegaliaKey);
  return out;
}

/** XP for one Contract: cheaper in a favored Regalia. */
export function contractXpFor(c: CharacterData, key: string): number {
  const contract = getContract(key);
  return contract ? contractXp(contract, favoredRegalia(c)) : 0;
}

/** Contracts not marked free. */
export function xpContracts(c: CharacterData): number {
  return c.Contracts.reduce((t, x) => t + (x.IsFree ? 0 : contractXpFor(c, x.Key)), 0);
}

/** Clarity boxes: Wits + Composure. */
export function clarityMax(c: CharacterData): number {
  return c.Attributes.WITS + c.Attributes.COMPOSURE;
}

export function xpSpent(c: CharacterData): number {
  return (
    xpAttributes(c) +
    xpSkills(c) +
    xpPowers(c) +
    xpGeneralAbilities(c) +
    xpMerits(c) +
    xpGifts(c) +
    xpRites(c) +
    xpEdges(c) +
    xpRituals(c) +
    xpAtavisms(c) +
    xpContracts(c)
  );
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

function edgeList(raw: unknown): CharacterEdge[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CharacterEdge[] = [];
  for (const x of raw) {
    const key = typeof x?.Key === 'string' ? x.Key : null;
    if (!key || seen.has(key) || !getEdge(key)) continue;
    seen.add(key);
    const perks: CharacterPerk[] = [];
    for (const p of Array.isArray(x.Perks) ? x.Perks : []) {
      const perk = typeof p?.Key === 'string' ? getPerk(key, p.Key) : undefined;
      if (!perk) continue;
      if (!perk.repeatable && perks.some((q) => q.Key === perk.key)) continue;
      perks.push({ Key: perk.key, IsFree: p.IsFree === true, Note: typeof p.Note === 'string' ? p.Note : null });
    }
    out.push({ Key: key, IsFree: x.IsFree === true, Perks: perks });
  }
  return out;
}

function chamberList(raw: unknown): CharacterChamber[] {
  if (!Array.isArray(raw)) return [];
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return raw.filter((x) => typeof x === 'object' && x !== null).map((x) => ({ Name: text(x.Name), Motif: text(x.Motif), Pathway: text(x.Pathway) }));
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
      if (hasConviction(c)) return 5;
      return Object.keys(c.PowerRatings).length === 0 ? 2 : 0;
    case 'GLAMOUR': return wyrdLevel(powerRating(c, 'WYRD'))?.glamour ?? 0;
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

/** The power ratings that open each game's Merits and Flaws. */
const MERIT_POWERS: Partial<Record<CharacterTypeId, readonly PowerKey[]>> = {
  [CharacterType.VAMPIRE]: ['BLOOD_POTENCY'],
  [CharacterType.WEREWOLF]: RENOWN,
  [CharacterType.HUNTER]: ['CONVICTION'],
  [CharacterType.BEAST]: ['LAIR'],
};

/**
 * Merits or Flaws the character can take, from the power ratings it has (a
 * character with Blood Potency and Conviction sees both lists). Hunter ones are
 * mortal Merits, so a character with no powers at all sees those.
 */
export function availableMerits(c: CharacterData, isFlaw: boolean): BaseMerit[] {
  const has = (p: PowerKey) => p in c.PowerRatings;
  const none = Object.keys(c.PowerRatings).length === 0;
  // Merits the character already has are left out: more dots are more purchases of the same one.
  const owned = new Set(c.Merits.map((m) => m.SelectedMerit));
  return ALL_MERITS.filter((m) => {
    if (m.isFlaw !== isFlaw || owned.has(m.id)) return false;
    if (none && m.characterType === CharacterType.HUNTER) return true;
    return (MERIT_POWERS[m.characterType as CharacterTypeId] ?? []).some(has);
  });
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
    Rituals: learnedList(raw.Rituals, (k) => getRitual(k) !== undefined),
    Edges: edgeList(raw.Edges),
    Chambers: chamberList(raw.Chambers),
    Atavisms: learnedList(raw.Atavisms, (k) => getAtavism(k) !== undefined),
    Contracts: learnedList(raw.Contracts, (k) => getContract(k) !== undefined),
    FavoredRegalia: typeof raw.FavoredRegalia === 'string' && Object.hasOwn(REGALIA, raw.FavoredRegalia) ? raw.FavoredRegalia : null,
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

/** The character's hunter creed (stored in MainClass), or null. */
export function creedOf(c: CharacterData): CreedKey | null {
  const k = mainClassKey(c.MainClass);
  return k && Object.hasOwn(CREEDS, k) ? (k as CreedKey) : null;
}

/** The character's hunter drive (stored in SubClass), or null. */
export function driveOf(c: CharacterData): DriveKey | null {
  const k = subClassKey(c.SubClass);
  return k && Object.hasOwn(DRIVES, k) ? (k as DriveKey) : null;
}

/** The character's werewolf auspice (stored in SubClass), or null. */
export function auspiceOf(c: CharacterData): AuspiceKey | null {
  const k = subClassKey(c.SubClass);
  return k && Object.hasOwn(AUSPICES, k) ? (k as AuspiceKey) : null;
}

export function serializeCharacter(c: CharacterData): string {
  return JSON.stringify(c);
}
