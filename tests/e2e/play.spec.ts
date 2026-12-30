import { expect, test, type Page } from '@playwright/test';
import { openGame, openHome, progress, spot, stage, watchErrors } from './app';

const turnReady = (page: Page, turn: number) => expect(page.locator(`[data-testid="stage"][data-turn="${turn}"][data-phase="play"]:not(.is-locked)`)).toBeVisible({ timeout: 20_000 });
const press = (page: Page, sel: string) => page.locator(sel).first().dispatchEvent('pointerdown', { isPrimary: true, bubbles: true });
const solved = (page: Page, turn = 0) => expect(page.locator(`[data-testid="stage"].is-locked, [data-testid="stage"][data-turn="${turn + 1}"]`)).toBeVisible();

/** ピースを、はまる場所まで指ではこぶ */
async function dragAll(page: Page) {
  const n = await page.getByTestId('piece').count();
  for (let i = 0; i < n; i++) {
    const p = await page.evaluate(() => {
      const el = [...document.querySelectorAll<SVGGElement>('[data-testid="piece"]:not(.is-in)')][0]!;
      const svg = el.ownerSVGElement!;
      const [x, y] = el.dataset.to!.split(',').map(Number);
      const to = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()!);
      const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(el.style.transform)!;
      const from = new DOMPoint(Number(m[1]), Number(m[2])).matrixTransform(svg.getScreenCTM()!);
      return { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y } };
    });
    await page.mouse.move(p.from.x, p.from.y);
    await page.mouse.down();
    await page.mouse.move((p.from.x + p.to.x) / 2, (p.from.y + p.to.y) / 2, { steps: 3 });
    // ぴったりでなくても吸いつく
    await page.mouse.move(p.to.x + 5, p.to.y - 5, { steps: 3 });
    await page.mouse.up();
  }
}

test('@wide a whole round: five answers, fanfare, box, sticker, next game', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'hiragana');
  for (let i = 0; i < 5; i++) {
    await turnReady(page, i);
    await press(page, '[data-ok="true"]');
  }
  const box = page.getByTestId('reward-box');
  await expect(box).toBeVisible({ timeout: 20_000 });
  for (let i = 0; i < 3; i++) await box.dispatchEvent('pointerdown', { isPrimary: true });
  await expect(page.getByTestId('prize')).toBeVisible();
  // 連打しても、すぐには つぎへ進まない
  await expect(page.locator('.reward-next')).not.toHaveClass(/is-ready/);
  await expect(page.locator('.reward-next')).toHaveClass(/is-ready/);
  const p = await progress(page);
  expect(p.stickers).toBe(1);
  expect(p.levels.hiragana).toBe(2);
  expect(Object.keys(p.items).length).toBeGreaterThan(2);
  await page.getByTestId('reward-next').click({ force: true });
  await expect(page.getByTestId('reward')).toHaveCount(0);
  await expect(page.locator('.game')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a wrong answer is not punished, and the answer lights up after two', async ({ page }) => {
  await openGame(page, 'katakana');
  await turnReady(page, 0);
  const wrong = page.locator('[data-ok="false"]');
  await wrong.nth(0).dispatchEvent('pointerdown', { isPrimary: true });
  await wrong.nth(1).dispatchEvent('pointerdown', { isPrimary: true });
  await expect(page.locator('[data-ok="true"]')).toHaveClass(/key-glow/);
  await expect(stage(page)).toHaveAttribute('data-turn', '0');
  await press(page, '[data-ok="true"]');
  await solved(page);
});

for (const id of ['kanji', 'narabi'])
  test(`${id}: choosing the answer moves on`, async ({ page }) => {
    const errors = watchErrors(page);
    await openGame(page, id, 3);
    for (let i = 0; i < 2; i++) {
      await turnReady(page, i);
      await press(page, '[data-ok="true"]');
    }
    await turnReady(page, 2);
    expect(errors).toEqual([]);
  });

