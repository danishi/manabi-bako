import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { audio } from '../../audio/engine';
import { STROKES } from '../../data/strokes';
import { spark } from '../../fx/particles';
import { dist, follow, strokeDone, TOLERANCE, type Pt } from '../../sim/trace';
import { freshQuestion } from '../../state/fresh';
import { useProgress } from '../../state/progress';
import { Glyph } from '../../ui/Glyph';
import * as lines from './lines';
import { makeTrace, traceTags } from './question';
import type { TurnProps } from '../types';

function samplePath(d: string): Pt[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  const len = path.getTotalLength();
  const n = Math.max(4, Math.round(len / 3));
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = path.getPointAtLength((len * i) / n);
    return { x: p.x, y: p.y };
  });
}

/** 書き順どおりに、星を指でひっぱってなぞる。むずかしくなると、ことばを 1 文字ずつ書く */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const [q] = useState(() => freshQuestion('nazori', () => makeTrace(level, useProgress.getState().items), traceTags));
  const [n, setN] = useState(0);
  useEffect(() => {
    api.ask(lines.ask(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const chars = [...q.text];
  return (
    <div className="nazori">
      <Trace
        key={n}
        char={chars[n]!}
        hint={hint}
        locked={locked}
        onDone={(at) => {
          if (n + 1 === chars.length) return api.correct({ ...at, key: chars.length === 1 ? `w:${q.text}` : undefined, say: lines.yes(q) });
          audio.snap();
          spark(at.x, at.y);
          window.setTimeout(() => setN(n + 1), 450);
        }}
      />
      {chars.length > 1 ? <div className="nazori-word" aria-hidden>{chars.map((c, i) => <span key={i} className={i < n || locked ? 'on' : i === n ? 'now' : ''}><Glyph char={c} width={10} /></span>)}</div> : null}
      {q.pic ? <div className="nazori-pic" aria-hidden>{q.pic}</div> : null}
    </div>
  );
}

function Trace({ char, hint, locked, onDone }: { char: string; hint: number; locked: boolean; onDone: (at: Pt) => void }) {
  const strokes = STROKES[char]!;
  const points = useMemo(() => strokes.map(samplePath), [strokes]);
  const [stroke, setStroke] = useState(0);
  const [at, setAt] = useState(0);
  const pos = useRef({ stroke: 0, at: 0, notes: 0, finger: null as number | null, last: null as Pt | null });
  const svg = useRef<SVGSVGElement>(null);

  const toLocal = (e: { clientX: number; clientY: number }): Pt => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const toScreen = (p: Pt): Pt => new DOMPoint(p.x, p.y).matrixTransform(svg.current!.getScreenCTM()!);

  const move = (e: PointerEvent) => {
    const s = pos.current;
    const line = points[s.stroke];
    if (!line || locked || s.finger !== e.pointerId) return;
    // ブラウザがまとめて届けた、途中の位置も使う（iOS の古い Safari にはない）
    const steps = e.nativeEvent.getCoalescedEvents?.() ?? [];
    let next = s.at;
    for (const step of steps.length ? steps : [e]) {
      const p = toLocal(step);
      next = follow(line, next, s.last ?? p, p);
      s.last = p;
    }
    if (next === s.at) return;
    // 線の上を進むたびに 1 音ずつ上がる
    const notes = Math.floor(next / 3);
    if (notes !== s.notes) {
      s.notes = notes;
      audio.scale([0, 1, 2, 4, 5][notes % 5]! + 7 * Math.floor((notes % 10) / 5), 'pluck', undefined, 0.24);
    }
    s.at = next;
    setAt(next);
    if (!strokeDone(line, next)) return;
    const end = toScreen(line.at(-1)!);
    s.stroke++;
    s.at = 0;
    s.notes = 0;
    s.finger = null;
    setStroke(s.stroke);
    setAt(0);
    if (s.stroke < points.length) {
      audio.snap();
      spark(end.x, end.y);
    } else onDone({ x: end.x, y: end.y });
  };

  const release = (e: PointerEvent) => {
    if (pos.current.finger === e.pointerId) pos.current.finger = null;
  };

  const line = points[stroke];
  const head = line?.[at];
  const guide = line ? `M${line.map((p) => `${p.x} ${p.y}`).join('L')}` : '';

  return (
      <svg
        ref={svg}
        viewBox="0 0 109 109"
        className={`nazori-board${stroke >= strokes.length ? ' is-done' : ''}`}
        data-testid="nazori"
        data-char={char}
        onPointerDown={(e) => {
          if (pos.current.finger !== null || !line || !head) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          // 星のちかくから始めたときだけ進む。遠いときは、星がはねて場所を教える
          if (dist(toLocal(e), head) <= TOLERANCE * 1.4) {
            pos.current.finger = e.pointerId;
            pos.current.last = null;
            audio.tap();
            move(e);
          } else audio.pop(0.15);
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <rect x="2" y="2" width="105" height="105" rx="12" fill="#fff" />
        <path d="M54.5 8v93M8 54.5h93" stroke="#e7e2f3" strokeWidth="1" strokeDasharray="3 3" />
        {strokes.map((d, i) => <path key={i} d={d} className="nz-base" />)}
        {strokes.slice(0, stroke).map((d, i) => <path key={i} d={d} className="nz-ink" />)}
        {line && head ? (
          <>
            <path d={guide} className="nz-now" />
            <path d={`M${line.slice(0, at + 1).map((p) => `${p.x} ${p.y}`).join('L')}`} className="nz-ink" />
            <circle cx={line.at(-1)!.x} cy={line.at(-1)!.y} r="3.4" className="nz-goal" />
            {hint > 0 && at === 0 ? (
              <circle r="6" className="nz-ghost"><animateMotion dur="1.6s" repeatCount="indefinite" path={guide} /></circle>
            ) : null}
            <g transform={`translate(${head.x} ${head.y})`}>
              <path className="nz-star" d="M0 -10L2.9 -3.6L9.5 -3L4.6 1.5L6 8L0 4.7L-6 8L-4.6 1.5L-9.5 -3L-2.9 -3.6z" />
            </g>
          </>
        ) : null}
      </svg>
  );
}
