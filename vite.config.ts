import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // 相对路径：部署到 username.github.io/repo/ 这类子路径也不会 404
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
  },
  test: {
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
  },
});
