import { describe, expect, it } from 'vitest';
import { cut, outline } from './cut';

describe('cut', () => {
  it('makes neighbours interlock and keeps the outer edge straight', () => {
    for (const [cols, rows] of [[2, 1], [2, 2], [3, 2], [3, 3]] as const) {
      const cells = cut(cols, rows);
      const at = (c: number, r: number) => cells.find((x) => x.col === c && x.row === r);
      expect(cells).toHaveLength(cols * rows);
      for (const c of cells) {
        const right = at(c.col + 1, c.row);
        const below = at(c.col, c.row + 1);
        expect(right ? c.tabs[1] + right.tabs[3] : c.tabs[1]).toBe(0);
        expect(below ? c.tabs[2] + below.tabs[0] : c.tabs[2]).toBe(0);
        if (right) expect(c.tabs[1]).not.toBe(0);
      }
      expect(outline(40, 40, cells[0]!.tabs)).toMatch(/^M.*z$/);
    }
  });
});
