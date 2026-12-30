import { int, shuffle, type Rng } from './rng';

/** 答えをふくむ、となりあう数の選択肢（小さい順） */
export function numberChoices(answer: number, count: number, max: number, rng: Rng = Math.random): number[] {
  const near = shuffle([-2, -1, 1, 2, 3], rng).sort((a, b) => Math.abs(a) - Math.abs(b)).map((d) => answer + d).filter((n) => n >= (answer === 0 ? 0 : 1) && n <= Math.max(max, answer + 1));
  return [answer, ...new Set(near)].slice(0, count).sort((a, b) => a - b);
}

export const COUNT_MAX = [3, 5, 7, 10];

export interface Sum {
  a: number;
  b: number;
  op: '+' | '-';
  answer: number;
}

/** 1: 3 まで、2: 5 まで、3: 5 までのひき算もまぜる、4: 10 まで、5: 10 までのひき算もまぜる */
export function makeSum(level: number, turn: number, rng: Rng = Math.random): Sum {
  const max = [3, 5, 5, 10, 10][Math.max(1, Math.min(5, level)) - 1]!;
  const minus = (level === 3 || level >= 5) && turn % 2 === 1;
  if (minus) {
    const a = int(2, max, rng);
    const b = int(1, a - 1, rng);
    return { a, b, op: '-', answer: a - b };
  }
  const answer = int(2, max, rng);
  const a = int(1, answer - 1, rng);
  return { a, b: answer - a, op: '+', answer };
}
export const SUM_MAX_LEVEL = 5;

/** まねっこリズムの順番。3 回つづけて同じにはしない */
export function makeSequence(level: number, turn: number, pads: number, rng: Rng = Math.random): number[] {
  const len = Math.min(6, 1 + Math.ceil(level / 2) + Math.floor(turn / 2));
  const out: number[] = [];
  while (out.length < len) {
    const n = int(0, pads - 1, rng);
    if (out.at(-1) === n && out.at(-2) === n) continue;
    out.push(n);
  }
  return out;
}
