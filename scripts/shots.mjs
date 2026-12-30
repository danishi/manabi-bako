// 画面のスクリーンショットをまとめて撮る。先に `npm run build` と `npx vite preview --port 4174`。
//   node scripts/shots.mjs <出力先> [縦|横] [遊びの id…]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [out = 'shots', dir = '縦', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const LEVEL = Number(process.env.LEVEL ?? 1);
const ids = only.length ? only.filter((x) => x !== 'reward') : ['hiragana', 'katakana', 'nazori', 'hirakana', 'kanji', 'kazoe', 'tsumiki', 'katachi', 'jigsaw', 'narabi', 'manekko'];
const viewport = dir === '横' ? { width: 1194, height: 834 } : dir === '小' ? { width: 844, height: 390 } : { width: 393, height: 760 };
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : { channel: 'chrome' });
const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true });
const log = (p) => p.on('pageerror', (e) => console.log('ERR', String(e))) && p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
async function home(page) {
  log(page);
  await page.goto(`http://localhost:${process.env.PORT ?? 4174}/manabi-bako/?e2e`);
  await page.getByTestId('boot').click({ force: true });
  await page.getByTestId('home-screen').waitFor();
}
// id は「遊び:レベル:何問めか」とも書ける（例: hiragana:5:1）。出題の形を見くらべるとき用
if (only.some((x) => x.includes(':'))) {
  const jobs = [...only];
  const run = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const [id, level = '1', turn = '0'] = j.split(':');
      const page = await ctx.newPage();
      log(page);
      await page.goto(`http://localhost:${process.env.PORT ?? 4174}/manabi-bako/?e2e&turn=${turn}`);
      await page.getByTestId('boot').click({ force: true });
      await page.getByTestId('home-screen').waitFor();
      await page.evaluate(([g, l]) => window.__manabi.progress.setState({ levels: { [g]: l } }), [id, Number(level)]);
      await page.getByTestId(`open-${id}`).click({ force: true });
      await page.waitForTimeout(Number(process.env.WAIT ?? 3200));
      await page.screenshot({ path: `${out}/${id}-${level}-${turn}.png` });
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: 5 }, run));
  await browser.close();
  process.exit(0);
}
if (!only.length || only.includes('reward')) {
  const page = await ctx.newPage();
  await home(page);
  await page.evaluate(() => window.__manabi.progress.setState({ levels: { katachi: 1 } }));
  await page.getByTestId('open-narabi').click({ force: true });
  for (let i = 0; i < 5; i++) {
    await page.locator(`[data-turn="${i}"][data-phase="play"]:not(.is-locked) [data-ok="true"]`).dispatchEvent('pointerdown', { isPrimary: true });
  }
  await page.locator('[data-phase="finale"]').waitFor();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/r0-finale.png` });
  await page.getByTestId('reward-box').waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/r1-box.png` });
  for (let i = 0; i < 3; i++) { await page.getByTestId('reward-box').dispatchEvent('pointerdown', { isPrimary: true }); await page.waitForTimeout(250); }
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${out}/r2-prize.png` });
  await page.close();
}
if (!only.length) {
  const page = await ctx.newPage();
  log(page);
  await page.goto(`http://localhost:${process.env.PORT ?? 4174}/manabi-bako/?e2e`);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/00-boot.png` });
  await page.getByTestId('boot').click({ force: true });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/01-home.png` });
  await page.evaluate(() => window.__manabi.progress.setState({ stickers: 22 }));
  await page.getByTestId('open-stickers').click({ force: true });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/02-stickers.png` });
  await page.close();
}
await Promise.all(ids.map(async (id) => {
  const page = await ctx.newPage();
  await home(page);
  await page.evaluate(([g, l]) => window.__manabi.progress.setState({ levels: { [g]: l } }), [id, LEVEL]);
  await page.getByTestId(`open-${id}`).click({ force: true });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${out}/${id}.png` });
  const ok = page.locator('[data-ok="true"]').first();
  if (await ok.count() && !['kazoe', 'tsumiki'].includes(id)) {
    await ok.dispatchEvent('pointerdown', { isPrimary: true });
    await page.waitForTimeout(650);
    await page.screenshot({ path: `${out}/${id}-ok.png` });
  }
  // 3D の遊び: ぜんぶさわって、数をえらぶところまで
  for (const [g, name] of [['kazoe', 'critter'], ['tsumiki', 'block']]) {
    if (id !== g) continue;
    const pts = await page.evaluate((n) => {
      const { scene, camera, el } = window.__stage;
      const out = [];
      scene.traverse((o) => { if (o.name === n) { const v = o.getWorldPosition(camera.position.clone()); if (n === 'critter') v.y += 0.7; v.project(camera); const r = el.getBoundingClientRect(); out.push([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]); } });
      return out;
    }, name);
    for (const [x, y] of g === 'tsumiki' ? [...pts].reverse() : pts) { await page.mouse.click(x, y); await page.waitForTimeout(90); }
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/${id}-2.png` });
    if (await ok.count()) { await ok.dispatchEvent('pointerdown', { isPrimary: true }); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${id}-3.png` }); }
  }
  await page.close();
}));
await browser.close();
