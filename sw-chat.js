/* Gumzo 24 service worker: opens offline, shows call and message alerts. */
const VER = "g24-v3";
const SHELL = ["chat.html", "chat.webmanifest"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(VER).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))); });
self.addEventListener("activate", e => { e.waitUntil((async () => { const ks = await caches.keys(); await Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))); await self.clients.claim(); })()); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return; let u; try { u = new URL(r.url); } catch { return; }
  if (u.origin === self.location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(VER);
      const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()).catch(() => {}); return res; });
      const hit = () => c.match(r, { ignoreSearch: true }).then(m => m || (r.mode === "navigate" ? c.match("chat.html") : undefined));
      try {
        const res = await Promise.race([net, new Promise(ok => setTimeout(() => ok(null), 4000))]);
        if (res) return res;
        return (await hit()) || net;
      } catch { const m = await hit(); if (m) return m; return Response.error(); }
    })());
  } else if (u.hostname === "www.gstatic.com" && u.pathname.indexOf("/firebasejs/") === 0) {
    e.respondWith((async () => { const c = await caches.open(VER), m = await c.match(r); if (m) return m; const res = await fetch(r); if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone()).catch(() => {}); return res; })());
  }
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (list.some(c => c.visibilityState === "visible")) return;
    if (d.t === "call") {
      await self.registration.showNotification("📞 " + (d.n || "Someone") + " is calling you", { body: d.v ? "Video call. Tap to answer." : "Voice call. Tap to answer.", tag: "call", renotify: true, requireInteraction: true, vibrate: [500, 250, 500, 250, 500, 250, 500, 250, 500], data: { url: "chat.html" } });
    } else {
      await self.registration.showNotification(d.n || "Gumzo 24", { body: d.b || "New message", tag: "msg-" + (d.c || "x"), renotify: true, vibrate: [200, 100, 200], data: { url: "chat.html" } });
    }
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || "chat.html";
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) { if ("focus" in c) { try { await c.focus(); return; } catch {} } }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
