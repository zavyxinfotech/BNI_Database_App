import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const SUPABASE_ORIGIN = 'https://nflhvdjsldhejuesmsxb.supabase.co';
const SUPABASE_WS = 'wss://nflhvdjsldhejuesmsxb.supabase.co';

const DEV_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' ws://localhost:5173 http://localhost:5173 ws://localhost:5174 http://localhost:5174 ws://127.0.0.1:5173 http://127.0.0.1:5173 ws://127.0.0.1:5174 http://127.0.0.1:5174 ${SUPABASE_ORIGIN} ${SUPABASE_WS}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const PROD_META_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' ${SUPABASE_ORIGIN} ${SUPABASE_WS}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const PROD_HEADER_CSP = `${PROD_META_CSP}; frame-ancestors 'self'`;

function cspPlugin(): Plugin {
  return {
    name: 'bni-tycoon-csp',
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        res.setHeader('Content-Security-Policy', DEV_CSP);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((_req, res, next) => {
        res.setHeader('Content-Security-Policy', PROD_HEADER_CSP);
        next();
      });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        // Only embed the stricter CSP meta tag in production builds (not dev)
        if (ctx.server) return html;
        return html.replace(
          '<head>',
          `<head>\n    <meta http-equiv="Content-Security-Policy" content="${PROD_META_CSP}" />`
        );
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: mode === 'development' || mode === 'test' ? '/' : '/bnitycoon/',
  plugins: [react(), tailwindcss(), cspPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'supabase-vendor': ['@supabase/supabase-js'],
          'form-vendor': ['react-hook-form', '@hookform/resolvers', 'zod'],
          'icons-vendor': ['lucide-react'],
          'date-vendor': ['date-fns'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: false,
  },
}));
