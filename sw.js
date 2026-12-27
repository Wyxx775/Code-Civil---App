const C="app-v1",F=["./","index.html","style.css","app.js","chat.js","manifest.json","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"no-store"}))))));
self.addEventListener("fetch",e=>{const r=e.request;
// les requêtes "no-store" (recherche de mise à jour) passent directement au réseau
if(r.method!=="GET"||r.cache==="no-store"||new URL(r.url).origin!==location.origin)return;
e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r)))});
