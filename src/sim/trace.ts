/** なぞりがきの判定（純ロジック）。線を等間隔の点にしておき、指が線にそって進んだぶんだけ進める */
export interface Pt {
  x: number;
  y: number;
}

/** 指がこの距離（109 のマス目）より近ければ、線の上とみなす。3 さいの指なので、かなり甘くする */
export const TOLERANCE = 17;
/** いちどに飛ばして進める点の数（交差する線へのワープを防ぐ） */
const AHEAD = 7;

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** 指の位置から、進んだあとの点の番号を返す（もどることはない） */
export function advance(points: readonly Pt[], at: number, finger: Pt, tolerance = TOLERANCE): number {
  let best = at;
  let bestD = Infinity;
  for (let i = at; i <= Math.min(points.length - 1, at + AHEAD); i++) {
    const d = dist(points[i]!, finger);
    if (d <= tolerance && d <= bestD + 0.5) {
      best = i;
      bestD = Math.min(d, bestD);
    }
  }
  return best;
}

/** 指の動きを、この長さより細かく分けて判定する */
const STRIDE = 5;

/**
 * 指が `from` から `to` へ動いたときの進み。間を細かく分けて順にたどるので、
 * 端末が重くて指の位置がとびとびにしか届かなくても、線の途中で止まらない。
 */
export function follow(points: readonly Pt[], at: number, from: Pt, to: Pt, tolerance = TOLERANCE): number {
  const n = Math.max(1, Math.ceil(dist(from, to) / STRIDE));
  for (let i = 1; i <= n; i++) at = advance(points, at, { x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n }, tolerance);
  return at;
}

export const strokeDone = (points: readonly Pt[], at: number) => at >= points.length - 2;
