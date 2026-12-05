import { describe, expect, it } from 'vitest';
import { evaluate, normalizeRequest, parseRollCommand, roll, rouse, secureD10, willpowerReroll, willpowerTargets } from './dice';

const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('V5 dice', () => {
  it('counts 6+ as successes', () => {
    const r = evaluate([1, 5, 6, 9], [], 0);
    expect(r.successes).toBe(2);
    expect(r.outcome).toBe('success');
  });

  it('makes a pair of tens a critical worth four', () => {
    const r = evaluate([10, 10, 3], [], 0);
    expect(r.successes).toBe(4);
    expect(r.criticals).toBe(1);
    expect(r.outcome).toBe('critical');
    expect(evaluate([10, 10, 10], [], 0).successes).toBe(5); // one pair + a lone ten
  });

  it('makes a critical messy when a hunger die shows a ten', () => {
    expect(evaluate([10, 4], [10], 0).outcome).toBe('messy-critical');
    expect(evaluate([10, 10], [4], 0).outcome).toBe('critical');
  });

  it('gives a bestial failure only when the roll fails with a hunger one', () => {
    expect(evaluate([7, 2], [1], 3).outcome).toBe('bestial-failure');
    expect(evaluate([7, 8, 9], [1], 3).outcome).toBe('success'); // passed: the 1 does not matter
    expect(evaluate([2, 3], [1], 0).outcome).toBe('bestial-failure');
    expect(evaluate([2, 3], [4], 0).outcome).toBe('total-failure');
    expect(evaluate([7, 3], [4], 2).outcome).toBe('failure');
  });

  it('reports the margin against a difficulty', () => {
    expect(evaluate([6, 7, 8, 1], [], 2).margin).toBe(1);
    expect(evaluate([6], [], 3).margin).toBe(-2);
    expect(evaluate([6], [], 0).margin).toBeNull();
  });

  it('rolls hunger dice out of the pool', () => {
    const r = roll({ pool: 5, hunger: 2 }, seq(6));
    expect(r.regular).toHaveLength(3);
    expect(r.hunger).toHaveLength(2);
  });

  it('keeps requests in range', () => {
    expect(normalizeRequest({ pool: 0, hunger: 9 })).toMatchObject({ pool: 1, hunger: 1 });
    expect(normalizeRequest({ pool: 99, hunger: 9, difficulty: -2 })).toMatchObject({ pool: 30, hunger: 5, difficulty: 0 });
    expect(normalizeRequest({ pool: 'x' as unknown as number })).toMatchObject({ pool: 1 });
  });

  it('rerolls up to three failed regular dice for Willpower, never hunger dice', () => {
    expect(willpowerTargets([1, 9, 3, 5, 2, 7])).toEqual([0, 4, 2]);
    const prev = evaluate([1, 9, 3, 2], [1], 0);
    const next = willpowerReroll(prev, seq(10));
    expect(next.regular).toEqual([10, 9, 10, 10]);
    expect(next.hunger).toEqual([1]);
    expect(next.rerolled).toBe(true);
    expect(next.criticals).toBe(1);
  });

  it('passes a Rouse check on 6+', () => {
    expect(rouse(seq(6)).passed).toBe(true);
    expect(rouse(seq(5)).passed).toBe(false);
  });

  it('rolls fair d10s', () => {
    const counts = new Array(11).fill(0);
    for (let i = 0; i < 20000; i++) counts[secureD10()]++;
    expect(counts[0]).toBe(0);
    for (let f = 1; f <= 10; f++) expect(counts[f]).toBeGreaterThan(1700);
  });

  it('parses chat roll commands', () => {
    expect(parseRollCommand('hello')).toBeNull();
    expect(parseRollCommand('/r 6 h2 d3 Dexterity + Stealth')).toEqual({
      roll: { pool: 6, hunger: 2, difficulty: 3, label: 'Dexterity + Stealth' },
    });
    expect(parseRollCommand('/roll 4')).toEqual({ roll: { pool: 4, hunger: 0, difficulty: 0, label: '' } });
    expect(parseRollCommand('/rouse')).toEqual({ rouse: true });
    expect(parseRollCommand('/r')).toHaveProperty('error');
    expect(parseRollCommand('/r lots')).toHaveProperty('error');
  });
});
