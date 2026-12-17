const CACHE = "rtc-bus-v9";
const ASSETS = ["./", "./index.html", "./style.css", "./script.js",
  "./manifest.webmanifest", "./images/college.jpg", "./images/campus.jpg",
  "./images/bus.jpg", "./images/logo.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", (event) => {
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
