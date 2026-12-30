import { KANJI } from '../../data/kanji';
import { spellable, wordsFor, WORDS } from '../../data/words';
import { mark, markNo } from '../../text/accent';
import { yomi } from '../kanji/lines';
import { NAZORI_CHARS, type TraceQuestion } from './question';

const EXTRA = [['一', 'いち', 2], ['二', 'に', 1], ['三', 'さん', 0], ['日', 'ひ', 0]] as const;
const YOMI = new Map([...KANJI.map((k) => [k.char, yomi(k)] as const), ...EXTRA.map(([c, y, a]) => [c, yomi({ yomi: y, accent: a })] as const)]);

function nameOf(text: string): string {
  const w = text.length > 1 ? WORDS.find((x) => x.text === text) : undefined;
  return w ? mark(w.say, w.accent) : YOMI.get(text) ?? `「${text}」`;
}
type Q = Pick<TraceQuestion, 'text'>;
export const ask = (q: Q) => (q.text.length > 1 ? `${nameOf(q.text)}って か＼いて みよ＼う！` : `${nameOf(q.text)}を なぞ＼って みよ＼う！`);
export const yes = (q: Q) => {
  const w = q.text.length === 1 ? wordsFor(q.text)[0] : undefined;
  return `${w ? `${markNo(w.say, w.accent)} ` : ''}${nameOf(q.text)}！`;
};

export const all = () => [...NAZORI_CHARS, ...[...spellable('hira', 2, 3), ...spellable('kata', 2, 3)].map((w) => w.text)].flatMap((text) => [ask({ text }), yes({ text })]);
