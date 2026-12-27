import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VARIANTS } from './shared/variants.js';

const LAB_ROOT = resolve(__dirname);
const REPO_ROOT = resolve(__dirname, '..');

const input: Record<string, string> = {
  gallery: resolve(LAB_ROOT, 'index.html')
};

for (const v of VARIANTS) {
  const entry = resolve(LAB_ROOT, 'variants', v.id, 'index.html');
  if (existsSync(entry)) {
    input[v.id] = entry;
  }
}

export default defineConfig({
  root: LAB_ROOT,
  base: './',
  plugins: [preact()],
  resolve: {
    alias: {
      '@twenty9/engine': resolve(REPO_ROOT, 'packages/engine/src/index.ts'),
      '@twenty9/themes': resolve(REPO_ROOT, 'packages/themes/src/index.ts'),
      '@lab/shared': resolve(LAB_ROOT, 'shared')
    }
  },
  server: {
    port: 5179,
    strictPort: false,
    host: true
  },
  build: {
    outDir: resolve(LAB_ROOT, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input
    }
  }
});
