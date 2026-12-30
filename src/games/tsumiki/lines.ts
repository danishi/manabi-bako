import { makeSum, SUM_MAX_LEVEL, type Sum } from '../../sim/math';
import { num } from '../../text/accent';

export function ask(q: Sum): string {
  if (q.op === '?') return `${num(q.a)}と い＼くつで ${num(q.c)}に な＼る？`;
  if (!q.handsOn) return howMany(q);
  return q.op === '+' ? `${num(q.a)}と ${num(q.b)}。 あお＼い つみきを のせてね！` : `${num(q.a)}から ${num(q.b)} と＼ると？ うえから とばしてね！`;
}
export const howMany = (q: Sum) => (q.op === '-' ? (q.handsOn ? 'のこり＼は い＼くつ？' : `${num(q.a)} ひく ${num(q.b)}は い＼くつ？`) : `${num(q.a)} たす ${num(q.b)}は い＼くつ？`);
export const yes = (q: Sum) => (q.op === '?' ? `${num(q.a)}と ${num(q.b)}で ${num(q.c)}！` : `${num(q.a)} ${q.op === '+' ? 'たす' : 'ひく'} ${num(q.b)}は ${num(q.c)}！`);
export const itIs = (n: number) => `それは ${num(n)}`;

/** 式の組み合わせは多いので、レベルごとにたくさん作って集める */
export const all = () =>
  Array.from({ length: SUM_MAX_LEVEL * 60 }, (_, i) => makeSum(1 + (i % SUM_MAX_LEVEL), i)).flatMap((q) => [ask(q), howMany(q), yes(q), itIs(q.answer)]);
