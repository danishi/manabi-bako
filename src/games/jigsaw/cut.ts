/** ジグソーの切りかた（純ロジック）。となりあうピースの でっぱりと へこみが必ずかみあう */
export interface Cell {
  id: string;
  col: number;
  row: number;
  /** 上・右・下・左。1 = でっぱり、-1 = へこみ、0 = まっすぐ（絵のふち） */
  tabs: [number, number, number, number];
}

export function cut(cols: number, rows: number, rng: () => number = Math.random): Cell[] {
  const sign = () => (rng() < 0.5 ? 1 : -1);
  const v = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, sign));
  const h = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, sign));
  const out: Cell[] = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++)
      out.push({
        id: `${col}-${row}`, col, row,
        tabs: [
          row ? -h[row - 1]![col]! : 0,
          col < cols - 1 ? v[row]![col]! : 0,
          row < rows - 1 ? h[row]![col]! : 0,
          col ? -v[row]![col - 1]! : 0,
        ],
      });
  return out;
}

/** ピースの輪郭（中心が原点） */
export function outline(w: number, h: number, tabs: Cell['tabs']): string {
  const r = Math.min(w, h) * 0.13;
  const [t, ri, b, l] = tabs;
  const side = (len: number, tab: number, rot: (x: number, y: number) => string) => {
    if (!tab) return `L${rot(len / 2, 0)}`;
    const s = -tab;
    // まるいつまみ
    return `L${rot(-r * 0.7, 0)}C${rot(-r * 1.9, s * r * 2.1)} ${rot(r * 1.9, s * r * 2.1)} ${rot(r * 0.7, 0)}L${rot(len / 2, 0)}`;
  };
  const f = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  return (
    `M${f(-w / 2, -h / 2)}` +
    side(w, t, (x, y) => f(x, -h / 2 + y)) +
    side(h, ri, (x, y) => f(w / 2 - y, x)) +
    side(w, b, (x, y) => f(-x, h / 2 - y)) +
    side(h, l, (x, y) => f(-w / 2 + y, -x)) +
    'z'
  );
}

/** 分けかたと、下絵のこさ。むずかしくなると、下絵がうすくなって消える */
export const STAGES: { grid: [number, number]; ghost: number }[] = [
  { grid: [2, 2], ghost: 0.24 },
  { grid: [3, 2], ghost: 0.18 },
  { grid: [3, 3], ghost: 0.12 },
  { grid: [4, 3], ghost: 0.08 },
  { grid: [4, 4], ghost: 0 },
];
export const JIGSAW_MAX_LEVEL = STAGES.length;
