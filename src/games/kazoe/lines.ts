import { mark, num } from '../../text/accent';

/** 数えるものの名前とアクセント */
export const NAMES = { hiyoko: ['ひよこ', 0], ringo: ['りんご', 0], kaeru: ['かえる', 0], buta: ['ぶた', 0] } as const;

export const ask = (id: keyof typeof NAMES) => `${mark(NAMES[id][0], NAMES[id][1])}を ひとつず＼つ さわって かぞえよ＼う！`;
export const count = (n: number) => `${num(n)}！`;
export const howMany = (n: number) => `${num(n)}！ ぜ＼んぶで い＼くつ？`;
export const itIs = (n: number) => `それは ${num(n)}`;
export const WHICH = 'ど＼っちが お＼おい？';
export const more = (a: number, b: number) => `${num(a)}と ${num(b)}。 こっち＼が お＼おい！`;
export const LOOK_AGAIN = 'もういちど み＼て みよ＼う';

export const all = () => [
  ...(Object.keys(NAMES) as (keyof typeof NAMES)[]).map(ask), WHICH, LOOK_AGAIN,
  ...Array.from({ length: 12 }, (_, i) => i + 1).flatMap((n) => [count(n), howMany(n), itIs(n), more(n, 13 - n)]),
];
