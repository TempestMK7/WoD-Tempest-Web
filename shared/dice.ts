// Dice for the game rooms, shared by the server (which does the real rolling)
// and the browser (local mode and display).
//
// Three d10 systems, from the 5th editions of Vampire, Werewolf and Hunter:
// - A roll has regular dice plus up to five special dice (Hunger, Rage or
//   Desperation). 6-10 is a success on any of them.
// - Every pair of 10s is a critical: the pair counts 4 successes instead of 2.
// - With a difficulty the roll wins if successes >= difficulty (margin = the rest).
// - Total failure: no successes at all.
// - Willpower: reroll up to three regular (not special) dice, once per roll.
// Special dice per system:
// - Vampire, Hunger: a critical with a Hunger 10 is messy; a failed roll with a
//   Hunger 1 is a bestial failure.
// - Werewolf, Rage: two or more Rage dice showing 1 or 2 is a brutal outcome.
// - Hunter, Desperation: a Desperation 1 means overreach or despair.
// Plus plain dice ("3d6 + 2"), which are only added up, and the Rouse check
// (one die, 6+ passes; a failure raises Hunger).

export const MAX_POOL = 30;
export const MAX_SPECIAL = 5;
/** Kept for older callers: the most Hunger dice in a roll. */
export const MAX_HUNGER = MAX_SPECIAL;
export const MAX_DIFFICULTY = 15;
export const WILLPOWER_REROLL_DICE = 3;
export const MAX_PLAIN_DICE = 50;
export const MAX_SIDES = 1000;
export const MAX_MODIFIER = 1000;

export type DiceSystem = 'v5' | 'w5' | 'h5';

export const DICE_SYSTEMS: Record<DiceSystem, { regular: string; special: string; regularCode: string; specialCode: string }> = {
  v5: { regular: 'Vampire', special: 'Hunger', regularCode: 'v', specialCode: 'g' },
  w5: { regular: 'Werewolf', special: 'Rage', regularCode: 'w', specialCode: 'r' },
  h5: { regular: 'Hunter', special: 'Desperation', regularCode: 'h', specialCode: 'd' },
};

export type Outcome = 'critical' | 'messy-critical' | 'success' | 'failure' | 'bestial-failure' | 'total-failure';

export interface RollRequest {
  /** Which game's dice. Missing = Vampire. */
  system?: DiceSystem;
  /** Regular dice. */
  regular?: number;
  /** Special dice (Hunger, Rage or Desperation), on top of the regular dice. */
  special?: number;
  /** Older form, Vampire only: total dice... */
  pool?: number;
  /** ...and how many of them are Hunger dice. */
  hunger?: number;
  /** 0 or missing = no difficulty given. */
  difficulty?: number;
  /** What was rolled, e.g. "Strength + Brawl". */
  label?: string;
}

export interface NormalRollRequest {
  system: DiceSystem;
  regular: number;
  special: number;
  difficulty: number;
  label: string;
}

export interface RollResult {
  kind: 'roll';
  /** Missing on rolls made before other systems existed: Vampire. */
  system?: DiceSystem;
  label: string;
  regular: number[];
  /** The special dice (Hunger, Rage or Desperation; the name is older than the other systems). */
  hunger: number[];
  difficulty: number;
  successes: number;
  criticals: number;
  outcome: Outcome;
  /** successes - difficulty when a difficulty was given. */
  margin: number | null;
  /** True when a special die shows 1 (Vampire: bestial if the roll fails; Hunter: overreach or despair). */
  hungerOnes: boolean;
  /** Werewolf: two or more Rage dice show 1 or 2. */
  brutal?: boolean;
  /** Set on the result of a Willpower reroll. */
  rerolled?: boolean;
}

export interface RouseResult {
  kind: 'rouse';
  die: number;
  passed: boolean;
}

export interface PlainRequest {
  groups: { count: number; sides: number }[];
  modifier: number;
  label: string;
}

export interface PlainResult {
  kind: 'plain';
  label: string;
  groups: { sides: number; dice: number[] }[];
  modifier: number;
  total: number;
}

export type DiceResult = RollResult | RouseResult | PlainResult;

