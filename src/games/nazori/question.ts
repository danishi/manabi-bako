import { KANJI } from '../../data/kanji';
import { STROKES } from '../../data/strokes';
import { spellable, wordsFor } from '../../data/words';
import type { Tag } from '../../sim/fresh';
import { pickItem, type Stats } from '../../sim/learn';
import { pick, type Rng } from '../../sim/rng';

/** 画数が少なく、まっすぐなものから順に */
const SETS = [
  [...'しつくへのいこうりとてハノフニ一二三'],
  [...'けにたもかすさちらろエイトリロコ川山'],
  [...'あおきせそなはひみよんアカサタナマ木口'],
  [...'えぬねふほまむめやゆるれわテネホミモラ月日人'],
  [...'火水目手犬花雨虫車石本米糸肉牛馬耳足竹貝'],
];
export const NAZORI_CHARS = SETS.flat();

/** 1〜4: 文字の組を 2 つずつ、4 からは 2〜3 文字のことばもまぜる、5・6: ことばと漢字 */
const STAGES = [
  { sets: [0, 1], word: 0, len: [2, 2] },
  { sets: [1, 2], word: 0, len: [2, 2] },
  { sets: [2, 3], word: 0.34, len: [2, 2] },
  { sets: [3, 4], word: 0.5, len: [2, 2] },
  { sets: [4], word: 0.6, len: [2, 3] },
] as const;
export const NAZORI_MAX_LEVEL = STAGES.length;

export interface TraceQuestion {
  /** 書く文字（ことばのときは 2 文字以上） */
  text: string;
  pic: string | null;
}

export function makeTrace(level: number, stats: Stats = {}, rng: Rng = Math.random): TraceQuestion {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  if (rng() < st.word) {
    const w = pick([...spellable('hira', st.len[0], st.len[1]), ...spellable('kata', st.len[0], st.len[1])], rng);
    return { text: w.text, pic: w.pic };
  }
  const c = pickItem(st.sets.flatMap((i) => SETS[i]!), (k) => `w:${k}`, stats, [], rng);
  if (!STROKES[c]) throw new Error(`書き順がない: ${c}`);
  return { text: c, pic: KANJI.find((k) => k.char === c)?.pic ?? wordsFor(c)[0]?.pic ?? null };
}

export const traceTags = (q: TraceQuestion): Tag[] => [{ key: q.text, gap: 18 }];
