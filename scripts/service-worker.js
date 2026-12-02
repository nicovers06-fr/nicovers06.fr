const version = __BUILD_VERSION__;
const precache = __PRECACHE_FILES__;
const mediaVersions = __MEDIA_VERSIONS__;
const scope = self.registration.scope;
const prefix = `nicovers-pwa:${scope}:`;
const shellCache = `${prefix}shell:${version}`;
const mediaCache = `${prefix}media`;
const xrCache = `${prefix}xr-models`;
const downloads = new Map();

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(shellCache);
    try {
      await cache.addAll(precache.map(path => new Request(new URL(path, scope), { cache: 'reload' })));
      const app = await cache.match(new URL('index.html', scope));
      if (!(await app?.text())?.includes(`name="app-build" content="${version}"`)) {
        throw new Error('Le document HTML et le service worker proviennent de builds différents.');
      }
    } catch (error) {
      await caches.delete(shellCache);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const shells = (await caches.keys()).filter(key => key.startsWith(`${prefix}shell:`) && key !== shellCache);
    // Keep the previous build available for tabs awaiting the refresh button.
    await Promise.all(shells.slice(0, -1).map(key => caches.delete(key)));
    const videos = await caches.open(mediaCache);
    await Promise.all((await videos.keys()).map(key => {
      const url = new URL(key.url);
      const path = url.href.slice(scope.length).split('?')[0];
      if (mediaVersions[path] !== url.searchParams.get('revision')) return videos.delete(key);
    }));
    await self.clients.claim();
  })());
});

function mediaKey(url, revision) {
  const key = new URL(url);
  key.search = '';
  key.searchParams.set('revision', revision);
  return key.href;
}

function downloadMedia(url, revision) {
  const key = mediaKey(url, revision);
  if (!downloads.has(key)) {
    const download = (async () => {
      const cache = await caches.open(mediaCache);
      if (await cache.match(key)) return;
      const response = await fetch(url, { cache: 'no-cache' });
      if (response.status === 200) await cache.put(key, response);
    })();
    downloads.set(key, download.finally(() => downloads.delete(key)));
  }
  return downloads.get(key);
}

self.addEventListener('message', event => {
  if (event.data?.type === 'get-version') {
    event.ports[0]?.postMessage(version);
  }
  if (event.data?.type === 'cache-media' && typeof event.data.path === 'string') {
    const url = new URL(event.data.path, scope);
    if (!url.href.startsWith(scope)) return;
    const revision = mediaVersions[url.href.slice(scope.length)];
    if (revision) event.waitUntil(downloadMedia(url, revision).catch(() => {}));
  }
});

async function serveMedia(request, revision) {
  const cache = await caches.open(mediaCache);
  const stored = await cache.match(mediaKey(request.url, revision));
  if (!stored) {
    try { return await fetch(request); }
    catch { return new Response('Vidéo non enregistrée hors ligne.', { status: 503 }); }
  }
  const header = request.headers.get('range');
  if (!header) return stored;
  const blob = await stored.blob();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(blob.size - 1, Number(match[2])) : blob.size - 1;
  if (!match || (!match[1] && !match[2]) || start > end || start >= blob.size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${blob.size}` } });
  }
  return new Response(blob.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': stored.headers.get('Content-Type') || 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Content-Range': `bytes ${start}-${end}/${blob.size}`,
    'Content-Length': String(end - start + 1),
  } });
}

async function serveNavigation(request, url) {
  const relativePath = url.pathname.slice(new URL(scope).pathname.length);
  if (relativePath === '' || relativePath === 'index.html') {
    // Serve the HTML that was installed with this worker. The server may
    // still return an older HTML response while caches or mirrors catch up.
    const cache = await caches.open(shellCache);
    const app = await cache.match(new URL('index.html', scope));
    if (app) return app;
  }

  try {
    return await fetch(request, { cache: 'no-cache' });
  } catch {
    const cache = await caches.open(shellCache);
    url.search = '';
    if (url.pathname.endsWith('/')) url.pathname += 'index.html';
    const page = await cache.match(url);
    if (page) return page;
    const directoryIndex = await cache.match(`${url.href}/index.html`);
    if (directoryIndex) return Response.redirect(`${url.href}/`);
    return await cache.match(new URL('offline.html', scope));
  }
}

async function serveAsset(request) {
  const cache = await caches.open(shellCache);
  const current = await cache.match(request, { ignoreSearch: true });
  if (current) return current;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) return fresh;
    const previous = await oldAsset(request);
    return previous ?? fresh;
  } catch {
    return await oldAsset(request) ?? Response.error();
  }
}

async function oldAsset(request) {
  const shells = (await caches.keys()).filter(key => key.startsWith(`${prefix}shell:`) && key !== shellCache);
  for (const key of shells.reverse()) {
    const hit = await (await caches.open(key)).match(request, { ignoreSearch: true });
    if (hit) return hit;
  }
}

async function serveXRModel(request) {
  const cache = await caches.open(xrCache);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone()).catch(() => {});
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) {
    if (url.origin === 'https://cdn.jsdelivr.net'
      && url.pathname.startsWith('/npm/@webxr-input-profiles/assets@1.0/dist/profiles/')
      && url.pathname.endsWith('.glb')) event.respondWith(serveXRModel(request));
    return;
  }
  const path = url.href.slice(scope.length).split('?')[0];
  if (path === 'sw.js') return;
  if (Object.hasOwn(mediaVersions, path)) {
    event.respondWith(serveMedia(request, mediaVersions[path]));
  } else if (request.mode === 'navigate') {
    event.respondWith(serveNavigation(request, url));
  } else {
    event.respondWith(serveAsset(request));
  }
});
