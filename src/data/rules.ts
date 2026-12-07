// Labels and rule tables, ported from the Unity project's Data/*.cs files.
import {
  type AttributeKey,
  type CharacterTypeId,
  CharacterType,
  type GeneralAbilityKey,
  type MainClassId,
  MainClass,
  type PowerKey,
  type ResourceKey,
  type SkillKey,
  type SoulKey,
  type SubClassId,
  SubClass,
  type MainClassKey,
  type SubClassKey,
  type CharacterTypeKey,
  type CharacterData,
} from './types';
import { FAMILIES, HUNGERS } from './beast';
import { COURTS, SEEMINGS } from './changeling';
import { CREEDS, DRIVES } from './hunter';
import { AUSPICES, RENOWN, TRIBES } from './werewolf';

export const CHARACTER_TYPE_LABELS: Record<CharacterTypeKey, string> = {
  HUMAN: 'Human',
  VAMPIRE: 'Vampire',
  WEREWOLF: 'Werewolf',
  HUNTER: 'Hunter',
  CHANGELING: 'Changeling',
  SIN_EATER: 'Sin Eater',
  MAGE: 'Mage',
  MUMMY: 'Mummy',
  DEMON: 'Demon',
  PROMETHEAN: 'Promethean',
  BEAST: 'Beast',
};

export const CHARACTER_GAME_LABELS: Record<CharacterTypeKey, string> = {
  HUMAN: 'Human: The Normal',
  VAMPIRE: 'Vampire: The Masquerade',
  WEREWOLF: 'Werewolf: The Apocalypse',
  HUNTER: 'Hunter: The Reckoning',
  CHANGELING: 'Changeling: The Lost',
  SIN_EATER: 'Geist: The Sin Eater',
  MAGE: 'Mage: The Awakening',
  MUMMY: 'Mummy: The Curse',
  DEMON: 'Demon: The Descent',
  PROMETHEAN: 'Promethean: The Created',
  BEAST: 'Beast: The Primordial',
};

export function characterTypeKey(id: CharacterTypeId): CharacterTypeKey {
  const key = (Object.keys(CharacterType) as CharacterTypeKey[]).find((k) => CharacterType[k] === id);
  return key ?? 'HUMAN';
}

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  STRENGTH: 'Strength',
  DEXTERITY: 'Dexterity',
  STAMINA: 'Stamina',
  CHARISMA: 'Charisma',
  MANIPULATION: 'Manipulation',
  COMPOSURE: 'Composure',
  INTELLIGENCE: 'Intelligence',
  WITS: 'Wits',
  RESOLVE: 'Resolve',
};

/** Attributes laid out as on the sheet: Physical / Social / Mental columns. */
export const ATTRIBUTE_COLUMNS: { title: string; keys: AttributeKey[] }[] = [
  { title: 'Physical', keys: ['STRENGTH', 'DEXTERITY', 'STAMINA'] },
  { title: 'Social', keys: ['CHARISMA', 'MANIPULATION', 'COMPOSURE'] },
  { title: 'Mental', keys: ['INTELLIGENCE', 'WITS', 'RESOLVE'] },
];

export const SKILL_LABELS: Record<SkillKey, string> = {
  ATHLETICS: 'Athletics',
  BRAWL: 'Brawl',
  CRAFT: 'Craft',
  DRIVE: 'Drive',
  FIREARMS: 'Firearms',
  LARCENY: 'Larceny',
  MELEE: 'Melee',
  STEALTH: 'Stealth',
  SURVIVAL: 'Survival',
  ANIMAL_KEN: 'Animal Ken',
  ETIQUETTE: 'Etiquette',
  INSIGHT: 'Insight',
  INTIMIDATION: 'Intimidation',
  LEADERSHIP: 'Leadership',
  PERFORMANCE: 'Performance',
  PERSUASION: 'Persuasion',
  STREETWISE: 'Streetwise',
  SUBTERFUGE: 'Subterfuge',
  ACADEMICS: 'Academics',
  AWARENESS: 'Awareness',
  FINANCE: 'Finance',
  INVESTIGATION: 'Investigation',
  MEDICINE: 'Medicine',
  OCCULT: 'Occult',
  POLITICS: 'Politics',
  SCIENCE: 'Science',
  TECHNOLOGY: 'Technology',
};

export const SKILL_COLUMNS: { title: string; keys: SkillKey[] }[] = [
  { title: 'Physical', keys: ['ATHLETICS', 'BRAWL', 'CRAFT', 'DRIVE', 'FIREARMS', 'LARCENY', 'MELEE', 'STEALTH', 'SURVIVAL'] },
  { title: 'Social', keys: ['ANIMAL_KEN', 'ETIQUETTE', 'INSIGHT', 'INTIMIDATION', 'LEADERSHIP', 'PERFORMANCE', 'PERSUASION', 'STREETWISE', 'SUBTERFUGE'] },
  { title: 'Mental', keys: ['ACADEMICS', 'AWARENESS', 'FINANCE', 'INVESTIGATION', 'MEDICINE', 'OCCULT', 'POLITICS', 'SCIENCE', 'TECHNOLOGY'] },
];

