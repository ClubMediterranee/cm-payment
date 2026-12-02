import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'stress-tests',
    environment: 'node',
    include: ['scripts/**/*.spec.mjs'],
  },
});
