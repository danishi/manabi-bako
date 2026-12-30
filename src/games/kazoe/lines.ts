import { mark, markOnly, num } from '../../text/accent';
import { NAMES, type CritterId } from './names';
import type { CountQuestion } from './question';

const name = (id: CritterId) => mark(NAMES[id][0], NAMES[id][1]);

export const ask = (q: Pick<CountQuestion, 'mode' | 'kind'>) =>
  q.mode === 'more' ? 'ど＼っちが お＼おい？' : q.mode === 'fewer' ? 'ど＼っちが すくな＼い？' : q.mode === 'mix' ? `${markOnly(NAMES[q.kind][0], NAMES[q.kind][1])} さわって かぞえよ＼う！` : `${name(q.kind)}を ひとつず＼つ さわって かぞえよ＼う！`;
export const count = (n: number) => `${num(n)}！`;
export const howMany = (n: number) => `${num(n)}！ ぜ＼んぶで い＼くつ？`;
export const itIs = (n: number) => `それは ${num(n)}`;
export const itIsKind = (id: CritterId) => `それは ${name(id)}`;
export const plates = (q: Pick<CountQuestion, 'mode' | 'plates'>) => `${num(q.plates[0])}と ${num(q.plates[1])}。 こっち＼が ${q.mode === 'more' ? 'お＼おい' : 'すくな＼い'}！`;
export const LOOK_AGAIN = 'もういちど み＼て みよ＼う';

export const all = () => [
  ...(Object.keys(NAMES) as CritterId[]).flatMap((kind) => [...(['count', 'mix', 'more', 'fewer'] as const).map((mode) => ask({ mode, kind })), itIsKind(kind)]),
  LOOK_AGAIN,
  ...Array.from({ length: 15 }, (_, i) => i + 1).flatMap((n) => [count(n), howMany(n), itIs(n), plates({ mode: n % 2 ? 'more' : 'fewer', plates: [n, 16 - n] })]),
];
