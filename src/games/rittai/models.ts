import type { Cell } from './solid';

/** 組み立てるもの。下の段から順に書く。1 段は「奥の行 / … / 手前の行」、文字は色、`.` は何もない */
export interface Model {
  name: string;
  accent: number;
  cells: { at: Cell; color: string }[];
}

const COLORS: Record<string, string> = { r: '#f0503c', b: '#2e7fe0', g: '#2fb877', y: '#ffcf33', o: '#ff8f1f', p: '#ff7fb0', w: '#d5def0', k: '#4b3f73', n: '#a86a3d', v: '#7b4fd6', s: '#8fd6ff' };

function model(name: string, accent: number, layers: string[]): Model {
  const cells: Model['cells'] = [];
  layers.forEach((layer, y) => layer.split('/').forEach((row, z) => [...row.trim()].forEach((c, x) => { if (c !== '.') cells.push({ at: [x, y, z], color: COLORS[c]! }); })));
  return { name, accent, cells };
}

export const MODELS: Model[] = [
  model('いえ', 2, ['wwww/wwww/wnww', 'wsww/wwww/wnws', 'rrrr/rrrr/rrrr', '..../rrrr/....']),
  model('くるま', 0, ['k..k./...../k..k.', 'rrrrr/rrrrr/rrrry', '.sss./.rrr./.sss.']),
  model('ロボット', 1, ['v.v/v.v', 'rrr/rrr', 'rrr/ryr', '.b./.b.', 'bbb/yby']),
  model('いぬ', 2, ['n..n/n..n', 'nnnn/nnnn', 'nn../ww..']),
  model('ロケット', 2, ['r.r/.o./r.r', 'rwr/www/rwr', '.w./wsw/.w.', '.w./www/.w.', '.../.r./...']),
  model('ふね', 1, ['.bbb./bbbbb/.bbb.', 'wwwww/wwwww/wwwww', '...../..rr./.....', '...../..y../.....']),
  model('キリン', 0, ['y..y/y..y', 'yyyy/oyyo', 'y.../o...', 'y.../y...', 'yy../oy..']),
  model('ぞう', 1, ['s..s/s..s', 'ssss/ssss', 'psss/psss', 'ss../ss..']),
  model('おしろ', 0, ['wwww/wwww/wnnw', 'wwww/wwww/wwww', 'v..v/..../v..v', 'v..v/..../y..y']),
  model('ケーキ', 1, ['pppp/pppp/pppp/pppp', 'wwww/wwww/wwww/wwww', '.r../..../...r/r...']),
];