/** A d10: returns 1..10. */
export type Rng = () => number;
/** Any die: returns 1..sides. */
export type DieRng = (sides: number) => number;

/** Uniform 1..sides from crypto when available. */
export const secureDie: DieRng = (sides) => {
  const n = Math.max(2, Math.min(MAX_SIDES, Math.trunc(sides)));
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    // Rejection sampling to avoid modulo bias.
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / n) * n;
    for (;;) {
      c.getRandomValues(buf);
      if (buf[0] < limit) return (buf[0] % n) + 1;
    }
  }
  return Math.floor(Math.random() * n) + 1;
};

/** Uniform 1..10 from crypto when available. */
export const secureD10: Rng = () => secureDie(10);

const clampInt = (n: unknown, lo: number, hi: number, fallback: number) => {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.trunc(n) : fallback;
  return Math.max(lo, Math.min(hi, v));
};

const isSystem = (s: unknown): s is DiceSystem => typeof s === 'string' && Object.hasOwn(DICE_SYSTEMS, s);

/** Makes any request safe: at least one die, 0-5 special dice, 30 dice in all, difficulty 0-15. */
export function normalizeRequest(r: Partial<RollRequest>): NormalRollRequest {
  const system = isSystem(r.system) ? r.system : 'v5';
  let regular: number;
  let special: number;
  if (r.regular !== undefined || r.special !== undefined) {
    special = clampInt(r.special, 0, MAX_SPECIAL, 0);
    regular = clampInt(r.regular, 0, MAX_POOL - special, 0);
    if (regular + special === 0) regular = 1;
  } else {
    const pool = clampInt(r.pool, 1, MAX_POOL, 1);
    special = clampInt(r.hunger, 0, Math.min(MAX_SPECIAL, pool), 0);
    regular = pool - special;
  }
  const difficulty = clampInt(r.difficulty, 0, MAX_DIFFICULTY, 0);
  const label = typeof r.label === 'string' ? r.label.trim().slice(0, 120) : '';
  return { system, regular, special, difficulty, label };
}

export function evaluate(regular: number[], special: number[], difficulty: number, label = '', system: DiceSystem = 'v5'): RollResult {
  const all = [...regular, ...special];
  const tens = all.filter((d) => d === 10).length;
  const criticals = Math.floor(tens / 2);
  const successes = all.filter((d) => d >= 6).length + criticals * 2;
  const specialOnes = special.includes(1);
  const passed = difficulty > 0 ? successes >= difficulty : successes > 0;
  const vampire = system === 'v5';

  let outcome: Outcome;
  if (!passed) {
    if (vampire && specialOnes) outcome = 'bestial-failure';
    else if (successes === 0) outcome = 'total-failure';
    else outcome = 'failure';
  } else if (criticals > 0) {
    outcome = vampire && special.includes(10) ? 'messy-critical' : 'critical';
  } else {
    outcome = 'success';
  }
  const result: RollResult = {
    kind: 'roll',
    system,
    label,
    regular,
    hunger: special,
    difficulty,
    successes,
    criticals,
    outcome,
    margin: difficulty > 0 ? successes - difficulty : null,
    hungerOnes: specialOnes,
  };
  if (system === 'w5') result.brutal = special.filter((d) => d <= 2).length >= 2;
  return result;
}

export function roll(request: Partial<RollRequest>, rng: Rng = secureD10): RollResult {
  const r = normalizeRequest(request);
  const regular = Array.from({ length: r.regular }, () => rng());
  const special = Array.from({ length: r.special }, () => rng());
  return evaluate(regular, special, r.difficulty, r.label, r.system);
}

/** Which regular dice a Willpower reroll changes: up to three failures, lowest first. */
export function willpowerTargets(regular: number[]): number[] {
  return regular
    .map((d, i) => ({ d, i }))
    .filter((x) => x.d < 6)
    .sort((a, b) => a.d - b.d)
    .slice(0, WILLPOWER_REROLL_DICE)
    .map((x) => x.i);
}

export function willpowerReroll(prev: RollResult, rng: Rng = secureD10): RollResult {
  const targets = new Set(willpowerTargets(prev.regular));
  const regular = prev.regular.map((d, i) => (targets.has(i) ? rng() : d));
  return { ...evaluate(regular, prev.hunger, prev.difficulty, prev.label, prev.system ?? 'v5'), rerolled: true };
}

