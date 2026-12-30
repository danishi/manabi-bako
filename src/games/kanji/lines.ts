import { COMPOUNDS, KANJI, type Kanji } from '../../data/kanji';
import { mark, markNo } from '../../text/accent';
import type { KanjiQuestion } from './question';

/** のばす音で読ませたい読み（「ぎょう」「こう」を「ぎょ・う」と切って読まないように） */
const SAY: Record<string, string> = { にんぎょう: 'にんぎょー', ひこうき: 'ひこーき' };
const spoken = (y: string) => SAY[y] ?? y;

/** 1 文字の読み（き・ひ・め・て）は、助詞と読みまちがえないよう「」で書く */
export const yomi = (k: Pick<Kanji, 'yomi' | 'accent'>) => (k.yomi.length === 1 ? `「${k.yomi}」` : mark(spoken(k.yomi), k.accent));

export function ask({ mode, target: k }: Pick<KanjiQuestion, 'mode' | 'target'>): string {
  if (mode === 'pic') return 'この かんじの え＼は ど＼れ？';
  if (mode === 'yomi') return 'この かんじは な＼んて よ＼むかな？';
  return `${k.yomi.length === 1 ? `「${k.yomi}」の` : markNo(spoken(k.yomi), k.accent)} かんじは ど＼れ？`;
}
export const yes = (k: Kanji) => `${yomi(k)}！`;
export const itIs = (k: Kanji) => `それは ${yomi(k)}`;

export const all = () => [...KANJI, ...COMPOUNDS].flatMap((k) => [ask({ mode: 'pic', target: k }), ask({ mode: 'yomi', target: k }), ask({ mode: 'char', target: k }), yes(k), itIs(k)]);
