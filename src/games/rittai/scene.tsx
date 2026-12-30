import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Group, MeshBasicMaterial, Plane, Raycaster, Vector2, Vector3, type Camera } from 'three';
import { audio } from '../../audio/engine';
import { frameTime, mat, Spring, useFitCamera } from '../../three/kit';
import { Cubes, Decos, Hole, Later } from './blocks';
import type { Deco } from './models';
import type { SolidQuestion } from './question';
import { keyOf, type Cell } from './solid';
import { bounds, fit, FOV, onFloor, pivot, TILT, trayBoxes, union, VIEW_H, YAW, type Box, type Bounds } from './view';

type V3 = [number, number, number];

/** つみきが飛んで、はまるまでの時間（秒） */
export const FLIGHT = 0.42;
/** はめたつみき。`from` は手をはなしたところ（3D の世界）、`size` はそのときの 1 マスの大きさ、`time` は着く時刻 */
export interface Placed { from: V3; size: number; time: number }
/** はめてみたとき。x, y は画面の座標、`goal` は穴の画面の座標 */
export interface Tried { x: number; y: number; from: V3; size: number; goal: () => { x: number; y: number } }

const TRAY = '#ff9a2e';
const SHOWN = '#3f8ff0';
/** 積んだつみきは、段ごとに色をかえる（何段あるかが分かる） */
const LAYERS = ['#3f8ff0', '#ffcf33', '#ff7fb0', '#2fb877'];

interface SceneProps {
  q: SolidQuestion;
  placed: Placed[];
  spins: number;
  hint: number;
  locked: boolean;
  attempt: (i: number, tried: Tried) => boolean;
  rotate: () => void;
}

/** 画面の中での置き場所。上に進みぐあい、（数や形のボタンがあるときは）下にボタンの場所をあける */
function useLayout(q: SolidQuestion) {
  const { width, height } = useThree((s) => s.size);
  return useMemo(() => {
    const k = VIEW_H / height;
    const wide = width > height;
    const top = (document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 78) + (q.slots.length ? (wide ? 8 : 34) : 8);
    const foot = document.querySelector('.number-keys, .solid-views');
    // ボタンは下からすべり出てくるので、場所ではなく高さで見る
    const bottom = height - (foot ? foot.getBoundingClientRect().height + 14 : 12);
    /** px の四角 → まん中が原点の、3D の単位の四角 */
    const box = (x0: number, y0: number, x1: number, y1: number, pad: number): Box => ({ x: ((x0 + x1) / 2 - width / 2) * k, y: (height / 2 - (y0 + y1) / 2) * k, w: (x1 - x0 - pad * 2) * k, h: (y1 - y0 - pad * 2) * k });
    const n = Math.max(0, ...q.trays.map((t) => t.length));
    const cut = wide ? width * (n === 1 ? 0.6 : 0.52) : top + (bottom - top) * (n > 3 ? 0.53 : n > 1 ? 0.6 : 0.64);
    const modelBox = !n ? box(0, top, width, bottom, 18) : wide ? box(0, top, cut, bottom, 16) : box(0, top, width, cut, 12);
    const trayBox = wide ? box(cut, top, width, bottom, 14) : box(0, cut, width, bottom, 6);

    const all = q.model ? q.model.cells.map((c) => c.at) : q.shown;
    const lift = q.model?.lift ?? 0;
    // 見本は、まわっても はみ出さない大きさにする（組み立てるものは、向きを変えない）
    const yaws = q.model ? [YAW - 0.1, YAW, YAW + 0.1] : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);
    const b = bounds(all, yaws, lift);
    const disc = Math.max(...all.map((c) => Math.hypot(c[0] - pivot(all)[0], c[2] - pivot(all)[2]))) + 0.85;
    // かざり（屋根のさきや耳）と、下の台のぶん
    const extra = q.model ? Math.max(0, ...q.model.deco.map((d) => d.at[1] + d.size[1] / 2 - Math.max(...all.map((c) => c[1])) - 0.5)) : 0;
    const roomy: Bounds = { left: Math.min(b.left, -disc), right: Math.max(b.right, disc), top: b.top + extra * Math.cos(TILT), bottom: Math.min(b.bottom, -disc * Math.sin(TILT) - 0.3) };
    const m = fit(modelBox, roomy, 1.15);
    const at = onFloor(m.x, m.y);

    const trays = q.trays.map((tray) => {
      const each = tray.map((p) => bounds(p.cells, q.mode === 'turn' ? [0, 1, 2, 3].map((i) => YAW + (i * Math.PI) / 2) : [YAW]));
      const u = union(each);
      // つみきの下の台のぶん、まわりに少しあける
      const room: Bounds = { left: u.left - 0.16, right: u.right + 0.16, top: u.top + 0.15, bottom: u.bottom - 0.3 };
      const cells = trayBoxes(trayBox, tray.length, room);
      const unit = Math.min(...cells.map((c) => fit(c, room, m.unit * 1.05).unit));
      return cells.map((c, i) => {
        const f = fit({ ...c }, each[i]!, unit);
        const p = onFloor(f.x, f.y);
        return { home: p.at, unit: f.unit * p.k, slot: { w: c.w * p.k, h: c.h * p.k, dx: (c.x - f.x) * p.k, dy: (c.y - f.y) * p.k } };
      });
    });
    return { model: at.at, unit: m.unit * at.k, disc, trays, px: 1 / k };
  }, [q, width, height]);
}

