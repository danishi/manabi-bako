export type Rng = () => number;

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export const pick = <T>(list: readonly T[], rng: Rng = Math.random): T => list[Math.floor(rng() * list.length)]!;

export const int = (min: number, max: number, rng: Rng = Math.random) => min + Math.floor(rng() * (max - min + 1));

/** ふくろから 1 つずつ出す。ぜんぶ出るまで同じものは出ず、つめかえた直後も前と同じものは出ない */
export function shuffleBag<T>(items: readonly T[], rng: Rng = Math.random): () => T {
  let bag: T[] = [];
  let last: T | undefined;
  return () => {
    if (!bag.length) {
      bag = shuffle(items, rng);
      if (bag.length > 1 && bag.at(-1) === last) bag.unshift(bag.pop()!);
    }
    last = bag.pop()!;
    return last;
  };
}
