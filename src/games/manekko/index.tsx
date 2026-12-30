import type { GameDef } from '../types';

const Puyo = ({ x, y, c, o }: { x: number; y: number; c: string; o?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-20 16q-4-34 20-34t20 34q0 5-20 5t-20-5z" fill={c} stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
    <circle cx="-7" cy="-2" r="2.8" fill="#2a2140" /><circle cx="7" cy="-2" r="2.8" fill="#2a2140" />
    {o ? <ellipse cy="8" rx="4.5" ry="5.5" fill="#2a2140" /> : <path d="M-4 5q4 4 8 0" stroke="#2a2140" strokeWidth="2.8" fill="none" strokeLinecap="round" />}
  </g>
);

export default {
  id: 'manekko',
  title: 'まねっこ リズム',
  category: 'puzzle',
  view: '3d',
  order: 45,
  turns: 4,
  maxLevel: 6,
  song: 'puzzle',
  icon: (
    <svg viewBox="0 0 100 100">
      <Puyo x={27} y={64} c="#f0503c" /><Puyo x={73} y={64} c="#5aa4f2" /><Puyo x={50} y={36} c="#ffcf33" o />
      <path d="M80 8v18a6 6 0 1 1-4-5.5V8z" fill="#fff" />
    </svg>
  ),
  load: () => import('./Game'),
} satisfies GameDef;