test('hirakana: pairs join by sound', async ({ page }) => {
  await openGame(page, 'hirakana', 3);
  await turnReady(page, 0);
  await expect(page.getByTestId('hira')).toHaveCount(3);
  const pairs = await page.getByTestId('hira').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.pair!));
  expect(pairs).toHaveLength(3);
  for (const c of pairs) {
    await press(page, `[data-testid="hira"][data-pair="${c}"]`);
    await press(page, `[data-testid="kata"][data-pair="${c}"]`);
  }
  await solved(page);
});

test('nazori: tracing the strokes in order finishes the letter', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'nazori', 2);
  await turnReady(page, 0);
  // 盤面が出て、ぽんと大きくなる動きが終わってから座標をとる
  await expect(page.getByTestId('nazori')).toBeVisible();
  await page.waitForTimeout(600);
  const strokes = await page.locator('.nz-base').count();
  for (let s = 0; s < strokes; s++) {
    const line = await page.evaluate((i) => {
      const path = document.querySelectorAll<SVGPathElement>('.nz-base')[i]!;
      const m = path.getScreenCTM()!;
      const len = path.getTotalLength();
      return Array.from({ length: 24 }, (_, k) => {
        const p = path.getPointAtLength((len * k) / 23).matrixTransform(m);
        return { x: p.x + (k % 2 ? 6 : -6), y: p.y };
      });
    }, s);
    await page.mouse.move(line[0]!.x, line[0]!.y);
    await page.mouse.down();
    for (const p of line) await page.mouse.move(p.x, p.y, { steps: 2 });
    await page.mouse.up();
  }
  await solved(page);
  expect(errors).toEqual([]);
});

for (const [id, level] of [['katachi', 3], ['jigsaw', 3]] as const)
  test(`@wide ${id}: pieces snap into place`, async ({ page }) => {
    const errors = watchErrors(page);
    await openGame(page, id, level);
    await turnReady(page, 0);
    await expect(page.getByTestId('drag-board')).toBeVisible();
    await page.waitForTimeout(500);
    await dragAll(page);
    await solved(page);
    expect(errors).toEqual([]);
  });

test('kazoe: count each one, then choose the number', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'kazoe', 2);
  await turnReady(page, 0);
  await expect(page.locator('.stage3d canvas')).toBeVisible();
  await page.waitForTimeout(2500);
  const n = await page.evaluate(() => {
    let k = 0;
    (window as unknown as { __stage: { scene: { traverse(f: (o: { name: string }) => void): void } } }).__stage.scene.traverse((o) => { if (o.name === 'critter') k++; });
    return k;
  });
  for (let i = 0; i < n; i++) {
    const p = await spot(page, 'critter', i);
    await page.mouse.click(p.x, p.y);
  }
  await expect(page.locator('.number-keys')).toHaveClass(/is-up/);
  await expect(page.locator('[data-ok="true"]')).toHaveAttribute('aria-label', String(n));
  await press(page, '[data-ok="true"]');
  await solved(page);
  expect(errors).toEqual([]);
});

test('tsumiki: stack the blue blocks, then choose the sum', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'tsumiki', 2);
  await turnReady(page, 0);
  await page.waitForTimeout(2500);
  const up = page.locator('.number-keys.is-up');
  // 青い山のいちばん下（＝さいごに描かれたつみき）は、なくなるまでそこにある
  for (let i = 0; i < 6 && !(await up.count()); i++) {
    const last = await page.evaluate(() => {
      let k = 0;
      (window as unknown as { __stage: { scene: { traverse(f: (o: { name: string }) => void): void } } }).__stage.scene.traverse((o) => { if (o.name === 'block') k++; });
      return k - 1;
    });
    const p = await spot(page, 'block', last);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(150);
  }
  await expect(up).toBeVisible();
  await press(page, '[data-ok="true"]');
  await solved(page);
  expect(errors).toEqual([]);
});

