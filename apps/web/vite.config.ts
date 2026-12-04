import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';

/** Serves the screenshot harness only in dev; production builds never copy it. */
function devScreenshotHarness(): Plugin {
  return {
    name: 'zclear-dev-screenshot-harness',
    configureServer(server) {
      const pages = new Map([
        ['/theme-shot.html', './dev/theme-shot.html'],
        ['/role-shot.html', './dev/role-shot.html'],
        ['/plate-editor.html', './dev/plate-editor.html'],
      ]);
      server.middlewares.use('/design/plates-src/originals', (request, response, next) => {
        const name = decodeURIComponent((request.url ?? '').replace(/^\//, ''));
        const file = fileURLToPath(
          new URL(`../design/plates-src/originals/${name}`, import.meta.url),
        );
        try {
          response.setHeader('Content-Type', 'image/jpeg');
          response.end(readFileSync(file));
        } catch {
          next();
        }
      });
      for (const [route, file] of pages) {
        const html = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
        server.middlewares.use(route, (_request, response) => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(html);
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), devScreenshotHarness()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
      },
    },
    globals: true,
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.spec.{ts,tsx}'],
  },
});
