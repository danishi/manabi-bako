import { pickFresh, type Tag } from '../sim/fresh';
import { useProgress } from './progress';

/** 最近の問題と重ならない問題を作り、出したことを記録する（記録は端末に残るので、つぎの日も重ならない） */
export function freshQuestion<T>(gameId: string, make: () => T, tagsOf: (q: T) => Tag[]): T {
  const p = useProgress.getState();
  const q = pickFresh(make, tagsOf, p.recent[gameId] ?? []);
  p.asked(gameId, tagsOf(q).map((t) => t.key));
  return q;
}
