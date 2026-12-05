
// ========================================
// TASKCOMMAND
// Offline Service Worker
// Version 1.0
// ========================================

const CACHE_PREFIX = "taskcommand-";
const CACHE_NAME = "taskcommand-v1.0.0";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json"
];

// Install and cache application files

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

// Remove outdated application caches

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith(CACHE_PREFIX) &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Network-first loading with offline fallback

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    const scope = new URL(self.registration.scope);

    if (!url.pathname.startsWith(scope.pathname)) {
        return;
    }

    event.respondWith(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            try {
                const response = await fetch(request);

                if (response.ok) {
                    await cache.put(
                        request,
                        response.clone()
                    );
                }

                return response;

            } catch (error) {

                const cached = await cache.match(request);

                if (cached) return cached;

                if (request.mode === "navigate") {
                    const fallback = await cache.match(
                        "./index.html"
                    );

                    if (fallback) return fallback;
                }

                return new Response(
                    "TaskCommand is offline.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain"
                        }
                    }
                );
            }
        })()
    );
});
