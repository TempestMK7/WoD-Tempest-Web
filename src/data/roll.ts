// Dice-pool builder, ported from RollWindow.cs. Produces a chat roll command
// such as "/r 5dv + 2dg", which the game rooms understand too.
import { generalAbility, maxResource, powerRating, resourceCount } from './character';
import { powerBonus, surgeBonus } from './rules';
import { type DiceSystem, MAX_SPECIAL, rollFormula } from '../../shared/dice';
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
  /** A Beast picks which game's dice to roll; ignored for anyone else. */
  beastDice?: DiceSystem;
}

/** Which optional modifier rows the roll dialog should show for this character. */
export function availableModifiers(c: CharacterData, type: RollType) {
  const t = c.CharacterType;
  return {
    specialization: type === 'skill',
    bloodSurge: t === CharacterType.VAMPIRE,
    powerBonus: t === CharacterType.VAMPIRE && (type === 'discipline' || type === 'ability'),
    desperation: t === CharacterType.HUNTER || t === CharacterType.HUMAN,
    beastDice: t === CharacterType.BEAST,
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

/**
 * Extra Hunger or Rage dice from missing Satiety (house rule): one per 2 points
 * below the Satiety maximum. 0 for characters without a Lair.
 */
export function satietyDice(c: CharacterData): number {
  const max = maxResource(c, 'SATIETY');
  if (max <= 0) return 0;
  return Math.floor(Math.max(0, max - resourceCount(c, 'SATIETY')) / 2);
}

/** Which game's dice this roll uses: the character's own, or a Beast's pick (vampire by default). */
export function diceSystemFor(c: CharacterData, o: RollOptions): DiceSystem {
  switch (c.CharacterType) {
    case CharacterType.VAMPIRE: return 'v5';
    case CharacterType.WEREWOLF: return 'w5';
    case CharacterType.BEAST: return o.beastDice ?? 'v5';
    default: return 'h5';
  }
}

/**
 * The dice for this roll, by the character's game: regular dice plus Hunger,
 * Rage or Desperation dice. Missing Satiety turns more dice into Hunger or
 * Rage dice; hunter dice ignore Satiety.
 */
export function rollTerms(c: CharacterData, o: RollOptions): { system: DiceSystem; regular: number; special: number } {
  const dice = Math.max(0, totalDice(c, o));
  const system = diceSystemFor(c, o);
  switch (system) {
    case 'v5': {
      const hunger = Math.max(0, Math.min(MAX_SPECIAL, hungerOf(c) + satietyDice(c), dice));
      return { system, regular: dice - hunger, special: hunger };
    }
    case 'w5': {
      // W5: Rage dice replace regular dice, one per point of current Rage.
      const rage = Math.max(0, Math.min(MAX_SPECIAL, resourceCount(c, 'RAGE') + satietyDice(c), dice));
      return { system, regular: dice - rage, special: rage };
    }
    default:
      return { system, regular: dice, special: o.desperation ? Math.max(0, Math.min(MAX_SPECIAL, resourceCount(c, 'DESPERATION'))) : 0 };
  }
}

/** The roll command for chat, e.g. "/r 5dv + 2dg". Typing it in a game room rolls the same dice. */
export function rollCommand(c: CharacterData, o: RollOptions): string {
  return `/r ${rollFormula(rollTerms(c, o))}`;
}
