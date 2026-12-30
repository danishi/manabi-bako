import { kanaPool, lookalikes, type Script } from '../../data/kana';
import { related, spellable, WORDS, type Word } from '../../data/words';
import type { Tag } from '../../sim/fresh';
import { pickItem, type Stats } from '../../sim/learn';
import { pick, shuffle, type Rng } from '../../sim/rng';

/**
 * かなの遊びの問題（純ロジック）。出題の形は 6 つ。
 * - find:   「か」は どれ？（音 → 文字）
 * - first:  絵とことばを聞いて、はじめの文字
 * - middle: ことばの、ぬけている文字
 * - last:   ことばの、さいごの文字
 * - spell:  文字をじゅんばんにさわって、ことばを組み立てる
 * - read:   書いてあることばを読んで、絵をえらぶ（声では答えを言わない）
 */
export type KanaMode = 'find' | 'first' | 'middle' | 'last' | 'spell' | 'read';

interface Stage {
  modes: KanaMode[];
  choices: number;
  /** 選択肢のうち、形の似た文字をいくつまぜるか */
  alike: number;
  /** spell・read のことばの長さ */
  len: [number, number];
  /** spell で、使わない文字をいくつまぜるか */
  extra: number;
}

const STAGES: Stage[] = [
  { modes: ['first', 'find'], choices: 4, alike: 1, len: [2, 2], extra: 0 },
  { modes: ['first', 'find', 'spell'], choices: 5, alike: 2, len: [2, 2], extra: 1 },
  { modes: ['middle', 'spell', 'first', 'read'], choices: 6, alike: 3, len: [2, 3], extra: 2 },
  { modes: ['last', 'spell', 'read', 'middle'], choices: 6, alike: 4, len: [3, 3], extra: 2 },
  { modes: ['spell', 'read', 'middle', 'last'], choices: 6, alike: 5, len: [3, 4], extra: 3 },
  { modes: ['spell', 'read'], choices: 6, alike: 5, len: [4, 7], extra: 3 },
];
export const KANA_MAX_LEVEL = STAGES.length;

export interface KanaQuestion {
  mode: KanaMode;
  word: Word | null;
  /** こたえの文字（read では、ことばの文字列） */
  target: string;
  /** ことばの中で、かくす位置（なければ -1） */
  blank: number;
  letters: string[];
  words: Word[];
}

export function makeKanaQuestion(script: Script, level: number, turn: number, stats: Stats = {}, rng: Rng = Math.random): KanaQuestion {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  const mode = st.modes[turn % st.modes.length]!;
  const pool = kanaPool(script, level);
  const known = new Set(pool);
  const mine = WORDS.filter((w) => /^[ぁ-んー]+$/.test(w.text) === (script === 'hira'));

  if (mode === 'spell' || mode === 'read') {
    const words = spellable(script, ...st.len);
    const word = pick(words, rng);
    if (mode === 'read') {
      // 同じ文字ではじまることばを先にまぜる（1 文字めだけでは決まらない）
      const rest = shuffle(spellable(script, 2, 7).filter((w) => w !== word && !related(w, word)), rng).sort((a, b) => Number(b.text[0] === word.text[0]) - Number(a.text[0] === word.text[0]));
      return { mode, word, target: word.text, blank: -1, letters: [], words: shuffle([word, ...rest.slice(0, 3)], rng) };
    }
    const extra = shuffle(pool.filter((c) => !word.text.includes(c)), rng).slice(0, st.extra);
    return { mode, word, target: word.text, blank: -1, letters: shuffle([...word.text, ...extra], rng), words: [] };
  }

  let target: string;
  let word: Word | null = null;
  let blank = -1;
  if (mode === 'find') target = pickItem(pool, (c) => c, stats, [], rng);
  else {
    const at = (w: Word) => (mode === 'first' ? 0 : mode === 'last' ? w.text.length - 1 : 1);
    const ok = mine.filter((w) => w.text.length > (mode === 'middle' ? 2 : 1) && w.text.length <= 6 && known.has(w.text[at(w)]!));
    word = pickItem(ok, (w) => w.text[at(w)]!, stats, [], rng);
    blank = at(word);
    target = word.text[blank]!;
  }
  const near = shuffle(lookalikes(script, target, pool), rng).slice(0, st.alike);
  const far = shuffle(pool.filter((c) => c !== target && !near.includes(c)), rng);
  return { mode, word, target, blank, letters: shuffle([target, ...near, ...far].slice(0, st.choices), rng), words: [] };
}

/** 同じことばは 40 問、同じ文字は 10 問あける */
export const kanaTags = (q: KanaQuestion): Tag[] => [
  ...(q.word ? [{ key: `w:${q.word.text}`, gap: 40 }] : []),
  ...(q.mode === 'spell' || q.mode === 'read' ? [] : [{ key: `c:${q.target}`, gap: 10 }]),
];
