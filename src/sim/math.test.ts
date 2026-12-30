import { describe, expect, it } from 'vitest';
import { makeSequence, makeSum, numberChoices, SUM_MAX_LEVEL } from './math';

describe('numberChoices', () => {
  it('always holds the answer once, among distinct positive numbers', () => {
    for (const max of [3, 5, 7, 10])
      for (let n = 1; n <= max; n++)
        for (let k = 0; k < 30; k++) {
          const c = numberChoices(n, 3, max);
          expect(c).toHaveLength(3);
          expect(new Set(c).size).toBe(3);
          expect(c).toContain(n);
          expect(Math.min(...c)).toBeGreaterThanOrEqual(1);
          expect(Math.max(...c)).toBeLessThanOrEqual(12);
        }
  });
});

describe('makeSum', () => {
  it('is always right, never empty on either side, and stays in range', () => {
    for (let level = 1; level <= SUM_MAX_LEVEL; level++)
      for (let k = 0; k < 200; k++) {
        const s = makeSum(level, k);
        expect(s.op === '+' ? s.a + s.b : s.a - s.b).toBe(s.answer);
        expect(Math.min(s.a, s.b, s.answer)).toBeGreaterThanOrEqual(1);
        expect(Math.max(s.a, s.answer)).toBeLessThanOrEqual(level >= 4 ? 10 : level === 1 ? 3 : 5);
      }
  });
});

describe('makeSequence', () => {
  it('grows, and never plays one pad three times in a row', () => {
    for (let k = 0; k < 200; k++) {
      const s = makeSequence(6, 3, 4);
      expect(s.length).toBeLessThanOrEqual(6);
      expect(s.some((v, i) => v === s[i + 1] && v === s[i + 2])).toBe(false);
    }
    expect(makeSequence(1, 0, 3)).toHaveLength(2);
  });
});
