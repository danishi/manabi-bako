import { KANA_MAX_LEVEL } from '../../data/kana';
import { Glyph } from '../../ui/Glyph';
import type { GameDef } from '../types';

export default {
  id: 'hiragana',
  title: 'ひらがな',
  category: 'moji',
  view: '2d',
  order: 10,
  turns: 5,
  maxLevel: KANA_MAX_LEVEL,
  song: 'moji',
  icon: <Glyph char="あ" width={11} className="cell-balloon" />,
  load: () => import('./Game'),
} satisfies GameDef;
