import { Glyph } from '../../ui/Glyph';
import { PAIRS_MAX_LEVEL } from './pairs';
import type { GameDef } from '../types';

export default {
  id: 'hirakana',
  title: 'おなじ おと',
  category: 'moji',
  view: '2d',
  order: 90,
  turns: 4,
  maxLevel: PAIRS_MAX_LEVEL,
  song: 'moji',
  icon: <span className="duo"><Glyph char="か" width={11} /><Glyph char="カ" width={11} /></span>,
  load: () => import('./Game'),
} satisfies GameDef;
