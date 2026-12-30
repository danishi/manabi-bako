import { HIRAGANA, toKata } from '../../data/kana';
import { WORDS, type Word } from '../../data/words';
import { mark, markNo } from '../../text/accent';
import type { KanaQuestion } from './kanaQuestion';

const say = (w: Word) => mark(w.say, w.accent);

/** かなの遊びの読み上げ文（＼ と空白の意味は `src/text/accent.ts`） */
export const kanaLines = {
  ask: (q: Pick<KanaQuestion, 'mode' | 'target' | 'word'>) => {
    const w = q.word;
    if (!w || q.mode === 'find') return `「${q.target}」は ど＼れ？`;
    if (q.mode === 'first') return `${say(w)}。 はじめの も＼じは ど＼れ？`;
    if (q.mode === 'last') return `${say(w)}。 さ＼いごの も＼じは ど＼れ？`;
    if (q.mode === 'middle') return `${say(w)}。 ぬけて いる も＼じは ど＼れ？`;
    if (q.mode === 'spell') return `じゅんばんに さわって ${say(w)}を つくろ＼う！`;
    return 'な＼んて か＼いて あ＼るかな？';
  },
  yes: (q: Pick<KanaQuestion, 'target' | 'word'>) => `${q.word ? `${markNo(q.word.say, q.word.accent)} ` : ''}「${q.target}」！`,
  itIs: (c: string) => `それは 「${c}」`,
  word: (w: Word) => `${say(w)}！`,
  itIsWord: (w: Word) => `それは ${say(w)}`,
};

const MODES = ['first', 'middle', 'last', 'spell', 'read'] as const;
export const all = () => [
  ...[...HIRAGANA, ...toKata(HIRAGANA)].flatMap((c) => [kanaLines.ask({ mode: 'find', target: c, word: null }), kanaLines.yes({ target: c, word: null }), kanaLines.itIs(c)]),
  ...WORDS.flatMap((w) => [...MODES.map((mode) => kanaLines.ask({ mode, target: w.text, word: w })), kanaLines.yes({ target: w.text[0]!, word: w }), kanaLines.word(w), kanaLines.itIsWord(w)]),
];