export function rouse(rng: Rng = secureD10): RouseResult {
  const die = rng();
  return { kind: 'rouse', die, passed: die >= 6 };
}

/** Makes a plain-dice request safe: 1-50 dice in all, 2-1000 sides, modifier within ±1000. */
export function normalizePlain(r: Partial<PlainRequest>): PlainRequest {
  const groups: PlainRequest['groups'] = [];
  let left = MAX_PLAIN_DICE;
  for (const g of Array.isArray(r.groups) ? r.groups : []) {
    const count = clampInt(g?.count, 0, left, 0);
    if (count === 0) continue;
    groups.push({ count, sides: clampInt(g?.sides, 2, MAX_SIDES, 6) });
    left -= count;
  }
  if (groups.length === 0) groups.push({ count: 1, sides: 6 });
  const modifier = clampInt(r.modifier, -MAX_MODIFIER, MAX_MODIFIER, 0);
  const label = typeof r.label === 'string' ? r.label.trim().slice(0, 120) : '';
  return { groups, modifier, label };
}

export function rollPlain(request: Partial<PlainRequest>, die: DieRng = secureDie): PlainResult {
  const r = normalizePlain(request);
  const groups = r.groups.map((g) => ({ sides: g.sides, dice: Array.from({ length: g.count }, () => die(g.sides)) }));
  const total = groups.reduce((sum, g) => sum + g.dice.reduce((a, b) => a + b, 0), 0) + r.modifier;
  return { kind: 'plain', label: r.label, groups, modifier: r.modifier, total };
}

export const OUTCOME_LABELS: Record<Outcome, string> = {
  critical: 'Critical success',
  'messy-critical': 'Messy critical',
  success: 'Success',
  failure: 'Failure',
  'bestial-failure': 'Bestial failure',
  'total-failure': 'Total failure',
};

/** "5dv + 2dg": the dice part of a roll command. */
export function rollFormula(r: Pick<NormalRollRequest, 'system' | 'regular' | 'special'>): string {
  const s = DICE_SYSTEMS[r.system];
  const parts = [];
  if (r.regular > 0 || r.special === 0) parts.push(`${r.regular}d${s.regularCode}`);
  if (r.special > 0) parts.push(`${r.special}d${s.specialCode}`);
  return parts.join(' + ');
}

/** "3d6 + 1d4 - 2": the dice part of a plain roll command. */
export function plainFormula(r: Pick<PlainRequest, 'groups' | 'modifier'>): string {
  const text = r.groups.map((g) => `${g.count}d${g.sides}`).join(' + ');
  if (r.modifier > 0) return `${text} + ${r.modifier}`;
  if (r.modifier < 0) return `${text} - ${-r.modifier}`;
  return text;
}

export const ROLL_USAGE =
  'Usage: /r 5dv + 2dg [diff 3] [label]. Dice: dv Vampire, dg Hunger, dw Werewolf, dr Rage, dh Hunter, dd Desperation, or 3d6 for plain dice.';

const CODE_SYSTEM: Record<string, { system: DiceSystem; special: boolean }> = {
  v: { system: 'v5', special: false },
  g: { system: 'v5', special: true },
  w: { system: 'w5', special: false },
  r: { system: 'w5', special: true },
  h: { system: 'h5', special: false },
  d: { system: 'h5', special: true },
};

/**
 * Parses a chat roll command, written the way the sheet's roll window shows it:
 *   /r 5dv + 2dg              five Vampire dice and two Hunger dice
 *   /r 4dw + 1dr diff 3 Leap  Werewolf and Rage dice, difficulty 3, labelled "Leap"
 *   /r 3dh + 2dd              Hunter and Desperation dice
 *   /r 3d6 + 2                plain six-sided dice, added up
 *   /rouse                    a Rouse check
 * Returns null when the text is not a roll command, or an error string.
 */
