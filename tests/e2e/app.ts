import { expect, type Page } from '@playwright/test';

/** CI は GPU がないので、影なしの軽い 3D にする */
export const APP = process.env.CI || process.env.E2E_LITE ? './?e2e&lite' : './?e2e';

export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

/** `E2E_SLOW=8` で、CI のように遅い機械をまねる（手元の Chrome だけ） */
async function slowDown(page: Page) {
  const rate = Number(process.env.E2E_SLOW ?? 0);
  if (!rate) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
}

export async function openHome(page: Page, turn = 0) {
  await slowDown(page);
  await page.goto(turn ? `${APP}&turn=${turn}` : APP);
  await page.getByTestId('boot').click({ force: true });
  await expect(page.getByTestId('home-screen')).toBeVisible();
}

type Hook = { __manabi: { ui: { getState(): { play(id: string): void } }; progress: { getState(): { stickers: number; levels: Record<string, number>; items: Record<string, unknown> }; setState(s: object): void } } };

/** `turn` を書くと、その問題からはじめる */
export async function openGame(page: Page, id: string, level = 1, turn = 0) {
  await openHome(page, turn);
  await page.evaluate(([g, l]) => (window as unknown as Hook).__manabi.progress.setState({ levels: { [g as string]: l } }), [id, level] as const);
  await page.getByTestId(`open-${id}`).click({ force: true });
  await expect(page.getByTestId(`game-${id}`)).toBeVisible();
}

export const stage = (page: Page) => page.getByTestId('stage');

export async function progress(page: Page) {
  return page.evaluate(() => {
    const s = (window as unknown as Hook).__manabi.progress.getState();
    return { stickers: s.stickers, levels: s.levels, items: s.items };
  });
}

/** 3D の中の、名前が `name` の i 番めの物の、画面での位置 */
export async function spot(page: Page, name: string, i = 0): Promise<{ x: number; y: number }> {
  return page.evaluate(
    ([n, k]) => {
      type V = { x: number; y: number; z: number; project(c: unknown): V };
      type O = { name: string; updateWorldMatrix(a: boolean, b: boolean): void; matrixWorld: { elements: number[] }; traverse(f: (o: O) => void): void };
      const { scene, camera, el } = (window as unknown as { __stage: { scene: O; camera: { position: { clone(): V & { set(x: number, y: number, z: number): V } } }; el: HTMLElement } }).__stage;
      const list: O[] = [];
      scene.traverse((o) => o.name === n && list.push(o));
      const o = list[k as number];
      if (!o) throw new Error(`3D に ${n} ${k} がない（${list.length} こ）`);
      o.updateWorldMatrix(true, false);
      const m = o.matrixWorld.elements;
      const v = camera.position.clone().set(m[12]!, m[13]! + (n === 'critter' || String(n).startsWith('pad') ? 0.7 : 0), m[14]!).project(camera);
      const r = el.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    [name, i] as const,
  );
}

/**
 * 3D の物が全部あらわれて、止まるまで待つ。
 * GPU のない CI では描画がとても遅く、出てくる前（大きさがほぼ 0）のまま しばらく動かないことがあるので、大きさも見る。
 */
export async function settled(page: Page, name: string) {
  let prev = '';
  let same = 0;
  await expect
    .poll(
      async () => {
        const now = await page.evaluate((n) => {
          type O = { name: string; updateWorldMatrix(a: boolean, b: boolean): void; matrixWorld: { elements: number[] }; traverse(f: (o: O) => void): void };
          const s = (window as unknown as { __stage?: { scene: O } }).__stage;
          const out: string[] = [];
          s?.scene.traverse((o) => {
            if (o.name !== n) return;
            o.updateWorldMatrix(true, false);
            const m = o.matrixWorld.elements;
            const size = Math.hypot(m[0]!, m[1]!, m[2]!);
            out.push(size < 0.3 ? 'hidden' : [m[12]!, m[13]!, m[14]!].map((v) => Math.round(v * 10)).join());
          });
          return !out.length || out.includes('hidden') ? '' : out.join('|');
        }, name);
        same = now && now === prev ? same + 1 : 0;
        prev = now;
        return same;
      },
      { timeout: 60_000, intervals: [300] },
    )
    .toBeGreaterThanOrEqual(3);
}

export const countOf = (page: Page, name: string) =>
  page.evaluate((n) => {
    let k = 0;
    (window as unknown as { __stage: { scene: { traverse(f: (o: { name: string }) => void): void } } }).__stage.scene.traverse((o) => { if (o.name === n) k++; });
    return k;
  }, name);

/** 出てくるときの動き（ぽんと大きくなる など）が終わって、場所と大きさが決まるまで待つ */
export async function steady(page: Page, testId: string) {
  let prev = '';
  let same = 0;
  await expect
    .poll(async () => {
      const now = JSON.stringify(await page.getByTestId(testId).first().boundingBox());
      same = now === prev ? same + 1 : 0;
      prev = now;
      return same;
    }, { intervals: [120], timeout: 20_000 })
    .toBeGreaterThanOrEqual(3);
}
