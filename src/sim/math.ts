import { int, shuffle, type Rng } from './rng';

/** 答えをふくむ、近い数の選択肢（小さい順） */
export function numberChoices(answer: number, count: number, max: number, rng: Rng = Math.random): number[] {
  const near = shuffle([-3, -2, -1, 1, 2, 3], rng).sort((a, b) => Math.abs(a) - Math.abs(b)).map((d) => answer + d).filter((n) => n >= (answer === 0 ? 0 : 1) && n <= Math.max(max, answer + 2));
  return [answer, ...new Set(near)].slice(0, count).sort((a, b) => a - b);
}

export type SumKind = '+' | '-' | '?';

/** `+`: a + b = c、`-`: a − b = c、`?`: a と いくつで c（b をあてる） */
export interface Sum {
  op: SumKind;
  a: number;
  b: number;
  c: number;
  answer: number;
  /** つみきを自分でうごかしてから答える（はじめのうちだけ） */
  handsOn: boolean;
}

const SUMS: { kinds: SumKind[]; min: number; max: number; handsOn: boolean }[] = [
  { kinds: ['+'], min: 3, max: 6, handsOn: true },
  { kinds: ['+', '-'], min: 4, max: 8, handsOn: true },
  { kinds: ['+', '-'], min: 5, max: 10, handsOn: false },
  { kinds: ['?', '+', '-'], min: 5, max: 10, handsOn: false },
  { kinds: ['+', '?', '-'], min: 9, max: 13, handsOn: false },
  { kinds: ['-', '+', '?'], min: 11, max: 18, handsOn: false },
];
export const SUM_MAX_LEVEL = SUMS.length;

export function makeSum(level: number, turn: number, rng: Rng = Math.random): Sum {
  const st = SUMS[Math.max(1, Math.min(SUMS.length, level)) - 1]!;
  const op = st.kinds[turn % st.kinds.length]!;
  const big = int(st.min, st.max, rng);
  // 1 けたどうしにする（くり上がりは出てくる）
  const a = int(Math.max(1, big - 9), Math.min(9, big - 1), rng);
  if (op === '-') return { op, a: big, b: a, c: big - a, answer: big - a, handsOn: st.handsOn };
  return { op, a, b: big - a, c: big, answer: op === '+' ? big : big - a, handsOn: st.handsOn };
}

/** まねっこリズムの順番。3 回つづけて同じにはしない */
export function makeSequence(level: number, turn: number, pads: number, rng: Rng = Math.random): number[] {
  const len = Math.min(8, 2 + level + Math.floor(turn / 2));
  const out: number[] = [];
  while (out.length < len) {
    const n = int(0, pads - 1, rng);
    if (out.at(-1) === n && out.at(-2) === n) continue;
    out.push(n);
  }
  return out;
}
