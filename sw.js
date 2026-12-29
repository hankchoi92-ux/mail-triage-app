// 최소 서비스 워커: 앱 껍데기만 캐시. 메일 데이터(API)는 절대 캐시하지 않는다.
const CACHE = 'mail-shell-v3';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match(e.request)));
});

// ── 웹 푸시: 서버가 보낸 최소 정보(보낸 사람·제목)만 표시. iOS는 푸시마다 반드시 알림을 띄워야 한다.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const setBadge = (typeof d.badge === 'number' && self.navigator && self.navigator.setAppBadge) ? (d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(() => {}) : Promise.resolve();
  e.waitUntil(Promise.all([setBadge, self.registration.showNotification(d.title || '📩 새 메일', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'new-mail', renotify: true,
    data: { url: d.url || './' }
  })]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.postMessage({ type: 'refresh' }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
