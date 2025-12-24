// service-worker.js
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// ここではネット優先。必要なら静的アセットのキャッシュ戦略を追記可。
self.addEventListener("fetch", (event) => {
  // デフォルト挙動に任せる
});