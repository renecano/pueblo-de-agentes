import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  // «demo» produce un solo archivo HTML que se abre sin servidor.
  plugins: mode === 'demo' ? [viteSingleFile()] : [],
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', target: 'es2022' },
  test: { include: ['test/**/*.test.ts'] },
}));
