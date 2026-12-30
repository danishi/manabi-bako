/**
 * 同じ問題を続けて出さないしくみ（純ロジック）。
 * 問題には「しるし」をいくつかつける（文字・ことば・式 など）。それぞれ、何問あけるかを決めておき、
 * 作った問題が最近のものと重なったら作りなおす。どうしても重なるときは、いちばん間のあいたものにする。
 */
export interface Tag {
  key: string;
  /** 同じしるしの問題は、少なくともこの数だけ間をあける */
  gap: number;
}

/** 0 = 重なりなし、1 に近いほど最近出たばかり */
export function staleness(tags: readonly Tag[], recent: readonly (readonly string[])[]): number {
  let worst = 0;
  for (const t of tags) {
    for (let ago = 1; ago <= Math.min(t.gap, recent.length); ago++) {
      if (!recent[recent.length - ago]!.includes(t.key)) continue;
      worst = Math.max(worst, (t.gap - ago + 1) / t.gap);
      break;
    }
  }
  return worst;
}

export function pickFresh<T>(make: () => T, tagsOf: (q: T) => Tag[], recent: readonly (readonly string[])[], tries = 80): T {
  let best = make();
  let score = staleness(tagsOf(best), recent);
  for (let i = 1; i < tries && score > 0; i++) {
    const q = make();
    const s = staleness(tagsOf(q), recent);
    if (s < score) [best, score] = [q, s];
  }
  return best;
}
