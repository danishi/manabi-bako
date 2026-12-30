export interface Kanji {
  char: string;
  yomi: string;
  pic: string;
}

/** 絵から成り立ちが分かりやすい漢字。レベルが上がるとうしろへ広がる */
export const KANJI: Kanji[] = [
  ['山', 'やま', '⛰️'], ['川', 'かわ', '🏞️'], ['木', 'き', '🌳'], ['月', 'つき', '🌙'], ['火', 'ひ', '🔥'], ['口', 'くち', '👄'],
  ['目', 'め', '👁️'], ['手', 'て', '✋'], ['水', 'みず', '💧'], ['人', 'ひと', '🧍'],
  ['車', 'くるま', '🚗'], ['犬', 'いぬ', '🐶'], ['花', 'はな', '🌼'], ['雨', 'あめ', '🌧️'],
  ['虫', 'むし', '🐛'], ['魚', 'さかな', '🐟'], ['鳥', 'とり', '🐦'], ['耳', 'みみ', '👂'],
  ['足', 'あし', '🦶'], ['竹', 'たけ', '🎋'], ['貝', 'かい', '🐚'], ['石', 'いし', '🪨'],
].map(([char, yomi, pic]) => ({ char: char!, yomi: yomi!, pic: pic! }));

/** 絵がまぎらわしい組（川の絵には山もかいてある など）。同じ問題にならべない */
const LOOKALIKE = ['山川', '水雨'];
export const confusable = (a: Kanji, b: Kanji) => a.yomi === b.yomi || LOOKALIKE.some((p) => p.includes(a.char) && p.includes(b.char));

export const KANJI_MAX_LEVEL = 5;
export const kanjiPool = (level: number) => KANJI.slice(0, [6, 10, 14, 18, 22][Math.min(5, Math.max(1, level)) - 1]);
