import { useEffect, useMemo, useState } from 'react';
import { shuffle } from '../../sim/rng';
import { freshQuestion } from '../../state/fresh';
import { DragBoard, type DragItem } from '../../ui/DragBoard';
import { useWide } from '../../ui/useWide';
import * as lines from './lines';
import { makePieces, pieceTags } from './question';
import type { TurnProps } from '../types';
import { SHAPES, ShapeBlock } from './shapes';

/** おなじ形・おなじ大きさのあなに、つみきをはめる。むずかしくなると、あながななめになる */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const wide = useWide();
  const [q] = useState(() => {
    const pieces = freshQuestion('katachi', () => makePieces(level), pieceTags);
    return { pieces, holes: shuffle(pieces.map((p) => p.id)) };
  });
  const byId = (id: string) => q.pieces.find((p) => p.id === id)!;
  useEffect(() => {
    api.ask(q.pieces.some((p) => p.size > 1) ? lines.ASK_SIZE : lines.ASK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { view, items } = useMemo(() => {
    const n = q.pieces.length;
    // 縦長: あなが上、つみきが下。横長: あなが左、つみきが右
    const cols = n <= 4 ? 2 : n <= 6 ? 3 : wide ? 3 : 4;
    const rows = Math.ceil(n / cols);
    const cw = 46;
    const place = (i: number, w: number) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? n - row * cols : cols;
      return { x: w / 2 + ((i % cols) - (inRow - 1) / 2) * cw, y: 28 + row * 46 };
    };
    const w = Math.max(cols * cw + 8, 104);
    const h = rows * 46 + 12;
    const size = wide ? { w: w * 2 + 12, h } : { w, h: h * 2 + 10 };
    const list: DragItem[] = q.pieces.map((p, i) => {
      const f = place(i, w);
      const t = place(q.holes.indexOf(p.id), w);
      return { id: p.id, to: t, from: wide ? { x: f.x + w + 12, y: f.y } : { x: f.x, y: f.y + h + 10 }, shrink: 0.92 };
    });
    return { view: size, items: list };
  }, [q, wide]);
  const panel = wide ? { w: (view.w - 12) / 2, h: view.h } : { w: view.w, h: (view.h - 10) / 2 };

  return (
    <DragBoard
      view={view}
      items={items}
      reach={22}
      locked={locked}
      hint={hint}
      onPlace={(id) => api.ask(lines.placed(byId(id).shape))}
      onWrong={(id) => api.miss({ say: lines.itIs(byId(id).shape) })}
      onDone={(at) => api.correct({ ...at, say: lines.DONE })}
      slots={(placed, glow) => (
        <>
          <rect x="1" y="1" width={panel.w - 2} height={panel.h - 2} rx="9" fill="#fff" />
          {items.map((it) => {
            const p = byId(it.id);
            return (
              <g key={it.id} transform={`translate(${it.to.x} ${it.to.y}) rotate(${p.turn}) scale(${p.size})`} className={glow === it.id && !placed.has(it.id) && hint >= 1 ? 'hole is-glow' : 'hole'}>
                <path d={SHAPES[p.shape].d} fill="#4b3f73" stroke="#4b3f73" strokeWidth="4" strokeLinejoin="round" />
                <path d={SHAPES[p.shape].d} fill="#372c5c" transform="translate(0 -1)" />
              </g>
            );
          })}
        </>
      )}
      render={(id, held, placed) => {
        const p = byId(id);
        return (
          <g className="piece-turn" style={{ transform: `rotate(${held || placed ? p.turn : 0}deg) scale(${p.size})` }}>
            {/* 小さいつみきも、指でつかみやすいように */}
            <circle r={22 / p.size} fill="transparent" />
            <ShapeBlock id={p.shape} happy={placed} />
          </g>
        );
      }}
    />
  );
}
