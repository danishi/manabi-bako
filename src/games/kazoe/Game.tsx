import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { freshQuestion } from '../../state/fresh';
import { Springy, useFitCamera } from '../../three/kit';
import { useScene3D } from '../../three/tunnel';
import { Num } from '../../ui/Glyph';
import { NumberKeys } from '../_shared/NumberKeys';
import type { TurnProps } from '../types';
import { COLOR, Critter } from './critters';
import * as lines from './lines';
import type { CritterId } from './names';
import { countTags, makeCount, type CountQuestion } from './question';

interface Spot { x: number; z: number }

/** 数えやすい並び（前の列が後ろの列をかくさないよう、奥行きをあける） */
function layout(n: number, wide: boolean): Spot[] {
  const per = wide ? (n <= 6 ? n : Math.ceil(n / 2)) : n <= 3 ? n : n === 4 ? 2 : n <= 9 ? 3 : 4;
  const rows = Math.ceil(n / per);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / per);
    const inRow = row === rows - 1 ? n - row * per : per;
    return { x: ((i % per) - (inRow - 1) / 2) * 1.95, z: (row - (rows - 1) / 2) * 2.5 };
  });
}

/** 1 つずつさわって数えてから、いくつだったかをえらぶ。出題の形は `question.ts` */
export default function Game(props: TurnProps) {
  const [q] = useState(() => freshQuestion('kazoe', () => makeCount(props.level, props.turn), countTags));
  return q.items.length ? <Count {...props} q={q} /> : <Compare {...props} q={q} />;
}

