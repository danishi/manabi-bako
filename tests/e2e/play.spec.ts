import { expect, test, type Page } from '@playwright/test';
import { APP, countOf, openGame, openHome, progress, settled, spot, stage, steady, watchErrors } from './app';

const turnReady = (page: Page, turn: number) => expect(page.locator(`[data-testid="stage"][data-turn="${turn}"][data-phase="play"]:not(.is-locked)`)).toBeVisible({ timeout: 20_000 });
const press = (page: Page, sel: string) => page.locator(sel).first().dispatchEvent('pointerdown', { isPrimary: true, bubbles: true });
const solved = (page: Page, turn = 0) => expect(page.locator(`[data-testid="stage"].is-locked, [data-testid="stage"][data-turn="${turn + 1}"]`)).toBeVisible();

/** かなの問題: 1 つえらぶ形でも、ことばを組み立てる形でもとく */
async function solveLetters(page: Page) {
  const ok = page.locator('[data-ok="true"]');
  await expect(ok.first()).toBeVisible();
  for (let i = 0; i < 8 && !(await page.locator('[data-testid="stage"].is-locked').count()); i++) {
    if (!(await ok.count())) break;
    await ok.first().dispatchEvent('pointerdown', { isPrimary: true, bubbles: true });
    await page.waitForTimeout(60);
  }
}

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
    await solveLetters(page);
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
  // 2 問続けてできるごとに、むずかしくなる
  expect(p.levels.hiragana).toBe(3);
  expect(Object.keys(p.items).length).toBeGreaterThan(0);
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
  await expect(page.getByTestId('hira')).toHaveCount(4);
  const pairs = await page.getByTestId('hira').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.pair!));
  expect(pairs).toHaveLength(4);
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
  await steady(page, 'nazori');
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

test('nazori: a quick finger on a slow device still finishes the letter', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'nazori', 2);
  await turnReady(page, 0);
  // 盤面が出て、ぽんと大きくなる動きが終わってから座標をとる
  await expect(page.getByTestId('nazori')).toBeVisible();
  await steady(page, 'nazori');
  const strokes = await page.locator('.nz-base').count();
  for (let s = 0; s < strokes; s++) {
    const line = await page.evaluate((i) => {
      const path = document.querySelectorAll<SVGPathElement>('.nz-base')[i]!;
      const m = path.getScreenCTM()!;
      const len = path.getTotalLength();
      return Array.from({ length: 7 }, (_, k) => {
        const p = path.getPointAtLength((len * k) / 6).matrixTransform(m);
        return { x: p.x + 0, y: p.y };
      });
    }, s);
    await page.mouse.move(line[0]!.x, line[0]!.y);
    await page.mouse.down();
    for (const p of line) await page.mouse.move(p.x, p.y);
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
  await openGame(page, 'kazoe', 1);
  await turnReady(page, 0);
  await expect(page.locator('.stage3d canvas')).toBeVisible();
  await settled(page, 'critter');
  const n = await countOf(page, 'critter');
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
  await openGame(page, 'tsumiki', 1);
  await turnReady(page, 0);
  await settled(page, 'block');
  const up = page.locator('.number-keys.is-up');
  // 青い山のいちばん下（＝さいごに描かれたつみき）は、なくなるまでそこにある
  for (let i = 0; i < 6 && !(await up.count()); i++) {
    const last = (await countOf(page, 'block')) - 1;
    const p = await spot(page, 'block', last);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(150);
  }
  await expect(up).toBeVisible();
  await press(page, '[data-ok="true"]');
  await solved(page);
  expect(errors).toEqual([]);
});

test('hiragana: build a word letter by letter', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'hiragana', 5);
  await turnReady(page, 0);
  await expect(page.getByTestId('tiles')).toBeVisible();
  await page.locator('[data-testid="tile"][data-ok="false"]').first().dispatchEvent('pointerdown');
  await expect(stage(page)).not.toHaveClass(/is-locked/);
  await solveLetters(page);
  await solved(page);
  expect(errors).toEqual([]);
});

/** 正解のつみきの、いちばん上のマス（手前のつみきにかくれにくい） */
const okPiece = async (page: Page) => spot(page, 'cube-ok', (await countOf(page, 'cube-ok')) - 1);

