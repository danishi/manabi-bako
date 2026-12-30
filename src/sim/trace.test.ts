import { describe, expect, it } from 'vitest';
import { advance, strokeDone, type Pt } from './trace';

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
