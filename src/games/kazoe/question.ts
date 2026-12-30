import type { Tag } from '../../sim/fresh';
import { numberChoices } from '../../sim/math';
import { int, shuffle, type Rng } from '../../sim/rng';
import { NAMES, type CritterId } from './names';

/**
 * 出題の形。
 * - count: ぜんぶ数える
 * - mix:   ちがうものがまざった中から、1 種類だけ数える
 * - more / fewer: 2 つのおさらの、多いほう・少ないほう
 */
export type CountMode = 'count' | 'mix' | 'more' | 'fewer';

const STAGES: { modes: CountMode[]; n: [number, number]; other: [number, number]; plate: number; diff: number }[] = [
  { modes: ['count', 'mix', 'more'], n: [4, 6], other: [1, 2], plate: 6, diff: 1 },
  { modes: ['mix', 'fewer', 'count', 'more'], n: [5, 8], other: [2, 3], plate: 7, diff: 1 },
  { modes: ['mix', 'more', 'count', 'fewer'], n: [6, 9], other: [3, 4], plate: 9, diff: 1 },
  { modes: ['mix', 'fewer', 'count'], n: [8, 12], other: [3, 5], plate: 10, diff: 1 },
];
export const KAZOE_MAX_LEVEL = STAGES.length;

export interface CountQuestion {
  mode: CountMode;
  kind: CritterId;
  /** こたえの数（more / fewer では、えらぶおさらの数） */
  n: number;
  /** ならんでいるもの（count / mix） */
  items: CritterId[];
  plates: [number, number];
  choices: number[];
}

export function makeCount(level: number, turn: number, rng: Rng = Math.random): CountQuestion {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  const mode = st.modes[turn % st.modes.length]!;
  const [kind, other] = shuffle(Object.keys(NAMES) as CritterId[], rng) as [CritterId, CritterId];
  if (mode === 'more' || mode === 'fewer') {
    const a = int(1, st.plate - st.diff, rng);
    const b = Math.min(st.plate, a + int(st.diff, 3, rng));
    const plates = (rng() < 0.5 ? [a, b] : [b, a]) as [number, number];
    return { mode, kind, n: mode === 'more' ? b : a, items: [], plates, choices: [] };
  }
  const total = int(...st.n, rng);
  const extra = mode === 'mix' ? int(...st.other, rng) : 0;
  const n = mode === 'mix' ? Math.max(2, total - extra) : total;
  const items = shuffle([...Array<CritterId>(n).fill(kind), ...Array<CritterId>(extra).fill(other)], rng);
  return { mode, kind, n, items, plates: [0, 0], choices: numberChoices(n, 4, 12, rng) };
}

/** 同じ種類・同じ数の問題は 14 問あける */
export const countTags = (q: CountQuestion): Tag[] => [
  { key: `all:${q.mode}:${q.kind}:${q.n}:${q.items.length}:${q.plates}`, gap: 14 },
  ...(q.items.length
    ? [{ key: `n:${q.n}`, gap: 2 }, { key: `k:${q.kind}`, gap: 3 }, { key: `${q.mode}:${q.n}:${q.items.length}`, gap: 4 }]
    : [{ key: `k:${q.kind}`, gap: 3 }, { key: `p:${[...q.plates].sort().join('-')}`, gap: 8 }]),
];

