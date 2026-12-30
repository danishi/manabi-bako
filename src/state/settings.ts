import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Challenge } from '../sim/learn';
import { deviceStorage } from './storage';

export interface SettingsState {
  bgmVolume: number;
  sfxVolume: number;
  speech: boolean;
  /** つづけて遊んだら休けいをすすめるまでの分（0 = すすめない） */
  breakMinutes: number;
  /** むずかしさ（auto: できぐあいに合わせる） */
  challenge: Challenge;
  set: (patch: Partial<Omit<SettingsState, 'set'>>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({ bgmVolume: 0.6, sfxVolume: 0.8, speech: true, breakMinutes: 15, challenge: 'auto', set: (patch) => set(patch) }),
    { name: 'manabi-bako:settings', version: 1, storage: createJSONStorage(() => deviceStorage) },
  ),
);
