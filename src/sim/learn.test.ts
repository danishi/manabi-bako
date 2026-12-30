import { describe, expect, it } from 'vitest';
import { pickFresh } from './fresh';
import { climb, learned, levelRange, pickItem, type Stats } from './learn';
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
  it('climbs after two clean answers, and steps down only when stuck', () => {
    let c = { level: 1, streak: 0 };
    for (let i = 0; i < 4; i++) c = climb(c, true, 0, 1, 5);
    expect(c.level).toBe(3);
    expect(climb({ level: 3, streak: 1 }, false, 1, 1, 5)).toEqual({ level: 3, streak: 0 });
    expect(climb({ level: 3, streak: 1 }, false, 2, 1, 5)).toEqual({ level: 2, streak: 0 });
    expect(climb({ level: 1, streak: 0 }, false, 3, 1, 5).level).toBe(1);
    expect(climb({ level: 5, streak: 1 }, true, 0, 1, 5).level).toBe(5);
  });
  it('keeps to the range chosen in the settings', () => {
    expect(levelRange(8, 'easy')).toEqual([1, 4]);
    expect(levelRange(8, 'auto')).toEqual([1, 8]);
    expect(levelRange(8, 'hard')).toEqual([4, 8]);
  });
});

describe('pickFresh', () => {
  const tags = (n: number) => [{ key: String(n), gap: 5 }];
  it('keeps the promised distance between equal questions', () => {
    const recent: string[][] = [];
    for (let i = 0; i < 300; i++) {
      const q = pickFresh(() => Math.floor(Math.random() * 8), tags, recent);
      expect(recent.slice(-5).flat()).not.toContain(String(q));
      recent.push([String(q)]);
    }
  });
  it('falls back to the one asked longest ago', () => {
    expect(pickFresh(() => (Math.random() < 0.5 ? 1 : 2), tags, [['1'], ['2']])).toBe(1);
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
