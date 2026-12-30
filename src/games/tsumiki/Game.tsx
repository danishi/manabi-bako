import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { makeSum, numberChoices, type Sum } from '../../sim/math';
import { freshQuestion } from '../../state/fresh';
import { Face, Springy, mat, roundedBox, useFitCamera } from '../../three/kit';
import { useScene3D } from '../../three/tunnel';
import { Num } from '../../ui/Glyph';
import { NumberKeys } from '../_shared/NumberKeys';
import * as lines from './lines';
import type { TurnProps } from '../types';

const A = '#f0503c';
const B = '#2e7fe0';

/**
 * つみきで、たし算・ひき算・「いくつで 10 になる？」。
 * はじめのうちは、つみきを自分でうごかしてから答える。なれてきたら、見て（または頭の中で）答える。
 */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [q] = useState(() =>
    freshQuestion('tsumiki', () => {
      const s = makeSum(level, turn);
      return { ...s, choices: numberChoices(s.answer, 4, 18) };
    }, (s) => [{ key: `${s.op}${s.a},${s.b}`, gap: 24 }, { key: `pair${[s.a, s.b].sort().join()}`, gap: 6 }, { key: `=${s.answer}`, gap: 1 }]),
  );
  /** うごかし終わったつみきの数 */
  const [moved, setMoved] = useState(0);
  const m = useRef(0);
  const timer = useRef(0);
  const ready = !q.handsOn || moved === q.b;

  useEffect(() => {
    api.ask(lines.ask(q));
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!q.handsOn || locked || m.current >= q.b) return;
    m.current++;
    setMoved(m.current);
    audio.scale(q.op === '+' ? q.a + m.current - 1 : q.a - m.current, 'marimba');
    if (q.op === '-') audio.whoosh();
    spark(e.nativeEvent.clientX, e.nativeEvent.clientY, q.op === '+' ? B : A);
    if (m.current === q.b) timer.current = window.setTimeout(() => api.ask(lines.howMany(q)), 350);
  };
  // 自分でうごかさない問題では、こたえたときに つみきがうごいて、たしかめになる
  useScene3D(<TowerScene q={q} moved={locked ? q.b : moved} hint={ready ? 0 : hint} happy={locked} onTap={tap} />);

  const blank = (n: number, asked: boolean, color: string) =>
    asked ? <b className={locked ? 'sum-ans' : 'sum-q'}>{locked ? <Num n={n} /> : '？'}</b> : <b style={{ background: color }}><Num n={n} /></b>;
  return (
    <>
      <div className="sum" aria-hidden>
        <b style={{ background: A }}><Num n={q.a} /></b>
        <i>{q.op === '-' ? '−' : '＋'}</i>
        {blank(q.b, q.op === '?', q.op === '-' ? '#8b83a6' : B)}
        <i>＝</i>
        {blank(q.c, q.op !== '?', '#4b3f73')}
      </div>
      <NumberKeys choices={q.choices} answer={q.answer} hint={hint} locked={locked} show={ready} onPick={(n, ok, at) => (ok ? api.correct({ ...at, say: lines.yes(q) }) : api.miss({ say: lines.itIs(n) }))} />
    </>
  );
}

const STEP = 1.12;
/** 5 こで 1 列。6 こめからは、となりの列に積む（5 のまとまりが見える） */
const slot = (i: number, x: number): [number, number, number] => [x + Math.floor(i / 5) * STEP, 0.5 + (i % 5) * 1.02, 0];
const cols = (n: number) => Math.ceil(n / 5);

const Block = ({ color, happy }: { color: string; happy: boolean }) => (
  <>
    <mesh castShadow receiveShadow geometry={roundedBox(1, 1, 1)} material={mat(color)} name="block" />
    <Face happy={happy} z={0.52} size={0.86} />
  </>
);

/** 「いくつで」の、まだないつみき */
const Ghost = () => (
  <mesh geometry={roundedBox(0.94, 0.94, 0.94)}>
    <meshStandardMaterial color="#ffffff" transparent opacity={0.42} depthWrite={false} />
  </mesh>
);

function TowerScene({ q, moved, hint, happy, onTap }: { q: Sum; moved: number; hint: number; happy: boolean; onTap: (e: ThreeEvent<PointerEvent>) => void }) {
  const tall = Math.min(5, Math.max(q.a, q.c));
  // 左の塔（たしたあとの大きさ）と、右の山のはば
  const left = cols(Math.max(q.a, q.c)) * STEP;
  const right = q.op === '+' ? cols(q.b) * STEP + 0.7 : 0;
  const width = left + right;
  // 上に式、下に数のボタンが重なるので、塔は画面のまん中 45% におさめる
  useFitCamera(Math.max(4, width + 1.2), Math.max(6.4, (tall * 1.02) / 0.42), [0, tall * 0.51 - 0.1, 0], 0.2);
  const ax = -width / 2 + STEP / 2;
  const bx = ax + left + 0.7;
  return (
    <>
      {Array.from({ length: q.a }, (_, i) => {
        // ひき算: 上から順に、右のほうへとんでいく
        const gone = q.op === '-' && i >= q.a - moved;
        const p = slot(i, ax);
        return (
          <Springy key={`a${i}`} from={[p[0], 9 + i * 0.6, 0]} to={gone ? [14, 7, -3] : p} delay={0.05 + i * 0.045} hop={happy ? 100 : q.op === '-' && i === q.a - moved - 1 ? hint : 0} onTap={q.op === '-' ? onTap : undefined}>
            <Block color={A} happy={happy} />
          </Springy>
        );
      })}
      {q.op === '+'
        ? Array.from({ length: q.b }, (_, i) => {
            const on = i < moved;
            const home = slot(q.b - 1 - i, bx);
            return (
              <Springy key={`b${i}`} from={[home[0], 9 + i * 0.6, 0]} to={on ? slot(q.a + i, ax) : home} delay={0.2 + i * 0.045} hop={happy ? 100 : !on && i === moved ? hint : 0} onTap={onTap}>
                <Block color={B} happy={happy} />
              </Springy>
            );
          })
        : null}
      {q.op === '?'
        ? Array.from({ length: q.b }, (_, i) => {
            const p = slot(q.a + i, ax);
            return (
              <Springy key={`g${i}`} from={[p[0], 9, 0]} to={p} delay={0.3 + i * 0.045} hop={happy ? 100 : 0}>
                {happy ? <Block color={B} happy /> : <Ghost />}
              </Springy>
            );
          })
        : null}
    </>
  );
}
