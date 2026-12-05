// Dice-pool builder, ported from RollWindow.cs. Produces a chat roll command
// such as "/r 5dv + 2dg" for the dice bot the table uses.
import { generalAbility, maxResource, powerRating, resourceCount } from './character';
import { powerBonus, surgeBonus } from './rules';
import {
  type AttributeKey,
  type BaseSpecificAbility,
  type CharacterData,
  CharacterType,
  type GeneralAbilityKey,
  type SkillKey,
} from './types';

export type RollType = 'attribute' | 'skill' | 'discipline' | 'ability';

export interface RollOptions {
  type: RollType;
  /** First pick: always an attribute (not used for 'ability'). */
  attribute?: AttributeKey;
  /** Second pick: attribute, skill or discipline depending on type. */
  second?: AttributeKey | SkillKey | GeneralAbilityKey;
  ability?: BaseSpecificAbility;
  specialization?: boolean;
  bloodSurge?: boolean;
  powerBonus?: boolean;
  desperation?: boolean;
  glabro?: boolean;
  crinos?: boolean;
  otherModifier?: number;
}

/** Which optional modifier rows the roll dialog should show for this character. */
export function availableModifiers(c: CharacterData, type: RollType) {
  const t = c.CharacterType;
  return {
    specialization: type === 'skill',
    bloodSurge: t === CharacterType.VAMPIRE,
    powerBonus: t === CharacterType.VAMPIRE && (type === 'discipline' || type === 'ability'),
    desperation: t === CharacterType.HUNTER || t === CharacterType.HUMAN,
    glabro: t === CharacterType.WEREWOLF,
    crinos: t === CharacterType.WEREWOLF,
  };
}

export function totalDice(c: CharacterData, o: RollOptions): number {
  let total = 0;
  if (o.type !== 'ability' && o.attribute) total += c.Attributes[o.attribute] ?? 0;

  if (o.type === 'attribute' && o.second) total += c.Attributes[o.second as AttributeKey] ?? 0;
  else if (o.type === 'skill' && o.second) total += c.Skills[o.second as SkillKey] ?? 0;
  else if (o.type === 'discipline' && o.second) total += generalAbility(c, o.second as GeneralAbilityKey);
  else if (o.type === 'ability' && o.ability) {
    const a = o.ability;
    for (const p of a.rolledPowers) total += powerRating(c, p);
    for (const g of a.rolledGeneral) total += generalAbility(c, g);
    for (const at of a.rolledAttributes) total += c.Attributes[at] ?? 0;
    for (const s of a.rolledSkills) total += c.Skills[s] ?? 0;
  }

  const bp = powerRating(c, 'BLOOD_POTENCY');
  if (o.specialization) total += 1;
  if (o.bloodSurge) total += surgeBonus(bp);
  if (o.powerBonus) total += powerBonus(bp);
  if (o.glabro) total += 2;
  if (o.crinos) total += 4;
  total += o.otherModifier ?? 0;
  return total;
}

/**
 * Hunger (0-5) for a character with a blood pool: every fifth of the pool that
 * is missing is one hunger die. 0 for characters without blood.
 */
export function hungerOf(c: CharacterData): number {
  const maxBlood = maxResource(c, 'BLOOD');
  const perDie = Math.floor(maxBlood / 5);
  if (perDie <= 0) return 0;
  const missing = maxBlood - resourceCount(c, 'BLOOD');
  return Math.max(0, Math.min(5, Math.floor(missing / perDie)));
}

/** The pool for a V5 roll in a game room: total dice and how many are hunger dice. */
export function rollSplit(c: CharacterData, o: RollOptions): { pool: number; hunger: number } {
  const pool = Math.max(1, totalDice(c, o));
  return { pool, hunger: Math.min(hungerOf(c), pool) };
}

/** The roll command to paste into chat. */
export function rollCommand(c: CharacterData, o: RollOptions): string {
  const dice = totalDice(c, o);
  switch (c.CharacterType) {
    case CharacterType.VAMPIRE: {
      const hunger = Math.max(0, Math.min(hungerOf(c), dice));
      const vampire = dice - hunger;
      return `/r ${vampire}dv${hunger > 0 ? ` + ${hunger}dg` : ''}`;
    }
    case CharacterType.WEREWOLF: {
      const rage = 5 - resourceCount(c, 'RAGE');
      return `/r ${dice}dw${rage > 0 ? ` + ${rage}dr` : ''}`;
    }
    default: {
      const desp = o.desperation ? ` + ${resourceCount(c, 'DESPERATION')}dd` : '';
      return `/r ${dice}dh${desp}`;
    }
  }
}
