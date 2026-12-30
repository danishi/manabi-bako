import type { Tag } from '../../sim/fresh';
import { int, pick, shuffle, type Rng } from '../../sim/rng';

/** ならびかたの決まり。0〜3 はものの種類 */
const RULES = {
  two: [[0, 0, 1], [0, 1, 1], [0, 0, 1, 1]],
  three: [[0, 1, 2], [0, 1, 0, 2], [0, 0, 1, 2], [0, 1, 1, 2], [0, 1, 2, 2]],
  four: [[0, 1, 2, 3], [0, 1, 2, 1], [0, 0, 1, 2], [0, 1, 0, 2]],
};

interface Stage {
  rules: number[][];
  /** あなをまん中にもあけるか */
  middle: boolean;
  /** 数のならびを出す割合と、ふえかた */
  num: number;
  steps: number[];
  max: number;
}
const STAGES: Stage[] = [
  { rules: [...RULES.two, [0, 1, 2]], middle: false, num: 0, steps: [], max: 0 },
  { rules: [...RULES.two, ...RULES.three], middle: true, num: 0.2, steps: [1], max: 9 },
  { rules: RULES.three, middle: true, num: 0.4, steps: [1, -1], max: 10 },
  { rules: [...RULES.three, ...RULES.four], middle: true, num: 0.5, steps: [1, -1, 2], max: 14 },
  { rules: RULES.four, middle: true, num: 0.6, steps: [2, -2, -1, 5], max: 20 },
];
export const NARABI_MAX_LEVEL = STAGES.length;

export interface Pattern {
  kind: 'pic' | 'num';
  /** ならび（kind が pic なら種類の番号、num なら数そのもの） */
  seq: number[];
  /** かくす位置 */
  blank: number;
  choices: number[];
}

/** くりかえしは、かくしたところのほかに 2 回ぶん見せる（決まりが 1 とおりに決まるように） */
export function makePattern(level: number, rng: Rng = Math.random): Pattern {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  if (rng() < st.num) {
    const step = pick(st.steps, rng);
    const len = 5;
    const span = Math.abs(step) * (len - 1);
    const low = step === 5 ? 5 : int(1, Math.max(1, st.max - span), rng);
    const up = step === 5 ? [5, 10, 15, 20] : Array.from({ length: len }, (_, i) => low + i * Math.abs(step));
    const seq = step < 0 ? up.reverse() : up;
    const blank = st.middle ? int(1, seq.length - 1, rng) : seq.length - 1;
    const answer = seq[blank]!;
    const near = shuffle([1, 2, 3, 4, 5, 6, 7], rng).sort((a, b) => Math.ceil(a / 3) - Math.ceil(b / 3)).flatMap((d) => [answer + d, answer - d]).filter((n) => n >= 1 && n <= 20 && !seq.includes(n));
    return { kind: 'num', seq, blank, choices: shuffle([answer, ...near.slice(0, 3)], rng) };
  }
  const rule = pick(st.rules, rng);
  const len = rule.length * 2 + int(1, rule.length === 4 ? 1 : 2, rng);
  const seq = Array.from({ length: len }, (_, i) => rule[i % rule.length]!);
  const blank = st.middle && rng() < 0.6 ? int(rule.length, len - 1, rng) : len - 1;
  return { kind: 'pic', seq, blank, choices: shuffle([0, 1, 2, 3], rng).filter((k) => k < Math.max(3, Math.max(...rule) + 1)) };
}

export const patternTags = (p: Pattern, set: number): Tag[] => [{ key: `s:${set}`, gap: 5 }, { key: `${p.kind}:${p.seq.slice(0, 5).join('')}`, gap: 4 }, { key: `${p.kind}:${p.seq.join('')}:${p.blank}`, gap: 16 }];
