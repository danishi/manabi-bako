import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { audio } from '../../audio/engine';
import { Face, mat } from '../../three/kit';
import type { CritterId } from './names';

/** 体の色。まるい体に顔をつけた、おもちゃ */
export const COLOR: Record<CritterId, string> = { hiyoko: '#ffd23f', ringo: '#f0503c', kaeru: '#4cc06a', buta: '#ff9cc4', neko: '#ffab4a', usagi: '#ffffff', kuma: '#a86a3d', ichigo: '#ff4d6a' };

const Ball = ({ p, r, s = [1, 1, 1], color }: { p: [number, number, number]; r: number; s?: [number, number, number]; color: string }) => (
  <mesh castShadow position={p} scale={s} material={mat(color)}><sphereGeometry args={[r, 24, 18]} /></mesh>
);

export function Critter({ kind, happy, name = 'critter' }: { kind: CritterId; happy: boolean; name?: string }) {
  const ref = useRef<Group>(null);
  const c = COLOR[kind];
  // 曲に合わせて、みんなで体をゆらす
  useFrame(() => {
    if (!ref.current) return;
    const p = audio.pulse();
    ref.current.scale.set(1 + p * 0.05, 1 - p * 0.07, 1 + p * 0.05);
    ref.current.rotation.z = Math.sin(audio.beats() * Math.PI) * (happy ? 0.12 : 0.04);
  });
  // カメラが上から見おろすので、すこし上を向かせて顔を見せる
  return (
    <group ref={ref} name={name} rotation={[-0.42, 0, 0]}>
      <Ball p={[0, 0.68, 0]} r={0.68} color={c} />
      <Face happy={happy} z={0.7} y={0.76} size={0.95} />
      {kind === 'hiyoko' ? (
        <>
          <mesh castShadow position={[0, 0.7, 0.72]} rotation={[Math.PI / 2, Math.PI / 4, 0]} material={mat('#ff8f1f')}><coneGeometry args={[0.13, 0.26, 4]} /></mesh>
          <Ball p={[-0.68, 0.62, 0]} r={0.24} s={[0.5, 1, 1]} color="#ffbf1f" /><Ball p={[0.68, 0.62, 0]} r={0.24} s={[0.5, 1, 1]} color="#ffbf1f" />
          <Ball p={[0, 1.4, 0]} r={0.1} s={[0.7, 1.4, 0.7]} color="#ffbf1f" />
        </>
      ) : null}
      {kind === 'ringo' ? (
        <>
          <mesh castShadow position={[0, 1.42, 0]} rotation={[0, 0, 0.15]} material={mat('#7a4a28')}><cylinderGeometry args={[0.05, 0.06, 0.34, 8]} /></mesh>
          <Ball p={[0.22, 1.46, 0]} r={0.2} s={[1.1, 0.4, 0.7]} color="#4cc06a" />
        </>
      ) : null}
      {kind === 'kaeru' ? (
        <>
          <Ball p={[-0.34, 1.26, 0.18]} r={0.24} color={c} /><Ball p={[0.34, 1.26, 0.18]} r={0.24} color={c} />
          <Ball p={[-0.34, 1.29, 0.33]} r={0.13} color="#ffffff" /><Ball p={[0.34, 1.29, 0.33]} r={0.13} color="#ffffff" />
          <Ball p={[-0.34, 1.3, 0.43]} r={0.06} color="#2a2140" /><Ball p={[0.34, 1.3, 0.43]} r={0.06} color="#2a2140" />
        </>
      ) : null}
      {kind === 'buta' ? (
        <>
          <mesh castShadow position={[0, 0.68, 0.7]} rotation={[Math.PI / 2, 0, 0]} material={mat('#ff7fb0')}><cylinderGeometry args={[0.17, 0.19, 0.14, 20]} /></mesh>
          {[-0.06, 0.06].map((x) => <Ball key={x} p={[x, 0.68, 0.77]} r={0.03} color="#8a2f55" />)}
          {[-0.4, 0.4].map((x) => <mesh key={x} castShadow position={[x, 1.24, 0.08]} rotation={[0.25, 0, -x * 0.9]} material={mat('#ff7fb0')}><coneGeometry args={[0.19, 0.34, 4]} /></mesh>)}
        </>
      ) : null}
      {kind === 'neko' ? [-0.38, 0.38].map((x) => (
        <group key={x} position={[x, 1.26, 0.05]} rotation={[0, 0, -x * 0.7]}>
          <mesh castShadow rotation={[0, Math.PI / 4, 0]} material={mat(c)}><coneGeometry args={[0.24, 0.42, 4]} /></mesh>
          <mesh position={[0, -0.03, 0.08]} rotation={[0, Math.PI / 4, 0]} material={mat('#ff9cc4')}><coneGeometry args={[0.14, 0.28, 4]} /></mesh>
        </group>
      )) : null}
      {kind === 'usagi' ? [-0.24, 0.24].map((x) => (
        <group key={x} position={[x, 1.62, 0]} rotation={[0, 0, -x * 0.8]}>
          <Ball p={[0, 0, 0]} r={0.2} s={[0.8, 2.3, 0.6]} color={c} /><Ball p={[0, -0.02, 0.07]} r={0.12} s={[0.7, 2.6, 0.5]} color="#ffb3d1" />
        </group>
      )) : null}
      {kind === 'kuma' ? (
        <>
          {[-0.46, 0.46].map((x) => <group key={x}><Ball p={[x, 1.2, 0]} r={0.23} color={c} /><Ball p={[x, 1.2, 0.13]} r={0.13} color="#e0b088" /></group>)}
          <Ball p={[0, 0.62, 0.58]} r={0.2} s={[1.2, 0.85, 0.7]} color="#f1d3b3" /><Ball p={[0, 0.7, 0.72]} r={0.07} color="#2a2140" />
        </>
      ) : null}
      {kind === 'ichigo' ? (
        <>
          {[0, 1, 2, 3, 4].map((i) => <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}><Ball p={[0, 1.34, 0.2]} r={0.2} s={[0.6, 0.25, 1.2]} color="#4cc06a" /></group>)}
          {[[-0.45, 0.95, 0.42], [0.45, 0.95, 0.42], [-0.5, 0.35, 0.36], [0.5, 0.35, 0.36], [0, 1.2, 0.46]].map((p) => <Ball key={p.join()} p={p as [number, number, number]} r={0.05} s={[0.8, 1.3, 0.8]} color="#ffe08a" />)}
        </>
      ) : null}
      {[-0.26, 0.26].map((x) => <Ball key={x} p={[x, 0.08, 0.3]} r={0.16} s={[1, 0.6, 1.3]} color={kind === 'ringo' || kind === 'ichigo' ? '#7a4a28' : kind === 'hiyoko' ? '#ff8f1f' : c} />)}
    </group>
  );
}
