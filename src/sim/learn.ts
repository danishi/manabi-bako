import type { Rng } from './rng';

/**
 * 出題のしかた（純ロジック）。
 * - 文字や漢字ごとに「おぼえぐあい」（0〜5）を持ち、低いものほどよく出す。おぼえたものも、ときどき出す。
 * - むずかしさは遊びごとのレベル。1 ラウンドがよくできたら 1 つ上げ、つまずいたら 1 つ下げる（画面には出さない）。
 */
export interface ItemStat {
  /** おぼえぐあい 0〜5 */
  s: number;
  /** 見た回数 */
  n: number;
}
export type Stats = Record<string, ItemStat>;

export function itemWeight(stat: ItemStat | undefined): number {
  if (!stat) return 3;
  return [5, 4, 3, 2, 1.2, 0.7][stat.s] ?? 1;
}

/** おぼえぐあいの低いものを出やすくしてえらぶ。`avoid`（直前に出たもの）は、ほかにあるかぎり出さない */
export function pickItem<T>(pool: readonly T[], keyOf: (t: T) => string, stats: Stats, avoid: readonly string[] = [], rng: Rng = Math.random): T {
  const fresh = pool.filter((t) => !avoid.includes(keyOf(t)));
  const list = fresh.length ? fresh : pool;
  const w = list.map((t) => itemWeight(stats[keyOf(t)]));
  let r = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    r -= w[i]!;
    if (r < 0) return list[i]!;
  }
  return list.at(-1)!;
}

/** `ok`: まちがえずに、ヒントなしで答えた */
export function learned(stat: ItemStat | undefined, ok: boolean): ItemStat {
  const s = stat?.s ?? 1;
  return { s: Math.max(0, Math.min(5, s + (ok ? 1 : -1))), n: (stat?.n ?? 0) + 1 };
}

export function nextLevel(level: number, clean: number, total: number, max: number): number {
  const rate = total ? clean / total : 0;
  if (rate >= 0.8) return Math.min(max, level + 1);
  if (rate <= 0.3) return Math.max(1, level - 1);
  return level;
}
