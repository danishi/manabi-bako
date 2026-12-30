import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { CanvasTexture, ExtrudeGeometry, Group, MeshStandardMaterial, Shape, SRGBColorSpace } from 'three';

/** 材質・形は使いまわす */
const mats = new Map<string, MeshStandardMaterial>();
export function mat(color: string, roughness = 0.55): MeshStandardMaterial {
  const k = `${color}/${roughness}`;
  let m = mats.get(k);
  if (!m) mats.set(k, (m = new MeshStandardMaterial({ color, roughness })));
  return m;
}

const boxes = new Map<string, ExtrudeGeometry>();
/** 角のまるい箱 */
export function roundedBox(w: number, h: number, d: number, r = 0.12): ExtrudeGeometry {
  const k = [w, h, d, r].join();
  let g = boxes.get(k);
  if (!g) {
    const s = new Shape();
    const x = w / 2 - r;
    const y = h / 2 - r;
    s.moveTo(-x, -h / 2).lineTo(x, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -y).lineTo(w / 2, y).quadraticCurveTo(w / 2, h / 2, x, h / 2).lineTo(-x, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, y).lineTo(-w / 2, -y).quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
    const b = r * 0.6;
    g = new ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b * 0.6, bevelThickness: b, bevelOffset: -b * 0.6, bevelSegments: 3, curveSegments: 5 });
    g.translate(0, 0, -(d - b * 2) / 2);
    boxes.set(k, g);
  }
  return g;
}

const textures = new Map<string, CanvasTexture>();
/** 顔（目・口・ほっぺ）や数字を描いた、すけた板 */
export function decal(key: string, draw: (g: CanvasRenderingContext2D, s: number) => void): CanvasTexture {
  let t = textures.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    draw(c.getContext('2d')!, 256);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(key, t);
  }
  return t;
}

export const faceTexture = (happy: boolean) =>
  decal(`face${happy}`, (g) => {
    g.lineCap = 'round';
    g.fillStyle = g.strokeStyle = '#2a2140';
    g.lineWidth = 13;
    for (const x of [82, 174]) {
      if (happy) {
        g.beginPath();
        g.arc(x, 112, 17, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      } else {
        g.beginPath();
        g.arc(x, 104, 17, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(x + 6, 97, 6, 0, 7);
        g.fill();
        g.fillStyle = '#2a2140';
      }
    }
    g.beginPath();
    g.arc(128, 132, happy ? 24 : 16, 0.15 * Math.PI, 0.85 * Math.PI);
    if (happy) g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,110,150,.55)';
    for (const x of [48, 208]) {
      g.beginPath();
      g.arc(x, 140, 17, 0, 7);
      g.fill();
    }
  });

export function Face({ happy = false, z, size = 0.8, y = 0 }: { happy?: boolean; z: number; size?: number; y?: number }) {
  return (
    <mesh position={[0, y, z]} renderOrder={2}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={faceTexture(happy)} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

/**
 * 1 コマで進める時間。描画が遅い端末でも、動きがスローモーションにならないようにする
 * （ばねは中で細かく分けて計算するので、長くても発散しない）。止まっていた画面にもどったときだけ、とばしすぎないよう上限をつける。
 */
export const frameTime = (dt: number) => Math.min(dt, 0.3);

/** ばね（目標へ行きすぎて、ゆれながら止まる） */
export class Spring {
  v = 0;
  constructor(public x: number, private k = 170, private c = 14) {}
  to(target: number, dt: number): number {
    // 1 コマが長いときは細かく分けて、発散させない
    const n = Math.ceil(dt / 0.012);
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (-this.k * (this.x - target) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/** 目標の位置へ、はずみながら動くグループ */
export function Springy({ to, scale = 1, from, delay = 0, children, onTap, hop, spin = 0 }: {
  to: [number, number, number];
  scale?: number;
  from?: [number, number, number];
  delay?: number;
  children: ReactNode;
  onTap?: (e: ThreeEvent<PointerEvent>) => void;
  /** 値が変わるたびに、ぴょんとはねる */
  hop?: number;
  spin?: number;
}) {
  const ref = useRef<Group>(null);
  const s = useMemo(() => {
    const f = from ?? to;
    return { x: new Spring(f[0]), y: new Spring(f[1]), z: new Spring(f[2]), k: new Spring(0.001, 220, 15), hop: new Spring(0, 260, 11), wait: delay, last: hop };
    // はじめの位置だけに使う
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((_, raw) => {
    const g = ref.current;
    if (!g) return;
    const dt = frameTime(raw);
    if (s.wait > 0) {
      s.wait -= dt;
      g.scale.setScalar(0.001);
      return;
    }
    if (hop !== s.last) {
      s.last = hop;
      s.hop.v = 7;
    }
    const h = s.hop.to(0, dt);
    const k = Math.max(0.001, s.k.to(scale, dt));
    g.position.set(s.x.to(to[0], dt), s.y.to(to[1], dt) + Math.max(0, h) * 1.4, s.z.to(to[2], dt));
    // のびちぢみ
    g.scale.set(k * (1 - h * 0.25), k * (1 + h * 0.35), k * (1 - h * 0.25));
    g.rotation.y += (spin - g.rotation.y) * Math.min(1, dt * 8);
  });
  return <group ref={ref} onPointerDown={onTap}>{children}</group>;
}

/** 画面の形に合わせて、横 `w`・縦 `h` の範囲がいつもおさまるようにカメラを引く */
export function useFitCamera(w: number, h: number, look: [number, number, number], tilt = 0.32, fov = 32) {
  const applied = useRef('');
  useEffect(() => () => void (applied.current = ''), []);
  useFrame(({ camera, size }) => {
    const key = `${size.width}x${size.height}/${w}/${h}/${tilt}/${fov}/${look.join()}`;
    if (applied.current === key || !('fov' in camera)) return;
    applied.current = key;
    camera.fov = fov;
    const half = Math.tan((fov * Math.PI) / 360);
    const d = Math.max(h / 2 / half, w / 2 / half / (size.width / size.height));
    camera.position.set(look[0], look[1] + Math.sin(tilt) * d, look[2] + Math.cos(tilt) * d);
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
}
