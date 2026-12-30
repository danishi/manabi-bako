import { KATACHI_MAX_LEVEL } from './question';
import type { GameDef } from '../types';
import { ShapeBlock } from './shapes';

export default {
  id: 'katachi',
  title: 'かたはめ',
  category: 'puzzle',
  view: '2d',
  order: 25,
  turns: 4,
  maxLevel: KATACHI_MAX_LEVEL,
  song: 'puzzle',
  icon: (
    <svg viewBox="-42 -42 84 84">
      <g transform="translate(-19 -17)"><ShapeBlock id="maru" happy /></g>
      <g transform="translate(20 -17)"><ShapeBlock id="shikaku" happy={false} /></g>
      <g transform="translate(0 21)"><ShapeBlock id="hoshi" happy={false} /></g>
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
