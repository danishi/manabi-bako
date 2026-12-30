import { useEffect, useMemo, useState } from 'react';
import { shuffle } from '../../sim/rng';
import { DragBoard, type DragItem } from '../../ui/DragBoard';
import { useWide } from '../../ui/useWide';
import * as lines from './lines';
import type { TurnProps } from '../types';
import { SHAPES, ShapeBlock, type ShapeId } from './shapes';

/** おなじ形のあなに、つみきをはめる */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const wide = useWide();
  const [q] = useState(() => {
    const all = Object.keys(SHAPES) as ShapeId[];
    const pool = level <= 1 ? all.slice(0, 5) : all;
    const ids = shuffle(pool).slice(0, [2, 3, 4, 5, 6][Math.min(4, level - 1)]);
    return { ids, holes: shuffle(ids) };
  });
  useEffect(() => {
    api.ask(lines.ASK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { view, items } = useMemo(() => {
    const n = q.ids.length;
    // 縦長: あなが上、つみきが下。横長: あなが左、つみきが右
    const cols = n <= 2 ? n : n <= 4 ? 2 : 3;
    const rows = Math.ceil(n / cols);
    const cw = 48;
    const place = (i: number, w: number) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? n - row * cols : cols;
      return { x: w / 2 + ((i % cols) - (inRow - 1) / 2) * cw, y: 28 + row * 46 };
    };
    const w = Math.max(cols * cw + 8, 104);
    const h = rows * 46 + 12;
    const size = wide ? { w: w * 2 + 12, h } : { w, h: h * 2 + 10 };
    const list: DragItem[] = q.ids.map((id, i) => {
      const f = place(i, w);
      const t = place(q.holes.indexOf(id), w);
      return { id, to: t, from: wide ? { x: f.x + w + 12, y: f.y } : { x: f.x, y: f.y + h + 10 }, shrink: 0.92 };
    });
    return { view: size, items: list };
  }, [q, wide]);
  const panel = wide ? { w: (view.w - 12) / 2, h: view.h } : { w: view.w, h: (view.h - 10) / 2 };

  return (
    <DragBoard
      view={view}
      items={items}
      reach={24}
      locked={locked}
      hint={hint}
      onPlace={(id) => api.ask(lines.placed(id as ShapeId))}
      onWrong={(id) => api.miss({ say: lines.itIs(id as ShapeId) })}
      onDone={(at) => api.correct({ ...at, say: lines.DONE })}
      slots={(placed, glow) => (
        <>
          <rect x="1" y="1" width={panel.w - 2} height={panel.h - 2} rx="9" fill="#fff" />
          {items.map((it) => (
            <g key={it.id} transform={`translate(${it.to.x} ${it.to.y})`} className={glow === it.id && !placed.has(it.id) && hint >= 1 ? 'hole is-glow' : 'hole'}>
              <path d={SHAPES[it.id as ShapeId].d} fill="#4b3f73" stroke="#4b3f73" strokeWidth="4" strokeLinejoin="round" />
              <path d={SHAPES[it.id as ShapeId].d} fill="#372c5c" transform="translate(0 -1)" />
            </g>
          ))}
        </>
      )}
      render={(id, _held, placed) => <ShapeBlock id={id as ShapeId} happy={placed} />}
    />
  );
}