const toScreen = (v: Vector3, camera: Camera, el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  const p = v.clone().project(camera);
  return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
};

export function SolidScene({ q, placed, spins, hint, locked, attempt, rotate }: SceneProps) {
  useFitCamera(0.1, VIEW_H, [0, 0, 0], TILT, FOV);
  const place = useLayout(q);
  const step = placed.length;
  const goal = useRef<Group>(null);
  const tray = q.trays[step];
  const p = pivot(q.model ? q.model.cells.map((c) => c.at) : q.shown);
  const slot = q.slots[step];
  const color = useMemo(() => new Map(q.model?.cells.map((c) => [keyOf(c.at), c.color])), [q]);
  const deco = (cells: readonly Cell[]): Deco[] => q.model?.deco.filter((d) => cells.some((c) => keyOf(c) === keyOf(d.on))) ?? [];
  const paint = (c: Cell) => color.get(keyOf(c))!;
  return (
    <>
      <color attach="background" args={['#d9d0f7']} />
      <Stand at={place.model} unit={place.unit} disc={place.disc} q={q} locked={locked} goal={goal}>
        <group position={[-p[0], -p[1] + (q.model?.lift ?? 0), -p[2]]}>
          {q.model ? (
            <>
              <Cubes cells={q.base} color={paint} />
              <Decos deco={deco(q.base)} happy={locked} />
              {placed.map((f, k) => <Fly key={k} fly={f} cells={q.slots[k]!}><Cubes cells={q.slots[k]!} color={paint} /><Decos deco={deco(q.slots[k]!)} happy={locked} /></Fly>)}
              {slot ? <Hole key={step} cells={slot} glow={hint >= 2} /> : null}
              <Later cells={q.slots.slice(step + 1).flat()} />
            </>
          ) : q.mode === 'same' ? (
            <Cubes cells={q.shown} color={SHOWN} />
          ) : (
            <Pile cells={q.shown} open={locked ? 0.75 : q.mode === 'count' && hint >= 2 ? 0.55 : 0} spread={q.mode === 'count'} />
          )}
        </group>
      </Stand>
      {tray?.map((piece, i) => {
        const t = place.trays[step]![i]!;
        return (
          <Piece
            key={`${step}-${i}`}
            id={`${step}-${i}`}
            cells={piece.cells}
            {...t}
            bigUnit={place.unit}
            goal={goal}
            px={place.px}
            delay={(step ? FLIGHT * 0.7 : 0.15) + i * 0.08}
            spins={q.mode === 'turn' ? spins : 0}
            tapTurns={q.mode === 'turn'}
            glow={hint >= 2 && piece.ok}
            won={locked && piece.ok}
            lost={locked && !piece.ok}
            ok={piece.ok}
            onTry={(tried) => attempt(i, tried)}
            onTap={rotate}
          />
        );
      })}
    </>
  );
}

