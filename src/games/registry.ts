import type { Category, GameDef } from './types';

/** src/games/<id>/index.tsx を全部集める。遊びを足すときに、ここをさわる必要はない */
const found = import.meta.glob<GameDef>('./*/index.tsx', { eager: true, import: 'default' });

export const GAMES: GameDef[] = Object.values(found).sort((a, b) => a.order - b.order);

export const gameById = (id: string | null) => GAMES.find((g) => g.id === id);

export const CATEGORY_COLOR: Record<Category, string> = {
  moji: 'var(--red)',
  kazu: 'var(--blue)',
  kanji: 'var(--green)',
  puzzle: 'var(--purple)',
};

/** 「つぎの あそび」: ちがう分野の中で、いちばん遊んでいないもの */
export function suggestNext(current: GameDef, played: Record<string, number>, games: GameDef[] = GAMES): GameDef {
  const others = games.filter((g) => g.id !== current.id);
  const far = others.filter((g) => g.category !== current.category);
  const list = far.length ? far : others;
  if (!list.length) return current;
  return list.reduce((a, b) => ((played[b.id] ?? 0) < (played[a.id] ?? 0) ? b : a));
}
