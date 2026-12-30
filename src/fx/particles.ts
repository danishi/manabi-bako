import { pick, shuffleBag } from '../sim/rng';

/** 画面いちめんの粒の演出（Canvas 2D 1 枚）。粒がないときは何もしない */
type Shape = 'dot' | 'star' | 'heart' | 'paper' | 'note' | 'ring' | 'petal' | 'bubble' | 'block';

interface P {
  x: number; y: number; vx: number; vy: number; g: number; drag: number;
  r: number; rot: number; vr: number; life: number; age: number; color: string; shape: Shape; sway: number;
}

const COLORS = ['#f0503c', '#ffcf33', '#2e7fe0', '#1f9d63', '#ff7fb0', '#7b4fd6', '#ff8f1f', '#ffffff'];
const MAX = 420;

let canvas: HTMLCanvasElement | null = null;
let g: CanvasRenderingContext2D | null = null;
let list: P[] = [];
let raf = 0;
let last = 0;
let calm = false;

export function mountParticles(el: HTMLCanvasElement | null, reduced: boolean) {
  canvas = el;
  g = el?.getContext('2d') ?? null;
  calm = reduced;
  list = [];
}

function add(p: Partial<P> & { x: number; y: number }) {
  if (list.length >= MAX) return;
  list.push({
    vx: 0, vy: 0, g: 900, drag: 1.2, r: 10, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 9,
    life: 1.1, age: 0, color: pick(COLORS), shape: 'dot', sway: 0, ...p,
  });
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

function fan(x: number, y: number, n: number, speed: number, make: (a: number, i: number) => Partial<P>, from = 0, to = Math.PI * 2) {
  for (let i = 0; i < n; i++) {
    const a = from + ((i + Math.random() * 0.6) / n) * (to - from);
    const v = speed * (0.55 + Math.random() * 0.6);
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ...make(a, i) });
  }
}

const UP = [-Math.PI * 0.9, -Math.PI * 0.1] as const;

/** 演出の種類。i は何打めか（0 から）、big はさいごの 1 打 */
type Effect = (x: number, y: number, i: number, big: boolean) => void;
const W = () => window.innerWidth;
const H = () => window.innerHeight;

const EFFECTS: Record<string, Effect> = {
  // かみふぶき: 左右からクラッカー
  cracker: (_x, _y, i, big) => {
    const side = i % 2;
    const go = (s: number) =>
      fan(s ? W() + 10 : -10, H() * 0.75, big ? 46 : 26, 1050, () => ({ shape: 'paper', r: 9 + Math.random() * 6, life: 1.7, drag: 1.7 }), s ? -Math.PI * 0.92 : -Math.PI * 0.45, s ? -Math.PI * 0.55 : -Math.PI * 0.08);
    go(side);
    if (big) go(1 - side);
  },
  stars: (x, y, _i, big) => fan(x, y, big ? 34 : 16, big ? 720 : 480, () => ({ shape: 'star', r: 12 + Math.random() * 12, color: pick(['#ffcf33', '#fff', '#ff8f1f']) })),
  hearts: (x, y, _i, big) => fan(x, y, big ? 26 : 12, 460, () => ({ shape: 'heart', r: 13 + Math.random() * 10, color: pick(['#ff7fb0', '#f0503c', '#fff']), g: 380, vr: 0 }), ...UP),
  // 花火: 1 打ごとに場所を変えて上がる
  fireworks: (_x, _y, i, big) => {
    const fx = W() * [0.25, 0.72, 0.45, 0.85, 0.15, 0.6, 0.5][i % 7]!;
    const fy = H() * [0.28, 0.2, 0.36, 0.42, 0.45, 0.25, 0.3][i % 7]!;
    const c = COLORS[i % 7]!;
    fan(fx, fy, big ? 44 : 26, big ? 560 : 400, () => ({ shape: 'dot', r: 6, color: c, g: 180, drag: 2.4, life: 1.2 }));
    fan(fx, fy, 12, 210, () => ({ shape: 'star', r: 8, color: '#fff', g: 120, drag: 2 }));
  },
  bubbles: (_x, _y, _i, big) => {
    for (let k = 0; k < (big ? 24 : 12); k++) add({ x: Math.random() * W(), y: H() + 20, vy: -420 - Math.random() * 380, g: -40, drag: 0.5, r: 12 + Math.random() * 26, shape: 'bubble', life: 2, sway: 60, color: pick(['#bfe9ff', '#ffd9ec', '#fff3bf']), vr: 0 });
  },
  notes: (x, y, _i, big) => fan(x, y, big ? 26 : 12, 520, () => ({ shape: 'note', r: 15 + Math.random() * 9, g: 260, sway: 40, vr: 0 }), ...UP),
  petals: (_x, _y, _i, big) => {
    for (let k = 0; k < (big ? 40 : 18); k++) add({ x: Math.random() * W(), y: -20, vx: 40, vy: 180 + Math.random() * 200, g: 60, drag: 0.6, r: 9 + Math.random() * 7, shape: 'petal', color: pick(['#ffc1da', '#ff9cc4', '#fff']), sway: 90, life: 2.4 });
  },
  // 波紋: タップしたところから輪が広がる
  rings: (x, y, i, big) => {
    add({ x, y, r: 26 + i * 8, shape: 'ring', g: 0, life: 0.7, color: COLORS[i % 6]!, vr: 0 });
    fan(x, y, big ? 30 : 12, 520, () => ({ shape: 'dot', r: 8 }));
  },
  blocks: (_x, _y, i, big) => {
    const cx = W() * (0.2 + ((i * 0.37) % 0.65));
    fan(cx, H() + 10, big ? 26 : 13, 1150, () => ({ shape: 'block', r: 14 + Math.random() * 9, life: 1.9, g: 1500, drag: 0.4 }), -Math.PI * 0.65, -Math.PI * 0.35);
  },
};

