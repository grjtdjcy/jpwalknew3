// 日语随身听 - Service Worker
// 缓存策略：安装时缓存所有静态资源，运行时网络优先

const CACHE_NAME = 'jp-walkman-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/vite.svg',
];

// 安装：缓存核心资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// 激活：清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

// 请求：缓存优先（App Shell），JS/CSS 网络优先
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API 类请求走网络
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 静态资源：缓存优先
  if (STATIC_ASSETS.includes(url.pathname) || url.pathname === '/') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        return cached || fetch(event.request);
      })
    );
    return;
  }

  // JS/CSS/图片：网络优先，失败时用缓存（仅 GET 请求）
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(event.request);
        if (event.request.method === 'GET') {
          const clone = response.clone();
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, clone);
        }
        return response;
      } catch {
        return caches.match(event.request);
      }
    })()
  );
});