/** 見本の台。指でくるっとまわして、うらがわも見られる。できあがったら、よろこんで動く */
function Stand({ at, unit, disc, q, locked, goal, children }: { at: V3; unit: number; disc: number; q: SolidQuestion; locked: boolean; goal: React.RefObject<Group | null>; children: ReactNode }) {
  const move = useRef<Group>(null);
  const tip = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const flame = useRef<Group>(null);
  const s = useMemo(() => ({ yaw: new Spring(YAW - 2.4, 60, 12), tip: new Spring(0, 60, 12), k: new Spring(0.001, 200, 15), user: 0, held: false, since: 0, slow: 0, won: 0 }), []);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const build = !!q.model;
  // 画面の外まで走りぬける距離
  const across = useThree((t) => (t.size.width / t.size.height) * VIEW_H * 0.5) + 3;

  useFrame((_, raw) => {
    const dt = frameTime(raw);
    if (!move.current || !tip.current || !spin.current) return;
    move.current.scale.setScalar(Math.max(0.001, s.k.to(unit, dt)));
    if (!s.held) s.since += dt;
    // 手をはなすと、組み立てるときの向きにもどる（向きがずれると、つみきと見くらべられない）
    if (!s.held && s.since > (build ? 0.25 : 2.5)) s.user *= Math.exp(-dt * 6);
    s.won = locked ? s.won + dt : 0;
    let yaw = YAW + s.user;
    if (build) yaw += Math.sin(audio.beats() * 0.4) * 0.05;
    else if (q.mode === 'same') yaw += (s.slow += s.held || s.since < 1 ? 0 : dt * 0.55);
    else yaw += Math.sin(audio.beats() * 0.3) * 0.12;
    const t = s.won;
    let [x, y] = [0, 0];
    if (q.model && t > 0) {
      const beat = audio.beats();
      if (q.model.finish === 'hop') {
        y = Math.abs(Math.sin(beat * Math.PI)) * 0.7;
        yaw += Math.min(1, t / 1.3) ** 0.7 * Math.PI * 2;
      } else if (q.model.finish === 'drive') {
        // 左へ走っていって、右からもどってくる
        const go = Math.max(0, t - 0.35);
        const far = across / unit;
        const d = go < 0.8 ? -((go / 0.8) ** 2) * far : (1 - Math.min(1, (go - 0.8) / 0.9)) ** 2 * far;
        x = (t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 0.5 : 0) + d;
        if (go < 1.7) yaw = 0.1;
        y = Math.abs(Math.sin(t * 22)) * 0.06;
      } else {
        const up = Math.max(0, t - 0.55);
        x = up ? 0 : Math.sin(t * 70) * 0.06;
        y = up ** 2.4 * 5;
      }
    }
    if (flame.current) flame.current.scale.setScalar(q.model?.finish === 'fly' && t > 0 ? 0.8 + Math.abs(Math.sin(t * 34)) * 0.35 : 0.001);
    // 上から見る問題は、こたえたあとに、ほんとうに上から見せる
    const over = q.mode === 'view' && locked;
    tip.current.rotation.x = s.tip.to(over ? Math.PI / 2 - TILT : 0, dt);
    tip.current.position.y = tip.current.rotation.x * 1.6;
    if (over) yaw = Math.round((yaw - YAW) / (Math.PI * 2)) * Math.PI * 2;
    spin.current.rotation.y = s.yaw.to(yaw, dt);
    spin.current.position.set(x, y, 0);
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    if (s.held || locked) return;
    e.stopPropagation();
    const id = e.pointerId;
    let last = e.nativeEvent.clientX;
    s.held = true;
    audio.tap();
    const turn = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      s.user += (ev.clientX - last) * 0.012;
      last = ev.clientX;
    };
    const end = (ev: PointerEvent) => { if (ev.pointerId === id) stop.current?.(); };
    stop.current = () => {
      s.held = false;
      s.since = 0;
      stop.current = null;
      window.removeEventListener('pointermove', turn);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', turn);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return (
    <group ref={move} position={at} onPointerDown={down} name="stand">
      <group ref={tip}>
        <mesh receiveShadow position={[0, -0.09, 0]} material={mat('#fff3cf', 0.7)}><cylinderGeometry args={[disc, disc + 0.06, 0.18, 56]} /></mesh>
        <mesh receiveShadow position={[0, -0.14, 0]} material={mat('#8a5be0', 0.7)}><cylinderGeometry args={[disc + 0.14, disc + 0.2, 0.16, 56]} /></mesh>
        <group ref={spin}>
          <group ref={goal}>{children}</group>
          <group ref={flame} position={[0, -0.3, 0]}>
            <mesh rotation={[Math.PI, 0, 0]} position={[0, -0.7, 0]} material={mat('#ff9a2e')}><coneGeometry args={[0.75, 2, 20]} /></mesh>
            <mesh rotation={[Math.PI, 0, 0]} position={[0, -0.45, 0.2]} material={mat('#ffe45c')}><coneGeometry args={[0.5, 1.3, 20]} /></mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/** 積んだつみき。さわると音がする。こたえたあとは段をはなして、かくれていたつみきも見せる */
function Pile({ cells, open, spread }: { cells: readonly Cell[]; open: number; spread: boolean }) {
  const layers = useMemo(() => [...new Set(cells.map((c) => c[1]))].sort((a, b) => a - b).map((y) => cells.filter((c) => c[1] === y)), [cells]);
  const refs = useRef<(Group | null)[]>([]);
  const s = useMemo(() => new Spring(0, 90, 12), []);
  useFrame((_, dt) => {
    const gap = s.to(spread ? open : 0, frameTime(dt));
    refs.current.forEach((g, i) => { if (g) g.position.y = i * gap; });
  });
  return (
    <>
      {layers.map((layer, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Cubes cells={layer} color={LAYERS[layer[0]![1] % LAYERS.length]!} name="pile" />
        </group>
      ))}
    </>
  );
}

/** はなしたところから穴の上へ飛んで、すとんとはまる。着くまではオレンジ、着いたらほんとうの色になる */
function Fly({ fly, cells, children }: { fly: Placed; cells: readonly Cell[]; children: ReactNode }) {
  const ref = useRef<Group>(null);
  const raw = useRef<Group>(null);
  const done = useRef<Group>(null);
  const c = useMemo(() => pivot(cells), [cells]);
  const s = useMemo(() => ({ from: null as Vector3 | null, k: 1, squash: new Spring(0, 260, 10), hit: false }), []);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g?.parent || !raw.current || !done.current) return;
    if (!s.from) {
      s.from = g.parent.worldToLocal(new Vector3(...fly.from));
      s.k = fly.size / g.parent.getWorldScale(new Vector3()).x;
    }
    const t = Math.max(0, Math.min(1, 1 - (fly.time - audio.now()) / FLIGHT));
    // 前半は穴の真上まで、後半はまっすぐ下へ
    const a = Math.min(1, t / 0.62);
    const e = 1 - (1 - a) ** 3;
    const drop = Math.max(0, (t - 0.62) / 0.38) ** 2;
    const above = c[1] + 1.7;
    g.position.set(s.from.x + (c[0] - s.from.x) * e, (s.from.y + (above - s.from.y) * e) * (1 - drop) + c[1] * drop, s.from.z + (c[2] - s.from.z) * e);
    if (t >= 1 && !s.hit) {
      s.hit = true;
      s.squash.v = -7;
    }
    const q = s.squash.to(0, frameTime(dt));
    const k = s.k + (1 - s.k) * e;
    g.scale.set(k * (1 - q * 0.3), k * (1 + q * 0.5), k * (1 - q * 0.3));
    raw.current.visible = t < 1;
    done.current.visible = t >= 1;
  });
  return (
    <group ref={ref}>
      <group position={[-c[0], -c[1], -c[2]]}>
        <group ref={raw}><Cubes cells={cells} color={TRAY} /></group>
        <group ref={done} visible={false}>{children}</group>
      </group>
    </group>
  );
}

