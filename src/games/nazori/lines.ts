import { KANJI } from '../../data/kanji';
import { HIRAGANA, toKata } from '../../data/kana';
import { wordsFor } from '../../data/words';
import { markNo } from '../../text/accent';
import { yomi } from '../kanji/lines';

const EXTRA = [['一', 'いち', 2], ['二', 'に', 1], ['三', 'さん', 0], ['日', 'ひ', 0]] as const;
const YOMI = new Map([...KANJI.map((k) => [k.char, yomi(k)] as const), ...EXTRA.map(([c, y, a]) => [c, yomi({ yomi: y, accent: a })] as const)]);

const nameOf = (c: string) => YOMI.get(c) ?? `「${c}」`;
export const ask = (c: string) => `${nameOf(c)}を なぞ＼って みよ＼う！`;
export const yes = (c: string) => {
  const w = wordsFor(c)[0];
  return `${w ? `${markNo(w.say, w.accent)} ` : ''}${nameOf(c)}！`;
};

export const all = () => [...HIRAGANA, ...toKata(HIRAGANA), ...YOMI.keys()].flatMap((c) => [ask(c), yes(c)]);
