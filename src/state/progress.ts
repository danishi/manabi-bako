import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STICKERS } from '../data/stickers';
import { learned, nextLevel, type Stats } from '../sim/learn';
import { shuffle } from '../sim/rng';
import { deviceStorage } from './storage';

interface ProgressData {
  /** 遊びごとのむずかしさ（1〜） */
  levels: Record<string, number>;
  /** 文字・漢字ごとのおぼえぐあい */
  items: Stats;
  /** もらったシールの数 */
  stickers: number;
  /** シールが出る順番 */
  order: number[];
  /** 遊びごとの、さいごに遊んだ順番（「つぎのあそび」をえらぶのに使う） */
  played: Record<string, number>;
  rounds: number;
}

export interface ProgressState extends ProgressData {
  learn: (key: string, ok: boolean) => void;
  finishRound: (gameId: string, clean: number, total: number, maxLevel: number) => void;
  giveSticker: () => void;
  reset: () => void;
}

const initial = (): ProgressData => ({
  levels: {}, items: {}, stickers: 0, order: shuffle(STICKERS.map((_, i) => i)), played: {}, rounds: 0,
});

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      ...initial(),
      learn: (key, ok) => set((s) => ({ items: { ...s.items, [key]: learned(s.items[key], ok) } })),
      finishRound: (id, clean, total, max) =>
        set((s) => ({
          rounds: s.rounds + 1,
          played: { ...s.played, [id]: s.rounds + 1 },
          levels: { ...s.levels, [id]: nextLevel(s.levels[id] ?? 1, clean, total, max) },
        })),
      giveSticker: () => set((s) => ({ stickers: s.stickers + 1 })),
      reset: () => set(initial()),
    }),
    { name: 'manabi-bako:progress', version: 1, storage: createJSONStorage(() => deviceStorage) },
  ),
);
