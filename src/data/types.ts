// Identifiers mirror the C# enums in the Unity project so that save files are
// interchangeable: enum-valued fields are stored as numbers, and dictionary keys
// are stored as enum names (that is how Newtonsoft.Json writes them).

export const CharacterType = {
  HUMAN: 0,
  VAMPIRE: 1,
  WEREWOLF: 2,
  HUNTER: 3,
  CHANGELING: 4,
  SIN_EATER: 5,
  MAGE: 6,
  MUMMY: 7,
  DEMON: 8,
  PROMETHEAN: 9,
  BEAST: 10,
} as const;
export type CharacterTypeKey = keyof typeof CharacterType;
export type CharacterTypeId = (typeof CharacterType)[CharacterTypeKey];

export const Attribute = {
  STRENGTH: 1,
  DEXTERITY: 2,
  STAMINA: 3,
  CHARISMA: 4,
  MANIPULATION: 5,
  COMPOSURE: 6,
  INTELLIGENCE: 7,
  WITS: 8,
  RESOLVE: 9,
} as const;
export type AttributeKey = keyof typeof Attribute;

export const Skill = {
  ATHLETICS: 1,
  BRAWL: 2,
  CRAFT: 3,
  DRIVE: 4,
  FIREARMS: 5,
  LARCENY: 6,
  MELEE: 7,
  STEALTH: 8,
  SURVIVAL: 9,
  ANIMAL_KEN: 10,
  ETIQUETTE: 11,
  INSIGHT: 12,
  INTIMIDATION: 13,
  LEADERSHIP: 14,
  PERFORMANCE: 15,
  PERSUASION: 16,
  STREETWISE: 17,
  SUBTERFUGE: 18,
  ACADEMICS: 19,
  AWARENESS: 20,
  FINANCE: 21,
  INVESTIGATION: 22,
  MEDICINE: 23,
  OCCULT: 24,
  POLITICS: 25,
  SCIENCE: 26,
  TECHNOLOGY: 27,
} as const;
export type SkillKey = keyof typeof Skill;
export type SkillId = (typeof Skill)[SkillKey];

export const Power = {
  BLOOD_POTENCY: 101,
  GLORY: 201,
  HONOR: 202,
  WISDOM: 203,
  CONVICTION: 301,
  WYRD: 401,
  SYNERGY: 501,
  GNOSIS: 601,
  AB: 701,
  BA: 702,
  KA: 703,
  REN: 704,
  SHEUT: 705,
  PRIMUM: 801,
  AZOTH: 901,
  LAIR: 1001,
} as const;
export type PowerKey = keyof typeof Power;

export const Resource = {
  BLOOD: 1,
  RAGE: 2,
  DESPERATION: 3,
  GLAMOUR: 4,
  PLASM: 5,
  MANA: 6,
  SEKHEM: 7,
  AETHER: 8,
  PYROS: 9,
  SATIETY: 10,
} as const;
export type ResourceKey = keyof typeof Resource;

export const Soul = {
  HUMANITY: 101,
  HARANO: 201,
  HAUGLOSK: 202,
  CLARITY: 401,
  WISDOM: 601,
  MEMORY: 701,
  COVER: 801,
  PILGRIMAGE: 901,
} as const;
export type SoulKey = keyof typeof Soul;

export const GeneralAbility = {
  ANIMALISM: 101,
  AUSPEX: 102,
  BLOOD_SORCERY: 103,
  CELERITY: 104,
  DOMINATE: 105,
  FORTITUDE: 106,
  NECROMANCY: 107,
  OBFUSCATE: 108,
  POTENCE: 109,
  PRESENCE: 110,
  PROTEAN: 111,
  SHADOW: 112,
} as const;
export type GeneralAbilityKey = keyof typeof GeneralAbility;

export const MainClass = {
  BANU_HAQIM: 101,
  BRUJAH: 102,
  CAITIFF: 103,
  GANGREL: 104,
  HECATA: 105,
  LASOMBRA: 106,
  MALKAVIAN: 107,
  MINISTRY: 108,
  NOSFERATU: 109,
  RAVNOS: 110,
  SALUBRI: 111,
  TOREADOR: 112,
  TREMERE: 113,
  TZIMISCE: 114,
  VENTRUE: 115,
  // Werewolf tribes (keys match TRIBES in werewolf.ts).
  BLACK_FURIES: 201,
  BONE_GNAWERS: 202,
  CHILDREN_OF_GAIA: 203,
  GALESTALKERS: 204,
  GHOST_COUNCIL: 205,
  GLASS_WALKERS: 206,
  HART_WARDENS: 207,
  RED_TALONS: 208,
  SHADOW_LORDS: 209,
  SILENT_STRIDERS: 210,
  SILVER_FANGS: 211,
  // Hunter creeds (keys match CREEDS in hunter.ts).
  ENTREPRENEURIAL: 301,
  FAITHFUL: 302,
  INQUISITIVE: 303,
  MARTIAL: 304,
  UNDERGROUND: 305,
  // Beast Families (keys match FAMILIES in beast.ts).
  ANAKIM: 1001,
  ESHMAKI: 1002,
  MAKARA: 1003,
  NAMTARU: 1004,
  UGALLU: 1005,
  // Changeling seemings (keys match SEEMINGS in changeling.ts).
  BEAST: 1101,
  DARKLING: 1102,
  ELEMENTAL: 1103,
  FAIREST: 1104,
  OGRE: 1105,
  WIZENED: 1106,
} as const;
export type MainClassKey = keyof typeof MainClass;
export type MainClassId = (typeof MainClass)[MainClassKey];

