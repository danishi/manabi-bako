import type { Tag } from '../../sim/fresh';
import { int, pick, shuffle, type Rng } from '../../sim/rng';
import { SHAPES, type ShapeId } from './shapes';

/** n: つみきの数、sizes: 同じ形の「大・小」をいくつまぜるか、turned: あなの向きを回すか */
const STAGES = [
  { n: 4, sizes: 0, turned: false },
  { n: 5, sizes: 1, turned: false },
  { n: 6, sizes: 2, turned: false },
  { n: 6, sizes: 1, turned: true },
  { n: 8, sizes: 3, turned: true },
];
export const KATACHI_MAX_LEVEL = STAGES.length;

export interface Piece {
  id: string;
  shape: ShapeId;
  /** 大きさの倍率 */
  size: number;
  /** あなの向き（度）。つみきは、まっすぐのままトレイにあり、持つと回る */
  turn: number;
}

const BIG = 1.1;
const SMALL = 0.62;

export function makePieces(level: number, rng: Rng = Math.random): Piece[] {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  const ids = shuffle(Object.keys(SHAPES) as ShapeId[], rng);
  const out: Piece[] = [];
  const turn = () => (st.turned ? pick([-60, -35, 35, 60, 90, 150], rng) + int(-5, 5, rng) : 0);
  for (let i = 0; out.length < st.n; i++) {
    const shape = ids[i]!;
    if (i < st.sizes && out.length + 2 <= st.n) out.push({ id: `${shape}-big`, shape, size: BIG, turn: turn() }, { id: `${shape}-small`, shape, size: SMALL, turn: turn() });
    else out.push({ id: shape, shape, size: 1, turn: turn() });
  }
  return shuffle(out, rng);
}

export const pieceTags = (p: Piece[]): Tag[] => [{ key: p.map((x) => x.id).sort().join(), gap: 40 }, ...p.map((x) => ({ key: x.shape, gap: 1 }))];
