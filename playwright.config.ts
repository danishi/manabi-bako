import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4174);

// 端末の設定には WebKit の指定が入っているので、Chrome を使うときは外す
function device(name: string) {
  const { defaultBrowserType, ...rest } = devices[name]!;
  return process.env.E2E_CHROME ? rest : { ...rest, defaultBrowserType };
}

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: process.env.CI ? 120_000 : 60_000,
  retries: process.env.CI ? 1 : 0,
  fullyParallel: true,
  workers: process.env.CI ? 3 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}/manabi-bako/`,
    trace: 'retain-on-failure',
    // WebKit を入れていない手元では、E2E_CHROME=1 でインストールずみの Chrome を使う（別の場所の Chromium なら、そのパスを書く）
    ...(process.env.E2E_CHROME ? { browserName: 'chromium' as const, ...(process.env.E2E_CHROME.includes('/') ? { launchOptions: { executablePath: process.env.E2E_CHROME, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] } } : { channel: 'chrome' }) } : {}),
  },
  projects: [
    { name: 'iphone', use: { ...device('iPhone 16') } },
    // iPad 横は、横長の配置にかかわるテスト（@wide）だけ
    { name: 'ipad', grep: /@wide/, use: { ...device('iPad Pro 11 landscape') } },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/manabi-bako/`,
    reuseExistingServer: !process.env.CI,
  },
});
