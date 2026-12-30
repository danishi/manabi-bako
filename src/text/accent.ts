/**
 * 読み上げのアクセント（高低）を、文に書いた印のとおりにする（純ロジック）。
 *
 * ひらがなだけの文では、読みの部品（chibi-yomi）がアクセントを推測しきれない（「いぬ」「つき」を平らに読む など）。
 * 子どもがまちがって覚えないよう、推測は使わず、読み上げ文に共通語のアクセントを書いておく。
 *
 * 書きかた:
 * - 「＼」= すぐ前の音から下がる（NHK の辞典などの下がり目）。例: `いぬ＼は` `ど＼れ` `たま＼ご`
 * - 印がなければ平板（下がらない）。例: `りんごは` `おなじ`
 * - 空白 = アクセントのまとまりの区切り。助詞は前のことばにつける（`つき＼を なぞ＼って`）
 */

/** 半角にそろえたあとの印（NFKC で ＼ → \ になる） */
const DROP = /[\\＼]/;

/** 音の低・高・下がり目（chibi-tts の値） */
const LOW = 1;
const HIGH = 2;
const FALL = 3;

/** 拍に分ける（きゃ・ティ などは 1 拍、っ・ん・ー も 1 拍） */
export const moraeOf = (kana: string): string[] => kana.match(/[ぁ-ゖァ-ヺー][ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ]?/g) ?? [];

/** ことばに下がり目を書きいれる。`accent` は辞典のアクセント番号（0 = 平板、1 = はじめの拍のあとで下がる） */
export function mark(kana: string, accent: number): string {
  const m = moraeOf(kana);
  if (accent > m.length) throw new Error(`${kana}: アクセント ${accent} は拍の数より大きい`);
  return accent ? `${m.slice(0, accent).join('')}＼${m.slice(accent).join('')}` : kana;
}

/** 「〜の」につづく形。さいごの拍で下がることばは、「の」がつくと平らになる（やま＼が、やまの） */
export const markNo = (kana: string, accent: number): string => `${mark(kana, accent > 1 && accent === moraeOf(kana).length ? 0 : accent)}の`;

const NUMBERS: [string, number][] = [['ゼロ', 1], ['いち', 2], ['に', 1], ['さん', 0], ['よん', 1], ['ご', 1], ['ろく', 2], ['なな', 1], ['はち', 2], ['きゅう', 1], ['じゅう', 1], ['じゅういち', 4], ['じゅうに', 3], ['じゅうさん', 1], ['じゅうよん', 3], ['じゅうご', 1], ['じゅうろく', 4], ['じゅうなな', 3], ['じゅうはち', 4], ['じゅうきゅう', 3], ['にじゅう', 1], ['にじゅういち', 5]];
/** 「〜だけ」につづく形。さいごの拍で下がることばは平らになる（くま＼が、くまだけ） */
export const markOnly = (kana: string, accent: number): string => `${mark(kana, accent > 1 && accent === moraeOf(kana).length ? 0 : accent)}だけ`;

/** 数の読み（0〜21） */
export const num = (n: number): string => mark(...NUMBERS[n]!);

/** 印をとった文（読みの部品と、端末の音声合成に渡す） */
export const unmarked = (text: string): string =>
  text
    // 「ハは」とつづくと読みまちがえるので、かな 1 文字のあとはあける
    .replace(/(^|\s)([ァ-ヴ])[\\＼](?=[ぁ-ん])/g, '$1$2 ')
    .replace(/[\\＼]/g, '');

/** 1 文を、まとまりごとの拍の高さにする。かなと印だけの文でなければ null */
export function pitchPlan(sentence: string): number[][] | null {
  const phrases = sentence.replace(/[。．！？!?…\s]+$/u, '').trim().split(/\s+/);
  const out: number[][] = [];
  for (const p of phrases) {
    const at = p.search(DROP);
    const kana = p.replace(DROP, '');
    const n = moraeOf(kana).length;
    if (!n || moraeOf(kana).join('') !== kana) return null;
    const accent = at < 0 ? 0 : moraeOf(p.slice(0, at)).length;
    out.push(Array.from({ length: n }, (_, i) => (accent && i === accent - 1 ? FALL : accent && i >= accent ? LOW : i === 0 && n > 1 ? LOW : HIGH)));
  }
  return out;
}

export interface Layer {
  symbols: string[];
  pitch: number[];
}

const MORA_END = new Set(['a', 'i', 'u', 'e', 'o', 'N', 'cl']);
const SP = '<sp>';

/** 読みの部品が出した音のならびに、書いておいた高さを当てはめる。拍の数が合わなければ null */
export function applyPitch(layer: Layer, plan: number[][]): Layer | null {
  const symbols: string[] = [];
  const pitch: number[] = [];
  let phrase = 0;
  let mora = 0;
  layer.symbols.forEach((s, i) => {
    // 区切りは、書いておいた空白のところに入れなおす
    if (s === SP) return;
    if (!/^[a-zA-Z]+$/.test(s)) {
      symbols.push(s);
      pitch.push(layer.pitch[i]!);
      return;
    }
    if (phrase < plan.length && mora === plan[phrase]!.length) {
      phrase++;
      mora = 0;
      symbols.push(SP);
      pitch.push(0);
    }
    symbols.push(s);
    pitch.push(plan[phrase]?.[mora] ?? 0);
    if (MORA_END.has(s)) mora++;
  });
  return phrase === plan.length - 1 && mora === plan[phrase]!.length ? { symbols, pitch } : null;
}
