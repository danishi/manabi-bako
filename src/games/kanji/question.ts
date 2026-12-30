import { alikeShapes, COMPOUNDS, confusable, KANJI, type Kanji } from '../../data/kanji';
import type { Tag } from '../../sim/fresh';
import { pickItem, type Stats } from '../../sim/learn';
import { shuffle, type Rng } from '../../sim/rng';

/**
 * 出題の形。
 * - char: 絵と読みを見て、漢字をえらぶ
 * - pic:  漢字を見て、絵をえらぶ（読みは声でも字でも言わない）
 * - ear:  読みを聞いて、漢字をえらぶ（絵は出さない）
 * - yomi: 漢字を見て、ひらがなの読みをえらぶ
 */
export type KanjiMode = 'char' | 'pic' | 'ear' | 'yomi';

const STAGES: { modes: KanjiMode[]; pool: Kanji[]; choices: number; alike: number }[] = [
  { modes: ['char', 'pic'], pool: KANJI.slice(0, 14), choices: 4, alike: 0 },
  { modes: ['pic', 'char', 'ear'], pool: KANJI.slice(0, 22), choices: 4, alike: 1 },
  { modes: ['ear', 'pic', 'yomi'], pool: KANJI, choices: 4, alike: 2 },
  { modes: ['yomi', 'ear', 'pic'], pool: KANJI, choices: 6, alike: 3 },
  { modes: ['pic', 'char', 'yomi', 'ear'], pool: COMPOUNDS, choices: 4, alike: 0 },
  { modes: ['yomi', 'ear', 'pic'], pool: COMPOUNDS, choices: 6, alike: 0 },
];
export const KANJI_MAX_LEVEL = STAGES.length;

export interface KanjiQuestion {
  mode: KanjiMode;
  target: Kanji;
  choices: Kanji[];
}

export function makeKanjiQuestion(level: number, turn: number, stats: Stats = {}, rng: Rng = Math.random): KanjiQuestion {
  const st = STAGES[Math.max(1, Math.min(STAGES.length, level)) - 1]!;
  const target = pickItem(st.pool, (k) => k.char, stats, [], rng);
  const others = shuffle(st.pool.filter((k) => k !== target && !confusable(k, target)), rng);
  const near = alikeShapes(target, others).slice(0, st.alike);
  return { mode: st.modes[turn % st.modes.length]!, target, choices: shuffle([target, ...near, ...others.filter((k) => !near.includes(k))].slice(0, st.choices), rng) };
}

export const kanjiTags = (q: KanjiQuestion): Tag[] => [{ key: q.target.char, gap: 9 }, { key: `${q.mode}:${q.target.char}`, gap: 30 }];
