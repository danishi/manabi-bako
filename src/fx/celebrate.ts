import { audio } from '../audio/engine';
import { rewardRhythm } from '../audio/song';
import { pickEffect } from './particles';

let count = 0;

/**
 * せいかいの演出。リズムの 1 打ごとに、音と絵が同じ瞬間に出る（音ハメ）。
 * 返り値は、さいごの 1 打までの時間（ミリ秒）。
 */
export function celebrate(x: number, y: number, combo: number): number {
  const rhythm = rewardRhythm(combo, count++);
  const effect = pickEffect();
  const t0 = audio.gridTime(2);
  rhythm.forEach((s, i) => {
    const t = t0 + s * audio.step16;
    const last = i === rhythm.length - 1;
    audio.rewardHit(t, i, rhythm.length);
    audio.at(t, () => effect(x, y, i, last));
  });
  return (t0 - audio.now() + rhythm.at(-1)! * audio.step16) * 1000;
}
