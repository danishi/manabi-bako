import { Num } from '../../ui/Glyph';
import { KAZOE_MAX_LEVEL } from './question';
import type { GameDef } from '../types';

export default {
  id: 'kazoe',
  title: 'かぞえて ぽん',
  category: 'kazu',
  view: '3d',
  order: 20,
  turns: 5,
  maxLevel: KAZOE_MAX_LEVEL,
  song: 'kazu',
  icon: (
    <span className="pic-count">
      <Num n={3} width={12} />
      <svg viewBox="0 0 100 34">{[17, 50, 83].map((x) => <g key={x}><circle cx={x} cy="17" r="14" fill="#ffcf33" /><circle cx={x - 5} cy="15" r="2.4" fill="#2a2140" /><circle cx={x + 5} cy="15" r="2.4" fill="#2a2140" /><path d={`M${x - 3} 20h6l-3 4z`} fill="#ff8f1f" /></g>)}</svg>
    </span>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
