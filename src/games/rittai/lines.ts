import { mark, num } from '../../text/accent';
import { MODELS, type Model } from './models';
import type { SolidMode } from './question';

const ASK: Record<SolidMode, string> = {
  fit: 'ひか＼って いる ところに は＼いる つみきは ど＼れ？',
  turn: 'さわると まわるよ！ ひっぱ＼って いれてね！',
  same: 'おなじ かたちの つみきは ど＼れ？',
  count: 'つみきは ぜ＼んぶで い＼くつ？',
  view: 'うえから み＼ると ど＼れ？',
};
export const ask = (mode: SolidMode) => ASK[mode];
export const built = (m: Pick<Model, 'name' | 'accent'>) => `${mark(m.name, m.accent)}が で＼きた！`;
export const count = (n: number) => `${num(n)}！`;
export const itIs = (n: number) => `それは ${num(n)}`;
export const SAME = 'おなじ かたち！';
export const LOOK_AGAIN = 'もういちど み＼て みよ＼う';
export const TURN_IT = 'さわって まわして みよ＼う';

export const all = () => [...Object.values(ASK), ...MODELS.map(built), ...Array.from({ length: 16 }, (_, i) => i + 1).flatMap((n) => [count(n), itIs(n)]), SAME, LOOK_AGAIN, TURN_IT];
