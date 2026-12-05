// Vampire: The Masquerade (5th edition) dice, shared by the server (which does
// the real rolling) and the browser (local mode and display).
//
// - Pool of d10s. 6-10 is a success.
// - Hunger dice replace that many regular dice (hunger <= pool).
// - Every pair of 10s is a critical: the pair counts 4 successes instead of 2.
// - Messy critical: a critical where at least one of the 10s is a hunger die.
// - Bestial failure: the roll fails and at least one hunger die shows a 1.
// - Total failure: no successes at all.
// - With a difficulty the roll wins if successes >= difficulty (margin = the rest).
// - Willpower: reroll up to three regular (not hunger) dice, once per roll.
// - Rouse check: one die, 6+ passes; a failure raises Hunger.

export const MAX_POOL = 30;
export const MAX_HUNGER = 5;
export const MAX_DIFFICULTY = 15;
export const WILLPOWER_REROLL_DICE = 3;

export type Outcome = 'critical' | 'messy-critical' | 'success' | 'failure' | 'bestial-failure' | 'total-failure';

export interface RollRequest {
  /** Total dice (regular + hunger). At least 1. */
  pool: number;
  /** How many of the pool are hunger dice. */
  hunger: number;
  /** 0 or missing = no difficulty given. */
  difficulty?: number;
  /** What was rolled, e.g. "Strength + Brawl". */
  label?: string;
}

export interface RollResult {
  kind: 'roll';
  label: string;
  regular: number[];
  hunger: number[];
  difficulty: number;
  successes: number;
  criticals: number;
  outcome: Outcome;
  /** successes - difficulty when a difficulty was given. */
  margin: number | null;
  /** True when a hunger die shows 1 (matters only if the roll fails). */
  hungerOnes: boolean;
  /** Set on the result of a Willpower reroll. */
  rerolled?: boolean;
}

export interface RouseResult {
  kind: 'rouse';
  die: number;
  passed: boolean;
}

export type DiceResult = RollResult | RouseResult;

export type Rng = () => number;

/** Uniform 1..10 from crypto when available. */
export const secureD10: Rng = () => {
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    // Rejection sampling to avoid modulo bias.
    const buf = new Uint8Array(1);
    for (;;) {
      c.getRandomValues(buf);
      if (buf[0] < 250) return (buf[0] % 10) + 1;
    }
  }
  return Math.floor(Math.random() * 10) + 1;
};

const clampInt = (n: unknown, lo: number, hi: number, fallback: number) => {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.trunc(n) : fallback;
  return Math.max(lo, Math.min(hi, v));
};

/** Makes any request safe: pool 1..30, hunger 0..min(5, pool), difficulty 0..15. */
export function normalizeRequest(r: Partial<RollRequest>): Required<RollRequest> {
  const pool = clampInt(r.pool, 1, MAX_POOL, 1);
  const hunger = clampInt(r.hunger, 0, Math.min(MAX_HUNGER, pool), 0);
  const difficulty = clampInt(r.difficulty, 0, MAX_DIFFICULTY, 0);
  const label = typeof r.label === 'string' ? r.label.trim().slice(0, 120) : '';
  return { pool, hunger, difficulty, label };
}

export function evaluate(regular: number[], hunger: number[], difficulty: number, label = ''): RollResult {
  const all = [...regular, ...hunger];
  const tens = all.filter((d) => d === 10).length;
  const criticals = Math.floor(tens / 2);
  const successes = all.filter((d) => d >= 6).length + criticals * 2;
  const hungerTen = hunger.includes(10);
  const hungerOnes = hunger.includes(1);
  const passed = difficulty > 0 ? successes >= difficulty : successes > 0;

  let outcome: Outcome;
  if (!passed) {
    if (hungerOnes) outcome = 'bestial-failure';
    else if (successes === 0) outcome = 'total-failure';
    else outcome = 'failure';
  } else if (criticals > 0) {
    outcome = hungerTen ? 'messy-critical' : 'critical';
  } else {
    outcome = 'success';
  }
  return {
    kind: 'roll',
    label,
    regular,
    hunger,
    difficulty,
    successes,
    criticals,
    outcome,
    margin: difficulty > 0 ? successes - difficulty : null,
    hungerOnes,
  };
}

export function roll(request: Partial<RollRequest>, rng: Rng = secureD10): RollResult {
  const r = normalizeRequest(request);
  const regular = Array.from({ length: r.pool - r.hunger }, () => rng());
  const hunger = Array.from({ length: r.hunger }, () => rng());
  return evaluate(regular, hunger, r.difficulty, r.label);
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
  return { ...evaluate(regular, prev.hunger, prev.difficulty, prev.label), rerolled: true };
}

export function rouse(rng: Rng = secureD10): RouseResult {
  const die = rng();
  return { kind: 'rouse', die, passed: die >= 6 };
}

export const OUTCOME_LABELS: Record<Outcome, string> = {
  critical: 'Critical success',
  'messy-critical': 'Messy critical',
  success: 'Success',
  failure: 'Failure',
  'bestial-failure': 'Bestial failure',
  'total-failure': 'Total failure',
};

/**
 * Parses a chat roll command:
 *   /r 7            seven dice
 *   /r 7 h2 d3 Text seven dice, two of them hunger, difficulty 3, labelled "Text"
 *   /rouse          a Rouse check
 * Returns null when the text is not a roll command, or an error string.
 */
export function parseRollCommand(text: string): { roll: Required<RollRequest> } | { rouse: true } | { error: string } | null {
  const t = text.trim();
  if (/^\/rouse\b/i.test(t)) return { rouse: true };
  const m = /^\/r(?:oll)?(?:\s+(.*))?$/i.exec(t);
  if (!m) return null;
  const parts = (m[1] ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0 || !/^\d+$/.test(parts[0])) return { error: 'Usage: /r <dice> [h<hunger>] [d<difficulty>] [label], e.g. /r 6 h2 d3 Dexterity + Stealth' };
  const pool = Number(parts.shift());
  let hunger = 0;
  let difficulty = 0;
  while (parts.length) {
    const p = parts[0];
    const hm = /^h(\d+)$/i.exec(p);
    const dm = /^d(\d+)$/i.exec(p);
    if (hm) hunger = Number(hm[1]);
    else if (dm) difficulty = Number(dm[1]);
    else break;
    parts.shift();
  }
  return { roll: normalizeRequest({ pool, hunger, difficulty, label: parts.join(' ') }) };
}
