/* Casing service worker template. The build replaces both placeholders. */

const BUILD_ID = '757f7f020c';
const CACHE = `vault-${BUILD_ID}`;
const PRECACHE = ["CREDITS.md","assets/icons/apple-touch-icon.png","assets/icons/favicon.svg","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","index.html","manifest.webmanifest","src/engine/brand.js","src/engine/constants.js","src/engine/floor.js","src/engine/game.js","src/engine/geometry.js","src/engine/rng.js","src/engine/selectors.js","src/i18n/en.js","src/i18n/index.js","src/i18n/ru.js","src/main.js","src/storage/run-save.js","src/styles/base.css","src/styles/board.css","src/styles/compat.css","src/styles/how.css","src/styles/hud.css","src/styles/layout.css","src/styles/motion.css","src/styles/settings.css","src/styles/tokens.css","src/styles/vendor/quiet-grid/fonts/InterVariable-Cyrillic.woff2","src/styles/vendor/quiet-grid/fonts/InterVariable.woff2","src/styles/vendor/quiet-grid/fonts/JetBrainsMono-Bold-Cyrillic.woff2","src/styles/vendor/quiet-grid/fonts/JetBrainsMono-Bold.woff2","src/styles/vendor/quiet-grid/fonts/JetBrainsMono-Medium-Cyrillic.woff2","src/styles/vendor/quiet-grid/fonts/JetBrainsMono-Medium.woff2","src/styles/vendor/quiet-grid/fonts/JetBrainsMono-Regular-Cyrillic.woff2","src/styles/vendor/quiet-grid/fonts/JetBrainsMono-Regular.woff2","src/styles/vendor/quiet-grid/quiet-grid-feedback.js","src/styles/vendor/quiet-grid/quiet-grid.css","src/styles/vendor/quiet-grid/quiet-grid.js","src/styles/vendor/quiet-grid/theme-casing-dark.css","src/styles/vendor/quiet-grid/theme-casing.css","src/ui/alarm-feedback.js","src/ui/alarm-tween.js","src/ui/ana-track.js","src/ui/app.js","src/ui/artifact-flight.js","src/ui/board.js","src/ui/copy.js","src/ui/feedback-kit.js","src/ui/home-model.js","src/ui/howToPlay.js","src/ui/hud.js","src/ui/icons.js","src/ui/motion.js","src/ui/result.js","src/ui/settings.js","src/ui/sound-cues.js"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        // A unique query bypasses the old SW's cache-first asset handler, so
        // the new cache can never be seeded with stale JS/CSS.
        cache.addAll(
          PRECACHE.map(
            (url) =>
              new Request(`${url}?sw=${BUILD_ID}`, { cache: 'reload' }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('vault-') && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(new URL('./index.html', self.location).href, {
          ignoreSearch: true,
        }),
      ),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request);
    }),
  );
});
