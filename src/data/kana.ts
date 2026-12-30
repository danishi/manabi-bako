/** 出す順番（行ごと）。レベルが上がると行が増える */
const ROWS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'やゆよらりるれろ', 'わをん', 'がぎぐげござじずぜぞ', 'だでどばびぶべぼ', 'ぱぴぷぺぽ'];

export const HIRAGANA = ROWS.join('');
export const KANA_MAX_LEVEL = ROWS.length;

/**
 * 音だけでは区別できない文字（を＝お）は、聞きとりの問題に出さない。
 * ぢ・づ（＝じ・ず）は、はじめから ROWS に入れていない。
 */
const SAME_SOUND = new Set(['を']);

export type Script = 'hira' | 'kata';

export const toKata = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCodePoint(c.codePointAt(0)! + 0x60));

export function kanaPool(script: Script, level: number): string[] {
  const list = [...ROWS.slice(0, Math.max(1, Math.min(ROWS.length, level + 1))).join('')].filter((c) => !SAME_SOUND.has(c));
  return script === 'kata' ? list.map(toKata) : list;
}

/** えらぶ数: 3 → 4 → 6 */
export const choiceCount = (level: number) => (level <= 2 ? 3 : level <= 5 ? 4 : 6);
