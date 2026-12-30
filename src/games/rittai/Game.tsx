import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Group, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { freshQuestion } from '../../state/fresh';
import { frameTime, mat, roundedBox, Spring, useFitCamera } from '../../three/kit';
import { useScene3D } from '../../three/tunnel';
import type { TurnProps } from '../types';
import * as lines from './lines';
import { makeSolid, solidTags, type SolidQuestion } from './question';
import { shapeKey, turnY, type Cell } from './solid';

type V3 = [number, number, number];

/** 立体パズル。つみきをえらんで（まわして）はめると、家や車ができあがる。出題の形は `question.ts` */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [q] = useState(() => freshQuestion('rittai', () => makeSolid(level, turn), solidTags));
  const [step, setStep] = useState(0);
  const now = useRef(0);
  const [spins, setSpins] = useState(0);
  const wide = window.innerWidth > window.innerHeight;

  useEffect(() => {
    api.ask(lines.ask(q.mode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** つみきをはめてみる。はまったら true */
  const attempt = useCallback(
    (i: number, at: { x: number; y: number }): boolean => {
      if (now.current >= q.slots.length) return false;
      const piece = q.trays[now.current]![i]!;
      const ok = q.mode === 'turn' ? shapeKey(turnY(piece.cells, spinRef.current)) === shapeKey(q.slots[now.current]!.cells) : piece.ok;
      if (!ok) {
        api.miss({ say: q.mode === 'turn' ? lines.TURN_IT : lines.LOOK_AGAIN });
        return false;
      }
      now.current++;
      spinRef.current = 0;
      setSpins(0);
      setStep(now.current);
      if (now.current === q.slots.length) api.correct({ ...at, say: q.model ? lines.built(q.model) : lines.SAME });
      else {
        audio.snap();
        spark(at.x, at.y);
      }
      return true;
    },
    [api, q],
  );
  const spinRef = useRef(0);
  const rotate = useCallback(() => {
    spinRef.current++;
    setSpins(spinRef.current);
    audio.scale([0, 2, 4, 7][spinRef.current % 4]!, 'marimba');
  }, []);

  useScene3D(<SolidScene q={q} step={step} spins={spins} hint={hint} locked={locked} wide={wide} attempt={attempt} rotate={rotate} />);
  return <div className="solid-dots" data-testid="solid" data-mode={q.mode} data-step={step} aria-hidden>{q.slots.length > 1 ? q.slots.map((_, i) => <i key={i} className={i < step ? 'on' : ''} />) : null}</div>;
}

interface SceneProps {
  q: SolidQuestion;
  step: number;
  spins: number;
  hint: number;
  locked: boolean;
  wide: boolean;
  attempt: (i: number, at: { x: number; y: number }) => boolean;
  rotate: () => void;
}

const TRAY_COLOR = '#ff8f1f';

function SolidScene({ q, step, spins, hint, locked, wide, attempt, rotate }: SceneProps) {
  const all = useMemo(() => [...q.base.map((b) => b.at), ...q.slots.flatMap((s) => s.cells)], [q]);
  const size = [0, 1, 2].map((a) => Math.max(...all.map((c) => c[a]!)) + 1) as V3;
  const unit = Math.min(0.78, 3.7 / Math.max(size[0], size[1], size[2]));
  // 縦長: 上に見本、下につみき。横長: 左に見本、右につみき
  const model: V3 = wide ? [-2.7, 0, 0] : [0, 0, -2.4];
  const count = q.trays[Math.min(step, q.trays.length - 1)]!.length;
  const tray = (i: number): V3 => {
    if (count === 1) return wide ? [2.8, 0, 0.6] : [0, 0, 3];
    const cols = 2;
    const row = Math.floor(i / cols);
    const inRow = row === Math.ceil(count / cols) - 1 ? count - row * cols : cols;
    const x = ((i % cols) - (inRow - 1) / 2) * 2.5;
    return wide ? [2.9 + x, 0, -1.1 + row * 2.9] : [x, 0, 2 + row * 2.6];
  };
  useFitCamera(wide ? 11.4 : 5.8, wide ? 8 : 11.4, wide ? [0, 0.9, 0.2] : [0, 0.8, 0.7], 0.66);

  // 見本は、ゆっくり左右に首をふって、形を見せる
  const sway = useRef<Group>(null);
  useFrame(() => {
    const g = sway.current;
    if (!g) return;
    const beat = audio.beats();
    const target = locked ? g.rotation.y + 0.09 : -0.42 + Math.sin(beat * 0.35) * 0.34;
    g.rotation.y += (target - g.rotation.y) * (locked ? 1 : 0.06);
    const s = 1 + (locked ? audio.pulse() * 0.07 : 0);
    g.scale.setScalar(s);
  });

  const center: V3 = [-(size[0] - 1) / 2, 0.5, -(size[2] - 1) / 2];
  const slot = q.slots[step];
  const placed = q.slots.slice(0, step);
  return (
    <>
      <group position={model}>
        <group ref={sway}>
          <group scale={unit}>
            {q.mode === 'same' ? (
              <Solid cells={q.slots[0]!.cells} color="#2e7fe0" offset={center} />
            ) : (
              <>
                {q.base.map((b) => <Cube key={b.at.join()} at={b.at} color={b.color} offset={center} />)}
                {placed.map((s, k) => <DropIn key={k}>{s.cells.map((c, j) => <Cube key={j} at={c} color={s.colors[j]!} offset={center} />)}</DropIn>)}
                {/* つぎにはめるところは光り、そのあとのところは うすい影だけ */}
                {slot ? <Hole cells={slot.cells} offset={center} name="hole" /> : null}
                {q.slots.slice(step + 1).flatMap((s) => s.cells).map((c) => <Cube key={`l${c.join()}`} at={c} color="#ffffff" offset={center} ghost />)}
              </>
            )}
          </group>
        </group>
        <mesh receiveShadow position={[0, 0.02, 0]}>
          <cylinderGeometry args={[2.35, 2.45, 0.08, 48]} />
          <meshStandardMaterial color="#fff6df" roughness={0.7} />
        </mesh>
      </group>
      {step < q.trays.length
        ? q.trays[step]!.map((p, i) => (
            <Piece
              key={`${step}-${i}`}
              id={`${step}-${i}`}
              cells={p.cells}
              unit={unit}
              home={tray(i)}
              goal={model}
              delay={0.15 + i * 0.08}
              spins={q.mode === 'turn' ? spins : 0}
              tapTurns={q.mode === 'turn'}
              glow={hint >= 2 && p.ok}
              name={p.ok ? 'piece-ok' : 'piece'}
              onTry={(at) => attempt(i, at)}
              onTap={rotate}
            />
          ))
        : null}
    </>
  );
}

function Cube({ at, color, offset, ghost }: { at: Cell; color: string; offset: V3; ghost?: boolean }) {
  const p: V3 = [at[0] + offset[0], at[1] + offset[1], at[2] + offset[2]];
  if (ghost)
    return (
      <mesh position={p} geometry={roundedBox(0.9, 0.9, 0.9, 0.1)}>
        <meshStandardMaterial color={color} transparent opacity={0.2} depthWrite={false} />
      </mesh>
    );
  return <mesh castShadow receiveShadow position={p} geometry={roundedBox(0.97, 0.97, 0.97, 0.1)} material={mat(color)} />;
}

function Solid({ cells, color, offset }: { cells: readonly Cell[]; color: string; offset: V3 }) {
  return <>{cells.map((c) => <Cube key={c.join()} at={c} color={color} offset={offset} />)}</>;
}

/** はめるところ。曲に合わせて光る。ほかのつみきのかげになっても見える */
function Hole({ cells, offset, name }: { cells: readonly Cell[]; offset: V3; name: string }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    ref.current?.children.forEach((m) => {
      const material = (m as unknown as { material: { opacity: number } }).material;
      material.opacity = 0.72 + audio.pulse() * 0.28;
    });
  });
  return (
    <group ref={ref} name={name}>
      {cells.map((c) => (
        <mesh key={c.join()} position={[c[0] + offset[0], c[1] + offset[1], c[2] + offset[2]]} geometry={roundedBox(0.94, 0.94, 0.94, 0.1)} renderOrder={5}>
          <meshBasicMaterial color="#86ff2b" transparent opacity={0.8} depthTest={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** はまった瞬間に、上からすとんと入る */
function DropIn({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  const s = useMemo(() => new Spring(1.6, 260, 17), []);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.y = s.to(0, frameTime(dt));
  });
  return <group ref={ref}>{children}</group>;
}

/** 手前のつみき。さわる（えらぶ・まわす）か、見本までひっぱる */
function Piece({ id, cells, unit, home, goal, delay, spins, tapTurns, glow, name, onTry, onTap }: {
  id: string; cells: readonly Cell[]; unit: number; home: V3; goal: V3; delay: number; spins: number; tapTurns: boolean; glow: boolean; name: string;
  onTry: (at: { x: number; y: number }) => boolean;
  onTap: () => void;
}) {
  const { camera, gl } = useThree();
  const ref = useRef<Group>(null);
  const turn = useRef<Group>(null);
  const s = useMemo(() => ({ x: new Spring(home[0]), y: new Spring(6), z: new Spring(home[2]), r: new Spring(0, 200, 15), k: new Spring(0.001, 220, 16), wait: delay }), [home, delay]);
  const target = useRef<V3>([...home]);
  const finger = useRef<number | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  // まわしても、まん中がずれないように置く
  const max = [0, 1, 2].map((a) => Math.max(...cells.map((c) => c[a]!)));
  const offset: V3 = [-max[0]! / 2, 0.5, -max[2]! / 2];

  useFrame((_, raw) => {
    const g = ref.current;
    if (!g || !turn.current) return;
    const dt = frameTime(raw);
    if (s.wait > 0) {
      s.wait -= dt;
      g.scale.setScalar(0.001);
      return;
    }
    const t = target.current;
    g.position.set(s.x.to(t[0], dt), s.y.to(t[1], dt), s.z.to(t[2], dt));
    const held = finger.current !== null;
    g.scale.setScalar(Math.max(0.001, s.k.to(unit * (held ? 1.08 : 1) * (glow ? 1 + Math.abs(Math.sin(performance.now() / 170)) * 0.16 : 1), dt)));
    turn.current.rotation.y = s.r.to((spins * Math.PI) / 2, dt);
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    // 見えない箱どうしが重なるところでは、指の下に見えているつみきを優先する
    const seen = e.intersections.find((h) => h.object.userData.piece !== undefined);
    if (seen && seen.object.userData.piece !== id) return;
    e.stopPropagation();
    if (finger.current !== null) return;
    finger.current = e.pointerId;
    audio.tap();
    const el = gl.domElement;
    const start = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
    let last = start;
    let dragged = false;
    // つみきの高さの、カメラに向いた面の上を動かす
    const plane = new Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()).negate(), new Vector3(home[0], 0.6, home[2]));
    const ray = new Raycaster();
    const hit = new Vector3();
    const project = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera);
      return ray.ray.intersectPlane(plane, hit);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== finger.current) return;
      last = { x: ev.clientX, y: ev.clientY };
      if (!dragged && Math.hypot(last.x - start.x, last.y - start.y) < 14) return;
      dragged = true;
      const p = project(last.x, last.y);
      if (p) target.current = [p.x, Math.max(0, p.y - 0.5), p.z];
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== finger.current) return;
      stop.current?.();
      target.current = [...home];
      if (ev.type === 'pointercancel') return;
      if (!dragged) {
        if (tapTurns) onTap();
        else onTry(last);
        return;
      }
      // 見本の近くではなしたら、はめてみる
      const r = el.getBoundingClientRect();
      const g = new Vector3(goal[0], 1.4, goal[2]).project(camera);
      const near = Math.hypot(r.left + ((g.x + 1) / 2) * r.width - last.x, r.top + ((1 - g.y) / 2) * r.height - last.y) < Math.min(r.width, r.height) * 0.36;
      if (near) onTry(last);
      else audio.whoosh();
    };
    stop.current = () => {
      finger.current = null;
      stop.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return (
    <group ref={ref} onPointerDown={down} name={name}>
      <group ref={turn}>
        {cells.map((c) => (
          <mesh key={c.join()} name={name === 'piece-ok' ? 'cube-ok' : 'cube'} userData={{ piece: id }} castShadow receiveShadow position={[c[0] + offset[0], c[1] + offset[1], c[2] + offset[2]]} geometry={roundedBox(0.97, 0.97, 0.97, 0.1)} material={mat(TRAY_COLOR)} />
        ))}
      </group>
      {/* 指でつかみやすいように、見えない大きめの箱をかぶせる */}
      <mesh position={[0, max[1]! / 2 + 0.5, 0]}>
        <boxGeometry args={[Math.max(max[0]!, max[2]!) + 1.5, max[1]! + 1.5, Math.max(max[0]!, max[2]!) + 1.5]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
