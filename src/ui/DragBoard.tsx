import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { audio } from '../audio/engine';
import { spark } from '../fx/particles';

export interface DragItem {
  id: string;
  /** はじめの場所と、はまる場所（盤面の座標。どちらも中心） */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** トレイにあるときの大きさの倍率 */
  shrink?: number;
}

/**
 * ピースを指ではこんで、はめる盤面（SVG 1 枚）。
 * 3 さいの指に合わせて、近くまで持っていけば吸いつく。はなした場所が遠ければ、もとの場所へもどる。
 */
export function DragBoard({ view, items, reach, slots, render, locked, hint, onPlace, onWrong, onDone, canPlace }: {
  view: { w: number; h: number };
  items: DragItem[];
  /** 吸いつく距離 */
  reach: number;
  slots: (placed: ReadonlySet<string>, glow: string | null) => ReactNode;
  render: (id: string, held: boolean, placed: boolean) => ReactNode;
  locked: boolean;
  hint: number;
  onPlace?: (id: string) => void;
  onWrong?: (id: string) => void;
  onDone: (at: { x: number; y: number }) => void;
  /** 同じ形のものが 2 つあるときなどに、ほかの置き場所をえらぶ */
  canPlace?: (id: string, p: { x: number; y: number }, placed: ReadonlySet<string>) => boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [placed, setPlaced] = useState<ReadonlySet<string>>(() => new Set());
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; dx: number; dy: number } | null>(null);
  /** つかんでいる指。ほかの指が盤面にふれても、無視する */
  const finger = useRef<number | null>(null);
  const [order, setOrder] = useState(() => items.map((i) => i.id));

  const local = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  const byId = (id: string) => items.find((i) => i.id === id)!;

  const down = (e: PointerEvent, id: string) => {
    if (locked || finger.current !== null || placed.has(id)) return;
    e.stopPropagation();
    finger.current = e.pointerId;
    svg.current!.setPointerCapture(e.pointerId);
    const p = local(e);
    const it = byId(id);
    audio.tap();
    // つかんだものを、いちばん上に描く
    setOrder((o) => [...o.filter((x) => x !== id), id]);
    setDrag({ id, x: it.from.x, y: it.from.y, dx: it.from.x - p.x, dy: it.from.y - p.y });
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== finger.current) return;
    const p = local(e);
    setDrag({ ...drag, x: p.x + drag.dx, y: p.y + drag.dy });
  };
  const cancel = (e: PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    finger.current = null;
    setDrag(null);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    finger.current = null;
    if (!drag) return;
    const it = byId(drag.id);
    const moved = Math.hypot(drag.x - it.from.x, drag.y - it.from.y);
    const hit = canPlace ? canPlace(drag.id, drag, placed) : Math.hypot(drag.x - it.to.x, drag.y - it.to.y) < reach;
    setDrag(null);
    if (!hit) {
      if (moved > reach * 0.8) {
        // ほかの場所の近くに置いたときだけ「ちがう」と伝える
        if (items.some((o) => o.id !== it.id && !placed.has(o.id) && Math.hypot(drag.x - o.to.x, drag.y - o.to.y) < reach)) onWrong?.(it.id);
        else audio.whoosh();
      }
      return;
    }
    const next = new Set(placed).add(it.id);
    setPlaced(next);
    const c = new DOMPoint(it.to.x, it.to.y).matrixTransform(svg.current!.getScreenCTM()!);
    if (next.size === items.length) onDone({ x: c.x, y: c.y });
    else {
      audio.snap();
      spark(c.x, c.y);
      onPlace?.(it.id);
    }
  };

  const glow = hint >= 1 ? order.find((id) => !placed.has(id)) ?? null : null;

  return (
    <svg ref={svg} className="drag-board" viewBox={`0 0 ${view.w} ${view.h}`} data-testid="drag-board" onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      {slots(placed, drag?.id ?? glow)}
      {order.map((id) => {
        const it = byId(id);
        const held = drag?.id === id;
        const inPlace = placed.has(id);
        const p = held ? drag! : inPlace ? it.to : it.from;
        const k = held || inPlace ? 1 : it.shrink ?? 1;
        return (
          <g
            key={id}
            className={`piece${held ? ' is-held' : ''}${inPlace ? ' is-in' : ''}${glow === id && !drag ? ' is-hint' : ''}`}
            style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : k})` }}
            data-testid="piece"
            data-to={`${it.to.x},${it.to.y}`}
            onPointerDown={(e) => down(e, id)}
          >
            {render(id, held, inPlace)}
          </g>
        );
      })}
    </svg>
  );
}
