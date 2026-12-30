const q = new URLSearchParams(globalThis.location?.search ?? '');

/** URL のスイッチ（`?e2e`: テスト用のフック、`?lite`: 影なしの軽い 3D） */
export const FLAGS = { e2e: q.has('e2e'), lite: q.has('lite') };

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
