import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  // «demo» produce un solo archivo HTML que se abre sin servidor.
  plugins: mode === 'demo' ? [viteSingleFile()] : [],
  // Vercel pasa aquí, al compilar, desde dónde cargar su medición.
  define: { __OBSERVABILIDAD__: JSON.stringify(process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG ?? '') },
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', target: 'es2022' },
  test: { include: ['test/**/*.test.ts'] },
}));
