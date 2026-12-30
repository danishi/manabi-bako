const q = new URLSearchParams(globalThis.location?.search ?? '');

/** URL のスイッチ（`?e2e`: テスト用のフック、`?lite`: 影なしの軽い 3D、`?e2e&turn=2`: 3 問めからはじめる） */
export const FLAGS = { e2e: q.has('e2e'), lite: q.has('lite'), turn: q.has('e2e') ? Number(q.get('turn') ?? 0) : 0 };

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
