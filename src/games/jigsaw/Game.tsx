import { useEffect, useId, useMemo, useState } from 'react';
import { pick, shuffle } from '../../sim/rng';
import { freshQuestion } from '../../state/fresh';
import { DragBoard, type DragItem } from '../../ui/DragBoard';
import { useWide } from '../../ui/useWide';
import * as lines from './lines';
import type { TurnProps } from '../types';
import { cut, outline, STAGES } from './cut';
import { PICTURES } from './pictures';

const SIZE = 120;

/** 絵をピースに分けて、もとにもどす。うすい下絵があるので、それに合わせればよい */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const uid = useId();
  const wide = useWide();
  const [q] = useState(() => {
    const { grid: [cols, rows], ghost } = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
    const pic = freshQuestion('jigsaw', () => pick(PICTURES), (p) => [{ key: p.name, gap: PICTURES.length - 2 }]);
    const cells = cut(cols, rows);
    return { pic, cols, rows, ghost, cells, tray: shuffle(cells.map((_, i) => i)) };
  });
  useEffect(() => {
    api.ask(lines.ask(q.pic));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pw = SIZE / q.cols;
  const ph = SIZE / q.rows;
  const { view, items } = useMemo(() => {
    const n = q.cells.length;
    const pad = 8;
    // トレイ: 縦長なら下に横ならび、横長なら右に
    const per = wide ? (n <= 4 ? 2 : n <= 9 ? 3 : 4) : n <= 4 ? n : n <= 9 ? 3 : 4;
    const lines = Math.ceil(n / per);
    const span = SIZE + pad * 2;
    const shrink = Math.min(1, wide ? (n <= 4 ? 0.72 : n <= 9 ? 0.8 : 0.84) : n <= 2 ? 0.78 : n <= 4 ? 0.44 : n <= 6 ? 0.8 : n <= 9 ? 0.72 : 0.78);
    const stepX = wide ? (n <= 4 ? 56 : n <= 9 ? 42 : 34) : span / per;
    const stepY = Math.max(ph * shrink + (n > 6 ? 8 : 12), n > 9 ? 30 : 34);
    const trayW = wide ? per * stepX + 4 : span;
    const trayH = wide ? span : lines * stepY + 8;
    const list: DragItem[] = q.cells.map((c, i) => {
      const k = q.tray[i]!;
      const line = Math.floor(k / per);
      const inLine = line === lines - 1 ? n - line * per : per;
      const x = ((k % per) - (inLine - 1) / 2) * stepX;
      return {
        id: c.id,
        to: { x: pad + (c.col + 0.5) * pw, y: pad + (c.row + 0.5) * ph },
        from: wide
          ? { x: span + trayW / 2 + x, y: span / 2 + (line - (lines - 1) / 2) * Math.min(stepY + 4, span / lines) }
          : { x: span / 2 + x, y: span + 4 + (line + 0.5) * stepY },
        shrink,
      };
    });
    return { view: wide ? { w: span + trayW, h: span } : { w: span, h: span + trayH }, items: list };
  }, [q, wide, pw, ph]);

  return (
    <DragBoard
      view={view}
      items={items}
      reach={Math.min(pw, ph) * 0.62}
      locked={locked}
      hint={hint}
      onWrong={() => api.miss()}
      onDone={(at) => api.correct({ ...at, say: lines.yes(q.pic) })}
      slots={(placed, glow) => (
        <>
          <defs>
            <clipPath id={`${uid}all`}><rect width={SIZE} height={SIZE} rx="5" /></clipPath>
            {q.cells.map((c) => <clipPath key={c.id} id={`${uid}${c.id}`}><path d={outline(pw, ph, c.tabs)} /></clipPath>)}
          </defs>
          <rect x="2" y="2" width={SIZE + 12} height={SIZE + 12} rx="9" fill="#fff" />
          <g transform="translate(8 8)" clipPath={`url(#${uid}all)`} opacity={locked ? 1 : q.ghost} className="jig-base">{q.pic.art}</g>
          {q.cells.map((c, i) => (
            <path key={c.id} d={outline(pw, ph, c.tabs)} transform={`translate(${items[i]!.to.x} ${items[i]!.to.y})`} className={`jig-slot${glow === c.id && !placed.has(c.id) && hint >= 1 ? ' is-glow' : ''}`} />
          ))}
        </>
      )}
      render={(id) => {
        const c = q.cells.find((k) => k.id === id)!;
        const d = outline(pw, ph, c.tabs);
        return (
          <>
            <path d={d} fill="#fff" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" className="jig-edge" />
            <g clipPath={`url(#${uid}${id})`}><g transform={`translate(${-(c.col + 0.5) * pw} ${-(c.row + 0.5) * ph})`}>{q.pic.art}</g></g>
          </>
        );
      }}
    />
  );
}
