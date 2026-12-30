import type { CSSProperties } from 'react';
import { STROKES } from '../data/strokes';

/**
 * 文字を書き順の線（KanjiVG）で描く。どの端末でも同じ、教科書に近い形になる
 * （「き」「さ」「ふ」などは、端末のフォントだと手書きと形がちがう）。
 */
export function Glyph({ char, width = 9, className, style, draw }: { char: string; width?: number; className?: string; style?: CSSProperties; draw?: boolean }) {
  const strokes = STROKES[char];
  if (!strokes) return <span className={className} style={style}>{char}</span>;
  return (
    <svg viewBox="6 6 97 97" className={`glyph${draw ? ' glyph-draw' : ''}${className ? ` ${className}` : ''}`} style={style} role="img" aria-label={char}>
      {strokes.map((d, i) => (
        <path key={i} d={d} strokeWidth={width} pathLength={1} style={draw ? { animationDelay: `${i * 0.16}s` } : undefined} />
      ))}
    </svg>
  );
}

/** 数字（10 は 2 文字ならべる） */
export function Num({ n, width = 10 }: { n: number; width?: number }) {
  const s = String(n);
  if (s.length === 1) return <Glyph char={s} width={width} />;
  return (
    <span className="num2" role="img" aria-label={s}>
      {[...s].map((c, i) => <Glyph key={i} char={c} width={width} />)}
    </span>
  );
}
