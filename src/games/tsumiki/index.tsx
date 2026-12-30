import { SUM_MAX_LEVEL } from '../../sim/math';
import type { GameDef } from '../types';

const Block = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g>
    <rect x={x} y={y} width="30" height="30" rx="6" fill={c} stroke="#fff" strokeWidth="4" />
    <circle cx={x + 10} cy={y + 13} r="2.6" fill="#2a2140" /><circle cx={x + 20} cy={y + 13} r="2.6" fill="#2a2140" /><path d={`M${x + 11} ${y + 19}q4 4 8 0`} stroke="#2a2140" strokeWidth="2.6" fill="none" strokeLinecap="round" />
  </g>
);

export default {
  id: 'tsumiki',
  title: 'つみき けいさん',
  category: 'kazu',
  view: '3d',
  order: 50,
  turns: 5,
  maxLevel: SUM_MAX_LEVEL,
  song: 'kazu',
  icon: (
    <svg viewBox="0 0 100 100">
      <Block x={6} y={60} c="#f0503c" /><Block x={6} y={28} c="#f0503c" /><Block x={64} y={60} c="#ffcf33" />
      <path d="M50 40v18M41 49h18" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