const nextEffect = shuffleBag(Object.keys(EFFECTS));

/** つぎの演出（同じものはつづかない）。返した関数を 1 打ごとに呼ぶ */
export function pickEffect(): Effect {
  const e = EFFECTS[nextEffect()]!;
  return calm ? (x, y, _i, big) => { if (big) EFFECTS.stars!(x, y, 0, false); } : e;
}

/** 小さなはじけ（ピースがはまった・1 つ数えた など） */
export function spark(x: number, y: number, color?: string) {
  fan(x, y, calm ? 4 : 9, 300, () => ({ shape: 'dot', r: 6, life: 0.55, ...(color ? { color } : {}) }));
}

export function fireworkAt(i: number, big: boolean) {
  EFFECTS[calm ? 'stars' : 'fireworks']!(W() / 2, H() * 0.35, i, big);
  if (big && !calm) EFFECTS.cracker!(0, 0, 0, true);
}

function frame(t: number) {
  raf = 0;
  if (!canvas || !g) return;
  // rAF の時刻は、粒を足した時刻より少し前のことがある（マイナスにすると半径が負になって落ちる）
  const dt = Math.max(0, Math.min(0.05, (t - last) / 1000));
  last = t;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(W() * dpr);
  const h = Math.round(H() * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W(), H());
  list = list.filter((p) => (p.age += dt) < p.life && p.y < H() + 80);
  for (const p of list) {
    const k = Math.exp(-p.drag * dt);
    p.vx *= k;
    p.vy = p.vy * k + p.g * dt;
    p.x += (p.vx + Math.sin(p.age * 5 + p.rot) * p.sway) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    draw(g, p);
  }
  g.globalAlpha = 1;
  if (list.length) raf = requestAnimationFrame(frame);
  else g.clearRect(0, 0, W(), H());
}

function draw(c: CanvasRenderingContext2D, p: P) {
  const u = p.age / p.life;
  const grow = Math.min(1, p.age / 0.08);
  c.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
  c.fillStyle = c.strokeStyle = p.color;
  c.save();
  c.translate(p.x, p.y);
  const r = p.r * grow;
  switch (p.shape) {
    case 'ring':
      c.lineWidth = 10 * (1 - u);
      c.beginPath();
      c.arc(0, 0, p.r + u * 240, 0, 7);
      c.stroke();
      break;
    case 'bubble':
      c.globalAlpha *= 0.85;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(-r * 0.35, -r * 0.35, r * 0.2, 0, 7);
      c.fill();
      break;
    case 'paper':
      c.rotate(p.rot);
      c.scale(1, Math.cos(p.age * 12 + p.rot));
      c.fillRect(-r * 0.5, -r, r, r * 2);
      break;
    case 'block':
      c.rotate(p.rot);
      c.beginPath();
      c.roundRect(-r, -r, r * 2, r * 2, r * 0.35);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(-r * 0.6, -r * 0.7, r * 1.2, r * 0.28);
      break;
    case 'petal':
      c.rotate(p.rot);
      c.beginPath();
      c.ellipse(0, 0, r, r * 0.55, 0, 0, 7);
      c.fill();
      break;
    case 'star':
      c.rotate(p.rot);
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const d = i % 2 ? r * 0.48 : r;
        c.lineTo(Math.sin(a) * d, -Math.cos(a) * d);
      }
      c.fill();
      break;
    case 'heart':
      c.beginPath();
      c.moveTo(0, r * 0.9);
      c.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.7, -r * 1.2, 0, -r * 0.35);
      c.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.6, -r * 0.2, 0, r * 0.9);
      c.fill();
      break;
    case 'note':
      c.beginPath();
      c.ellipse(-r * 0.3, r * 0.5, r * 0.45, r * 0.33, -0.4, 0, 7);
      c.fill();
      c.fillRect(r * 0.02, -r, r * 0.18, r * 1.5);
      c.beginPath();
      c.moveTo(r * 0.1, -r);
      c.quadraticCurveTo(r * 0.8, -r * 0.6, r * 0.6, 0);
      c.quadraticCurveTo(r * 0.5, -r * 0.4, r * 0.1, -r * 0.45);
      c.fill();
      break;
    default:
      c.beginPath();
      c.arc(0, 0, r * (1 - u * 0.6), 0, 7);
      c.fill();
  }
  c.restore();
}
