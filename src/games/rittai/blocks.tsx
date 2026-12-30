import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { ConeGeometry, CylinderGeometry, Group, MeshBasicMaterial, SphereGeometry } from 'three';
import { audio } from '../../audio/engine';
import { Face, mat, roundedBox } from '../../three/kit';
import type { Deco } from './models';
import { edges, type Cell } from './solid';

/** つみきのマス。すきまを作らず、角のみぞだけで 1 マスずつが分かるようにする（ばらばらに見えない） */
export const CUBE = () => roundedBox(1, 1, 1, 0.09);

export function Cubes({ cells, color, name, piece }: { cells: readonly Cell[]; color: string | ((c: Cell) => string); name?: string; piece?: string }) {
  return <>{cells.map((c) => <mesh key={c.join()} name={name} userData={piece ? { piece } : undefined} castShadow receiveShadow position={[c[0], c[1], c[2]]} geometry={CUBE()} material={mat(typeof color === 'string' ? color : color(c), 0.5)} />)}</>;
}

const BALL = new SphereGeometry(0.5, 24, 18);
const DISC = new CylinderGeometry(0.5, 0.5, 1, 28).rotateX(Math.PI / 2);
const CONE = new ConeGeometry(0.5, 1, 28);

/** 目・車輪・まど など */
export function Decos({ deco, happy }: { deco: readonly Deco[]; happy: boolean }) {
  return (
    <>
      {deco.map((d, i) => {
        if (d.shape === 'face') return <group key={i} position={d.at}><Face happy={happy} z={0} size={d.size[0]} /></group>;
        // 横むきの円ばん（車輪・耳あて）は、うすいほうの向きに合わせてたおす
        const side = d.shape === 'disc' && d.size[0] < d.size[2];
        const geometry = d.shape === 'ball' ? BALL : d.shape === 'cone' ? CONE : d.shape === 'disc' ? DISC : roundedBox(1, 1, 1, 0.08);
        return <mesh key={i} castShadow position={d.at} rotation={side ? [0, Math.PI / 2, 0] : [0, 0, 0]} scale={side ? [d.size[2], d.size[1], d.size[0]] : d.size} geometry={geometry} material={mat(d.color, 0.4)} />;
      })}
    </>
  );
}

const line = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const lineBehind = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthTest: false, depthWrite: false, toneMapped: false });
const fill = new MeshBasicMaterial({ color: '#ffb12b', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });

/** はめるところ。立体の枠と、すけた色で「ここに、この形」を見せる。上でゆれる矢印は、上からはめる合図 */
export function Hole({ cells, glow }: { cells: readonly Cell[]; glow: boolean }) {
  const frame = useMemo(() => edges(cells), [cells]);
  const arrow = useRef<Group>(null);
  const top = useMemo(() => {
    const y = Math.max(...cells.map((c) => c[1]));
    const on = cells.filter((c) => c[1] === y);
    return [on.reduce((a, c) => a + c[0], 0) / on.length, y, on.reduce((a, c) => a + c[2], 0) / on.length] as const;
  }, [cells]);
  useFrame(() => {
    fill.opacity = 0.5 + audio.pulse() * 0.35;
    if (arrow.current) arrow.current.position.y = top[1] + 1.35 - audio.pulse() * 0.35;
  });
  return (
    <group name="hole">
      {cells.map((c) => <mesh key={c.join()} name="hole-cell" position={[c[0], c[1], c[2]]} geometry={roundedBox(0.96, 0.96, 0.96, 0.06)} material={fill} renderOrder={3} />)}
      {frame.map(({ at, axis }, i) => {
        const w = glow ? 0.13 : 0.085;
        const size: [number, number, number] = [0, 1, 2].map((a) => (a === axis ? 1 + w : w)) as [number, number, number];
        return (
          <group key={i} position={at}>
            <mesh material={line} renderOrder={4}><boxGeometry args={size} /></mesh>
            <mesh material={lineBehind} renderOrder={5}><boxGeometry args={size} /></mesh>
          </group>
        );
      })}
      <group ref={arrow} position={[top[0], top[1] + 1.2, top[2]]}>
        <mesh rotation={[Math.PI, 0, 0]} scale={[0.62, 0.5, 0.62]} geometry={CONE} material={line} />
      </group>
    </group>
  );
}

/** あとではめるところ。うすい影だけで、できあがりの形をにおわせる */
export function Later({ cells }: { cells: readonly Cell[] }) {
  return (
    <>
      {cells.map((c) => (
        <mesh key={c.join()} position={[c[0], c[1], c[2]]} geometry={roundedBox(0.96, 0.96, 0.96, 0.06)} renderOrder={2}>
          <meshBasicMaterial color="#ffffff" transparent opacity={0.1} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