const glowing = new MeshBasicMaterial({ color: '#ffe45c', toneMapped: false });

/** 手前のつみき。さわる（えらぶ・まわす）か、見本までひっぱる */
function Piece({ id, cells, unit, bigUnit, home, slot, goal, px, delay, spins, tapTurns, glow, won, lost, ok, onTry, onTap }: {
  id: string; cells: readonly Cell[]; unit: number; bigUnit: number; home: V3; slot: { w: number; h: number; dx: number; dy: number }; goal: React.RefObject<Group | null>; px: number; delay: number; spins: number;
  tapTurns: boolean; glow: boolean; won: boolean; lost: boolean; ok: boolean;
  onTry: (tried: Tried) => boolean;
  onTap: () => void;
}) {
  const { camera, gl } = useThree();
  const ref = useRef<Group>(null);
  const turn = useRef<Group>(null);
  const plate = useRef<Group>(null);
  const s = useMemo(() => ({ x: new Spring(home[0], 260, 24), y: new Spring(home[1] + 5, 200, 17), z: new Spring(home[2], 260, 24), r: new Spring(0, 200, 15), k: new Spring(0.001, 220, 16), plate: new Spring(0.001, 200, 18), wait: delay }), [home, delay]);
  const target = useRef<V3>([...home]);
  useEffect(() => void (target.current = [...home]), [home]);
  const finger = useRef<number | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const p = useMemo(() => pivot(cells), [cells]);
  const r = Math.max(...cells.map((c) => Math.hypot(Math.abs(c[0] - p[0]) + 0.5, Math.abs(c[2] - p[2]) + 0.5))) + 0.12;

  useFrame((_, raw) => {
    const g = ref.current;
    if (!g || !turn.current || !plate.current) return;
    const dt = frameTime(raw);
    if (s.wait > 0) {
      s.wait -= dt;
      g.scale.setScalar(0.001);
      plate.current.scale.setScalar(0.001);
      return;
    }
    plate.current.scale.setScalar(Math.max(0.001, s.plate.to(lost ? 0.001 : unit, dt)));
    const t = target.current;
    const held = finger.current !== null && (t[0] !== home[0] || t[2] !== home[2]);
    const hop = won ? Math.abs(Math.sin(audio.beats() * Math.PI)) * 0.5 : 0;
    g.position.set(s.x.to(t[0], dt), s.y.to(t[1], dt) + hop, s.z.to(t[2], dt));
    g.scale.setScalar(Math.max(0.001, s.k.to(lost ? 0.001 : (held ? bigUnit : unit) * (glow ? 1 + Math.abs(Math.sin(performance.now() / 260)) * 0.12 : 1), dt)));
    turn.current.rotation.y = YAW + s.r.to((spins * Math.PI) / 2, dt);
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (finger.current !== null || won || lost) return;
    finger.current = e.pointerId;
    audio.tap();
    const el = gl.domElement;
    const start = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
    // 指でつみきがかくれないよう、指より少し上に持つ
    const above = e.nativeEvent.pointerType === 'mouse' ? 0 : 46;
    let last = start;
    let dragged = false;
    // カメラに向いた面の上を動かす。つみきのまん中を指に合わせる
    const middle = ((Math.max(...cells.map((c) => c[1])) + 0.5 - p[1]) / 2) * bigUnit;
    const plane = new Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()).negate(), new Vector3(home[0], middle, home[2]));
    const ray = new Raycaster();
    const hit = new Vector3();
    const project = (x: number, y: number) => {
      const b = el.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), camera);
      return ray.ray.intersectPlane(plane, hit);
    };
    const hole = () => {
      const cellsOf = goal.current?.getObjectByName('hole');
      const v = new Vector3();
      if (!cellsOf) return toScreen(goal.current!.getWorldPosition(v).add(new Vector3(0, bigUnit, 0)), camera, el);
      const marks = cellsOf.children.filter((c) => c.name === 'hole-cell');
      for (const m of marks) v.add(m.getWorldPosition(new Vector3()));
      return toScreen(v.divideScalar(marks.length), camera, el);
    };
    const goalAt = hole();
    const goalNow = () => goalAt;
    const tried = (): Tried => {
      const g = ref.current!;
      return { ...last, from: [g.position.x, g.position.y, g.position.z], size: g.scale.x, goal: goalNow };
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== finger.current) return;
      last = { x: ev.clientX, y: ev.clientY };
      if (!dragged && Math.hypot(last.x - start.x, last.y - start.y) < 14) return;
      dragged = true;
      const at = project(last.x, last.y - above);
      if (at) target.current = [at.x, Math.max(0, at.y - middle), at.z];
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== finger.current) return;
      stop.current?.();
      target.current = [...home];
      if (ev.type === 'pointercancel') return;
      if (!dragged) {
        if (tapTurns) onTap();
        else onTry(tried());
        return;
      }
      // 穴（見本）の近くではなしたら、はめてみる。つみきのまん中でも、指でもよい
      const near = Math.min(Math.hypot(goalAt.x - last.x, goalAt.y - last.y), Math.hypot(goalAt.x - last.x, goalAt.y - last.y + above)) < Math.max(90, bigUnit * px * 1.9);
      if (near) onTry(tried());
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
    <>
      <group ref={plate} position={home}>
        <mesh receiveShadow position={[0, -0.06, 0]} material={glow ? glowing : mat('#ffffff', 0.7)}><cylinderGeometry args={[r, r + 0.05, 0.12, 40]} /></mesh>
        {tapTurns ? <TurnMark r={r} /> : null}
      </group>
      <group ref={ref} name={ok ? 'piece-ok' : 'piece'}>
        <group ref={turn}>
          <group position={[-p[0], -p[1], -p[2]]}><Cubes cells={cells} color={TRAY} name={ok ? 'cube-ok' : 'cube'} piece={id} /></group>
        </group>
      </group>
      {/* 指でつかみやすいように、置き場所のわくいっぱいを、見えない板でおおう */}
      <mesh position={[home[0] + slot.dx, home[1] + slot.dy * Math.cos(TILT) + 1.5 * Math.sin(TILT), home[2] - slot.dy * Math.sin(TILT) + 1.5 * Math.cos(TILT)]} rotation={[-TILT, 0, 0]} onPointerDown={down} name="touch">
        <planeGeometry args={[slot.w, slot.h]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}

/** 台のまわりの、まわる矢印。「さわるとまわる」ことを見せる */
function TurnMark({ r }: { r: number }) {
  const ref = useRef<Group>(null);
  useFrame(() => { if (ref.current) ref.current.rotation.y = audio.beats() * 0.45; });
  return (
    <group ref={ref}>
      {[0, Math.PI].map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat('#8a5be0', 0.6)}><ringGeometry args={[r + 0.16, r + 0.32, 40, 1, 0, 2.1]} /></mesh>
          <mesh position={[Math.cos(2.1) * (r + 0.24), 0, -Math.sin(2.1) * (r + 0.24)]} rotation={[-Math.PI / 2, 0, 2.1]} scale={[1, 1, 0.1]} material={mat('#8a5be0', 0.6)}><coneGeometry args={[0.3, 0.5, 3]} /></mesh>
        </group>
      ))}
    </group>
  );
}
