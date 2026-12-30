import type { GameDef } from '../types';
import { JIGSAW_MAX_LEVEL, outline } from './cut';

export default {
  id: 'jigsaw',
  title: 'えあわせ',
  category: 'puzzle',
  view: '2d',
  order: 70,
  turns: 3,
  maxLevel: JIGSAW_MAX_LEVEL,
  song: 'puzzle',
  icon: (
    <svg viewBox="-50 -50 100 100">
      <g transform="rotate(-8)">
        <path d={outline(56, 56, [1, 1, -1, -1])} fill="#2a2140" opacity=".25" transform="translate(-6 11)" />
        <path d={outline(56, 56, [1, 1, -1, -1])} fill="#ffcf33" stroke="#fff" strokeWidth="5" strokeLinejoin="round" transform="translate(-6 6)" />
        <circle cx="-14" cy="0" r="4" fill="#2a2140" /><circle cx="6" cy="0" r="4" fill="#2a2140" /><path d="M-10 9q6 7 12 0" stroke="#2a2140" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
