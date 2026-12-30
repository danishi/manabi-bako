import { describe, expect, it } from 'vitest';
import { learned, nextLevel, pickItem, type Stats } from './learn';
import { shuffleBag } from './rng';

describe('pickItem', () => {
  const pool = ['a', 'b', 'c', 'd'];
  it('prefers what is not learned yet, but still reviews the rest', () => {
    const stats: Stats = { a: { s: 5, n: 9 }, b: { s: 0, n: 9 }, c: { s: 5, n: 9 }, d: { s: 5, n: 9 } };
    const count: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    for (let i = 0; i < 2000; i++) count[pickItem(pool, (x) => x, stats)]!++;
    expect(count.b!).toBeGreaterThan(count.a! * 3);
    expect(count.a!).toBeGreaterThan(0);
  });
  it('avoids recent items unless nothing else is left', () => {
    for (let i = 0; i < 100; i++) expect(pickItem(pool, (x) => x, {}, ['a', 'b', 'c'])).toBe('d');
    expect(pool).toContain(pickItem(pool, (x) => x, {}, pool));
  });
});

describe('progress', () => {
  it('keeps the score between 0 and 5', () => {
    let s = learned(undefined, true);
    for (let i = 0; i < 10; i++) s = learned(s, true);
    expect(s.s).toBe(5);
    for (let i = 0; i < 10; i++) s = learned(s, false);
    expect(s.s).toBe(0);
    expect(s.n).toBe(21);
  });
  it('moves the level by how the round went, within its range', () => {
    expect(nextLevel(2, 5, 5, 4)).toBe(3);
    expect(nextLevel(4, 5, 5, 4)).toBe(4);
    expect(nextLevel(2, 3, 5, 4)).toBe(2);
    expect(nextLevel(2, 1, 5, 4)).toBe(1);
    expect(nextLevel(1, 0, 5, 4)).toBe(1);
  });
});

describe('shuffleBag', () => {
  it('never repeats back to back and uses everything', () => {
    const next = shuffleBag([1, 2, 3, 4]);
    let prev = 0;
    const seen = new Set<number>();
    for (let i = 0; i < 400; i++) {
      const v = next();
      expect(v).not.toBe(prev);
      prev = v;
      if (i < 4) seen.add(v);
    }
    expect(seen.size).toBe(4);
  });
});
