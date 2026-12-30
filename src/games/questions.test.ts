import { describe, expect, it } from 'vitest';
import { STROKES } from '../data/strokes';
import { pickFresh, type Tag } from '../sim/fresh';
import { makeSequence, makeSum, SUM_MAX_LEVEL } from '../sim/math';
import { KANA_MAX_LEVEL, kanaTags, makeKanaQuestion } from './_shared/kanaQuestion';
import { makePairs, PAIRS_MAX_LEVEL } from './hirakana/pairs';
import { KANJI_MAX_LEVEL, kanjiTags, makeKanjiQuestion } from './kanji/question';
import { KATACHI_MAX_LEVEL, makePieces } from './katachi/question';
import { countTags, KAZOE_MAX_LEVEL, makeCount } from './kazoe/question';
import { makeSolid, RITTAI_MAX_LEVEL, RITTAI_TURNS, solidTags } from './rittai/question';
import { shapeKey } from './rittai/solid';
import { makeTrace, NAZORI_MAX_LEVEL, traceTags } from './nazori/question';

const each = (max: number, n: number, f: (level: number, turn: number) => void) => {
  for (let level = 1; level <= max; level++) for (let t = 0; t < n; t++) f(level, t);
};

describe('kana questions', () => {
  it('always have one answer on screen', () => {
    for (const script of ['hira', 'kata'] as const)
      each(KANA_MAX_LEVEL, 200, (level, t) => {
        const q = makeKanaQuestion(script, level, t);
        if (q.mode === 'read') {
          expect(q.words).toHaveLength(4);
          expect(q.words.filter((w) => w.text === q.target)).toHaveLength(1);
          expect(new Set(q.words.map((w) => w.pic)).size).toBe(4);
        } else if (q.mode === 'spell') {
          const rest = [...q.letters];
          for (const c of q.target) rest.splice(rest.indexOf(c), 1);
          expect(rest.length).toBe(q.letters.length - q.target.length);
          expect(q.letters.every((c) => STROKES[c])).toBe(true);
        } else {
          expect(q.letters.filter((c) => c === q.target)).toHaveLength(1);
          expect(new Set(q.letters).size).toBe(q.letters.length);
          expect(q.letters.length).toBeGreaterThanOrEqual(4);
          if (q.word) expect(q.word.text[q.blank]).toBe(q.target);
        }
      });
  });
});

describe('other questions', () => {
  it('kanji: one right choice, no two with the same reading', () => {
    each(KANJI_MAX_LEVEL, 200, (level, t) => {
      const q = makeKanjiQuestion(level, t);
      expect(q.choices.filter((k) => k === q.target)).toHaveLength(1);
      expect(q.choices.filter((k) => k.yomi === q.target.yomi)).toHaveLength(1);
      expect(q.choices.length).toBeGreaterThanOrEqual(4);
    });
  });
  it('counting: the number is what is shown, and the plates differ', () => {
    each(KAZOE_MAX_LEVEL, 300, (level, t) => {
      const q = makeCount(level, t);
      if (q.items.length) {
        expect(q.items.filter((k) => k === q.kind)).toHaveLength(q.n);
        expect(q.choices.filter((c) => c === q.n)).toHaveLength(1);
        expect(q.items.length).toBeLessThanOrEqual(12);
      } else {
        expect(q.plates[0]).not.toBe(q.plates[1]);
        expect(q.n).toBe(q.mode === 'more' ? Math.max(...q.plates) : Math.min(...q.plates));
      }
    });
  });
  it('pairs, shapes and letters are distinct and drawable', () => {
    each(PAIRS_MAX_LEVEL, 100, (level) => {
      const p = makePairs(level);
      expect(new Set(p.hira).size).toBe(p.hira.length);
      expect([...p.kata].sort()).toEqual([...p.hira].sort());
    });
    each(KATACHI_MAX_LEVEL, 100, (level) => {
      const p = makePieces(level);
      expect(new Set(p.map((x) => x.id)).size).toBe(p.length);
      expect(p.length).toBeGreaterThanOrEqual(4);
    });
    each(NAZORI_MAX_LEVEL, 200, (level) => expect([...makeTrace(level).text].every((c) => STROKES[c])).toBe(true));
  });
});

/** 実際に遊んだときのように続けて作り、直前の数問と重ならないかを見る */
describe('questions do not repeat', () => {
  const play = <T>(make: (turn: number) => T, tags: (q: T) => Tag[], id: (q: T) => string, turns: number, rounds = 40) => {
    const recent: string[][] = [];
    const seen: string[] = [];
    let near = 0;
    for (let i = 0; i < turns * rounds; i++) {
      const q = pickFresh(() => make(i % turns), tags, recent.slice(-60));
      recent.push(tags(q).map((t) => t.key));
      if (seen.slice(-10).includes(id(q))) near++;
      seen.push(id(q));
    }
    return near / seen.length;
  };
  const sumTags = (s: { op: string; a: number; b: number }) => [{ key: `${s.op}${s.a},${s.b}`, gap: 24 }];
  it('within the last ten, at any level', () => {
    each(KANA_MAX_LEVEL, 1, (l) => expect(play((t) => makeKanaQuestion('hira', l, t), kanaTags, (q) => q.mode + q.target + (q.word?.text ?? ''), 5), `kana ${l}`).toBe(0));
    each(KANJI_MAX_LEVEL, 1, (l) => expect(play((t) => makeKanjiQuestion(l, t), kanjiTags, (q) => q.mode + q.target.char, 5), `kanji ${l}`).toBe(0));
    each(KAZOE_MAX_LEVEL, 1, (l) => expect(play((t) => makeCount(l, t), countTags, (q) => `${q.mode}${q.kind}${q.n}${q.items.length}${q.plates}`, 5), `kazoe ${l}`).toBe(0));
    each(SUM_MAX_LEVEL, 1, (l) => expect(play((t) => makeSum(l, t), sumTags, (q) => `${q.op}${q.a},${q.b}`, 5), `sum ${l}`).toBeLessThan(0.02));
    each(NAZORI_MAX_LEVEL, 1, (l) => expect(play(() => makeTrace(l), traceTags, (q) => q.text, 3), `nazori ${l}`).toBe(0));
    each(RITTAI_MAX_LEVEL, 1, (l) => expect(play((t) => makeSolid(l, t), solidTags, (q) => (q.model ? `${q.model.name}${q.slots.map((s) => shapeKey(s))}` : `${q.mode}${shapeKey(q.shown)}`), RITTAI_TURNS), `rittai ${l}`).toBe(0));
    each(6, 1, (l) => expect(play((t) => makeSequence(l, t, 4), (s) => [{ key: s.join(''), gap: 40 }], (s) => s.join(''), 4), `mane ${l}`).toBe(0));
  });
});
