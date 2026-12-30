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

/** 3D の遊びの舞台。Canvas はアプリで 1 つだけで、3D を使わないあいだは描画を止めてかくす */
export default function Stage3D({ active }: { active: boolean }) {
  const shadows = !FLAGS.lite;
  return (
    <div className="stage3d" style={{ visibility: active ? 'visible' : 'hidden' }} aria-hidden>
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
