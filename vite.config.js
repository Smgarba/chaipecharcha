import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    root: path.resolve(__dirname, 'frontend'),
    envDir: __dirname,
    publicDir: path.resolve(__dirname, 'frontend/public'),
    build: {
      outDir: path.resolve(__dirname, 'dist'),
      emptyOutDir: true,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies frontend/src/assets into dist/src/assets and updates robots.txt/sitemap.xml with the active frontend URL.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error) {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'frontend/src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const rawSiteUrl = String(
            process.env.VITE_SITE_URL ||
              process.env.VITE_FRONTEND_URL ||
              'https://www.chuskify.live'
          ).trim();
          if (
            fs.existsSync(distDir) &&
            /^https?:\/\//i.test(rawSiteUrl) &&
            !rawSiteUrl.includes('MY_APP_URL') &&
            !rawSiteUrl.includes('onrender.com') &&
            !rawSiteUrl.includes('chaipecharcha-backend') &&
            !rawSiteUrl.includes('api.chuskify.live')
          ) {
            const siteUrl = rawSiteUrl.replace(/\/+$/, '');
            for (const fileName of ['robots.txt', 'sitemap.xml']) {
              const targetFile = path.join(distDir, fileName);
              if (fs.existsSync(targetFile)) {
                const content = fs.readFileSync(targetFile, 'utf8');
                const updated = content
                  .replace(/https:\/\/chaipecharcha-kappa\.vercel\.app/g, siteUrl)
                  .replace(/https:\/\/chaipecharcha-backend\.onrender\.com/g, siteUrl)
                  .replace(/https:\/\/api\.chuskify\.live/g, siteUrl)
                  .replace(/https:\/\/(?:www\.)?chuskify\.live/g, siteUrl);
                fs.writeFileSync(targetFile, updated, 'utf8');
              }
            }
          }
        },
      },
      {
        name: 'inject-google-site-verification',
        transformIndexHtml(html) {
          const raw = String(process.env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
          if (!raw || html.includes('name="google-site-verification"')) return html;
          const match = raw.match(/content=["']([^"']+)["']/i);
          const safeToken = (match ? match[1] : raw).replace(/[^a-zA-Z0-9._-]/g, '');
          if (!safeToken) return html;
          return html.replace(
            '</head>',
            `    <meta name="google-site-verification" content="${safeToken}" />\n  </head>`
          );
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'frontend'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: process.env.VITE_BACKEND_PROXY || 'http://localhost:4000',
          changeOrigin: true,
        },
        '/socket.io': {
          target: process.env.VITE_BACKEND_PROXY || 'http://localhost:4000',
          ws: true,
          changeOrigin: true,
        },
      },
    },
  };
});
