// Generate a versioned shell cache from the actual build. Never cache API or OAuth traffic.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const html=fs.readFileSync('dist/index.html','utf8');
const assets=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m=>m[1]);
const version=createHash('sha256').update(html+fs.readFileSync('scripts/pwa.mjs','utf8')).digest('hex').slice(0,12);
const sw=`
const CACHE='ytseo-shell-${version}';
const FILES=[new URL('./',self.registration.scope).href,new URL('index.html',self.registration.scope).href,new URL('manifest.webmanifest',self.registration.scope).href,new URL('icon.svg',self.registration.scope).href,new URL('icon-192.png',self.registration.scope).href,new URL('icon-512.png',self.registration.scope).href,...${JSON.stringify(assets)}.map(p=>new URL(p,self.location.origin).href)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ytseo-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||e.request.headers.has('Authorization')||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('index.html',self.registration.scope).href,{ignoreVary:true}))));return;}
 if(FILES.includes(u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(u.href,{ignoreVary:true}).then(r=>r||fetch(e.request))));
});
`;
fs.writeFileSync('dist/sw.js',sw);