export const POWER_LABELS: Record<PowerKey, string> = {
  BLOOD_POTENCY: 'Blood Potency',
  GLORY: 'Glory',
  HONOR: 'Honor',
  WISDOM: 'Wisdom',
  CONVICTION: 'Conviction',
  WYRD: 'Wyrd',
  SYNERGY: 'Synergy',
  GNOSIS: 'Gnosis',
  AB: 'Ab (Heart)',
  BA: 'Ba (Spirit)',
  KA: 'Ka (Essence)',
  REN: 'Ren (Name)',
  SHEUT: 'Sheut (Shadow)',
  PRIMUM: 'Primum',
  AZOTH: 'Azoth',
  LAIR: 'Lair',
};

export const RESOURCE_LABELS: Record<ResourceKey, string> = {
  BLOOD: 'Blood',
  RAGE: 'Rage',
  DESPERATION: 'Desperation',
  GLAMOUR: 'Glamour',
  PLASM: 'Plasm',
  MANA: 'Mana',
  SEKHEM: 'Sekhem',
  AETHER: 'Aether',
  PYROS: 'Pyros',
  SATIETY: 'Satiety',
};

export const SOUL_LABELS: Record<SoulKey, string> = {
  HUMANITY: 'Humanity',
  HARANO: 'Harano',
  HAUGLOSK: 'Hauglosk',
  CLARITY: 'Clarity',
  WISDOM: 'Wisdom',
  MEMORY: 'Memory',
  COVER: 'Cover',
  PILGRIMAGE: 'Pilgrimage',
};

export const GENERAL_ABILITY_LABELS: Record<GeneralAbilityKey, string> = {
  ANIMALISM: 'Animalism',
  AUSPEX: 'Auspex',
  BLOOD_SORCERY: 'Blood Sorcery',
  CELERITY: 'Celerity',
  DOMINATE: 'Dominate',
  FORTITUDE: 'Fortitude',
  NECROMANCY: 'Necromancy',
  OBFUSCATE: 'Obfuscate',
  POTENCE: 'Potence',
  PRESENCE: 'Presence',
  PROTEAN: 'Protean',
  SHADOW: 'Oblivion',
};

/** Discipline layout from the Unity sheet (physical, sorcerous, mental, social/bestial). */
export const DISCIPLINE_ORDER: GeneralAbilityKey[] = [
  'CELERITY', 'FORTITUDE', 'POTENCE',
  'BLOOD_SORCERY', 'NECROMANCY', 'SHADOW',
  'AUSPEX', 'OBFUSCATE', 'DOMINATE',
  'PRESENCE', 'ANIMALISM', 'PROTEAN',
];

export const MAIN_CLASS_LABELS: Record<MainClassKey, string> = {
  BANU_HAQIM: 'Banu Haqim',
  BRUJAH: 'Brujah',
  CAITIFF: 'Caitiff',
  GANGREL: 'Gangrel',
  HECATA: 'Hecata',
  LASOMBRA: 'Lasombra',
  MALKAVIAN: 'Malkavian',
  MINISTRY: 'Ministry',
  NOSFERATU: 'Nosferatu',
  RAVNOS: 'Ravnos',
  SALUBRI: 'Salubri',
  TOREADOR: 'Toreador',
  TREMERE: 'Tremere',
  TZIMISCE: 'Tzimisce',
  VENTRUE: 'Ventrue',
  ...TRIBES,
  ...CREEDS,
  ...FAMILIES,
  ...SEEMINGS,
};

export const SUB_CLASS_LABELS: Record<SubClassKey, string> = {
  ALLEYCAT: 'Alleycat',
  BAGGER: 'Bagger',
  BLOOD_LEECH: 'Blood Leech',
  CLEAVER: 'Cleaver',
  CONSENSUALIST: 'Consensualist',
  EXTORTIONIST: 'Extortionist',
  FARMER: 'Farmer',
  GRAVEROBBER: 'Graverobber',
  GRIM_REAPER: 'Grim Reaper',
  MONTERO: 'Montero',
  OSIRIS: 'Osiris',
  PURSUER: 'Pursuer',
  ROADSIDE_KILLER: 'Roadside Killer',
  SANDMAN: 'Sandman',
  SCENE_QUEEN: 'Scene Queen',
  SIREN: 'Siren',
  TITHE_COLLECTOR: 'Tithe Collector',
  TRAPDOOR: 'Trapdoor',
  ...AUSPICES,
  ...DRIVES,
  ...HUNGERS,
  ...COURTS,
};

