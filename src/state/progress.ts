import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STICKERS } from '../data/stickers';
import { learned, type Stats } from '../sim/learn';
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
  /** 遊びごとの、最近の問題のしるし（同じ問題を続けて出さないため。`sim/fresh.ts`） */
  recent: Record<string, string[][]>;
}

/** おぼえておく問題の数 */
const RECENT = 60;

export interface ProgressState extends ProgressData {
  learn: (key: string, ok: boolean) => void;
  setLevel: (gameId: string, level: number) => void;
  asked: (gameId: string, keys: string[]) => void;
  finishRound: (gameId: string) => void;
  giveSticker: () => void;
  reset: () => void;
}

const initial = (): ProgressData => ({
  levels: {}, items: {}, stickers: 0, order: shuffle(STICKERS.map((_, i) => i)), played: {}, rounds: 0, recent: {},
});

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      ...initial(),
      learn: (key, ok) => set((s) => ({ items: { ...s.items, [key]: learned(s.items[key], ok) } })),
      setLevel: (id, level) => set((s) => ({ levels: { ...s.levels, [id]: level } })),
      asked: (id, keys) => set((s) => ({ recent: { ...s.recent, [id]: [...(s.recent[id] ?? []), keys].slice(-RECENT) } })),
      finishRound: (id) => set((s) => ({ rounds: s.rounds + 1, played: { ...s.played, [id]: s.rounds + 1 } })),
      giveSticker: () => set((s) => ({ stickers: s.stickers + 1 })),
      reset: () => set(initial()),
    }),
    { name: 'manabi-bako:progress',
      version: 2,
      storage: createJSONStorage(() => deviceStorage),
      // 版 2 で全部の遊びを難しくした。前のレベルは、新しいレベルの低いほうにおきかえる（シールなどはそのまま）
      migrate: (old) => {
        const s = old as ProgressData;
        return { ...s, recent: {}, levels: Object.fromEntries(Object.entries(s.levels ?? {}).map(([k, v]) => [k, Math.min(3, Math.ceil(v / 2))])) } as ProgressState;
      },
    },
  ),
);
