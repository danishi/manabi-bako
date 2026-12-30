import type { GameDef } from '../types';
import { RITTAI_MAX_LEVEL, RITTAI_TURNS } from './question';

/** ななめ上から見た立方体 */
const Iso = ({ x, y, c, d, e }: { x: number; y: number; c: string; d: string; e: string }) => (
  <g transform={`translate(${x} ${y})`} stroke="#fff" strokeWidth="3" strokeLinejoin="round">
    <path d="M0-17 20-7 0 3-20-7z" fill={c} /><path d="M-20-7 0 3V26L-20 16z" fill={d} /><path d="M20-7 0 3V26L20 16z" fill={e} />
  </g>
);

export default {
  id: 'rittai',
  title: 'りったい パズル',
  category: 'puzzle',
  view: '3d',
  order: 35,
  turns: RITTAI_TURNS,
  maxLevel: RITTAI_MAX_LEVEL,
  song: 'puzzle',
  icon: (
    <svg viewBox="0 0 100 100">
      <Iso x={30} y={62} c="#8fd6ff" d="#2e7fe0" e="#2163b8" /><Iso x={70} y={62} c="#8fd6ff" d="#2e7fe0" e="#2163b8" /><Iso x={50} y={27} c="#fff0a8" d="#ffcf33" e="#e0a800" />
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
