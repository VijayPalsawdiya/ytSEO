
const CACHE='ytseo-shell-ff7722c830db';
const FILES=[new URL('./',self.registration.scope).href,new URL('index.html',self.registration.scope).href,new URL('manifest.webmanifest',self.registration.scope).href,new URL('icon.svg',self.registration.scope).href,new URL('icon-192.png',self.registration.scope).href,new URL('icon-512.png',self.registration.scope).href,...["/ytSEO/assets/index-m0kaRzPq.js","/ytSEO/assets/index-D348fyn3.css"].map(p=>new URL(p,self.location.origin).href)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ytseo-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||e.request.headers.has('Authorization')||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('index.html',self.registration.scope).href,{ignoreVary:true}))));return;}
 if(FILES.includes(u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(u.href,{ignoreVary:true}).then(r=>r||fetch(e.request))));
});
