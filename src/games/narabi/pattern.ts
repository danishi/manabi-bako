import { pick, shuffle, type Rng } from '../../sim/rng';

/** ならびかたの決まり。0, 1, 2 はものの種類 */
const RULES: number[][][] = [
  [[0, 1]],
  [[0, 1], [0, 0, 1], [0, 1, 1]],
  [[0, 0, 1], [0, 1, 1], [0, 1, 2]],
  [[0, 1, 2], [0, 0, 1, 1], [0, 1, 0, 2]],
];
export const NARABI_MAX_LEVEL = RULES.length;

export interface Pattern {
  /** 見えているならび（種類の番号） */
  shown: number[];
  answer: number;
  choices: number[];
}

/** 少なくとも 2 回くりかえしてから「つぎ」を聞く（決まりが 1 とおりに決まるように） */
export function makePattern(level: number, rng: Rng = Math.random): Pattern {
  const rule = pick(RULES[Math.max(0, Math.min(RULES.length, level) - 1)]!, rng);
  const len = Math.max(rule.length * 2, 4) + (rule.length < 4 ? Math.floor(rng() * rule.length) : 0);
  const at = (i: number) => rule[i % rule.length]!;
  const kinds = Math.max(...rule) + 1;
  return {
    shown: Array.from({ length: len }, (_, i) => at(i)),
    answer: at(len),
    choices: shuffle(Array.from({ length: Math.max(kinds, level === 1 ? 2 : 3) }, (_, i) => i), rng),
  };
}
