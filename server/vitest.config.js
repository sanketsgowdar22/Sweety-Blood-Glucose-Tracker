import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    globalSetup: './tests/helpers/globalSetup.js',
    fileParallelism: false,
  },
});
