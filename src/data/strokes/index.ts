import raw from './strokes.json';

/** 文字 → 書き順の線（109×109 のマス目の SVG パス） */
export const STROKES = raw as Record<string, string[]>;
