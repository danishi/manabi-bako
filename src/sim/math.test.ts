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
          expect(Math.max(...c)).toBeLessThanOrEqual(13);
        }
  });
});

describe('makeSum', () => {
  it('is always right, with single digits to add and nothing empty', () => {
    for (let level = 1; level <= SUM_MAX_LEVEL; level++)
      for (let k = 0; k < 300; k++) {
        const s = makeSum(level, k);
        expect(s.op === '-' ? s.a - s.b : s.a + s.b).toBe(s.c);
        expect(s.answer).toBe(s.op === '?' ? s.b : s.c);
        expect(Math.min(s.a, s.b, s.c)).toBeGreaterThanOrEqual(1);
        expect(Math.max(s.a, s.c)).toBeLessThanOrEqual(18);
        const c = numberChoices(s.answer, 4, 18);
        expect(c.filter((n) => n === s.answer)).toHaveLength(1);
        expect(new Set(c).size).toBe(4);
      }
  });
});

describe('makeSequence', () => {
  it('grows, and never plays one pad three times in a row', () => {
    for (let k = 0; k < 200; k++) {
      const s = makeSequence(6, 3, 4);
      expect(s.length).toBe(8);
      expect(s.some((v, i) => v === s[i + 1] && v === s[i + 2])).toBe(false);
    }
    expect(makeSequence(1, 0, 4)).toHaveLength(3);
  });
});
