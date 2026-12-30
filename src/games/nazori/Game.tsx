import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { audio } from '../../audio/engine';
import { KANJI } from '../../data/kanji';
import { STROKES } from '../../data/strokes';
import { wordsFor } from '../../data/words';
import { spark } from '../../fx/particles';
import { pickItem } from '../../sim/learn';
import { advance, dist, strokeDone, TOLERANCE, type Pt } from '../../sim/trace';
import { useProgress } from '../../state/progress';
import type { TurnProps } from '../types';

/** 画数が少なく、まっすぐなものから順に */
const SETS = [
  [...'しつくへのいこうりとってハノフニ一二三'].filter((c) => c !== 'っ'),
  [...'けにたもかすさちらろエイトリロコ川山'],
  [...'あおきせそなはひみよんアカサタナマ木口'],
  [...'えぬねふほまむめやゆるれわテネホミモラ月日人'],
  [...'火水目手犬花雨虫車石'],
];
export const NAZORI_MAX_LEVEL = SETS.length;

const YOMI = new Map([...KANJI.map((k) => [k.char, k.yomi] as const), ['一', 'いち'], ['二', 'に'], ['三', 'さん'], ['日', 'ひ']]);
const nameOf = (c: string) => YOMI.get(c) ?? `「${c}」`;

const recent: string[] = [];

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

/** 書き順どおりに、星を指でひっぱってなぞる。進むほど音がドレミとのぼる */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const [char] = useState(() => {
    const pool = SETS.slice(Math.max(0, level - 2), level).flat();
    const c = pickItem(pool, (k) => `w:${k}`, useProgress.getState().items, recent);
    recent.push(c);
    if (recent.length > 4) recent.shift();
    return c;
  });
  const strokes = STROKES[char]!;
  const points = useMemo(() => strokes.map(samplePath), [strokes]);
  const [stroke, setStroke] = useState(0);
  const [at, setAt] = useState(0);
  const pos = useRef({ stroke: 0, at: 0, notes: 0, finger: null as number | null });
  const svg = useRef<SVGSVGElement>(null);
  const word = wordsFor(char)[0] ?? KANJI.find((k) => k.char === char);

  useEffect(() => {
    api.ask(`${nameOf(char)} を なぞって みよう！`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toLocal = (e: PointerEvent): Pt => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const toScreen = (p: Pt): Pt => new DOMPoint(p.x, p.y).matrixTransform(svg.current!.getScreenCTM()!);

  const move = (e: PointerEvent) => {
    const s = pos.current;
    const line = points[s.stroke];
    if (!line || locked || s.finger !== e.pointerId) return;
    const next = advance(line, s.at, toLocal(e));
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
    } else api.correct({ x: end.x, y: end.y, key: `w:${char}`, say: word ? `${'text' in word ? `${word.text} の ` : ''}${nameOf(char)}！` : `${nameOf(char)}！` });
  };

  const release = (e: PointerEvent) => {
    if (pos.current.finger === e.pointerId) pos.current.finger = null;
  };

  const line = points[stroke];
  const head = line?.[at];
  const guide = line ? `M${line.map((p) => `${p.x} ${p.y}`).join('L')}` : '';

  return (
    <div className="nazori">
      <svg
        ref={svg}
        viewBox="0 0 109 109"
        className={`nazori-board${locked ? ' is-done' : ''}`}
        data-testid="nazori"
        data-char={char}
        onPointerDown={(e) => {
          if (pos.current.finger !== null || !line || !head) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          // 星のちかくから始めたときだけ進む。遠いときは、星がはねて場所を教える
          if (dist(toLocal(e), head) <= TOLERANCE * 1.4) {
            pos.current.finger = e.pointerId;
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
      {word ? <div className="nazori-pic" aria-hidden>{word.pic}</div> : null}
    </div>
  );
}
