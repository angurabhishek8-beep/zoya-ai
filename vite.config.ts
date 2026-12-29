import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'suppress-hmr-websocket',
        transformIndexHtml: {
          order: 'pre',
          handler() {
            return [
              {
                tag: 'script',
                injectTo: 'head-prepend',
                children: `
(function() {
  if (typeof window === 'undefined') return;
  if (window.WebSocket && window.WebSocket.__isHmrHandled) return;

  var OriginalWS = window.WebSocket;
  window.WebSocket = function(url, protocols) {
    var urlStr = String(url || '');
    var isViteHmr = (Array.isArray(protocols) ? protocols.indexOf('vite-hmr') !== -1 : protocols === 'vite-hmr') ||
                    (urlStr.indexOf('token=') !== -1 && urlStr.indexOf('/ws/live') === -1);
    if (isViteHmr) {
      var dummy = new EventTarget();
      dummy.readyState = 1;
      dummy.url = urlStr;
      dummy.protocol = 'vite-hmr';
      dummy.bufferedAmount = 0;
      dummy.extensions = '';
      dummy.binaryType = 'blob';
      dummy.send = function() {};
      dummy.close = function() {};
      dummy.onopen = null;
      dummy.onclose = null;
      dummy.onerror = null;
      dummy.onmessage = null;
      setTimeout(function() {
        if (typeof dummy.onopen === 'function') dummy.onopen(new Event('open'));
        dummy.dispatchEvent(new Event('open'));
      }, 0);
      return dummy;
    }
    return new OriginalWS(url, protocols);
  };
  window.WebSocket.__isHmrHandled = true;
  window.WebSocket.prototype = OriginalWS.prototype;
  window.WebSocket.CONNECTING = OriginalWS.CONNECTING;
  window.WebSocket.OPEN = OriginalWS.OPEN;
  window.WebSocket.CLOSING = OriginalWS.CLOSING;
  window.WebSocket.CLOSED = OriginalWS.CLOSED;

  var origConsoleError = console.error;
  console.error = function() {
    var args = Array.prototype.slice.call(arguments);
    var str = args.map(function(a) { return (a && (a.message || a.stack || a)) ? String(a.message || a.stack || a) : ''; }).join(' ');
    if (
      str.indexOf('WebSocket') !== -1 ||
      str.indexOf('vite-hmr') !== -1 ||
      str.indexOf('closed without opened') !== -1 ||
      str.indexOf('[vite]') !== -1 ||
      str.indexOf('serviceWorker') !== -1 ||
      str.indexOf('service worker') !== -1 ||
      str.indexOf('vite-plugin-pwa') !== -1 ||
      str.indexOf('unsupported MIME type') !== -1
    ) {
      return;
    }
    return origConsoleError.apply(console, arguments);
  };

  window.addEventListener('unhandledrejection', function(e) {
    var reason = e && e.reason;
    var msg = (reason && (reason.message || reason)) ? String(reason.message || reason) : '';
    if (
      msg.indexOf('WebSocket') !== -1 ||
      msg.indexOf('vite') !== -1 ||
      msg.indexOf('closed without opened') !== -1 ||
      msg.indexOf('service worker') !== -1 ||
      msg.indexOf('ServiceWorker') !== -1
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  window.addEventListener('error', function(e) {
    var msg = (e && e.message) ? String(e.message) : '';
    if (
      msg.indexOf('WebSocket') !== -1 ||
      msg.indexOf('vite') !== -1 ||
      msg.indexOf('closed without opened') !== -1 ||
      msg.indexOf('service worker') !== -1 ||
      msg.indexOf('ServiceWorker') !== -1
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return true;
    }
  }, true);
})();
`,
              },
            ];
          },
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg'],
        manifest: {
          id: '/',
          name: 'Zoya - AI Voice Assistant',
          short_name: 'Zoya AI',
          description: 'A sassy, witty, and intelligent Indian female AI voice assistant.',
          theme_color: '#050508',
          background_color: '#050508',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio to prevent WebSocket closed errors and flickering
      hmr: false,
    },
  };
});

