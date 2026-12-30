/** ごほうびのシール。箱から 1 つずつ、まだ持っていないものが出る（ぜんぶそろったら「きらきら」に変わっていく） */
export const STICKERS = [
  '🚂', '🦖', '🍓', '🐧', '🚀', '🎺', '🦁', '🍩', '🐳', '🚒', '🌻', '🤖',
  '🐼', '🍉', '🚁', '🦋', '🎈', '🐙', '🚜', '🍦', '🦒', '🪁', '🐢', '🏰',
  '🦊', '🚌', '🍄', '🐘', '🛸', '🎸', '🐬', '🧸', '🍒', '🦉', '⛵', '🌈',
] as const;

/** n まいめ（0 から）にもらうシール。順番は `order`（はじめに 1 回だけまぜる） */
export function stickerAt(n: number, order: readonly number[]): { index: number; shiny: boolean } {
  return { index: order[n % order.length]!, shiny: n >= order.length };
}
