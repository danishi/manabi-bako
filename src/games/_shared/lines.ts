import { HIRAGANA, toKata } from '../../data/kana';
import { WORDS, type Word } from '../../data/words';
import { markNo } from '../../text/accent';

/** かなの遊びの読み上げ文（＼ と空白の意味は `src/text/accent.ts`） */
export const kanaLines = {
  ask: (c: string, w: Word | null) => `${w ? `${markNo(w.say, w.accent)} ` : ''}「${c}」は ど＼れ？`,
  yes: (c: string, w: Word | null) => `${w ? `${markNo(w.say, w.accent)} ` : ''}「${c}」！`,
  itIs: (c: string) => `それは 「${c}」`,
};

export const all = () => [
  ...[...HIRAGANA, ...toKata(HIRAGANA)].flatMap((c) => [kanaLines.ask(c, null), kanaLines.yes(c, null), kanaLines.itIs(c)]),
  ...WORDS.flatMap((w) => [kanaLines.ask(w.text[0]!, w), kanaLines.yes(w.text[0]!, w)]),
];
