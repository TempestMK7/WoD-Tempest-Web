// Dice pools written as text ("Charisma + Honor vs Composure + Resolve"), as the
// Gifts and Rites give them, turned into something the roll window can use.
import { highestRenown } from './character';
import { ATTRIBUTE_LABELS, GENERAL_ABILITY_LABELS, POWER_LABELS, SKILL_LABELS } from './rules';
import type { AttributeKey, BaseSpecificAbility, CharacterData, GeneralAbilityKey, PowerKey, SkillKey } from './types';

export interface ParsedPool {
  text: string;
  attributes: AttributeKey[];
  skills: SkillKey[];
  powers: PowerKey[];
  /** Disciplines and other general abilities ("Blood Sorcery", "Oblivion"). */
  general: GeneralAbilityKey[];
  /** "Renown": the character's highest Renown. */
  anyRenown: boolean;
  /** What resists it ("Composure + Resolve", "Power"), or "". */
  opposed: string;
}

const lookup = <K extends string>(labels: Record<K, string>) =>
  new Map(Object.entries(labels).map(([k, v]) => [(v as string).toLowerCase(), k as K]));
const ATTRIBUTES = lookup(ATTRIBUTE_LABELS);
const SKILLS = lookup(SKILL_LABELS);
const POWERS = lookup(POWER_LABELS);
const GENERAL = lookup(GENERAL_ABILITY_LABELS);

/** One pool, or null if a part of it is not a trait the sheet knows. */
export function parsePool(text: string): ParsedPool | null {
  const [mine, ...rest] = text.split(/\s+vs\.?\s+/i);
  const pool: ParsedPool = { text: text.trim(), attributes: [], skills: [], powers: [], general: [], anyRenown: false, opposed: rest.join(' vs ').trim() };
  for (const raw of mine.split('+')) {
    const part = raw.trim().toLowerCase();
    if (!part) return null;
    const a = ATTRIBUTES.get(part);
    const s = SKILLS.get(part);
    const p = POWERS.get(part);
    const g = GENERAL.get(part);
    if (a) pool.attributes.push(a);
    else if (s) pool.skills.push(s);
    else if (p) pool.powers.push(p);
    else if (g) pool.general.push(g);
    else if (part === 'renown') pool.anyRenown = true;
    else return null;
  }
  return pool;
}

/** Every pool in "A + B | C + D". Unknown pools are left out. */
export function parsePools(text: string): ParsedPool[] {
  return text
    .split('|')
    .map((t) => t.trim())
    .filter(Boolean)
    .map(parsePool)
    .filter((p): p is ParsedPool => p !== null);
}

/** A rollable ability for the roll window, built from a pool. */
export function poolAbility(c: CharacterData, name: string, header: string, pool: ParsedPool): BaseSpecificAbility {
  return {
    id: 0,
    key: name,
    requiredPowers: {},
    requiredGeneral: {},
    header,
    min: 0,
    max: 0,
    name,
    description: '',
    requiresPurchase: true,
    activatable: true,
    healthCost: 0,
    willCost: 0,
    resourceCosts: {},
    rollable: true,
    rolledPowers: pool.anyRenown ? [...pool.powers, highestRenown(c)] : pool.powers,
    rolledGeneral: pool.general,
    rolledAttributes: pool.attributes,
    rolledSkills: pool.skills,
    difficulty: 0,
    opposed: pool.opposed,
  };
}