function Count({ q, hint, locked, api }: TurnProps & { q: CountQuestion }) {
  const [spots] = useState(() => layout(q.items.length, window.innerWidth > window.innerHeight));
  const [counted, setCounted] = useState<number[]>([]);
  const seen = useRef<number[]>([]);
  const all = counted.length === q.n;

  useEffect(() => {
    api.ask(lines.ask(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (i: number, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const kind = q.items[i]!;
    if (kind !== q.kind) {
      api.miss({ say: lines.itIsKind(kind) });
      return;
    }
    if (seen.current.includes(i)) {
      audio.pop(0.12);
      return;
    }
    seen.current = [...seen.current, i];
    const k = seen.current.length;
    setCounted(seen.current);
    audio.scale(k - 1, 'marimba');
    spark(e.nativeEvent.clientX, e.nativeEvent.clientY, COLOR[kind]);
    api.ask(k < q.n ? lines.count(k) : lines.howMany(k));
  };

  useScene3D(<CountScene q={q} spots={spots} counted={counted} hint={hint} happy={locked} onTap={tap} />);

  return (
    <>
      <div className="count-now" aria-live="polite">{counted.length ? <Num key={counted.length} n={counted.length} /> : <span className="count-hand">👆</span>}</div>
      <NumberKeys choices={q.choices} answer={q.n} hint={hint} locked={locked} show={all} onPick={(n, ok, at) => (ok ? api.correct({ ...at, key: `n:${q.n}`, say: lines.count(q.n) }) : api.miss({ say: lines.itIs(n) }))} />
    </>
  );
}

function CountScene({ q, spots, counted, hint, happy, onTap }: { q: CountQuestion; spots: Spot[]; counted: number[]; hint: number; happy: boolean; onTap: (i: number, e: ThreeEvent<PointerEvent>) => void }) {
  const tall = window.innerHeight > window.innerWidth;
  const depth = Math.max(...spots.map((s) => s.z)) * 2;
  const width = Math.max(...spots.map((s) => Math.abs(s.x))) * 2;
  const h = Math.max(6, (depth * 0.8 + 1.9) / 0.5);
  // 上の数字と下のボタンのあいだの、まん中に置く（見る点を上げると、絵は下がる）
  useFitCamera(Math.max(4.6, width + (tall ? 2.1 : 3.2)), h, [0, 0.45 + (tall ? 0.95 : 0.35), 0.1], 0.85);
  const next = q.items.findIndex((k, i) => k === q.kind && !counted.includes(i));
  return (
    <>
      {spots.map((s, i) => {
        const target = q.items[i] === q.kind;
        const at = counted.indexOf(i);
        return (
          <Springy key={i} from={[s.x, 7, s.z]} to={[s.x, 0, s.z]} delay={0.1 + i * 0.07} scale={at >= 0 ? 1.12 : 1} hop={happy && target ? 100 + i : hint >= 1 && i === next ? hint : at >= 0 ? 1 : 0} onTap={(e) => onTap(i, e)}>
            <Critter kind={q.items[i]!} happy={at >= 0} name={target ? 'critter' : 'other'} />
          </Springy>
        );
      })}
    </>
  );
}

/** 2 つのおさらをくらべる */
function Compare({ q, hint, locked, api }: TurnProps & { q: CountQuestion }) {
  const right = q.plates.indexOf(q.n);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    api.ask(lines.ask(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (side: number, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (locked || picked === side) return;
    audio.tap();
    setPicked(side);
    if (side === right) api.correct({ x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, say: lines.plates(q) });
    else api.miss({ say: lines.LOOK_AGAIN });
  };
  useScene3D(<CompareScene plates={q.plates} kind={q.kind} right={right} hint={hint} picked={picked} happy={locked} onTap={tap} />);
  return <div className="compare-mark" aria-hidden>{q.mode === 'more' ? 'おおい' : 'すくない'}</div>;
}

/** おさらの上の置き場所（6 こまでは輪、7 こからは まん中にも輪を作る） */
function onPlate(n: number): [number, number][] {
  const ring = (k: number, r: number, turn: number) => Array.from({ length: k }, (_, i): [number, number] => [Math.cos((i / k) * Math.PI * 2 + turn) * r, Math.sin((i / k) * Math.PI * 2 + turn) * r]);
  if (n === 1) return [[0, 0]];
  if (n <= 5) return ring(n, 0.95, 0.6);
  if (n <= 7) return [[0, 0], ...ring(n - 1, 1.2, 0.6)];
  return [...ring(3, 0.48, 0.5), ...ring(n - 3, 1.36, 0.2)];
}

function CompareScene({ plates, kind, right, hint, picked, happy, onTap }: { plates: readonly [number, number]; kind: CritterId; right: number; hint: number; picked: number | null; happy: boolean; onTap: (side: number, e: ThreeEvent<PointerEvent>) => void }) {
  // 縦長の画面では、おさらを上下にならべて大きく見せる
  const tall = window.innerHeight > window.innerWidth;
  useFitCamera(tall ? 4.7 : 8.6, tall ? 9.6 : 7, [0, tall ? 0.6 : 0.3, 0], 0.85);
  return (
    <>
      {plates.map((n, side) => (
        <Springy key={side} to={tall ? [0, 0, side ? 2.4 : -2.4] : [side ? 2.1 : -2.1, 0, 0]} from={[side ? 9 : -9, 0, tall ? (side ? 2.4 : -2.4) : 0]} hop={happy && side === right ? 100 : hint >= 2 && side === right ? hint : picked === side ? 1 : 0} onTap={(e) => onTap(side, e)}>
          <mesh receiveShadow castShadow position={[0, 0.12, 0]} name={side === right ? 'target' : 'plate'}>
            <cylinderGeometry args={[1.95, 1.7, 0.24, 40]} />
            <meshStandardMaterial color={side ? '#8fd6ff' : '#ffc1da'} roughness={0.5} />
          </mesh>
          {onPlate(n).map(([x, z], i) => (
            <group key={i} position={[x, 0.24, z]} scale={n > 7 ? 0.46 : 0.56}><Critter kind={kind} happy={happy && side === right} name="onPlate" /></group>
          ))}
        </Springy>
      ))}
    </>
  );
}
