import { KANJI_MAX_LEVEL } from '../../data/kanji';
import { Glyph } from '../../ui/Glyph';
import type { GameDef } from '../types';

export default {
  id: 'kanji',
  title: 'かんじ へんしん',
  category: 'kanji',
  view: '2d',
  order: 40,
  turns: 5,
  maxLevel: KANJI_MAX_LEVEL,
  song: 'kanji',
  icon: (
    <span className="duo">
      <svg viewBox="0 0 100 100"><path d="M6 84 34 30l14 24 14-36 32 66z" fill="#bff0d3" stroke="#fff" strokeWidth="6" strokeLinejoin="round" /></svg>
      <Glyph char="山" width={11} />
    </span>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
