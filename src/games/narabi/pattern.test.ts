import { describe, expect, it } from 'vitest';
import { makePattern, NARABI_MAX_LEVEL, type Pattern } from './pattern';

/** いちばん短いくりかえしの長さ（2 回以上くりかえさなければ Infinity） */
const period = (s: number[]) => Array.from({ length: Math.floor(s.length / 2) }, (_, i) => i + 1).find((n) => s.every((v, i) => v === s[i % n])) ?? Infinity;
const fill = (p: Pattern, v: number) => p.seq.map((x, i) => (i === p.blank ? v : x));

describe('makePattern', () => {
  it('has exactly one choice that keeps the rule', () => {
    for (let level = 1; level <= NARABI_MAX_LEVEL; level++) {
      for (let k = 0; k < 300; k++) {
        const p = makePattern(level);
        const answer = p.seq[p.blank]!;
        expect(new Set(p.choices).size).toBe(p.choices.length);
        expect(p.choices.length).toBeGreaterThanOrEqual(3);
        const fits = p.choices.filter((c) => {
          const s = fill(p, c);
          if (p.kind === 'num') return s.every((v, i) => i === 0 || v - s[i - 1]! === s[1]! - s[0]!);
          return period(s) < Infinity;
        });
        expect(fits, JSON.stringify(p)).toEqual([answer]);
      }
    }
  });
});
