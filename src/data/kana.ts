/** 出す順番（行ごと）。レベルが上がると行が増える */
const BASIC = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'やゆよらりるれろ', 'わをん'];
const DAKU = ['がぎぐげござじずぜぞ', 'だでどばびぶべぼ', 'ぱぴぷぺぽ'];
const ROWS = [...BASIC, ...DAKU];

export const HIRAGANA = ROWS.join('');

/**
 * 音だけでは区別できない文字（を＝お）は、聞きとりの問題に出さない。
 * ぢ・づ（＝じ・ず）は、はじめから ROWS に入れていない。
 */
const SAME_SOUND = new Set(['を']);

export type Script = 'hira' | 'kata';

export const toKata = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCodePoint(c.codePointAt(0)! + 0x60));

/** 1: な行まで、2・3: 清音ぜんぶ、4 から: 濁音・半濁音も */
export function kanaPool(script: Script, level: number): string[] {
  const rows = level <= 1 ? BASIC.slice(0, 5) : level <= 3 ? BASIC : ROWS;
  const list = [...rows.join('')].filter((c) => !SAME_SOUND.has(c));
  return script === 'kata' ? list.map(toKata) : list;
}

/** 形の似ている文字 */
const LOOKALIKE = {
  hira: ['あおぬめ', 'いりこ', 'うつらふ', 'えんそ', 'かやせ', 'きさちま', 'くへし', 'けはほにた', 'すむみ', 'てそひ', 'とを', 'なたは', 'ねれわる', 'まほもよ', 'ろるそ', 'ゆやか'],
  kata: ['アマヤム', 'イトノ', 'ウワフクラ', 'エユコヨ', 'オホネ', 'カヤセ', 'キモサ', 'ケクタ', 'シツンソノ', 'スヌネ', 'チテラ', 'ナメヌ', 'ニコミ', 'ハルレ', 'ヒセ', 'ルレリ', 'ロコヨ'],
};
/** ゛゜ をとった形（が・か、ば・ぱ・は を 似た文字とみなす） */
const base = (c: string) => c.normalize('NFD')[0]!;

export function lookalikes(script: Script, c: string, pool: readonly string[]): string[] {
  const b = base(c);
  const near = new Set(LOOKALIKE[script].filter((g) => g.includes(b)).join(''));
  return pool.filter((x) => x !== c && (base(x) === b || near.has(base(x))));
}
