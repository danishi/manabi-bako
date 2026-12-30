import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tests/voice/*.test.ts'],
    environment: 'node',
  },
});
