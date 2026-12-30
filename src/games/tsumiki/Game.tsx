import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { makeSum, numberChoices, type Sum } from '../../sim/math';
import { Num } from '../../ui/Glyph';
import { Face, Springy, mat, roundedBox, useFitCamera } from '../../three/kit';
import { useScene3D } from '../../three/tunnel';
import { NumberKeys } from '../_shared/NumberKeys';
import type { TurnProps } from '../types';

const A = '#f0503c';
const B = '#2e7fe0';

/**
 * たし算: 2 つの山をさわると、つみきがとんで 1 つの塔になる。
 * ひき算: つみきをさわると、決まった数だけとんでいく。どちらも、ようすを見てから数をえらぶ。
 */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [q] = useState(() => {
    const s = makeSum(level, turn);
    return { ...s, choices: numberChoices(s.answer, 3, level >= 4 ? 10 : 5) };
  });
  /** うごかし終わったつみきの数 */
  const [moved, setMoved] = useState(0);
  const m = useRef(0);
  const timer = useRef(0);
  const ready = moved === q.b;

  useEffect(() => {
    api.ask(q.op === '+' ? `${q.a} と ${q.b}。 あおい つみきを のせてね！` : `${q.a} から ${q.b} とると？ うえから とばしてね！`);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (m.current >= q.b) return;
    m.current++;
    setMoved(m.current);
    audio.scale(q.op === '+' ? q.a + m.current - 1 : q.a - m.current, 'marimba');
    if (q.op === '-') audio.whoosh();
    spark(e.nativeEvent.clientX, e.nativeEvent.clientY, q.op === '+' ? B : A);
    if (m.current === q.b) timer.current = window.setTimeout(() => api.ask(q.op === '+' ? `${q.a} と ${q.b} で いくつ？` : `のこりは いくつ？`), 350);
  };
  useScene3D(<TowerScene q={q} moved={moved} hint={ready ? 0 : hint} happy={locked} onTap={tap} />);

  return (
    <>
      <div className="sum" aria-hidden>
        <b style={{ background: A }}><Num n={q.a} /></b>
        <i>{q.op === '+' ? '＋' : '−'}</i>
        <b style={{ background: q.op === '+' ? B : '#8b83a6' }}><Num n={q.b} /></b>
        <i>＝</i>
        <b className={locked ? 'sum-ans' : 'sum-q'}>{locked ? <Num n={q.answer} /> : '？'}</b>
      </div>
      <NumberKeys choices={q.choices} answer={q.answer} hint={hint} locked={locked} show={ready} onPick={(n, ok, at) => (ok ? api.correct({ ...at, key: `s:${q.a}${q.op}${q.b}`, say: q.op === '+' ? `${q.a} たす ${q.b} は ${q.answer}！` : `${q.a} ひく ${q.b} は ${q.answer}！` }) : api.miss({ say: `それは ${n}` }))} />
    </>
  );
}


/** 5 こで 1 列。6 こめからは、となりの列に積む（5 のまとまりが見える） */
const slot = (i: number, x: number): [number, number, number] => [x + Math.floor(i / 5) * 1.12, 0.5 + (i % 5) * 1.02, 0];

const Block = ({ color, happy }: { color: string; happy: boolean }) => (
  <>
    <mesh castShadow receiveShadow geometry={roundedBox(1, 1, 1)} material={mat(color)} name="block" />
    <Face happy={happy} z={0.52} size={0.86} />
  </>
);

function TowerScene({ q, moved, hint, happy, onTap }: { q: Sum; moved: number; hint: number; happy: boolean; onTap: (e: ThreeEvent<PointerEvent>) => void }) {
  const total = Math.max(q.a, q.op === '+' ? q.answer : q.a);
  const tall = Math.min(5, total);
  const two = total > 5;
  // 上に式、下に数のボタンが重なるので、塔は画面のまん中 45% におさめる
  useFitCamera(two ? 6.6 : 4, Math.max(6.4, (tall * 1.02) / 0.42), [0, tall * 0.51 - 0.1, 0], 0.2);
  const ax = q.op === '-' ? (two ? -0.56 : 0) : two ? -2.25 : -1.1;
  const bx = 1.1;
  return (
    <>
      {Array.from({ length: q.a }, (_, i) => {
        // ひき算: 上から順に、右のほうへとんでいく
        const gone = q.op === '-' && i >= q.a - moved;
        const p = slot(i, ax);
        return (
          <Springy key={`a${i}`} from={[p[0], 9 + i, 0]} to={gone ? [12, 7, -3] : p} delay={0.05 + i * 0.07} hop={happy ? 100 : q.op === '-' && i === q.a - moved - 1 ? hint : 0} onTap={q.op === '-' ? onTap : undefined}>
            <Block color={A} happy={happy} />
          </Springy>
        );
      })}
      {q.op === '+'
        ? Array.from({ length: q.b }, (_, i) => {
            const on = i < moved;
            const at = q.a + i;
            const rest = q.b - 1 - i;
            const p: [number, number, number] = on ? slot(at, ax) : slot(rest, bx);
            const home = slot(rest, bx);
            return (
              <Springy key={`b${i}`} from={[home[0], 9 + i, 0]} to={p} delay={0.2 + i * 0.07} hop={happy ? 100 : !on && i === moved ? hint : 0} onTap={onTap}>
                <Block color={B} happy={happy} />
              </Springy>
            );
          })
        : null}
    </>
  );
}
