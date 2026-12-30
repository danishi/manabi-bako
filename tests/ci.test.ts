import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('CI uses the browser image that matches the installed Playwright', () => {
  const { version } = JSON.parse(readFileSync('node_modules/@playwright/test/package.json', 'utf8')) as { version: string };
  expect(readFileSync('.github/workflows/ci.yml', 'utf8')).toContain(`mcr.microsoft.com/playwright:v${version}-noble`);
});
