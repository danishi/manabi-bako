import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages のプロジェクトサイトは /<repo>/ 配下で配信される
const base = process.env.BASE_PATH ?? '/manabi-bako/';

// 設定画面に出す版のしるし（CI ではコミットの先頭 7 文字）
const appVersion = `${(process.env.GITHUB_SHA ?? 'local').slice(0, 7)} (${new Date().toISOString().slice(0, 10)})`;

// タイトルとホームに小さく出す、最終更新の日時（日本時間）
const updatedAt = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date());

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(appVersion), __UPDATED_AT__: JSON.stringify(updatedAt) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'まなびばこ',
        short_name: 'まなびばこ',
        description: 'もじ・かず・パズルの おもちゃばこ',
        lang: 'ja',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#ffcf33',
        theme_color: '#ffcf33',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // ページは毎回ネット優先（リロードだけで最新になる）。js / css / wasm はハッシュ付きなので先に取りおく。
        // 読み上げのモデル（public/voice/）は chibi-runtime が自分で Cache Storage に取りおく。
        globPatterns: ['**/*.{html,js,css,svg,png,webmanifest,wasm}'],
        navigateFallback: null,
        // 「/」を取りおきの index.html で答えない（ページはネット優先。つながらないときだけ下の precacheFallback）
        directoryIndex: null,
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'manabi-bako-pages',
              networkTimeoutSeconds: 4,
              fetchOptions: { cache: 'no-cache' },
              precacheFallback: { fallbackURL: 'index.html' },
              expiration: { maxEntries: 4 },
            },
          },
        ],
      },
    }),
  ],
  // 読み上げの Worker は wasm の読みこみで動的 import を使うので ES モジュールで出す
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
