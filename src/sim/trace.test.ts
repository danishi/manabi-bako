import { describe, expect, it } from 'vitest';
import { advance, follow, strokeDone, type Pt } from './trace';

const line: Pt[] = Array.from({ length: 30 }, (_, i) => ({ x: 10 + i * 3, y: 50 }));

describe('advance', () => {
  it('follows a wobbly finger to the end', () => {
    let at = 0;
    for (let x = 10; x <= 100; x += 4) at = advance(line, at, { x, y: 50 + Math.sin(x) * 10 });
    expect(strokeDone(line, at)).toBe(true);
  });
  it('does not move when the finger is off the line', () => {
    expect(advance(line, 5, { x: 25, y: 90 })).toBe(5);
  });
  it('does not jump to the far end', () => {
    expect(advance(line, 0, { x: 97, y: 50 })).toBe(0);
  });
  it('never goes back', () => {
    expect(advance(line, 12, { x: 10, y: 50 })).toBe(12);
  });
});

describe('follow', () => {
  const walk = (points: Pt[], stops: Pt[]) => stops.slice(1).reduce((at, p, i) => follow(points, at, stops[i]!, p), 0);
  it('keeps up when only a few finger positions arrive', () => {
    expect(strokeDone(line, walk(line, [{ x: 10, y: 50 }, { x: 55, y: 54 }, { x: 97, y: 48 }]))).toBe(true);
  });
  it('goes round a bend from sparse positions', () => {
    const arc: Pt[] = Array.from({ length: 40 }, (_, i) => ({ x: 55 + Math.cos((i / 39) * Math.PI * 1.6) * 30, y: 55 + Math.sin((i / 39) * Math.PI * 1.6) * 30 }));
    expect(strokeDone(arc, walk(arc, [0, 7, 14, 21, 28, 35, 39].map((i) => arc[i]!)))).toBe(true);
  });
  it('still does not jump across to a far part of the line', () => {
    const hairpin: Pt[] = [...Array.from({ length: 25 }, (_, i) => ({ x: 10 + i * 3, y: 20 })), ...Array.from({ length: 25 }, (_, i) => ({ x: 82 - i * 3, y: 80 }))];
    expect(walk(hairpin, [{ x: 10, y: 20 }, { x: 10, y: 80 }])).toBeLessThan(8);
  });
});
