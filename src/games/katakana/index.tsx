import { KANA_MAX_LEVEL } from '../../data/kana';
import { Glyph } from '../../ui/Glyph';
import type { GameDef } from '../types';

export default {
  id: 'katakana',
  title: 'カタカナ',
  category: 'moji',
  view: '2d',
  order: 30,
  turns: 5,
  maxLevel: KANA_MAX_LEVEL,
  song: 'moji',
  icon: <Glyph char="ア" width={11} className="cell-balloon" />,
  load: () => import('./Game'),
} satisfies GameDef;
