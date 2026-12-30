import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { NeutralToneMapping } from 'three';
import { FLAGS } from '../state/flags';
import { useScene } from './tunnel';

function Contents() {
  return <>{useScene((s) => s.node)}</>;
}

/** テストから、3D の物を画面の座標でさわれるようにする（?e2e のときだけ） */
function E2EProbe() {
  const { scene, camera, gl } = useThree();
  useEffect(() => {
    if (FLAGS.e2e) (window as unknown as Record<string, unknown>).__stage = { scene, camera, el: gl.domElement };
  }, [scene, camera, gl]);
  return null;
}

/** 空と丘（3D の床のうしろ）。床の影がのるところは、もようのない 1 色にしておく */
const Backdrop = () => (
  <svg className="backdrop" viewBox="0 0 400 800" preserveAspectRatio="none">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#7fcbff" /><stop offset="1" stopColor="#d3f1ff" /></linearGradient>
      <linearGradient id="field" x2="0" y2="1"><stop stopColor="#c4ec8c" /><stop offset="1" stopColor="#e9f6b4" /></linearGradient>
    </defs>
    <rect width="400" height="330" fill="url(#sky)" />
    <g fill="#fff" opacity=".85">
      <path className="cloud" d="M38 190c-14 0-20-9-18-18 2-8 11-11 18-9 3-13 14-19 26-17 10 2 16 9 18 16 12-3 23 3 24 13 1 9-7 15-18 15z" />
      <path className="cloud" d="M286 236c-11 0-16-7-14-14 2-7 9-9 14-7 3-10 12-15 21-13 8 2 12 7 14 12 10-2 18 2 19 10 1 7-6 12-15 12z" />
    </g>
    <path d="M0 306c60-44 122-40 178-8 70-52 160-46 222-2v90H0z" fill="#9bdc84" />
    <path d="M0 342c90-34 170-24 230-8 66-18 118-18 170 2v464H0z" fill="url(#field)" />
  </svg>
);

/** 3D の遊びの舞台。Canvas はアプリで 1 つだけで、3D を使わないあいだは描画を止めてかくす */
export default function Stage3D({ active }: { active: boolean }) {
  const shadows = !FLAGS.lite;
  return (
    <div className="stage3d" style={{ visibility: active ? 'visible' : 'hidden' }} aria-hidden>
      <Backdrop />
      <Canvas
        shadows={shadows ? 'percentage' : false}
        dpr={FLAGS.lite ? 1 : [1, 2]}
        frameloop={active ? 'always' : 'never'}
        camera={{ fov: 32, near: 0.5, far: 80, position: [0, 4, 14] }}
        gl={{ antialias: !FLAGS.lite, alpha: true, toneMapping: NeutralToneMapping }}
      >
        <hemisphereLight args={['#ffffff', '#ffe3b0', 1.7]} />
        <directionalLight position={[4, 9, 7]} intensity={2.1} castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={0.03} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <shadowMaterial opacity={0.2} />
        </mesh>
        <Contents />
        <E2EProbe />
      </Canvas>
    </div>
  );
}
