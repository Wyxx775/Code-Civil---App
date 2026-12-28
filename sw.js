const C="app-v29",F=["./","index.html","style.css","app.js","chat.js","manifest.json","logo.svg","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"no-store"}))))));
self.addEventListener("message",e=>{if(e.data?.type==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("app-v")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||r.cache==="no-store"||new URL(r.url).origin!==location.origin)return;e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const fresh=await fetch(r);if(fresh.ok)c.put(r,fresh.clone());return fresh;}));});
