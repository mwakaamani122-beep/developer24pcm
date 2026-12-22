// Developer 24PCM marketer app: network first, saved copy when offline.
const C = "d24-join-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add("join.html")).catch(() => {})); });
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const h = new URL(r.url).hostname;
  if (h.includes("firestore.googleapis.com") || h.includes("identitytoolkit") || h.includes("securetoken") || h.includes("googleapis.com")) return;
  const req = new URL(r.url).origin === location.origin ? new Request(r.url, { cache: "no-cache", credentials: "same-origin" }) : r;
  e.respondWith(fetch(req).then(res => { if (res && (res.ok || res.type === "opaque")) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(x => x || (r.mode === "navigate" ? caches.match("join.html") : undefined))));
});