export const SubClass = {
  ALLEYCAT: 101,
  BAGGER: 102,
  BLOOD_LEECH: 103,
  CLEAVER: 104,
  CONSENSUALIST: 105,
  EXTORTIONIST: 106,
  FARMER: 107,
  GRAVEROBBER: 108,
  GRIM_REAPER: 109,
  MONTERO: 110,
  OSIRIS: 111,
  PURSUER: 112,
  ROADSIDE_KILLER: 113,
  SANDMAN: 114,
  SCENE_QUEEN: 115,
  SIREN: 116,
  TITHE_COLLECTOR: 117,
  TRAPDOOR: 118,
  // Werewolf auspices (keys match AUSPICES in werewolf.ts).
  RAGABASH: 201,
  THEURGE: 202,
  PHILODOX: 203,
  GALLIARD: 204,
  AHROUN: 205,
  // Hunter drives (keys match DRIVES in hunter.ts).
  CURIOSITY: 301,
  VENGEANCE: 302,
  OATH: 303,
  GREED: 304,
  PRIDE: 305,
  ENVY: 306,
  ATONEMENT: 307,
  // Beast Hungers (keys match HUNGERS in beast.ts).
  TYRANT: 1001,
  COLLECTOR: 1002,
  NEMESIS: 1003,
  PREDATOR: 1004,
  RAVAGER: 1005,
  // Changeling Courts (keys match COURTS in changeling.ts).
  SPRING: 1101,
  SUMMER: 1102,
  AUTUMN: 1103,
  WINTER: 1104,
} as const;
export type SubClassKey = keyof typeof SubClass;
export type SubClassId = (typeof SubClass)[SubClassKey];

export interface BaseMerit {
  id: number;
  key: string;
  characterType: number;
  header: string;
  isFlaw: boolean;
  min: number;
  max: number;
  name: string;
  description: string;
}

export interface BaseSpecificAbility {
  id: number;
  key: string;
  requiredPowers: Partial<Record<PowerKey, number>>;
  requiredGeneral: Partial<Record<GeneralAbilityKey, number>>;
  header: string;
  min: number;
  max: number;
  name: string;
  description: string;
  requiresPurchase: boolean;
  activatable: boolean;
  healthCost: number;
  willCost: number;
  resourceCosts: Partial<Record<ResourceKey, number>>;
  rollable: boolean;
  rolledPowers: PowerKey[];
  rolledGeneral: GeneralAbilityKey[];
  rolledAttributes: AttributeKey[];
  rolledSkills: SkillKey[];
  difficulty: number;
  opposed: string;
}

// Field names match the Unity CharacterData class exactly (PascalCase) so a
// file saved by either version opens in the other.
export interface CharacterSpec {
  AssociatedSkill: SkillId;
  Name: string | null;
  IsFree: boolean;
}

export interface CharacterMerit {
  SelectedMerit: number;
  MeritValue: number;
  NoteContents: string | null;
  IsFree: boolean;
}

/** A learned Gift or Rite (keys from src/data/werewolf.ts). */
export interface CharacterLearned {
  Key: string;
  IsFree: boolean;
}

/** A Hunter Edge and its Perks (keys from src/data/hunter.ts). */
export interface CharacterEdge {
  Key: string;
  IsFree: boolean;
  Perks: CharacterPerk[];
}

/** A Perk; repeatable ones (a creature type, a skill) say which in Note. */
export interface CharacterPerk {
  Key: string;
  IsFree: boolean;
  Note: string | null;
}

/** A Chamber of a Beast's Lair; the first one is the Heart. */
export interface CharacterChamber {
  Name: string;
  Motif: string;
  Pathway: string;
}

export interface CharacterNote {
  Contents: string | null;
}

export interface CharacterData {
  CharacterType: CharacterTypeId;
  Name: string;
  /** Clan (vampires), tribe (werewolves), creed (hunters) or Family (Beasts). */
  MainClass: MainClassId | null;
  /** Predator type (vampires), auspice (werewolves), drive (hunters) or Hunger (Beasts). */
  SubClass: SubClassId | null;

  MaxHealth: number;
  SuperficialHealthDamage: number;
  AggravatedHealthDamage: number;

  MaxWill: number;
  SuperficialWillDamage: number;
  AggravatedWillDamage: number;

  MaxExperience: number;

  PowerRatings: Partial<Record<PowerKey, number>>;
  Resources: Partial<Record<ResourceKey, number>>;
  Souls: Partial<Record<SoulKey, number>>;

  Attributes: Record<AttributeKey, number>;
  Skills: Record<SkillKey, number>;
  Specializations: CharacterSpec[];
  GeneralAbilities: Partial<Record<GeneralAbilityKey, number>>;
  SpecificAbilities: number[];
  Merits: CharacterMerit[];
  Notes: CharacterNote[];

  Generation: number;

  /** Learned werewolf Gifts and Rites. Tribe and auspice live in MainClass / SubClass. */
  Gifts: CharacterLearned[];
  Rites: CharacterLearned[];
  /** Bought Blood Sorcery Rituals and Oblivion / Necromancy Ceremonies (keys from rituals.ts). */
  Rituals: CharacterLearned[];
  Edges: CharacterEdge[];
  /** Chambers of the Lair (Beast), capped by the Lair rating. */
  Chambers: CharacterChamber[];
  /** Atavisms (keys from beast.ts). Family and Hunger live in MainClass / SubClass. */
  Atavisms: CharacterLearned[];
  /** Contracts (keys from changeling.ts). Seeming and Court live in MainClass / SubClass. */
  Contracts: CharacterLearned[];
  /** The Regalia the changeling chose to favor beside the seeming's own, or null. */
  FavoredRegalia: string | null;
}

export function keysOf<T extends Record<string, number>>(obj: T): (keyof T & string)[] {
  return Object.keys(obj) as (keyof T & string)[];
}