const CLANS = (Object.keys(MainClass) as MainClassKey[]).filter((k) => MainClass[k] < 200);
const PREDATORS = (Object.keys(SubClass) as SubClassKey[]).filter((k) => SubClass[k] < 200);
const hasBlood = (c: CharacterData) => 'BLOOD_POTENCY' in c.PowerRatings;
const hasRenownRatings = (c: CharacterData) => RENOWN.some((r) => r in c.PowerRatings);
const hasConvictionRating = (c: CharacterData) => 'CONVICTION' in c.PowerRatings;
const hasLairRating = (c: CharacterData) => 'LAIR' in c.PowerRatings;
const hasWyrdRating = (c: CharacterData) => 'WYRD' in c.PowerRatings;

export interface ClassField<Id> {
  /** "Clan", "Tribe", "Creed", or several joined for a character with several powers. */
  label: string;
  options: { id: Id; label: string }[];
}

/** Clan, tribe and/or creed choices, from the powers the character has. */
export function mainClassField(c: CharacterData): ClassField<MainClassId> {
  const keys: MainClassKey[] = [];
  const labels: string[] = [];
  if (hasBlood(c)) { keys.push(...CLANS); labels.push('Clan'); }
  if (hasRenownRatings(c)) { keys.push(...(Object.keys(TRIBES) as MainClassKey[])); labels.push('Tribe'); }
  if (hasConvictionRating(c)) { keys.push(...(Object.keys(CREEDS) as MainClassKey[])); labels.push('Creed'); }
  if (hasLairRating(c)) { keys.push(...(Object.keys(FAMILIES) as MainClassKey[])); labels.push('Family'); }
  if (hasWyrdRating(c)) { keys.push(...(Object.keys(SEEMINGS) as MainClassKey[])); labels.push('Seeming'); }
  return { label: labels.join(' / '), options: keys.map((k) => ({ id: MainClass[k], label: MAIN_CLASS_LABELS[k] })) };
}

/** Predator type, auspice and/or drive choices, from the powers the character has. */
export function subClassField(c: CharacterData): ClassField<SubClassId> {
  const keys: SubClassKey[] = [];
  const labels: string[] = [];
  if (hasBlood(c)) { keys.push(...PREDATORS); labels.push('Predator Type'); }
  if (hasRenownRatings(c)) { keys.push(...(Object.keys(AUSPICES) as SubClassKey[])); labels.push('Auspice'); }
  if (hasConvictionRating(c)) { keys.push(...(Object.keys(DRIVES) as SubClassKey[])); labels.push('Drive'); }
  if (hasLairRating(c)) { keys.push(...(Object.keys(HUNGERS) as SubClassKey[])); labels.push('Hunger'); }
  if (hasWyrdRating(c)) { keys.push(...(Object.keys(COURTS) as SubClassKey[])); labels.push('Court'); }
  return { label: labels.join(' / '), options: keys.map((k) => ({ id: SubClass[k], label: SUB_CLASS_LABELS[k] })) };
}

/** The MainClass / SubClass key for an id, e.g. 211 → "SILVER_FANGS". */
export function mainClassKey(id: MainClassId | null): MainClassKey | null {
  return id == null ? null : ((Object.keys(MainClass) as MainClassKey[]).find((k) => MainClass[k] === id) ?? null);
}

export function subClassKey(id: SubClassId | null): SubClassKey | null {
  return id == null ? null : ((Object.keys(SubClass) as SubClassKey[]).find((k) => SubClass[k] === id) ?? null);
}

export function mainClassLabel(id: MainClassId | null): string {
  if (id == null) return '';
  const key = (Object.keys(MainClass) as MainClassKey[]).find((k) => MainClass[k] === id);
  return key ? MAIN_CLASS_LABELS[key] : '';
}

export function defaultPowers(type: CharacterTypeId): PowerKey[] {
  switch (type) {
    case CharacterType.VAMPIRE: return ['BLOOD_POTENCY'];
    case CharacterType.WEREWOLF: return ['GLORY', 'HONOR', 'WISDOM'];
    case CharacterType.HUNTER: return ['CONVICTION'];
    case CharacterType.CHANGELING: return ['WYRD'];
    case CharacterType.SIN_EATER: return ['SYNERGY'];
    case CharacterType.MAGE: return ['GNOSIS'];
    case CharacterType.MUMMY: return ['AB', 'BA', 'KA', 'REN', 'SHEUT'];
    case CharacterType.DEMON: return ['PRIMUM'];
    case CharacterType.PROMETHEAN: return ['AZOTH'];
    case CharacterType.BEAST: return ['LAIR'];
    default: return [];
  }
}

export function experiencePerLevel(power: PowerKey): number {
  switch (power) {
    case 'AB': case 'BA': case 'KA': case 'REN': case 'SHEUT':
      return 5;
    default:
      return 10;
  }
}

