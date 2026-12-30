import type { Sum } from '../../sim/math';
import { num } from '../../text/accent';

export const ask = (q: Sum) => (q.op === '+' ? `${num(q.a)}と ${num(q.b)}。 あお＼い つみきを のせてね！` : `${num(q.a)}から ${num(q.b)} と＼ると？ うえから とばしてね！`);
export const howMany = (q: Sum) => (q.op === '+' ? `${num(q.a)}と ${num(q.b)}で い＼くつ？` : 'のこり＼は い＼くつ？');
export const yes = (q: Sum) => `${num(q.a)} ${q.op === '+' ? 'たす' : 'ひく'} ${num(q.b)}は ${num(q.answer)}！`;
export const itIs = (n: number) => `それは ${num(n)}`;

export const all = () =>
  Array.from({ length: 10 }, (_, i) => i + 1).flatMap((n) => {
    const plus: Sum = { a: n, b: 11 - n, op: '+', answer: 11 };
    const minus: Sum = { a: 11, b: n, op: '-', answer: 11 - n };
    return [...[plus, minus].flatMap((q) => [ask(q), howMany(q), yes(q)]), itIs(n)];
  });