test('@wide rittai: put the right solids in, by tap and by drag', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'rittai', 1);
  await turnReady(page, 0);
  await settled(page, 'piece-ok');
  const solid = page.getByTestId('solid');
  // 1 つめは、ひっぱって はめる
  const from = await okPiece(page);
  const to = await spot(page, 'hole-cell');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  await expect(solid).toHaveAttribute('data-step', '1');
  // 2 つめは、さわるだけ
  await settled(page, 'piece-ok');
  const p = await okPiece(page);
  await page.mouse.click(p.x, p.y);
  await solved(page);
  expect(errors).toEqual([]);
});

test('rittai: turn a solid until it fits', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'rittai', 3);
  await turnReady(page, 0);
  const solid = page.getByTestId('solid');
  await expect(solid).toHaveAttribute('data-mode', 'turn');
  await settled(page, 'piece-ok');
  for (let i = 0; i < 14 && !(await page.locator('[data-testid="stage"].is-locked').count()); i++) {
    if (!(await countOf(page, 'piece-ok'))) break;
    await settled(page, 'piece-ok');
    const from = await okPiece(page);
    const to = await spot(page, 'hole-cell');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 3 });
    const before = await solid.getAttribute('data-step');
    await page.mouse.up();
    await page.waitForTimeout(150);
    if ((await solid.getAttribute('data-step')) !== before) continue;
    // はまらなければ、もどるのを待ってから 90° まわす
    await settled(page, 'piece-ok');
    const back = await okPiece(page);
    await page.mouse.click(back.x, back.y);
  }
  await solved(page);
  expect(errors).toEqual([]);
});

test('rittai: count a pile, then find the same solid', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, 'rittai', 1, 1);
  const solid = page.getByTestId('solid');
  await turnReady(page, 1);
  await expect(solid).toHaveAttribute('data-mode', 'count');
  await settled(page, 'stand');
  await expect(page.locator('[data-ok="true"]')).toHaveAttribute('aria-label', String(await countOf(page, 'pile')));
  await press(page, '[data-ok="true"]');
  await solved(page, 1);
  await openGame(page, 'rittai', 1, 3);
  await turnReady(page, 3);
  await expect(solid).toHaveAttribute('data-mode', 'same');
  await settled(page, 'piece-ok');
  const p = await okPiece(page);
  await page.mouse.click(p.x, p.y);
  await expect(stage(page)).toHaveClass(/is-locked/);
  expect(errors).toEqual([]);
});

/** どの出題の形でも、えらぶものが画面の外に切れたり、小さすぎたりしない */
for (const [id, turns] of [['hiragana', 5], ['kanji', 5], ['narabi', 5], ['hirakana', 1]] as const)
  test(`@wide ${id}: every choice is on the screen and big enough for a small finger`, async ({ page }) => {
    const small = page.viewportSize()!;
    // ホーム画面から開くと、ブラウザのバーがないぶん縦に長い。折り返しかたが変わるので、いくつかの高さで見る
    const sizes = small.height > small.width ? [small, ...[740, 852].map((height) => ({ width: small.width, height }))] : [small];
    for (const level of [2, 5])
      for (let turn = 0; turn < turns; turn++) {
        await openGame(page, id, level, turn);
        await turnReady(page, turn);
        const items = page.locator('[data-testid="choice"], [data-testid="tile"], .card');
        await expect(items.first()).toBeVisible();
        for (const size of sizes) {
          await page.setViewportSize(size);
          const bad = await items.evaluateAll((els) => els.map((e) => {
            // 出てくるときの動き（拡大）に左右されない大きさと場所
            const el = e as HTMLElement;
            const r = el.getBoundingClientRect();
            const [cx, cy, w, h] = [r.left + r.width / 2, r.top + r.height / 2, el.offsetWidth, el.offsetHeight];
            return cx - w / 2 >= -1 && cx + w / 2 <= innerWidth + 1 && cy - h / 2 >= 0 && cy + h / 2 <= innerHeight + 1 && Math.min(w, h) >= 44 ? '' : `${el.textContent || el.ariaLabel} ${[cx, cy, w, h].map(Math.round)}`;
          }).filter(Boolean));
          expect(bad, `レベル ${level} の ${turn + 1} 問め（${size.width}×${size.height}）`).toEqual([]);
        }
        await page.setViewportSize(small);
      }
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

test('@wide shows when it was last updated, on the title and at home', async ({ page }) => {
  await page.goto(APP);
  await expect(page.getByTestId('updated')).toHaveText(/^最終更新 \d{4}\/\d{1,2}\/\d{1,2} \d{2}:\d{2}$/);
  await page.getByTestId('boot').click({ force: true });
  await expect(page.getByTestId('home-screen').getByTestId('updated')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('settings-gate')).toBeInViewport({ ratio: 1 });
});
