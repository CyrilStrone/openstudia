import { generateManifestIcons, pluginUpdateIcons, pluginWriteBuildInfo } from '@jenesei-software/jenesei-plugin-vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { createHtmlPlugin } from 'vite-plugin-html';
import { VitePWA } from 'vite-plugin-pwa';

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => {
  const env = loadEnv('', path.resolve(appDirectory, '../..'));

  const require = createRequire(import.meta.url);
  const pkg = require('./package.json') as { version: string };
  const VITE_APP_VERSION = pkg.version;

  const VITE_DEFAULT_NAME = env.VITE_DEFAULT_NAME || 'OpenStudia';
  const VITE_DEFAULT_NAME_SHORT = env.VITE_DEFAULT_NAME_SHORT || 'OpenStudia';
  const VITE_DEFAULT_THEME_COLOR = env.VITE_DEFAULT_THEME_COLOR || '#0f766e';
  const VITE_DEFAULT_DESCRIPTION = env.VITE_DEFAULT_DESCRIPTION || 'Learn anything with installable content packs';
  const VITE_API_URL = env.VITE_API_URL;
  const VITE_OUTPUT_DIR = env.VITE_OUTPUT_DIR || 'build';
  const VITE_BASE_PATH = env.VITE_BASE_PATH || '/';
  const publicBasePath = VITE_BASE_PATH.endsWith('/') ? VITE_BASE_PATH : `${VITE_BASE_PATH}/`;
  const htmlPublicBasePath = command === 'serve' ? '/' : publicBasePath;

  const environmentValue = env.VITE_NODE_ENV ?? 'prod';
  if (!['prod', 'dev', 'test'].includes(environmentValue)) {
    throw new Error(`VITE_NODE_ENV must be one of prod, dev, test. Got: ${environmentValue}`);
  }
  const environment = environmentValue as 'prod' | 'dev' | 'test';
  const robotsMeta = {
    prod: 'index, follow',
    dev: 'noindex, nofollow',
    test: 'noindex, nofollow',
  };
  const robotsMetaContent = robotsMeta[environment];

  const appleTouchSize = 180;
  const sizesBackgroundTransparent = [57, 64, 72, 76, 114, 120, 144, 152, 192, 256, 384, 512];
  const sizesFavicon = [64];
  const backgroundIcons = [
    {
      sizes: [appleTouchSize],
      background: '#ffffff',
      suffix: '',
      includeInManifest: false,
    },
  ];

  const buildInfoPath = path.resolve(appDirectory, VITE_OUTPUT_DIR, 'build-info.txt');
  return {
    base: publicBasePath,
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    server: {
      host: true,
      port: env.VITE_PORT ? parseInt(env.VITE_PORT, 10) : 5173,
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_URL || 'http://localhost:4000',
          changeOrigin: false,
        },
      },
    },
    build: {
      outDir: VITE_OUTPUT_DIR,
      rollupOptions: {
        output: {
          // Shiki languages and the wasm engine load on demand; keep them out of
          // the app-shell precache and cache them after first use instead.
          chunkFileNames: (chunk) =>
            chunk.moduleIds.some((id) => id.includes('node_modules/shiki/') || id.includes('node_modules/@shikijs/'))
              ? 'assets/shiki/[name]-[hash].js'
              : 'assets/[name]-[hash].js',
        },
      },
    },
    resolve: {
      alias: {
        '@local': path.resolve(appDirectory, './src'),
      },
    },
    plugins: [
      tailwindcss(),
      pluginUpdateIcons({
        pathInputFile: path.resolve(appDirectory, 'public/logos/logo.png'),
        pathOutputDirectory: path.resolve(appDirectory, 'public/icons'),
        prefix: 'icon',
        sizesBackgroundTransparent: sizesBackgroundTransparent,
        sizesBackgroundWhite: [],
        backgroundIcons: backgroundIcons,
        sizesFavicon: sizesFavicon,
        faviconFileName: 'icon-64x64-favicon.ico',
      }),
      createHtmlPlugin({
        minify: true,
        entry: 'src/main.tsx',
        template: 'index.html',
        inject: {
          data: {
            title: VITE_DEFAULT_NAME_SHORT,
            themeColor: VITE_DEFAULT_THEME_COLOR,
            robotsMeta: robotsMetaContent,
            icon180: `${htmlPublicBasePath}icons/icon-180x180.png`,
            icon64Fav: `${htmlPublicBasePath}icons/icon-64x64-favicon.ico`,
          },
        },
      }),
      react(),
      VitePWA({
        filename: 'vite-sw.js', //!!! НИКОГДА НЕ МЕНЯТЬ !!!
        strategies: 'generateSW',
        // Keep the manual prompt: a new build waits until the person presses "Update".
        registerType: 'prompt',
        includeManifestIcons: false,
        injectRegister: null,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,json,md}'],
          // Shiki chunks are cached at runtime after the first highlighted block.
          globIgnores: ['**/assets/shiki/**'],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: /\/assets\/shiki\/.*\.js$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'shiki-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
              },
            },
            {
              urlPattern: new RegExp(`^${VITE_API_URL}/.*$`),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /build-info\.txt$/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'version-cache',
                expiration: {
                  maxEntries: 1,
                  maxAgeSeconds: env.VITE_CACHE_VERSION_MAX_AGE_SECONDS
                    ? parseInt(env.VITE_CACHE_VERSION_MAX_AGE_SECONDS, 10)
                    : 60 * 60 * 24,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
        manifest: {
          display: 'standalone',
          orientation: 'portrait',
          name: VITE_DEFAULT_NAME,
          short_name: VITE_DEFAULT_NAME_SHORT,
          theme_color: VITE_DEFAULT_THEME_COLOR,
          background_color: VITE_DEFAULT_THEME_COLOR,
          description: VITE_DEFAULT_DESCRIPTION,
          scope: publicBasePath,
          start_url: publicBasePath,
          icons: generateManifestIcons({
            path: 'icons',
            prefix: 'icon',
            sizesBackgroundWhite: [],
            sizesBackgroundTransparent: sizesBackgroundTransparent,
            backgroundIcons: backgroundIcons,
            sizesFavicon: sizesFavicon,
            faviconFileName: 'icon-64x64-favicon.ico',
            maskableFromSize: 192,
            faviconInManifest: false,
          }),
        },
      }),
      pluginWriteBuildInfo({
        pathBuildInfo: buildInfoPath,
        version: VITE_APP_VERSION,
        mode: environment,
      }),
    ],
  };
});
