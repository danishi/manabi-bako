import { describe, expect, it } from 'vitest';
import { applyPitch, mark, markNo, moraeOf, num, pitchPlan, unmarked } from './accent';

describe('accent marks', () => {
  it('count morae the Japanese way', () => {
    expect(moraeOf('きょうりゅう')).toEqual(['きょ', 'う', 'りゅ', 'う']);
    expect(moraeOf('ロケット')).toHaveLength(4);
    expect(moraeOf('ニンジン')).toHaveLength(4);
  });
  it('put the drop after the accented mora', () => {
    expect(mark('いぬ', 2)).toBe('いぬ＼');
    expect(mark('たまご', 2)).toBe('たま＼ご');
    expect(mark('りんご', 0)).toBe('りんご');
    expect(() => mark('いぬ', 3)).toThrow();
  });
  it('flatten a final accent before の only', () => {
    expect(markNo('やま', 2)).toBe('やまの');
    expect(markNo('ねこ', 1)).toBe('ね＼この');
    expect(markNo('たまご', 2)).toBe('たま＼ごの');
    expect(num(3)).toBe('さん');
    expect(num(11)).toBe('じゅういち＼');
  });
});

describe('pitchPlan', () => {
  it('starts low, stays high to the accent, then falls', () => {
    expect(pitchPlan('りんごは')).toEqual([[1, 2, 2, 2]]);
    expect(pitchPlan('いぬ\\は ど＼れ？')).toEqual([[1, 3, 1], [3, 1]]);
    expect(pitchPlan('ゆきだ＼るま')).toEqual([[1, 2, 3, 1, 1]]);
  });
  it('leaves text it cannot mark to the model', () => {
    expect(pitchPlan('山は どれ')).toBeNull();
  });
  it('is stripped for the system voice', () => {
    expect(unmarked('ハ\\は ど\\れ?')).toBe('ハ は どれ?');
  });
});

describe('applyPitch', () => {
  const layer = { symbols: ['<bos>', 'i', 'n', 'u', '<sp>', 'w', 'a', '?', '<eos>'], pitch: [0, 1, 2, 2, 0, 2, 2, 0, 0] };
  it('replaces the guess and moves the phrase breaks', () => {
    expect(applyPitch(layer, [[1, 3, 1]])).toEqual({ symbols: ['<bos>', 'i', 'n', 'u', 'w', 'a', '?', '<eos>'], pitch: [0, 1, 3, 3, 1, 1, 0, 0] });
  });
  it('refuses a reading of another length', () => {
    expect(applyPitch(layer, [[1, 3]])).toBeNull();
    expect(applyPitch(layer, [[1, 2, 2, 2]])).toBeNull();
  });
});
