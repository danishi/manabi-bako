import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Group } from 'three';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { makeSequence } from '../../sim/math';
import { Face, frameTime, Spring, mat, useFitCamera } from '../../three/kit';
import { freshQuestion } from '../../state/fresh';
import { useScene3D } from '../../three/tunnel';
import { LISTEN, YOUR_TURN } from './lines';
import type { TurnProps } from '../types';

const PADS = [
  { color: '#f0503c', tone: 0 },
  { color: '#ffcf33', tone: 2 },
  { color: '#4cc06a', tone: 4 },
  { color: '#5aa4f2', tone: 7 },
];

/** ぷよたちが拍に合わせて歌った順番を、まねしてたたく。早さは自由（順番だけ合えばよい） */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [seq] = useState(() => freshQuestion('manekko', () => makeSequence(level, turn, 4), (s) => [{ key: s.join(''), gap: 40 }]));
  const pads = 4;
  const [mode, setMode] = useState<'listen' | 'you'>('listen');
  const [at, setAt] = useState(0);
  const state = useRef({ mode: 'listen' as 'listen' | 'you', at: 0 });
  /** ぷよごとに、さいごに鳴った時刻（描画のたびに読むので state にしない） */
  const hits = useRef<number[]>(PADS.map(() => -9));
  const cancels = useRef<(() => void)[]>([]);

  const demo = useCallback(() => {
    cancels.current.forEach((c) => c());
    state.current = { mode: 'listen', at: 0 };
    setMode('listen');
    setAt(0);
    const t0 = audio.gridTime(8) + audio.step16 * 4;
    // むずかしくなると、お手本が倍の速さになる
    const step = audio.step16 * (level >= 4 ? 2 : 4);
    cancels.current = [
      ...seq.map((p, i) => {
        audio.scale(PADS[p]!.tone, 'lead', t0 + i * step, 0.4);
        return audio.at(t0 + i * step, () => (hits.current[p] = performance.now()));
      }),
      audio.at(t0 + seq.length * step, () => {
        state.current.mode = 'you';
        setMode('you');
        api.ask(YOUR_TURN, demo);
      }),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);

  useEffect(() => {
    if (turn === 0) api.ask(LISTEN);
    demo();
    return () => cancels.current.forEach((c) => c());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // しばらくさわらなければ、もういちどお手本
  useEffect(() => {
    if (hint > 0 && state.current.at === 0 && !locked) demo();
  }, [hint, demo, locked]);

  const tap = useCallback(
    (p: number, e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      hits.current[p] = performance.now();
      audio.scale(PADS[p]!.tone, 'lead', undefined, 0.4);
      const s = state.current;
      if (s.mode !== 'you') return;
      const xy = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
      if (seq[s.at] !== p) {
        s.mode = 'listen';
        api.miss();
        cancels.current.push(audio.at(audio.now() + 0.6, demo));
        return;
      }
      s.at++;
      setAt(s.at);
      spark(xy.x, xy.y, PADS[p]!.color);
      if (s.at === seq.length) {
        s.mode = 'listen';
        api.correct(xy);
      }
    },
    [api, demo, seq],
  );

  const glow = mode === 'you' && hint >= 2 ? seq[at] ?? -1 : -1;
  useScene3D(useMemo(() => <PuyoScene pads={pads} hits={hits} glow={glow} happy={locked} onTap={tap} />, [pads, glow, locked, tap]));

  return (
    <div className="mane" data-testid="mane" data-mode={mode} data-seq={seq.join('')}>
      <span className="mane-face" aria-hidden>{mode === 'listen' && !locked ? '👂' : '👆'}</span>
      <span className="mane-dots" aria-hidden>{seq.map((p, i) => <i key={i} className={i < at ? 'on' : ''} style={i < at ? { background: PADS[p]!.color } : undefined} />)}</span>
    </div>
  );
}

function PuyoScene({ pads, hits, glow, happy, onTap }: { pads: number; hits: RefObject<number[]>; glow: number; happy: boolean; onTap: (p: number, e: ThreeEvent<PointerEvent>) => void }) {
  useFitCamera(5.1, 7.6, [0, window.innerHeight > window.innerWidth ? 1.7 : 1.1, 0], 0.7);
  const at = pads === 3 ? [[-1.25, 1.2], [1.25, 1.2], [0, -1.5]] : [[-1.25, -1.6], [1.25, -1.6], [-1.25, 1.6], [1.25, 1.6]];
  return (
    <>
      {at.map(([x, z], i) => (
        <group key={i} position={[x!, 0, z!]}>
          <Puyo i={i} hits={hits} glow={glow === i} happy={happy} onTap={(e) => onTap(i, e)} />
        </group>
      ))}
    </>
  );
}

function Puyo({ i, hits, glow, happy, onTap }: { i: number; hits: RefObject<number[]>; glow: boolean; happy: boolean; onTap: (e: ThreeEvent<PointerEvent>) => void }) {
  const ref = useRef<Group>(null);
  const mouth = useRef<Group>(null);
  const s = useMemo(() => ({ squash: new Spring(0, 240, 10), last: -9 }), []);
  const color = PADS[i]!.color;
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const hit = hits.current[i]!;
    if (hit !== s.last) {
      s.last = hit;
      if (hit > 0) s.squash.v = 9;
    }
    const q = s.squash.to(0, frameTime(dt));
    const b = audio.pulse() * (happy ? 0.16 : 0.05) + (glow ? Math.abs(Math.sin(performance.now() / 160)) * 0.18 : 0);
    g.scale.set(1 + b - q * 0.35, 1 - b + q * 0.7, 1 + b - q * 0.35);
    g.position.y = Math.max(0, q) * 0.9;
    const singing = performance.now() - hit < 260;
    mouth.current?.scale.setScalar(singing ? 1 : 0.001);
  });
  return (
    <group ref={ref} onPointerDown={onTap} name={`pad${i}`}>
      <mesh castShadow position={[0, 0.78, 0]} scale={[1, 0.88, 1]} material={mat(color, 0.35)}><sphereGeometry args={[1.02, 36, 26]} /></mesh>
      <group position={[0, 0.78, 0]} rotation={[-0.5, 0, 0]}>
        <Face happy={happy} z={1.03} y={0.1} size={1.35} />
        <group ref={mouth} position={[0, -0.02, 0.96]}><mesh material={mat('#5a1430')}><sphereGeometry args={[0.2, 18, 12]} /></mesh></group>
      </group>
    </group>
  );
}
