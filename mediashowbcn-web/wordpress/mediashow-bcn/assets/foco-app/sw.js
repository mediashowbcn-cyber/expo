// FOCO app: copia local para usarla sin cobertura
const V='foco-app-v12',CORE=['./','index.html','app.css?v=12','i18n.js?v=12', 'app.js?v=12','manifest.webmanifest','fonts/bebas-neue.woff2','fonts/work-sans.woff2','lib/maplibre-gl.js','lib/maplibre-gl.css','lib/pmtiles.js','lib/basemaps.js','data/planes.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;if(r.headers.has('range')||/\.(pmtiles|apk)(\?|$)/.test(r.url))return;
 const api=r.url.includes('/wp-json/')||r.url.includes('/data/');
 e.respondWith(api?fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r))
  :caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok&&new URL(r.url).origin===location.origin){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res})));});
