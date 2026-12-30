import type { Tag } from '../../sim/fresh';
import { pick, shuffle, type Rng } from '../../sim/rng';
import { MODELS, type Model } from './models';
import { decoys, keyOf, normal, orientations, partition, randomSolid, shapeKey, solidKey, turnY, type Cell } from './solid';

/**
 * 出題の形。
 * - fit:  光っているところに、ぴったりはまるつみきをえらぶ（組み立てると、家や車ができる）
 * - same: 向きのちがう、同じ形のつみきをえらぶ
 * - turn: つみきをまわして、向きを合わせてはめる
 */
export type SolidMode = 'fit' | 'same' | 'turn';

const STAGES: { modes: SolidMode[]; size: number; holes: number; choices: number; same: number }[] = [
  { modes: ['fit', 'same'], size: 2, holes: 2, choices: 3, same: 3 },
  { modes: ['fit', 'same', 'turn'], size: 3, holes: 3, choices: 3, same: 4 },
  { modes: ['turn', 'fit', 'same'], size: 3, holes: 3, choices: 4, same: 4 },
  { modes: ['turn', 'same', 'fit'], size: 4, holes: 4, choices: 4, same: 5 },
];
export const RITTAI_MAX_LEVEL = STAGES.length;

export interface Slot {
  cells: Cell[];
  /** つみきの色（マスごと） */
  colors: string[];
}

export interface SolidQuestion {
  mode: SolidMode;
  model: Model | null;
  /** はじめから置いてあるマス */
  base: { at: Cell; color: string }[];
  /** はめるところ（下から順） */
  slots: Slot[];
  /** `slots` のそれぞれで、えらぶつみき。`turn` では 1 つだけ（まわした向きで置いてある） */
  trays: { cells: Cell[]; ok: boolean }[][];
}

/** 前か上から見えるマスの割合（かくれたところばかりの穴は、えらばない） */
function visible(piece: readonly Cell[], all: ReadonlySet<string>): number {
  const open = piece.filter(([x, y, z]) => !all.has(`${x},${y},${z + 1}`) || !all.has(`${x},${y + 1},${z}`));
  return open.length / piece.length;
}

export function makeSolid(level: number, turn: number, rng: Rng = Math.random): SolidQuestion {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  const mode = st.modes[turn % st.modes.length]!;

  if (mode === 'same') {
    const cells = randomSolid(st.same, rng);
    const looks = orientations(cells);
    const key = shapeKey(cells);
    const other = pick(looks.filter((o) => shapeKey(o) !== key), rng) ?? looks[1]!;
    const wrong = decoys(cells, st.choices, rng).slice(0, st.choices - 1).map((d) => ({ cells: pick(orientations(d), rng), ok: false }));
    return { mode, model: null, base: [], slots: [{ cells, colors: cells.map(() => '#ff8f1f') }], trays: [shuffle([{ cells: other, ok: true }, ...wrong], rng)] };
  }

  const model = pick(MODELS, rng);
  const color = new Map(model.cells.map((c) => [keyOf(c.at), c.color]));
  const all = new Set(color.keys());
  const pieces = partition(model.cells.map((c) => c.at), st.size, rng);
  const good = shuffle(pieces.filter((p) => p.length >= 2 && p.length <= 4 && visible(p, all) >= 0.5), rng);
  // まわす問題では、まわすと見た目がかわる形だけをつかう
  const fits = mode === 'turn' ? good.filter((p) => shapeKey(turnY(p)) !== shapeKey(p)) : good;
  const chosen = fits.slice(0, st.holes);
  if (!chosen.length) return makeSolid(level, turn, rng);
  chosen.sort((a, b) => Math.min(...a.map((c) => c[1])) - Math.min(...b.map((c) => c[1])));
  const holes = new Set(chosen.flat().map(keyOf));
  const slots = chosen.map((cells) => ({ cells, colors: cells.map((c) => color.get(keyOf(c))!) }));
  const trays = chosen.map((cells) => {
    if (mode === 'turn') {
      const wrongTurns = [1, 2, 3].filter((t) => shapeKey(turnY(cells, t)) !== shapeKey(cells));
      return [{ cells: normal(turnY(cells, pick(wrongTurns, rng))), ok: true }];
    }
    return shuffle([{ cells: normal(cells), ok: true }, ...decoys(cells, st.choices - 1, rng).map((d) => ({ cells: d, ok: false }))], rng);
  });
  return { mode, model, base: model.cells.filter((c) => !holes.has(keyOf(c.at))), slots, trays };
}

export const solidTags = (q: SolidQuestion): Tag[] => (q.model ? [{ key: `m:${q.model.name}`, gap: 6 }] : [{ key: `s:${solidKey(q.slots[0]!.cells)}`, gap: 6 }]);

