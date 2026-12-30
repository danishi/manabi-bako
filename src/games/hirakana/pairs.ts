import { kanaPool, lookalikes } from '../../data/kana';
import { pick, shuffle, type Rng } from '../../sim/rng';

/** 組の数と、かなの範囲（`kanaPool` のレベル）、形の似た文字を入れるか */
const STAGES = [
  { pairs: 3, pool: 1, alike: false },
  { pairs: 4, pool: 2, alike: false },
  { pairs: 4, pool: 2, alike: true },
  { pairs: 5, pool: 4, alike: true },
  { pairs: 6, pool: 4, alike: true },
];
export const PAIRS_MAX_LEVEL = STAGES.length;

export function makePairs(level: number, rng: Rng = Math.random): { hira: string[]; kata: string[] } {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  // へ・べ・ぺ は カタカナと同じ形なので出さない
  const pool = kanaPool('hira', st.pool).filter((c) => !'へべぺ'.includes(c));
  const first = pick(pool, rng);
  const near = st.alike ? shuffle(lookalikes('hira', first, pool), rng).slice(0, 2) : [];
  const set = shuffle([first, ...near, ...shuffle(pool.filter((c) => c !== first && !near.includes(c)), rng)].slice(0, st.pairs), rng);
  return { hira: set, kata: shuffle(set, rng) };
}
