// Keeps a copy of the app on the device so it opens without a connection.
// Recipes and groceries aren't handled here; they live in localStorage.

const CACHE_NAME = 'cookmark-v2';
const PAGE = '/index.html';
const EXTRAS = ['/manifest.json', '/favicon.ico', '/logo192.png'];
const MAX_WAIT_MS = 3000; // on a weak signal, open the saved copy after this long

async function download(path) {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res;
}

// Saves the current version and returns the files it needs. The page is saved
// last, so the saved copy never points at files that aren't there.
async function saveApp() {
  const cache = await caches.open(CACHE_NAME);
  const [page, manifest] = await Promise.all([
    download('/'),
    download('/asset-manifest.json').then(res => res.json()),
  ]);

  const html = await page.clone().text();
  if (!manifest.entrypoints.every(file => html.includes(file))) {
    throw new Error('Page and file list are from different versions');
  }

  const files = Object.values(manifest.files)
    .filter(file => file.startsWith('/static/') && !file.endsWith('.map'));

  // File names under /static/ change with their contents, so skip saved ones.
  await Promise.all(files.map(async file => {
    if (!(await cache.match(file))) await cache.put(file, await download(file));
  }));
  await Promise.all(EXTRAS.map(async file => {
    if (!(await cache.match(file))) {
      await download(file).then(res => cache.put(file, res)).catch(() => {});
    }
  }));

  await cache.put(PAGE, page);
  return files;
}

async function removeOldFiles(currentFiles) {
  const cache = await caches.open(CACHE_NAME);
  const keep = new Set([PAGE, ...EXTRAS, ...currentFiles]);
  const saved = await cache.keys();
  await Promise.all(saved
    .filter(request => !keep.has(new URL(request.url).pathname))
    .map(request => cache.delete(request)));
}

// Opens the newest version if it's ready in time, otherwise the saved one.
async function openApp(event) {
  const cache = await caches.open(CACHE_NAME);
  if (!(await cache.match(PAGE))) return fetch(event.request);

  const update = saveApp().catch(() => null);
  event.waitUntil(update); // a slow update still finishes in the background

  const timeout = new Promise(resolve => setTimeout(resolve, MAX_WAIT_MS, null));
  const files = await Promise.race([update, timeout]);
  // Only tidy up when opening the new version; the old one still needs its files.
  if (files) event.waitUntil(removeOldFiles(files));

  return cache.match(PAGE);
}

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(saveApp());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('cookmark-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Leave recipe imports and anything on other sites alone.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(openApp(event));
  } else if (url.pathname.startsWith('/static/') || EXTRAS.includes(url.pathname)) {
    event.respondWith(
      caches.match(url.pathname).then(saved => saved || fetch(request))
    );
  }
});
