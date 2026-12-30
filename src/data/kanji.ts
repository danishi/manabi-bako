export interface Kanji {
  char: string;
  yomi: string;
  /** 読みのアクセント番号（words.ts と同じ） */
  accent: number;
  pic: string;
}

/** 絵から成り立ちが分かりやすい漢字。レベルが上がるとうしろへ広がる */
export const KANJI: Kanji[] = ([
  ['山', 'やま', 2, '⛰️'], ['川', 'かわ', 2, '🏞️'], ['木', 'き', 1, '🌳'], ['月', 'つき', 2, '🌙'], ['火', 'ひ', 1, '🔥'], ['口', 'くち', 0, '👄'],
  ['目', 'め', 1, '👁️'], ['手', 'て', 1, '✋'], ['水', 'みず', 0, '💧'], ['人', 'ひと', 0, '🧍'],
  ['車', 'くるま', 0, '🚗'], ['犬', 'いぬ', 2, '🐶'], ['花', 'はな', 2, '🌼'], ['雨', 'あめ', 1, '🌧️'],
  ['虫', 'むし', 0, '🐛'], ['魚', 'さかな', 0, '🐟'], ['鳥', 'とり', 0, '🐦'], ['耳', 'みみ', 2, '👂'],
  ['足', 'あし', 2, '🦶'], ['竹', 'たけ', 0, '🎋'], ['貝', 'かい', 1, '🐚'], ['石', 'いし', 2, '🪨'],
] as const).map(([char, yomi, accent, pic]) => ({ char, yomi, accent, pic }));

/** 絵がまぎらわしい組（川の絵には山もかいてある など）。同じ問題にならべない */
const LOOKALIKE = ['山川', '水雨'];
export const confusable = (a: Kanji, b: Kanji) => a.yomi === b.yomi || LOOKALIKE.some((p) => p.includes(a.char) && p.includes(b.char));

export const KANJI_MAX_LEVEL = 5;
export const kanjiPool = (level: number) => KANJI.slice(0, [6, 10, 14, 18, 22][Math.min(5, Math.max(1, level)) - 1]);
