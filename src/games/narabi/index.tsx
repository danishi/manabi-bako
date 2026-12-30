import type { GameDef } from '../types';
import { NARABI_MAX_LEVEL } from './pattern';

export default {
  id: 'narabi',
  title: 'つぎは なあに',
  category: 'puzzle',
  view: '2d',
  order: 100,
  turns: 5,
  maxLevel: NARABI_MAX_LEVEL,
  song: 'puzzle',
  icon: (
    <svg viewBox="0 0 100 100">
      {[['#ffcf33', 8, 10], ['#ff7fb0', 53, 10], ['#ffcf33', 8, 55]].map(([c, x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="38" height="38" rx="11" fill={c as string} stroke="#fff" strokeWidth="4" />)}
      <rect x="53" y="55" width="38" height="38" rx="11" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="9 7" />
      <path d="M66 68q0-7 7-7t7 6-7 9v2" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="73" cy="86" r="3" fill="#fff" />
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
