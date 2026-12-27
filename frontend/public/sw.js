// Free Service Worker for Chai Pe Charcha native browser notifications
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsArr) => {
      for (const client of clientsArr) {
        if ("focus" in client) {
          client.focus();
          if (targetUrl && "navigate" in client) {
            try {
              const next = new URL(targetUrl, self.location.origin).href;
              return client.navigate(next);
            } catch {
              return client;
            }
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { title: "Chai Pe Charcha", body: event.data.text() };
  }
  const title = data.title || "Chai Pe Charcha";
  const options = {
    body: data.body || "",
    icon: "/icon-192x192.png",
    badge: "/favicon-96x96.png",
    tag: data.tag || "cpc-notification",
    data: { url: data.route || "/" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
