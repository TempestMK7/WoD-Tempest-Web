import { describe, expect, it } from 'vitest';
import {
  evaluate,
  normalizeRequest,
  parseRollCommand,
  roll,
  rollPlain,
  rouse,
  secureD10,
  secureDie,
  willpowerReroll,
  willpowerTargets,
} from './dice';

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
    expect(normalizeRequest({ pool: 0, hunger: 9 })).toMatchObject({ system: 'v5', regular: 0, special: 1 });
    expect(normalizeRequest({ pool: 99, hunger: 9, difficulty: -2 })).toMatchObject({ regular: 25, special: 5, difficulty: 0 });
    expect(normalizeRequest({ pool: 'x' as unknown as number })).toMatchObject({ regular: 1, special: 0 });
    expect(normalizeRequest({ system: 'w5', regular: 40, special: 9 })).toMatchObject({ system: 'w5', regular: 25, special: 5 });
    expect(normalizeRequest({ system: 'nope' as 'v5', regular: 0, special: 0 })).toMatchObject({ system: 'v5', regular: 1, special: 0 });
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

  it('parses chat roll commands written like the roll window', () => {
    expect(parseRollCommand('hello')).toBeNull();
    expect(parseRollCommand('/r 1dv')).toEqual({ roll: { system: 'v5', regular: 1, special: 0, difficulty: 0, label: '1dv' } });
    expect(parseRollCommand('/r 1dv + 1dg')).toEqual({ roll: { system: 'v5', regular: 1, special: 1, difficulty: 0, label: '1dv + 1dg' } });
    expect(parseRollCommand('/r 5dv+2dg diff 3 Dexterity + Stealth')).toEqual({
      roll: { system: 'v5', regular: 5, special: 2, difficulty: 3, label: 'Dexterity + Stealth' },
    });
    expect(parseRollCommand('/r 1dw + 1dr')).toMatchObject({ roll: { system: 'w5', regular: 1, special: 1 } });
    expect(parseRollCommand('/r 1dh + 1dd')).toMatchObject({ roll: { system: 'h5', regular: 1, special: 1 } });
    expect(parseRollCommand('/roll 2DG')).toMatchObject({ roll: { system: 'v5', regular: 0, special: 2 } });
    expect(parseRollCommand('/r 3d6')).toEqual({ plain: { groups: [{ count: 3, sides: 6 }], modifier: 0, label: '3d6' } });
    expect(parseRollCommand('/r 1d20 + 1d4 - 1 Damage')).toEqual({
      plain: { groups: [{ count: 1, sides: 20 }, { count: 1, sides: 4 }], modifier: -1, label: 'Damage' },
    });
    expect(parseRollCommand('/rouse')).toEqual({ rouse: true });
    for (const bad of ['/r', '/r lots', '/r 6', '/r 1dv + 1dr', '/r 3d6 + 1dv', '/r 6dg', '/r 31dv', '/r 1dx', '/r 5dv + 2', '/r 3d1', '/r 3d6 diff 2']) {
      expect(parseRollCommand(bad), bad).toHaveProperty('error');
    }
  });

  it('applies each game\'s special dice', () => {
    expect(evaluate([10, 4], [10], 0, '', 'w5').outcome).toBe('critical'); // no messy criticals outside Vampire
    expect(evaluate([2, 3], [1], 0, '', 'h5').outcome).toBe('total-failure');
    expect(evaluate([2, 3], [1], 0, '', 'h5').hungerOnes).toBe(true);
    expect(evaluate([7], [1, 2], 0, '', 'w5').brutal).toBe(true);
    expect(evaluate([7], [1, 6], 0, '', 'w5').brutal).toBe(false);
    const r = roll({ system: 'w5', regular: 3, special: 2 }, seq(6));
    expect(r).toMatchObject({ system: 'w5', regular: [6, 6, 6], hunger: [6, 6] });
    expect(willpowerReroll(evaluate([1], [1], 0, '', 'h5'), seq(7))).toMatchObject({ system: 'h5', regular: [7] });
  });

  it('adds up plain dice', () => {
    const r = rollPlain({ groups: [{ count: 3, sides: 6 }], modifier: 2, label: 'x' }, (s) => s);
    expect(r).toEqual({ kind: 'plain', label: 'x', groups: [{ sides: 6, dice: [6, 6, 6] }], modifier: 2, total: 20 });
    const counts = new Array(7).fill(0);
    for (let i = 0; i < 6000; i++) counts[secureDie(6)]++;
    expect(counts[0]).toBe(0);
    for (let f = 1; f <= 6; f++) expect(counts[f]).toBeGreaterThan(850);
  });
});
