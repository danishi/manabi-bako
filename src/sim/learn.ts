import type { Rng } from './rng';

/**
 * 出題のしかた（純ロジック）。
 * - 文字や漢字ごとに「おぼえぐあい」（0〜5）を持ち、低いものほどよく出す。おぼえたものも、ときどき出す。
 * - むずかしさは遊びごとのレベル。1 問ごとに上げ下げする（画面には出さない）。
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

/** 続けてできた数（`streak`）と、いまのレベル */
export interface Climb {
  level: number;
  streak: number;
}

/**
 * 1 問ごとにむずかしさを合わせる。まちがえずに 2 問続けてできたら 1 つ上がり、2 回以上まちがえたら 1 つ下がる。
 * ラウンドのおわりを待たないので、かんたんすぎる問題が続かない。
 */
export function climb(now: Climb, clean: boolean, misses: number, min: number, max: number): Climb {
  if (misses >= 2) return { level: Math.max(min, now.level - 1), streak: 0 };
  if (!clean) return { ...now, streak: 0 };
  if (now.streak + 1 < 2) return { ...now, streak: now.streak + 1 };
  return { level: Math.min(max, now.level + 1), streak: 0 };
}

export type Challenge = 'easy' | 'auto' | 'hard';

/** 設定の「むずかしさ」→ 使うレベルの範囲 */
export function levelRange(max: number, challenge: Challenge): [min: number, max: number] {
  const half = Math.ceil(max / 2);
  return challenge === 'easy' ? [1, half] : challenge === 'hard' ? [half, max] : [1, max];
}
