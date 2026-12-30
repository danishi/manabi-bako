import { describe, expect, it } from 'vitest';
import { MODELS } from './models';
import { makeSolid, RITTAI_MAX_LEVEL, type SolidQuestion } from './question';
import { connected, decoys, edges, keyOf, open, orientations, peel, randomSolid, shapeKey, solidKey, topView, turnY, type Cell } from './solid';
import { bounds, DIST, onFloor, readable, TILT, topsSeen, trayBoxes } from './view';

const L: Cell[] = [[0, 0, 0], [1, 0, 0], [0, 0, 1]];
const I: Cell[] = [[0, 0, 0], [1, 0, 0], [2, 0, 0]];

describe('solids', () => {
  it('four quarter turns come back, and know the same shape in any direction', () => {
    expect(shapeKey(turnY(L, 4))).toBe(shapeKey(L));
    expect(shapeKey(turnY(L))).not.toBe(shapeKey(L));
    expect(new Set(orientations(I).map(shapeKey)).size).toBe(3);
    for (const o of orientations(L)) expect(solidKey(o)).toBe(solidKey(L));
    expect(solidKey(L)).not.toBe(solidKey(I));
  });
  it('models are in one piece, and come apart from the top without loss', () => {
    for (const m of MODELS) {
      const cells = m.cells.map((c) => c.at);
      expect(connected(cells), m.name).toBe(true);
      for (let k = 0; k < 20; k++) {
        const left = new Set(cells.map(keyOf));
        for (const p of peel(cells, [2 + (k % 3)], 3, () => true)) {
          expect(connected(p)).toBe(true);
          for (const c of p) expect(left.delete(keyOf(c))).toBe(true);
          expect(open(p, cells.filter((c) => left.has(keyOf(c))))).toBe(true);
        }
      }
    }
  });
  it('decoys never match the answer, however they are turned', () => {
    for (let k = 0; k < 100; k++) {
      const s = randomSolid(2 + (k % 4));
      const d = decoys(s, 3);
      expect(d).toHaveLength(3);
      for (const x of d) expect(solidKey(x)).not.toBe(solidKey(s));
      expect(new Set(d.map((x) => solidKey(x))).size).toBe(3);
    }
  });
});

describe('edges', () => {
  it('draw the outline only, not the seams on a flat side', () => {
    expect(edges([[0, 0, 0]])).toHaveLength(12);
    // 2 マスならべると、長い辺 4 本 × 2 と、はしの四角 2 つ
    expect(edges([[0, 0, 0], [1, 0, 0]])).toHaveLength(16);
  });
});

describe('makeSolid', () => {
  const every = (n: number, f: (q: SolidQuestion, level: number) => void) => {
    for (let level = 1; level <= RITTAI_MAX_LEVEL; level++) for (let t = 0; t < n; t++) f(makeSolid(level, t), level);
  };
  it('has exactly one right answer', () => {
    every(120, (q) => {
      if (q.mode === 'count') return expect(q.numbers.filter((n) => n === q.shown.length)).toHaveLength(1);
      if (q.mode === 'view') {
        expect(q.views.filter((v) => v.ok)).toHaveLength(1);
        for (const v of q.views) expect(shapeKey(v.cells) === shapeKey(topView(q.shown))).toBe(v.ok);
        // まわしても、うらがえしても、ほかの選択肢とは重ならない
        return expect(new Set(q.views.map((v) => solidKey(v.cells))).size).toBe(q.views.length);
      }
      if (q.mode === 'same') {
        const tray = q.trays[0]!;
        return tray.forEach((p) => expect(solidKey(p.cells) === solidKey(q.shown)).toBe(p.ok));
      }
      expect(q.slots.length).toBe(q.trays.length);
      expect(q.slots.length).toBeGreaterThanOrEqual(2);
      expect(q.base.length + q.slots.flat().length).toBe(q.model!.cells.length);
      q.slots.forEach((s, i) => {
        const tray = q.trays[i]!;
        const right = tray.find((p) => p.ok)!;
        expect(tray.filter((p) => p.ok)).toHaveLength(1);
        if (q.mode === 'fit') return expect(tray.filter((p) => solidKey(p.cells) === solidKey(s))).toEqual([right]);
        expect(shapeKey(right.cells)).not.toBe(shapeKey(s));
        expect([1, 2, 3].some((n) => shapeKey(turnY(right.cells, n)) === shapeKey(s))).toBe(true);
      });
    });
  });
  it('builds from below: nothing floats, nothing is in the way, and the hole can be seen', () => {
    every(80, (q) => {
      const now = [...q.base];
      for (const s of q.slots) {
        expect(connected(now), q.model!.name).toBe(true);
        expect(open(s, now), q.model!.name).toBe(true);
        expect(readable(s, new Set(now.map(keyOf))), q.model!.name).toBe(true);
        now.push(...s);
      }
    });
  });
  it('shows the top of every column, so that a pile can be counted', () => {
    every(80, (q) => {
      if (q.mode === 'count' || q.mode === 'view') expect(topsSeen(q.shown)).toBe(true);
    });
  });
  it('can use every model, at every level', () => {
    for (let level = 1; level <= RITTAI_MAX_LEVEL; level++) {
      const names = new Set<string>();
      for (let t = 0; t < 900 && names.size < MODELS.length; t++) names.add(makeSolid(level, level === 1 || level === 5 ? 0 : 2).model?.name ?? '');
      expect(MODELS.filter((m) => !names.has(m.name)).map((m) => m.name), `level ${level}`).toEqual([]);
    }
  });
  it('puts each decoration on a block that exists', () => {
    for (const m of MODELS) for (const d of m.deco) expect(m.cells.some((c) => keyOf(c.at) === keyOf(d.on)), `${m.name} ${d.on}`).toBe(true);
  });
});

describe('the layout', () => {
  it('puts a point on the floor where it was asked to be on the screen', () => {
    for (const [sx, sy] of [[0, 0], [2, 4.5], [-6, -4]] as const) {
      const { at, k } = onFloor(sx, sy);
      const depth = DIST - at[2] * Math.cos(TILT);
      expect((at[0] * DIST) / depth).toBeCloseTo(sx, 3);
      expect((-at[2] * Math.sin(TILT) * DIST) / depth).toBeCloseTo(sy, 3);
      expect(k).toBeCloseTo(depth / DIST, 3);
    }
  });
  it('keeps choices apart and inside their area', () => {
    const area = { x: 0, y: -3, w: 5.4, h: 3.6 };
    const b = bounds([[0, 0, 0], [1, 0, 0], [2, 0, 0]]);
    for (const n of [1, 2, 3, 4]) {
      const boxes = trayBoxes(area, n, b);
      expect(boxes).toHaveLength(n);
      boxes.forEach((p, i) => {
        expect(Math.abs(p.x - area.x) + p.w / 2).toBeLessThanOrEqual(area.w / 2 + 1e-6);
        expect(Math.abs(p.y - area.y) + p.h / 2).toBeLessThanOrEqual(area.h / 2 + 1e-6);
        boxes.slice(i + 1).forEach((o) => expect(Math.abs(p.x - o.x) >= p.w - 1e-6 || Math.abs(p.y - o.y) >= p.h - 1e-6).toBe(true));
      });
    }
  });
});