export function defaultResource(power: PowerKey): ResourceKey {
  switch (power) {
    case 'BLOOD_POTENCY': return 'BLOOD';
    case 'GLORY': case 'HONOR': case 'WISDOM': return 'RAGE';
    case 'WYRD': return 'GLAMOUR';
    case 'SYNERGY': return 'PLASM';
    case 'GNOSIS': return 'MANA';
    case 'AB': case 'BA': case 'KA': case 'REN': case 'SHEUT': return 'SEKHEM';
    case 'PRIMUM': return 'AETHER';
    case 'AZOTH': return 'PYROS';
    case 'LAIR': return 'SATIETY';
    case 'CONVICTION':
    default:
      return 'DESPERATION';
  }
}

export function associatedSouls(power: PowerKey): SoulKey[] {
  switch (power) {
    case 'BLOOD_POTENCY': return ['HUMANITY'];
    case 'GLORY': case 'HONOR': case 'WISDOM': return ['HARANO', 'HAUGLOSK'];
    case 'WYRD': return ['CLARITY'];
    case 'GNOSIS': return ['WISDOM'];
    case 'AB': case 'BA': case 'KA': case 'REN': case 'SHEUT': return ['MEMORY'];
    case 'PRIMUM': return ['COVER'];
    case 'AZOTH': return ['PILGRIMAGE'];
    default: return [];
  }
}

export function soulMax(soul: SoulKey): number {
  return soul === 'HARANO' || soul === 'HAUGLOSK' ? 5 : 10;
}

export function soulStart(soul: SoulKey): number {
  switch (soul) {
    case 'HUMANITY': return 7;
    case 'HARANO': case 'HAUGLOSK': return 0;
    default: return 1;
  }
}

export function disciplinesFor(power: PowerKey): GeneralAbilityKey[] {
  if (power !== 'BLOOD_POTENCY') return [];
  return ['ANIMALISM', 'AUSPEX', 'BLOOD_SORCERY', 'CELERITY', 'DOMINATE', 'FORTITUDE',
    'NECROMANCY', 'OBFUSCATE', 'POTENCE', 'PRESENCE', 'PROTEAN', 'SHADOW'];
}

const CLAN_DISCIPLINES: Partial<Record<MainClassKey, GeneralAbilityKey[]>> = {
  BANU_HAQIM: ['BLOOD_SORCERY', 'CELERITY', 'OBFUSCATE'],
  BRUJAH: ['CELERITY', 'POTENCE', 'PRESENCE'],
  GANGREL: ['ANIMALISM', 'FORTITUDE', 'PROTEAN'],
  HECATA: ['AUSPEX', 'FORTITUDE', 'NECROMANCY'],
  LASOMBRA: ['DOMINATE', 'POTENCE', 'SHADOW'],
  MALKAVIAN: ['AUSPEX', 'DOMINATE', 'OBFUSCATE'],
  MINISTRY: ['OBFUSCATE', 'PRESENCE', 'PROTEAN'],
  NOSFERATU: ['ANIMALISM', 'OBFUSCATE', 'POTENCE'],
  RAVNOS: ['ANIMALISM', 'OBFUSCATE', 'PRESENCE'],
  SALUBRI: ['AUSPEX', 'DOMINATE', 'FORTITUDE'],
  TOREADOR: ['AUSPEX', 'CELERITY', 'PRESENCE'],
  TREMERE: ['AUSPEX', 'BLOOD_SORCERY', 'DOMINATE'],
  TZIMISCE: ['ANIMALISM', 'DOMINATE', 'PROTEAN'],
  VENTRUE: ['DOMINATE', 'FORTITUDE', 'PRESENCE'],
};

export function isClanDiscipline(ability: GeneralAbilityKey, mainClass: MainClassId | null): boolean {
  if (mainClass == null) return false;
  const key = (Object.keys(MainClass) as MainClassKey[]).find((k) => MainClass[k] === mainClass);
  return !!key && (CLAN_DISCIPLINES[key] ?? []).includes(ability);
}

/** XP per dot (times the dot's level) for a discipline. No clan selected costs 7. */
export function abilityCostPerDot(ability: GeneralAbilityKey, mainClass: MainClassId | null): number {
  if (mainClass == null) return 7;
  if (mainClass === MainClass.CAITIFF) return 6;
  const key = (Object.keys(MainClass) as MainClassKey[]).find((k) => MainClass[k] === mainClass);
  if (!key || !CLAN_DISCIPLINES[key]) return 6;
  return isClanDiscipline(ability, mainClass) ? 5 : 7;
}

export function surgeBonus(bloodPotency: number): number {
  return Math.floor(1.5 + bloodPotency / 2);
}

export function powerBonus(bloodPotency: number): number {
  return Math.floor(bloodPotency / 2);
}
