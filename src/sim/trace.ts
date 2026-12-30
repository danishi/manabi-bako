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

export const strokeDone = (points: readonly Pt[], at: number) => at >= points.length - 2;
