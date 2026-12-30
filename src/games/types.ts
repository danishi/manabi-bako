import type { ComponentType, ReactNode } from 'react';
import type { SongId } from '../audio/song';

export type Category = 'moji' | 'kazu' | 'kanji' | 'puzzle';

export interface TurnApi {
  /** 問題を読み上げる（きこえなかったときは、右上のボタンでもういちど。`again` があれば、読み上げのかわりにそれを呼ぶ） */
  ask: (text: string, again?: () => void) => void;
  /** 1 問できた。x, y は演出の中心（画面の座標。省略すると画面のまん中） */
  correct: (o?: { x?: number; y?: number; key?: string; say?: string }) => void;
  /** ちがった。罰はない（音と、`say` のひとこと） */
  miss: (o?: { key?: string; say?: string }) => void;
}

export interface TurnProps {
  /** むずかしさ（1〜maxLevel） */
  level: number;
  /** 何問めか（0〜）。問題ごとにコンポーネントは作りなおされる */
  turn: number;
  /** 0: なし、1: もういちど読み上げた、2 以上: こたえを光らせる */
  hint: number;
  /** せいかいの演出中（操作を受けつけない） */
  locked: boolean;
  api: TurnApi;
}

/**
 * 1 つの遊び。`src/games/<id>/index.tsx` で default export すると、自動でホームのマスにならぶ。
 * 本体（`Game.tsx`）は `load` でひらいたときに読みこむ。
 */
export interface GameDef {
  id: string;
  title: string;
  category: Category;
  /** 2D（DOM / SVG）か 3D（three.js）か。3D のときだけ three.js を読みこむ */
  view: '2d' | '3d';
  /** ならび順（小さいほど前） */
  order: number;
  turns: number;
  maxLevel: number;
  song: SongId;
  icon: ReactNode;
  load: () => Promise<{ default: ComponentType<TurnProps> }>;
}
