import { describe, expect, it } from 'vitest';
import { makePattern, NARABI_MAX_LEVEL } from './pattern';

describe('makePattern', () => {
  it('shows at least two full cycles, and the answer continues the shortest cycle', () => {
    for (let level = 1; level <= NARABI_MAX_LEVEL; level++) {
      for (let k = 0; k < 60; k++) {
        const p = makePattern(level);
        expect(p.choices).toContain(p.answer);
        const all = [...p.shown, p.answer];
        // 見えている並びに合う いちばん短い くりかえしで、答えも決まる
        const period = Array.from({ length: p.shown.length }, (_, i) => i + 1).find((n) => p.shown.every((v, i) => v === p.shown[i % n]))!;
        expect(period * 2).toBeLessThanOrEqual(p.shown.length);
        expect(all.every((v, i) => v === all[i % period])).toBe(true);
      }
    }
  });
});
