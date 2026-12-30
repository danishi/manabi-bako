/**
 * 曲のデータと、「音ハメ」の計算（純ロジック。Web Audio にさわらないので Vitest で確かめられる）。
 * 音を鳴らすのは `engine.ts`。
 *
 * しくみ: 曲はつねに 16 分音符のマス目（ステップ）で進む。せいかいの音・絵の演出は、
 * タップした瞬間ではなく「つぎのマス目」に置くので、どんなタイミングで押しても曲にぴったりはまる。
 */
export interface SongDef {
  bpm: number;
  /** 主音（MIDI） */
  root: number;
  /** 小節ごとの和音の根音（長音階の度数。0 = ド） */
  chords: [number, number, number, number];
  /** 4 小節のメロディ（8 分音符 32 こ。長音階の度数、`-` は休み） */
  lead: string;
  /** ベースのきざみ（16 分のステップ。値は根音からの度数） */
  bass: [step: number, degree: number][];
  kick: number[];
  /** うらの 16 分をおくらせる割合 */
  swing: number;
}

export type SongId = 'home' | 'moji' | 'kazu' | 'kanji' | 'puzzle' | 'jam';

export const SONGS: Record<SongId, SongDef> = {
  home: {
    bpm: 100, root: 60, chords: [0, 5, 3, 4], swing: 0.12,
    lead: '4 - 2 - 4 5 4 - | 7 - 5 - 4 - 2 - | 3 - 5 - 7 5 3 - | 4 - 1 - 2 - - -',
    bass: [[0, 0], [6, 4], [8, 0], [14, 4]], kick: [0, 8],
  },
  moji: {
    bpm: 112, root: 62, chords: [0, 4, 5, 3], swing: 0.08,
    lead: '4 4 2 0 4 - 7 - | 6 - 4 1 4 - - - | 5 5 4 2 5 - 7 - | 7 5 3 5 4 - - -',
    bass: [[0, 0], [4, 7], [8, 0], [12, 7]], kick: [0, 8],
  },
  kazu: {
    bpm: 116, root: 65, chords: [0, 3, 0, 4], swing: 0,
    lead: '0 2 4 2 0 2 4 - | 3 5 7 5 3 - 5 - | 4 2 0 2 4 - 7 - | 6 4 1 4 6 - 4 -',
    bass: [[0, 0], [6, 0], [8, 4], [12, 0]], kick: [0, 6, 8],
  },
  kanji: {
    bpm: 104, root: 67, chords: [5, 3, 0, 4], swing: 0.1,
    lead: '5 - 7 - 9 - 7 - | 7 - 5 3 5 - - - | 4 - 7 - 9 7 4 - | 6 - 4 - 8 - - -',
    bass: [[0, 0], [8, 4], [12, 7]], kick: [0, 8, 10],
  },
  puzzle: {
    bpm: 108, root: 64, chords: [0, 1, 4, 0], swing: 0.14,
    lead: '2 - 4 2 0 - 4 - | 3 - 5 3 1 - 5 - | 4 - 6 4 1 - 6 - | 7 - 4 2 0 - - -',
    bass: [[0, 0], [4, 4], [8, 7], [12, 4]], kick: [0, 8],
  },
  // シールちょう: 伴奏だけ。メロディは子どもがシールを押して作る
  jam: {
    bpm: 104, root: 60, chords: [0, 5, 3, 4], swing: 0.1,
    lead: '',
    bass: [[0, 0], [6, 0], [8, 4], [14, 0]], kick: [0, 8],
  },
};

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/** 長音階の度数 → MIDI */
export function degreeToMidi(root: number, degree: number): number {
  const oct = Math.floor(degree / 7);
  return root + oct * 12 + MAJOR[degree - oct * 7]!;
}

export const midiToHz = (n: number) => 440 * 2 ** ((n - 69) / 12);

export function parseLead(lead: string): (number | null)[] {
  return lead.split(/[\s|]+/).filter(Boolean).map((t) => (t === '-' ? null : Number(t)));
}

/** 楽器の層。せいかいするたびに 1 つ増えて、曲がにぎやかになる（まちがえても減らない） */
export const LAYERS = ['beat', 'bass', 'hat', 'chord', 'clap', 'arp', 'lead'] as const;
export type Layer = (typeof LAYERS)[number];

/** はじめから鳴らす層の数 */
const BASE_LAYERS = 2;

export function activeLayers(energy: number): Set<Layer> {
  return new Set(LAYERS.slice(0, Math.min(LAYERS.length, BASE_LAYERS + Math.max(0, energy))));
}

/** now 以降で、いちばん近いマス目の時刻（grid = 何ステップごとか） */
export function nextGrid(now: number, start: number, stepDur: number, grid: number): number {
  const g = stepDur * grid;
  const n = Math.ceil((now - start) / g - 1e-6);
  return start + Math.max(0, n) * g;
}

/** ある時刻の小節番号（0〜3）→ 和音の根音 */
export function chordAt(song: SongDef, time: number, start: number, stepDur: number): number {
  const bar = Math.floor(Math.max(0, time - start) / (stepDur * 16) + 1e-6);
  return song.chords[bar % 4]!;
}

/** せいかいのリズム（16 分のステップ）。つづけてせいかいすると長く、はでになる */
const RHYTHMS: number[][][] = [
  [[0, 2, 4], [0, 1, 4], [0, 3, 4]],
  [[0, 2, 4, 6], [0, 3, 6, 8], [0, 2, 3, 4]],
  [[0, 2, 4, 6, 8], [0, 3, 6, 8, 10], [0, 2, 3, 4, 8]],
  [[0, 2, 4, 5, 6, 8, 12], [0, 3, 6, 8, 10, 12, 14], [0, 1, 2, 4, 6, 8, 12]],
];

export function rewardRhythm(combo: number, pick: number): number[] {
  const tier = RHYTHMS[Math.min(RHYTHMS.length - 1, Math.floor(Math.max(0, combo - 1) / 1.5))]!;
  return tier[pick % tier.length]!;
}

/** せいかいのフレーズ: 和音の音をのぼっていき、さいごは根音の 1 オクターブ上で落ちつく */
export function rewardDegrees(chord: number, hits: number): number[] {
  const up = [0, 2, 4, 7, 9, 11];
  return Array.from({ length: hits }, (_, i) => chord + (i === hits - 1 ? (hits > 4 ? 14 : 7) : up[i % up.length]!));
}

/** 画面をさわるたびに進むメロディ。いつも今の和音の音なので、でたらめに押しても合う */
const TAP_WALK = [0, 2, 4, 7, 4, 2, 4, 7, 9, 7, 4, 2];
export function tapDegree(count: number, chord: number): number {
  return chord + TAP_WALK[count % TAP_WALK.length]!;
}
