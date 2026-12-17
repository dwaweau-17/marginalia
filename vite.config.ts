import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function walkFiles(dir: string, root: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, root));
    } else {
      const rel = path.relative(root, full).split(path.sep).join('/');
      if (rel !== 'sw.js') {
        results.push(`./${rel}`);
      }
    }
  }
  return results;
}

function pwaPrecachePlugin(): Plugin {
  return {
    name: 'marginalia-pwa-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const precacheList = ['./', ...walkFiles(distDir, distDir)];
      const buildId = Date.now().toString(36);
      const swSource = fs
        .readFileSync(swPath, 'utf8')
        .replace('__BUILD_ID__', buildId)
        .replace('__PRECACHE_URLS__', JSON.stringify(precacheList, null, 2));

      fs.writeFileSync(swPath, swSource, 'utf8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), pwaPrecachePlugin()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
});
