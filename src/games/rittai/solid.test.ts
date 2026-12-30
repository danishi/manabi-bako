import { describe, expect, it } from 'vitest';
import { MODELS } from './models';
import { makeSolid, RITTAI_MAX_LEVEL } from './question';
import { connected, decoys, keyOf, orientations, partition, randomSolid, shapeKey, solidKey, turnY, type Cell } from './solid';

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
  it('models are in one piece, and are cut without loss', () => {
    for (const m of MODELS) {
      const cells = m.cells.map((c) => c.at);
      expect(connected(cells), m.name).toBe(true);
      for (let k = 0; k < 20; k++) {
        const parts = partition(cells, 2 + (k % 3));
        expect(parts.flat().map(keyOf).sort()).toEqual(cells.map(keyOf).sort());
        for (const p of parts) expect(connected(p)).toBe(true);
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

describe('makeSolid', () => {
  it('has exactly one piece that fits each hole', () => {
    for (let level = 1; level <= RITTAI_MAX_LEVEL; level++)
      for (let t = 0; t < 150; t++) {
        const q = makeSolid(level, t);
        expect(q.slots.length).toBe(q.trays.length);
        q.slots.forEach((s, i) => {
          const tray = q.trays[i]!;
          expect(tray.filter((p) => p.ok)).toHaveLength(1);
          const right = tray.find((p) => p.ok)!;
          if (q.mode === 'fit') expect(tray.filter((p) => shapeKey(p.cells) === shapeKey(s.cells))).toEqual([right]);
          if (q.mode === 'same') expect(tray.filter((p) => solidKey(p.cells) === solidKey(s.cells))).toEqual([right]);
          if (q.mode === 'turn') {
            expect(shapeKey(right.cells)).not.toBe(shapeKey(s.cells));
            expect([1, 2, 3].some((n) => shapeKey(turnY(right.cells, n)) === shapeKey(s.cells))).toBe(true);
          }
        });
        if (q.model) expect(q.base.length + q.slots.reduce((n, s) => n + s.cells.length, 0)).toBe(q.model.cells.length);
      }
  });
});
