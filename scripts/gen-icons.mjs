// public/favicon.svg から PWA のアイコン（PNG）を作る。Playwright のブラウザで描く（`npm run icons`）
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/favicon.svg', 'utf8');
// ホーム画面のアイコンは OS が角をまるめるので、すみまで色をぬる
const full = svg.replace('rx="44"', 'rx="0"');
const browser = await chromium.launch({ channel: 'chrome' });
for (const [file, size, src, scale] of [
  ['pwa-192x192', 192, svg, 1],
  ['pwa-512x512', 512, svg, 1],
  ['maskable-512x512', 512, full, 0.78],
  ['apple-touch-icon', 180, full, 1],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const bg = src === full ? '#ffcf33' : 'transparent';
  await page.setContent(`<style>body{margin:0;background:${bg};display:grid;place-items:center;height:100vh}svg{width:${size * scale}px;height:${size * scale}px;display:block}</style>${src}`);
  await page.screenshot({ path: `public/${file}.png`, omitBackground: true });
}
await browser.close();
