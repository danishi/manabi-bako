import { KANJI, type Kanji } from '../../data/kanji';
import { mark, markNo } from '../../text/accent';

/** 1 文字の読み（き・ひ・め・て）は、助詞と読みまちがえないよう「」で書く */
export const yomi = (k: Pick<Kanji, 'yomi' | 'accent'>) => (k.yomi.length === 1 ? `「${k.yomi}」` : mark(k.yomi, k.accent));
export const askPic = (k: Kanji) => `この かんじは ${yomi(k)}。 え＼は ど＼れ？`;
export const askChar = (k: Kanji) => `${k.yomi.length === 1 ? `「${k.yomi}」の` : markNo(k.yomi, k.accent)} かんじは ど＼れ？`;
export const yes = (k: Kanji) => `${yomi(k)}！`;
export const itIs = (k: Kanji) => `それは ${yomi(k)}`;

export const all = () => KANJI.flatMap((k) => [askPic(k), askChar(k), yes(k), itIs(k)]);
