import { NAZORI_MAX_LEVEL } from './question';
import type { GameDef } from '../types';

export default {
  id: 'nazori',
  title: 'なぞりがき',
  category: 'moji',
  view: '2d',
  order: 60,
  turns: 3,
  maxLevel: NAZORI_MAX_LEVEL,
  song: 'moji',
  icon: (
    <svg viewBox="0 0 100 100">
      <path d="M30 20v42q0 20 22 18 18-2 24-16" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
      <path d="M30 20v42q0 20 22 18" fill="none" stroke="#ffcf33" strokeWidth="15" strokeLinecap="round" />
      <path d="M52 58 56 70 69 71 59 79 62 92 52 85 41 92 44 79 34 71 47 70z" fill="#fff" stroke="#2a2140" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
