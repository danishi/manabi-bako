import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tests/voice/*.test.ts', 'tests/*.test.ts'],
    environment: 'node',
    // CI やほかの作業と重なると、たくさん作って確かめるテストは時間がかかる
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
