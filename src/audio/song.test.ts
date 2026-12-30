import { describe, expect, it } from 'vitest';
import { LAYERS, SONGS, activeLayers, chordAt, degreeToMidi, nextGrid, parseLead, rewardDegrees, rewardRhythm, tapDegree } from './song';

describe('songs', () => {
  it('have a four-bar melody in eighth notes (or none)', () => {
    for (const [id, s] of Object.entries(SONGS)) {
      const n = parseLead(s.lead);
      expect([0, 32], id).toContain(n.length);
      expect(n.every((d) => d === null || Number.isInteger(d)), id).toBe(true);
    }
  });
});

describe('degreeToMidi', () => {
  it('follows the major scale across octaves', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, -1].map((d) => degreeToMidi(60, d))).toEqual([60, 62, 64, 65, 67, 69, 71, 72, 59]);
  });
});

describe('nextGrid', () => {
  it('lands on the grid, never before now and never more than one cell away', () => {
    for (let i = 0; i < 200; i++) {
      const now = 3 + i * 0.0371;
      const t = nextGrid(now, 3, 0.13, 2);
      expect(t).toBeGreaterThanOrEqual(now - 1e-6);
      expect(t - now).toBeLessThanOrEqual(0.26 + 1e-6);
      expect(Math.abs((t - 3) / 0.26 - Math.round((t - 3) / 0.26))).toBeLessThan(1e-6);
    }
  });
  it('does not go before the song starts', () => {
    expect(nextGrid(1, 3, 0.1, 4)).toBe(3);
  });
});

describe('layers', () => {
  it('add one instrument per correct answer up to the full band', () => {
    expect(activeLayers(0).size).toBe(2);
    expect(activeLayers(1).size).toBe(3);
    expect(activeLayers(99).size).toBe(LAYERS.length);
  });
});

describe('rewards', () => {
  it('start on the beat, go forward, and grow with the combo', () => {
    for (let combo = 1; combo < 12; combo++) {
      for (let p = 0; p < 3; p++) {
        const r = rewardRhythm(combo, p);
        expect(r[0]).toBe(0);
        expect([...r].sort((a, b) => a - b)).toEqual(r);
      }
    }
    expect(rewardRhythm(9, 0).length).toBeGreaterThan(rewardRhythm(1, 0).length);
  });
  it('end on the chord root', () => {
    for (const hits of [3, 4, 5, 7]) {
      const d = rewardDegrees(3, hits);
      expect(d).toHaveLength(hits);
      expect((d.at(-1)! - 3) % 7).toBe(0);
    }
  });
  it('tap notes stay in the chord', () => {
    for (let i = 0; i < 24; i++) expect([0, 2, 4]).toContain((tapDegree(i, 5) - 5) % 7);
  });
  it('chordAt changes every bar', () => {
    const s = SONGS.home;
    expect([0, 1, 2, 3, 4].map((b) => chordAt(s, 10 + b * 1.6, 10, 0.1))).toEqual([0, 5, 3, 4, 0]);
  });
});
