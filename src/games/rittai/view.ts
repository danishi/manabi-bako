import { keyOf, type Cell } from './solid';

/**
 * 立体パズルの見せかた（純ロジック）。
 * つみきも見本も、いつも同じ「ななめ上」から見せる（正面・上・横の 3 つの面が見えるので、形が分かる。向きも見くらべられる）。
 * 置き場所は画面の上で決めてから、床の上の位置に直す。どの端末でも、重なったり はみだしたりしない。
 */

/** カメラの見おろす角度と、つみきのまわりぐあい（ラジアン） */
export const TILT = 0.6;
export const YAW = 0.56;
/** 画角はせまくする（近くと遠くで大きさがほとんど変わらないので、見くらべやすい） */
export const FOV = 13;
/** 画面の縦が、3D の世界でいくつぶんか */
export const VIEW_H = 11;
export const DIST = VIEW_H / 2 / Math.tan((FOV * Math.PI) / 360);

const [SIN, COS] = [Math.sin(TILT), Math.cos(TILT)];

export interface Box { x: number; y: number; w: number; h: number }
type V3 = [number, number, number];

/** 画面のまん中を原点にした位置（上が +、3D の単位）にあたる、床の上の点と、同じ大きさに見せるための倍率 */
export function onFloor(sx: number, sy: number): { at: V3; k: number } {
  let k = 1;
  let z = 0;
  for (let i = 0; i < 12; i++) {
    z = (-sy * k) / SIN;
    k = (DIST - z * COS) / DIST;
  }
  return { at: [sx * k, 0, z], k };
}

/** つみきのまわる中心（底の面のまん中） */
export const pivot = (cells: readonly Cell[]): V3 => [0, 1, 2].map((a) => (a === 1 ? Math.min(...cells.map((c) => c[1])) - 0.5 : (Math.min(...cells.map((c) => c[a]!)) + Math.max(...cells.map((c) => c[a]!))) / 2)) as V3;

/** 画面で見た はしからはしまで（中心からの距離。1 マス = 1）。`yaws` のどの向きでもおさまる大きさ */
export function bounds(cells: readonly Cell[], yaws: readonly number[] = [YAW], lift = 0): { left: number; right: number; top: number; bottom: number } {
  const p = pivot(cells);
  const b = { left: 0, right: 0, top: 0, bottom: 0 };
  for (const yaw of yaws)
    for (const c of cells)
      for (const dx of [-0.5, 0.5]) for (const dy of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) {
        const [x, y, z] = [c[0] + dx - p[0], c[1] + dy - p[1] + lift, c[2] + dz - p[2]];
        const sx = x * Math.cos(yaw) + z * Math.sin(yaw);
        const sy = y * COS - (-x * Math.sin(yaw) + z * Math.cos(yaw)) * SIN;
        b.left = Math.min(b.left, sx);
        b.right = Math.max(b.right, sx);
        b.top = Math.max(b.top, sy);
        b.bottom = Math.min(b.bottom, sy);
      }
  return b;
}
export type Bounds = ReturnType<typeof bounds>;
export const union = (all: readonly Bounds[]): Bounds => ({ left: Math.min(...all.map((b) => b.left)), right: Math.max(...all.map((b) => b.right)), top: Math.max(...all.map((b) => b.top)), bottom: Math.min(...all.map((b) => b.bottom)) });

/** わくの中に、いちばん大きく置く。`unit` は 1 マスの大きさ */
export function fit(box: Box, b: Bounds, max: number): { x: number; y: number; unit: number } {
  const unit = Math.min(max, box.w / (b.right - b.left), box.h / (b.top - b.bottom));
  return { x: box.x - ((b.left + b.right) / 2) * unit, y: box.y - ((b.top + b.bottom) / 2) * unit, unit };
}

/** えらぶつみき n こぶんの わく。1 こがいちばん大きくなる ならべかたにする */
export function trayBoxes(area: Box, n: number, b: Bounds): Box[] {
  let best: Box[] = [];
  let size = -1;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const [w, h] = [area.w / cols, area.h / rows];
    const unit = Math.min(w / (b.right - b.left), h / (b.top - b.bottom));
    if (unit <= size + 1e-6) continue;
    size = unit;
    best = Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? n - row * cols : cols;
      return { x: area.x + ((i % cols) - (inRow - 1) / 2) * w, y: area.y + ((rows - 1) / 2 - row) * h, w, h };
    });
  }
  return best;
}

/** つみきから見た、目のある方向 */
const EYE: V3 = [-COS * Math.sin(YAW), SIN, COS * Math.cos(YAW)];
const FACES: [V3, V3, V3][] = [[[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];

/** マスの 3 つの面のうち、目から見えている割合（面ごとに 4 点をしらべる）。`others` は、かくすかもしれないマス */
export function seen(cell: Cell, others: ReadonlySet<string>, faces: readonly number[] = [0, 1, 2]): number {
  let hits = 0;
  for (const f of faces) {
    const [n, u, v] = FACES[f]!;
    for (const a of [-0.28, 0.28])
      for (const b of [-0.28, 0.28]) {
        const from = [0, 1, 2].map((i) => cell[i]! + n[i]! * 0.52 + u[i]! * a + v[i]! * b);
        let free = true;
        for (let t = 0; t < 8 && free; t += 0.16) {
          const k = from.map((p, i) => Math.round(p + EYE[i]! * t) + 0).join();
          if (others.has(k)) free = false;
        }
        if (free) hits++;
      }
  }
  return hits / (faces.length * 4);
}

/** 穴の形が、見て分かるか。どのマスも少しは見えていて、ぜんたいの 3 分の 1 より多く見えている */
export function readable(piece: readonly Cell[], rest: ReadonlySet<string>): boolean {
  const all = new Set([...rest, ...piece.map(keyOf)]);
  const parts = piece.map((c) => seen(c, all));
  return parts.every((p) => p >= 0.16) && parts.reduce((a, b) => a + b, 0) / parts.length >= 0.34;
}

/** 積んだ山の、どの列もてっぺんが見えるか（見えない列があると、数えることも、上から見た形を考えることもできない） */
export function topsSeen(pile: readonly Cell[]): boolean {
  const all = new Set(pile.map(keyOf));
  return pile.every((c) => all.has(keyOf([c[0], c[1] + 1, c[2]])) || seen(c, all, [1]) === 1);
}
