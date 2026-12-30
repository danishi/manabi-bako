import type { CSSProperties } from 'react';
import { Glyph } from './Glyph';

/** 書き順の線で描く文字を、横にならべる（漢字のことば など） */
export function GlyphText({ text, width, draw }: { text: string; width?: number; draw?: boolean }) {
  const chars = [...text];
  if (chars.length === 1) return <Glyph char={text} width={width} draw={draw} />;
  return (
    <span className="glyph-text" style={{ '--len': chars.length } as CSSProperties}>
      {chars.map((c, i) => <Glyph key={i} char={c} width={width} draw={draw} />)}
    </span>
  );
}
