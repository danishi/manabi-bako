import { useEffect, useMemo, useRef, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { COUNT_MAX, numberChoices } from '../../sim/math';
import { int, pick } from '../../sim/rng';
import { Num } from '../../ui/Glyph';
import { Springy, useFitCamera } from '../../three/kit';
import { useScene3D } from '../../three/tunnel';
import { NumberKeys } from '../_shared/NumberKeys';
import * as lines from './lines';
import type { TurnProps } from '../types';
import { CRITTERS, Critter, type CritterId } from './critters';

let lastCount = 0;

interface Spot { x: number; z: number }

/** 数えやすい並び（縦長は 1 列 3 びき、横長は 5 ひき。前の列が後ろの列をかくさないよう、奥行きをあける） */
function layout(n: number, wide: boolean): Spot[] {
  const per = wide ? (n <= 5 ? n : 5) : n <= 3 ? n : n === 4 ? 2 : 3;
  const rows = Math.ceil(n / per);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / per);
    const inRow = row === rows - 1 ? n - row * per : per;
    return { x: ((i % per) - (inRow - 1) / 2) * 1.95, z: (row - (rows - 1) / 2) * 2.5 };
  });
}

/** 1 ぴきずつさわって数えてから、いくつだったかをえらぶ。「どっちが おおい？」もときどき出る */
export default function Game(props: TurnProps) {
  // レベル 2 からは、3 問めが「どっちが おおい？」
  return props.level >= 2 && props.turn === 2 ? <Compare {...props} /> : <Count {...props} />;
}

function Count({ level, hint, locked, api }: TurnProps) {
  const [q] = useState(() => {
    const max = COUNT_MAX[Math.min(COUNT_MAX.length, level) - 1]!;
    let n = int(level >= 3 ? 3 : 1, max);
    if (n === lastCount) n = n === max ? n - 1 : n + 1;
    lastCount = n;
    return { n, kind: pick(Object.keys(CRITTERS) as CritterId[]), spots: layout(n, window.innerWidth > window.innerHeight), choices: numberChoices(n, 3, max) };
  });
  const [counted, setCounted] = useState<number[]>([]);
  const seen = useRef<number[]>([]);
  const all = counted.length === q.n;
  const c = CRITTERS[q.kind];

  useEffect(() => {
    api.ask(lines.ask(q.kind));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (i: number, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (seen.current.includes(i)) {
      audio.pop(0.12);
      return;
    }
    seen.current = [...seen.current, i];
    const k = seen.current.length;
    setCounted(seen.current);
    audio.scale(k - 1, 'marimba');
    spark(e.nativeEvent.clientX, e.nativeEvent.clientY, c.color);
    if (k < q.n) api.ask(lines.count(k));
    else api.ask(lines.howMany(k));
  };

  useScene3D(<CountScene kind={q.kind} spots={q.spots} counted={counted} hint={hint} happy={locked} onTap={tap} />);

  return (
    <>
      <div className="count-now" aria-live="polite">{counted.length ? <Num key={counted.length} n={counted.length} /> : <span className="count-hand">👆</span>}</div>
      <NumberKeys choices={q.choices} answer={q.n} hint={hint} locked={locked} show={all} onPick={(n, ok, at) => (ok ? api.correct({ ...at, key: `n:${q.n}`, say: lines.count(q.n) }) : api.miss({ say: lines.itIs(n) }))} />
    </>
  );
}

function CountScene({ kind, spots, counted, hint, happy, onTap }: { kind: CritterId; spots: Spot[]; counted: number[]; hint: number; happy: boolean; onTap: (i: number, e: ThreeEvent<PointerEvent>) => void }) {
  const depth = Math.max(...spots.map((s) => s.z)) - Math.min(...spots.map((s) => s.z));
  const width = Math.max(...spots.map((s) => Math.abs(s.x))) * 2;
  useFitCamera(Math.max(4.6, width + 2), Math.max(6, (depth * 0.8 + 1.9) / 0.5), [0, 0.45, 0.1], 0.85);
  const next = spots.findIndex((_, i) => !counted.includes(i));
  return (
    <>
      {spots.map((s, i) => {
        const at = counted.indexOf(i);
        return (
          <Springy key={i} from={[s.x, 7, s.z]} to={[s.x, 0, s.z]} delay={0.1 + i * 0.09} scale={at >= 0 ? 1.12 : 1} hop={happy ? 100 + i : hint >= 1 && i === next ? hint : at >= 0 ? 1 : 0} onTap={(e) => onTap(i, e)}>
            <Critter kind={kind} happy={at >= 0} />
          </Springy>
        );
      })}
    </>
  );
}

/** 2 つのおさらの、多いほうをさわる */
function Compare({ level, hint, locked, api }: TurnProps) {
  const q = useMemo(() => {
    const max = level >= 3 ? 6 : 4;
    const a = int(1, max);
    let b = int(1, max);
    // ちがいが分かりやすいよう、2 つ以上の差にする（レベル 3 からは 1 つの差も）
    while (Math.abs(a - b) < (level >= 3 ? 1 : 2)) b = int(1, max);
    return { n: [a, b] as const, kind: pick(Object.keys(CRITTERS) as CritterId[]), more: a > b ? 0 : 1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    api.ask(lines.WHICH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (side: number, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (locked || picked === side) return;
    audio.tap();
    setPicked(side);
    if (side === q.more) api.correct({ x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, say: lines.more(q.n[q.more]!, q.n[1 - q.more]!) });
    else api.miss({ say: lines.LOOK_AGAIN });
  };
  useScene3D(<CompareScene q={q} hint={hint} picked={picked} happy={locked} onTap={tap} />);
  return null;
}

function CompareScene({ q, hint, picked, happy, onTap }: { q: { n: readonly [number, number]; kind: CritterId; more: number }; hint: number; picked: number | null; happy: boolean; onTap: (side: number, e: ThreeEvent<PointerEvent>) => void }) {
  useFitCamera(8.6, 8.4, [0, 0, 0], 0.75);
  return (
    <>
      {q.n.map((n, side) => (
        <Springy key={side} to={[side ? 2.1 : -2.1, 0, 0]} from={[side ? 9 : -9, 0, 0]} hop={happy && side === q.more ? 100 : hint >= 2 && side === q.more ? hint : picked === side ? 1 : 0} onTap={(e) => onTap(side, e)}>
          <mesh receiveShadow castShadow position={[0, 0.12, 0]} name={side === q.more ? 'target' : 'plate'}>
            <cylinderGeometry args={[1.9, 1.65, 0.24, 40]} />
            <meshStandardMaterial color={side ? '#8fd6ff' : '#ffc1da'} roughness={0.5} />
          </mesh>
          {Array.from({ length: n }, (_, i) => {
            const r = n === 1 ? 0 : i === 0 && n > 5 ? 0 : 1.02;
            const m = n > 5 ? n - 1 : n;
            const a = ((n > 5 ? i - 1 : i) / m) * Math.PI * 2 + 0.6;
            return <group key={i} position={[Math.cos(a) * r, 0.24, Math.sin(a) * r]} scale={0.62}><Critter kind={q.kind} happy={happy && side === q.more} /></group>;
          })}
        </Springy>
      ))}
    </>
  );
}