test('manekko: repeat the song', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'manekko', 2);
  const mane = page.getByTestId('mane');
  await expect(mane).toHaveAttribute('data-mode', 'you', { timeout: 20_000 });
  const seq = (await mane.getAttribute('data-seq'))!;
  for (const c of seq) {
    const p = await spot(page, `pad${c}`);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(120);
  }
  await solved(page);
  expect(errors).toEqual([]);
});

test('the sticker book plays, and settings open only for grown-ups', async ({ page }) => {
  const errors = watchErrors(page);
  await openHome(page);
  await page.evaluate(() => (window as unknown as { __manabi: { progress: { setState(s: object): void } } }).__manabi.progress.setState({ stickers: 5 }));
  await page.getByTestId('open-stickers').click({ force: true });
  await expect(page.getByTestId('sticker')).toHaveCount(5);
  await page.getByTestId('sticker').first().dispatchEvent('pointerdown', { isPrimary: true });
  await page.getByTestId('home').click({ force: true });

  const gate = page.getByTestId('settings-gate');
  await gate.click();
  await expect(page.getByTestId('gate-quiz')).toHaveCount(0);
  const b = (await gate.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await expect(page.getByTestId('gate-quiz')).toBeVisible({ timeout: 6000 });
  await page.mouse.up();
  const kanji = (await page.locator('.gate-q strong').textContent())!.split('・');
  for (const k of kanji) await page.getByTestId(`gate-${'〇一二三四五六七八九'.indexOf(k)}`).click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await page.getByTestId('settings-close').click();
  await expect(page.getByTestId('settings')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('progress survives a reload, and the voice model loads from this site', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://localhost')) outside.push(r.url()); });
  await openHome(page);
  await page.evaluate(() => (window as unknown as { __manabi: { progress: { setState(s: object): void } } }).__manabi.progress.setState({ stickers: 7 }));
  await expect.poll(() => page.evaluate(() => (window as unknown as { __manabi: { voice: { state: string } } }).__manabi.voice.state), { timeout: 30_000 }).toBe('ready');
  await openHome(page);
  await expect.poll(async () => (await progress(page)).stickers).toBe(7);
  // 外部には通信しない
  expect(outside).toEqual([]);
});

test('taps count while a thumb rests on the screen', async ({ page }) => {
  await openGame(page, 'hiragana');
  await turnReady(page, 0);
  await page.locator('[data-ok="true"]').dispatchEvent('pointerdown', { isPrimary: false, pointerId: 7 });
  await solved(page);
});

test('a second finger does not steal the piece', async ({ page }) => {
  await openGame(page, 'katachi', 1);
  await turnReady(page, 0);
  await page.waitForTimeout(500);
  const piece = page.getByTestId('piece').last();
  const b = (await piece.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 20, b.y - 20, { steps: 3 });
  const held = page.locator('.piece.is-held');
  await expect(held).toHaveCount(1);
  const before = await held.getAttribute('style');
  await page.getByTestId('drag-board').dispatchEvent('pointermove', { pointerId: 99, clientX: 5, clientY: 5 });
  await page.getByTestId('drag-board').dispatchEvent('pointerup', { pointerId: 99, clientX: 5, clientY: 5 });
  await expect(held).toHaveCount(1);
  expect(await held.getAttribute('style')).toBe(before);
  await page.mouse.up();
  await expect(held).toHaveCount(0);
});

test('a game that fails to load leads back home', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('manabi-bako:reloaded', String(Date.now())));
  await page.route(/assets\/(Game|KanaGame)-.*\.js/, (r) => r.abort());
  await openHome(page);
  await page.getByTestId('open-katachi').click({ force: true });
  await page.getByTestId('oops').click({ force: true });
  await expect(page.getByTestId('home-screen')).toBeVisible();
});

test('opens offline after one visit', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright の WebKit は Service Worker 経由のオフラインを再現できない');
  await openHome(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await openGame(page, 'kazoe');
  await expect(page.locator('.stage3d canvas')).toBeVisible();
});
