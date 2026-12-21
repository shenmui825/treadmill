// Service worker: app boleh dibuka tanpa internet.
// Halaman (index.html) guna rangkaian dahulu supaya versi baru sentiasa dimuat bila online;
// fail lain (ikon, manifest, klip suara) guna cache dahulu.
const CACHE = 'treadmill-v5';
const SHELL = ['./', 'index.html', 'laluan.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-v3-192.png', 'icon-maskable-v3-512.png'];
// suara ElevenLabs (satu fail per suara, semua token di dalamnya): dimuat awal supaya suara berfungsi tanpa internet
const VOICE = ['audio/lelaki.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)
    // klip tidak wajib: jika satu gagal, pemasangan tetap berjaya (app guna suara telefon)
    .then(() => Promise.all(VOICE.map(u => c.add(u).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // semakan versi (index.html?v=...) dan permintaan lain luar asal terus ke rangkaian, tidak disimpan
  if (req.method !== 'GET' || url.origin !== location.origin || url.search || req.cache === 'no-store') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  // kod peta: rangkaian dahulu supaya sentiasa sepadan dengan index.html
  if (url.pathname.endsWith('/laluan.js')) {
    e.respondWith(fetch(req, { cache: 'no-cache' })
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
