import { create } from 'zustand';

export type Screen = 'boot' | 'home' | 'game' | 'stickers';

interface UiState {
  screen: Screen;
  gameId: string | null;
  /** 「もういちど」のたびに増える（同じ遊びを作りなおす） */
  playSeq: number;
  settingsOpen: boolean;
  /** 休けいからの経過を計りはじめた時刻 */
  since: number;
  go: (screen: Exclude<Screen, 'game'>) => void;
  play: (gameId: string) => void;
  openSettings: (open: boolean) => void;
  rested: () => void;
}

export const useUi = create<UiState>()((set) => ({
  screen: 'boot',
  gameId: null,
  playSeq: 0,
  settingsOpen: false,
  since: Date.now(),
  go: (screen) => set({ screen, gameId: null }),
  play: (gameId) => set((s) => ({ screen: 'game', gameId, playSeq: s.playSeq + 1 })),
  openSettings: (settingsOpen) => set({ settingsOpen }),
  rested: () => set({ since: Date.now() }),
}));

/** 5 分以上はなれていたら、休けいしたものとして数えなおす */
const AWAY_MS = 5 * 60_000;
let hiddenAt = 0;
globalThis.document?.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) useUi.getState().rested();
});
