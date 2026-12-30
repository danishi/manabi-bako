import { shuffle, type Rng } from '../../sim/rng';

/** 立体パズルの計算（純ロジック）。つみきは 1×1×1 のマスの集まりで表す */
export type Cell = readonly [x: number, y: number, z: number];

export const keyOf = (c: Cell) => c.join();

/** すみを原点によせて、ならべかえたもの。向きと形が同じなら同じ文字列になる */
export function normal(cells: readonly Cell[]): Cell[] {
  const min = [0, 1, 2].map((a) => Math.min(...cells.map((c) => c[a]!)));
  return cells.map((c): Cell => [c[0] - min[0]!, c[1] - min[1]!, c[2] - min[2]!]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
}
export const shapeKey = (cells: readonly Cell[]) => normal(cells).map(keyOf).join('|');

/** たての軸のまわりに 90° まわす（上から見て反時計まわり） */
export const turnY = (cells: readonly Cell[], times = 1): Cell[] => {
  let out = [...cells];
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) out = out.map(([x, y, z]): Cell => [z, y, -x]);
  return out;
};
const turnX = (cells: readonly Cell[]): Cell[] => cells.map(([x, y, z]): Cell => [x, -z, y]);
const turnZ = (cells: readonly Cell[]): Cell[] => cells.map(([x, y, z]): Cell => [-y, x, z]);

/** 24 とおりの向き */
export function orientations(cells: readonly Cell[]): Cell[][] {
  const up = [cells, turnX(cells), turnX(turnX(cells)), turnX(turnX(turnX(cells))), turnZ(cells), turnZ(turnZ(turnZ(cells)))];
  return up.flatMap((u) => [0, 1, 2, 3].map((t) => normal(turnY(u, t))));
}

/** 向きのちがいを無視した名前。鏡にうつした形も同じとみなす（計算が重いので、おぼえておく） */
export function solidKey(cells: readonly Cell[]): string {
  const shape = shapeKey(cells);
  let key = keys.get(shape);
  if (key === undefined) {
    const all = [...orientations(cells), ...orientations(cells.map(([x, y, z]): Cell => [-x, y, z]))].map(shapeKey);
    keys.set(shape, (key = all.sort()[0]!));
  }
  return key;
}
const keys = new Map<string, string>();

const STEPS: Cell[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const add = (a: Cell, b: Cell): Cell => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** つながった n マスの形を、`from` の中から切りだす（足りなければ、とれるだけ） */
function grow(from: ReadonlyMap<string, Cell>, start: Cell, n: number, rng: Rng): Cell[] {
  const out = [start];
  while (out.length < n) {
    const next = shuffle(out.flatMap((c) => STEPS.map((s) => add(c, s))), rng).find((c) => from.has(keyOf(c)) && !out.some((o) => keyOf(o) === keyOf(c)));
    if (!next) break;
    out.push(next);
  }
  return out;
}

/** 形を、つながったピースに分ける。1 マスだけのピースは、できるだけ となりにくっつける */
export function partition(cells: readonly Cell[], size: number, rng: Rng = Math.random): Cell[][] {
  const left = new Map(cells.map((c) => [keyOf(c), c]));
  const out: Cell[][] = [];
  while (left.size) {
    // となりの少ないマスから切ると、はんぱが残りにくい
    const order = shuffle([...left.values()], rng).sort((a, b) => count(a, left) - count(b, left));
    const piece = grow(left, order[0]!, size - (rng() < 0.35 && size > 2 ? 1 : 0), rng);
    for (const c of piece) left.delete(keyOf(c));
    const host = piece.length === 1 ? out.find((p) => p.length <= size && p.some((c) => STEPS.some((s) => keyOf(add(c, s)) === keyOf(piece[0]!)))) : undefined;
    if (host) host.push(piece[0]!);
    else out.push(piece);
  }
  return out;
}
const count = (c: Cell, set: ReadonlyMap<string, Cell>) => STEPS.filter((s) => set.has(keyOf(add(c, s)))).length;

export const connected = (cells: readonly Cell[]) => grow(new Map(cells.map((c) => [keyOf(c), c])), cells[0]!, cells.length, () => 0.5).length === cells.length;

/** でたらめな、つながった n マスの形 */
export function randomSolid(n: number, rng: Rng = Math.random): Cell[] {
  const box = new Map<string, Cell>();
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) box.set(`${x},${y},${z}`, [x, y, z]);
  return normal(grow(box, [...box.values()][Math.floor(rng() * box.size)]!, n, rng));
}

/** `answer` とは形のちがう（まわしても重ならない）つみきを k こ */
export function decoys(answer: readonly Cell[], k: number, rng: Rng = Math.random): Cell[][] {
  const used = new Set([solidKey(answer)]);
  const out: Cell[][] = [];
  for (let i = 0; out.length < k && i < 400; i++) {
    // 同じ数のものを先に。2 マスや 3 マスは形の種類が少ないので、だんだん数も変える
    const n = Math.max(1, Math.min(5, answer.length + (i < 40 ? 0 : [1, -1, 2][i % 3]!)));
    const s = randomSolid(n, rng);
    const key = solidKey(s);
    if (used.has(key)) continue;
    used.add(key);
    out.push(s);
  }
  return out;
}