export function parseRollCommand(
  text: string,
): { roll: NormalRollRequest } | { plain: PlainRequest } | { rouse: true } | { error: string } | null {
  const t = text.trim();
  if (/^\/rouse\b/i.test(t)) return { rouse: true };
  const m = /^\/r(?:oll)?(?:\s+([\s\S]*))?$/i.exec(t);
  if (!m) return null;
  let rest = (m[1] ?? '').trim();

  const first = /^(\d*)d(\d+|[a-z])(?![a-z0-9])/i.exec(rest);
  if (!first) return { error: ROLL_USAGE };
  const terms: { sign: 1 | -1; count?: number; code?: string; value?: number }[] = [
    { sign: 1, count: first[1] === '' ? 1 : Number(first[1]), code: first[2].toLowerCase() },
  ];
  rest = rest.slice(first[0].length);
  for (;;) {
    const next = /^\s*([+-])\s*(?:(\d*)d(\d+|[a-z])|(\d+))(?![a-z0-9])/i.exec(rest);
    if (!next) break;
    const sign = next[1] === '-' ? -1 : 1;
    if (next[4] !== undefined) terms.push({ sign, value: Number(next[4]) });
    else terms.push({ sign, count: next[2] === '' ? 1 : Number(next[2]), code: next[3].toLowerCase() });
    rest = rest.slice(next[0].length);
  }
  let difficulty = 0;
  const diff = /^\s*(?:diff(?:iculty)?|vs)\s*(\d+)(?![a-z0-9])/i.exec(rest);
  if (diff) {
    difficulty = Number(diff[1]);
    rest = rest.slice(diff[0].length);
  }
  const label = rest.trim();

  const dice = terms.filter((x) => x.code !== undefined);
  if (dice.some((x) => x.sign < 0)) return { error: 'Dice can only be added, not taken away.' };
  const plain = dice.filter((x) => /^\d+$/.test(x.code!));
  const coded = dice.filter((x) => !/^\d+$/.test(x.code!));

  if (plain.length > 0) {
    if (coded.length > 0) return { error: 'Plain dice like 3d6 cannot be mixed with game dice like dv or dg.' };
    if (difficulty > 0) return { error: 'Plain dice are added up, so they take no difficulty.' };
    const groups = plain.map((x) => ({ count: x.count!, sides: Number(x.code) }));
    if (groups.some((g) => g.sides < 2 || g.sides > MAX_SIDES)) return { error: `Dice need 2 to ${MAX_SIDES} sides.` };
    const count = groups.reduce((a, g) => a + g.count, 0);
    if (count === 0) return { error: 'Roll at least one die.' };
    if (count > MAX_PLAIN_DICE) return { error: `At most ${MAX_PLAIN_DICE} dice at once.` };
    const modifier = terms.filter((x) => x.value !== undefined).reduce((a, x) => a + x.sign * x.value!, 0);
    if (Math.abs(modifier) > MAX_MODIFIER) return { error: `Keep the number added within ${MAX_MODIFIER}.` };
    return { plain: { groups, modifier, label: label || plainFormula({ groups, modifier }) } };
  }

  if (terms.some((x) => x.value !== undefined)) return { error: 'Numbers can only be added to plain dice like 3d6 + 2.' };
  let system: DiceSystem | null = null;
  let regular = 0;
  let special = 0;
  for (const x of coded) {
    const c = CODE_SYSTEM[x.code!];
    if (!c) return { error: `Unknown die "d${x.code}". ${ROLL_USAGE}` };
    if (system && system !== c.system) return { error: 'Use dice from one game per roll (dv/dg, dw/dr or dh/dd).' };
    system = c.system;
    if (c.special) special += x.count!;
    else regular += x.count!;
  }
  const s = system ?? 'v5';
  if (regular + special === 0) return { error: 'Roll at least one die.' };
  if (special > MAX_SPECIAL) return { error: `At most ${MAX_SPECIAL} ${DICE_SYSTEMS[s].special} dice.` };
  if (regular + special > MAX_POOL) return { error: `At most ${MAX_POOL} dice at once.` };
  if (difficulty > MAX_DIFFICULTY) return { error: `Difficulty goes up to ${MAX_DIFFICULTY}.` };
  return { roll: { system: s, regular, special, difficulty, label: label || rollFormula({ system: s, regular, special }) } };
}
