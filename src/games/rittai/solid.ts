import { pick, shuffle, type Rng } from '../../sim/rng';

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

/** ぜんぶ 1 つにつながっているか */
export function connected(cells: readonly Cell[]): boolean {
  const left = new Map(cells.map((c) => [keyOf(c), c]));
  const queue = cells.slice(0, 1);
  left.delete(keyOf(queue[0]!));
  for (let c = queue.pop(); c; c = queue.pop())
    for (const s of STEPS) {
      const n = left.get(keyOf(add(c, s)));
      if (!n) continue;
      left.delete(keyOf(n));
      queue.push(n);
    }
  return left.size === 0;
}

/** まっすぐ上へぬけるか（上にほかのつみきがのっていないか） */
export const open = (piece: readonly Cell[], rest: readonly Cell[]) => !rest.some((r) => piece.some((c) => c[0] === r[0] && c[2] === r[2] && r[1] > c[1]));

/** 上へぬける n マスのピースを、でたらめに 1 つ切りだす（上にのっているマスは、いっしょに取る） */
function lift(from: ReadonlyMap<string, Cell>, n: number, rng: Rng): Cell[] | null {
  const free = (c: Cell, taken: ReadonlySet<string>) => {
    const up = keyOf([c[0], c[1] + 1, c[2]]);
    return !from.has(up) || taken.has(up);
  };
  const out: Cell[] = [];
  const taken = new Set<string>();
  while (out.length < n) {
    const near = out.length ? out.flatMap((c) => STEPS.map((s) => from.get(keyOf(add(c, s))))) : [...from.values()];
    const next = pick(near.filter((c): c is Cell => !!c && !taken.has(keyOf(c)) && free(c, taken)), rng);
    if (!next) return null;
    out.push(next);
    taken.add(keyOf(next));
  }
  return open(out, [...from.values()].filter((c) => !taken.has(keyOf(c)))) ? out : null;
}

/**
 * 上から順に k こ、`sizes` のどれかの大きさのピースをはずす。逆の順に置けば、いつも上からすとんとはまり、
 * 途中のつみきが宙にうかない。`ok` で、形や見えやすさ（そのときに残っているマスを渡す）もしばる。
 */
export function peel(cells: readonly Cell[], sizes: readonly number[], k: number, ok: (piece: Cell[], rest: ReadonlySet<string>) => boolean, rng: Rng = Math.random): Cell[][] {
  const left = new Map(cells.map((c) => [keyOf(c), c]));
  const out: Cell[][] = [];
  for (let tries = 0; out.length < k && tries < k * 20; tries++) {
    const piece = lift(left, pick(sizes, rng), rng);
    if (!piece) continue;
    const rest = new Map(left);
    for (const c of piece) rest.delete(keyOf(c));
    if (!rest.size || !connected([...rest.values()]) || !ok(piece, new Set(rest.keys()))) continue;
    for (const c of piece) left.delete(keyOf(c));
    out.push(piece);
  }
  return out;
}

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

/** 上から見た形（奥行きを z のまま、高さを 0 にそろえる） */
export const topView = (cells: readonly Cell[]): Cell[] => normal([...new Map(cells.map((c): [string, Cell] => [`${c[0]},${c[2]}`, [c[0], 0, c[2]]])).values()]);

/** 床に積んだつみき。n マスの土台に、1〜`tall` 段ずつ、ぜんぶで total こ */
export function randomPile(n: number, tall: number, total: number, rng: Rng = Math.random): Cell[] {
  const floor = new Map<string, Cell>();
  for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) floor.set(`${x},0,${z}`, [x, 0, z]);
  const base = normal(grow(floor, [...floor.values()][Math.floor(rng() * floor.size)]!, n, rng));
  const heights = base.map(() => 1);
  for (let left = Math.min(total, n * tall) - n; left > 0; ) {
    const i = Math.floor(rng() * n);
    if (heights[i]! >= tall) continue;
    heights[i]!++;
    left--;
  }
  return base.flatMap(([x, , z], i) => Array.from({ length: heights[i]! }, (_, y): Cell => [x, y, z]));
}

/** 立体のりんかくの辺（はめるところの枠）。まん中の座標と、のびる向き（0 = x、1 = y、2 = z） */
export function edges(cells: readonly Cell[]): { at: [number, number, number]; axis: 0 | 1 | 2 }[] {
  const set = new Set(cells.map(keyOf));
  const out = new Map<string, { at: [number, number, number]; axis: 0 | 1 | 2 }>();
  for (const c of cells)
    for (const axis of [0, 1, 2] as const) {
      const [u, v] = [0, 1, 2].filter((a) => a !== axis) as [number, number];
      for (const du of [-1, 1])
        for (const dv of [-1, 1]) {
          const at: [number, number, number] = [...c];
          at[u]! += du / 2;
          at[v]! += dv / 2;
          const id = `${axis}:${at.join()}`;
          if (out.has(id)) continue;
          // この辺をかこむ 4 マスのうち、どこがうまっているか。平らなところには線を引かない
          const has = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => {
            const n: [number, number, number] = [...at];
            n[u]! += a! / 2;
            n[v]! += b! / 2;
            return set.has(n.join());
          });
          const filled = has.filter(Boolean).length;
          if (filled === 4 || (filled === 2 && has[0] !== has[3])) continue;
          out.set(id, { at, axis });
        }
    }
  return [...out.values()];
}
