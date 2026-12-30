import type { Tag } from '../../sim/fresh';
import { numberChoices } from '../../sim/math';
import { int, pick, shuffle, type Rng } from '../../sim/rng';
import { MODELS, type Model } from './models';
import { decoys, keyOf, normal, orientations, peel, randomPile, randomSolid, shapeKey, solidKey, topView, turnY, type Cell } from './solid';
import { readable, topsSeen } from './view';

/**
 * 出題の形。組み立てるもの（fit・turn）と、考えるもの（same・count・view）を、かわるがわる出す。
 * - fit:   光っているところに、ぴったりはまるつみきをえらぶ（組み立てると、家や車ができる）
 * - turn:  つみきをまわして、向きを合わせてはめる
 * - same:  向きのちがう、同じ形のつみきをえらぶ
 * - count: 積んだつみきの数をあてる（むずかしくなると、かくれたつみきがある）
 * - view:  上から見た形をえらぶ
 */
export type SolidMode = 'fit' | 'turn' | 'same' | 'count' | 'view';

interface Stage {
  /** 何問めにどの形を出すか（いくつか書いてあれば、その中から） */
  modes: SolidMode[][];
  /** はめるつみきのマスの数・穴の数・選択肢の数 */
  size: number;
  holes: number;
  choices: number;
  /** same: マスの数と、横にまわすだけか（false なら、たおれた向きも） */
  same: number;
  upright: boolean;
  /** count・view: 土台のマス・高さ・ぜんぶの数 */
  floor: [number, number];
  tall: number;
  total: [number, number];
}

const STAGES: Stage[] = [
  { modes: [['fit'], ['count'], ['fit'], ['same']], size: 2, holes: 2, choices: 3, same: 3, upright: true, floor: [3, 4], tall: 2, total: [4, 6] },
  { modes: [['fit'], ['count', 'view'], ['turn'], ['same']], size: 3, holes: 2, choices: 3, same: 4, upright: true, floor: [3, 5], tall: 3, total: [5, 8] },
  { modes: [['turn'], ['view', 'count'], ['fit'], ['same']], size: 3, holes: 3, choices: 3, same: 4, upright: false, floor: [4, 5], tall: 3, total: [6, 9] },
  { modes: [['turn'], ['count', 'view'], ['fit'], ['same', 'view']], size: 4, holes: 3, choices: 4, same: 5, upright: false, floor: [4, 6], tall: 3, total: [8, 11] },
  { modes: [['fit'], ['count', 'view'], ['turn'], ['same', 'count']], size: 4, holes: 4, choices: 4, same: 5, upright: false, floor: [5, 7], tall: 4, total: [9, 13] },
];
export const RITTAI_MAX_LEVEL = STAGES.length;
export const RITTAI_TURNS = 4;

export interface SolidQuestion {
  mode: SolidMode;
  /** fit・turn で組み立てるもの */
  model: Model | null;
  /** はじめから置いてあるマス */
  base: Cell[];
  /** はめるところ（置く順） */
  slots: Cell[][];
  /** `slots` のそれぞれで、えらぶつみき。`turn` では 1 つだけ（まわした向きで置いてある）。same では 1 組だけ */
  trays: { cells: Cell[]; ok: boolean }[][];
  /** same・count・view で見せる形 */
  shown: Cell[];
  /** count の選択肢 */
  numbers: number[];
  /** view の選択肢（上から見た形） */
  views: { cells: Cell[]; ok: boolean }[];
}

export function makeSolid(level: number, turn: number, rng: Rng = Math.random): SolidQuestion {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  const mode = pick(st.modes[turn % st.modes.length]!, rng);
  return mode === 'same' ? same(st, rng) : mode === 'count' || mode === 'view' ? pile(st, mode, rng) : build(st, mode, rng);
}

const EMPTY = { model: null, base: [], slots: [], trays: [], shown: [], numbers: [], views: [] };

function same(st: Stage, rng: Rng): SolidQuestion {
  const cells = randomSolid(st.same, rng);
  const key = shapeKey(cells);
  const looks = (st.upright ? [1, 2, 3].map((t) => normal(turnY(cells, t))) : orientations(cells)).filter((o) => shapeKey(o) !== key);
  if (!looks.length) return same(st, rng);
  const wrong = decoys(cells, st.choices - 1, rng).map((d) => ({ cells: pick(orientations(d), rng), ok: false }));
  return { ...EMPTY, mode: 'same', shown: cells, trays: [shuffle([{ cells: pick(looks, rng), ok: true }, ...wrong], rng)] };
}

function pile(st: Stage, mode: 'count' | 'view', rng: Rng): SolidQuestion {
  for (;;) {
    const floor = int(...st.floor, rng);
    const shown = randomPile(floor, st.tall, Math.max(floor + 1, int(...st.total, rng)), rng);
    if (!topsSeen(shown)) continue;
    if (mode === 'count') return { ...EMPTY, mode, shown, numbers: numberChoices(shown.length, st.choices, 14, rng) };
    const answer = topView(shown);
    const used = new Set([solidKey(answer)]);
    const views = [{ cells: answer, ok: true }];
    // まぎらわしい形は、答えと同じくらいの大きさにする
    for (let i = 0; views.length < st.choices && i < 300; i++) {
      const v = topView(randomPile(Math.max(2, floor + (i < 60 ? 0 : [-1, 1][i % 2]!)), 1, 0, rng));
      if (used.has(solidKey(v))) continue;
      used.add(solidKey(v));
      views.push({ cells: v, ok: false });
    }
    if (views.length === st.choices) return { ...EMPTY, mode, shown, views: shuffle(views, rng) };
  }
}

function build(st: Stage, mode: 'fit' | 'turn', rng: Rng): SolidQuestion {
  const model = pick(MODELS, rng);
  const cells = model.cells.map((c) => c.at);
  // まわす問題では、まわすと見た目がかわる形だけをつかう
  const good = (p: Cell[], rest: ReadonlySet<string>) => (mode === 'fit' || shapeKey(turnY(p)) !== shapeKey(p)) && readable(p, rest);
  const sizes = st.size > 2 ? [st.size, st.size, st.size - 1] : [st.size];
  let best: Cell[][] = [];
  // 切りかたはいくつかためして、穴の数がそろったものを使う
  for (let i = 0; i < 5 && best.length < st.holes; i++) {
    const cut = peel(cells, sizes, st.holes, good, rng);
    if (cut.length > best.length) best = cut;
  }
  if (best.length < Math.min(2, st.holes)) return build(st, mode, rng);
  const slots = best.reverse();
  const holes = new Set(slots.flat().map(keyOf));
  const trays = slots.map((s) => {
    if (mode === 'turn') {
      const wrong = [1, 2, 3].filter((t) => shapeKey(turnY(s, t)) !== shapeKey(s));
      return [{ cells: normal(turnY(s, pick(wrong, rng))), ok: true }];
    }
    return shuffle([{ cells: normal(s), ok: true }, ...decoys(s, st.choices - 1, rng).map((d) => ({ cells: d, ok: false }))], rng);
  });
  return { ...EMPTY, mode, model, base: cells.filter((c) => !holes.has(keyOf(c))), slots, trays };
}

export const solidTags = (q: SolidQuestion): Tag[] =>
  q.model ? [{ key: `m:${q.model.name}`, gap: 12 }] : [{ key: `${q.mode}:${shapeKey(q.shown)}`, gap: 24 }, ...(q.mode === 'count' ? [{ key: `c:${q.shown.length}`, gap: 3 }] : [])];
