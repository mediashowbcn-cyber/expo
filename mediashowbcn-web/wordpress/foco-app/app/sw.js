// FOCO app v26: copia local para usarla sin cobertura (incluido «cómo vuelvo» con horarios, Nitbus, taxis y farmacias)
const V='foco-app-v29.0.0',CORE=['./','index.html','app.css?v=26','v25.css?v=26','v26.css?v=28.3.0','v27.css?v=29.0.0','v29.css?v=29.0.0','i18n.js?v=26','i18n-v25.js?v=26','i18n-v26.js?v=29.0','app.js?v=29.0.0','data/barris.json','manifest.webmanifest','fonts/bebas-neue.woff2','fonts/work-sans.woff2','lib/maplibre-gl.js','lib/maplibre-gl.css','lib/pmtiles.js','lib/basemaps.js','data/planes.json','data/metro-ultimo.json','data/transporte-ultimo.json','data/nitbus.json','data/taxi.json','data/farmacias.json','data/bicing.json','data/revista-n01.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;if(r.headers.has('range')||/\.(pmtiles|apk)(\?|$)|\/app\/puerta\//.test(r.url))return;
 if(!r.url.startsWith(self.location.origin)&&!/open-meteo|publicbikesystem/.test(r.url))return;
 const api=r.url.includes('/wp-json/')||r.url.includes('/data/')||r.url.includes('/app/entrada/')||/open-meteo|publicbikesystem/.test(r.url);
 e.respondWith(api?fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r))
  :caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok&&new URL(r.url).origin===location.origin){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res})));});
/* 98 · avisos: último metro programado y votos de grupos */
let T0=null,GR={ids:[],api:null};
self.addEventListener('message',e=>{const m=e.data||{};
 if(m.t==='alarm'){clearTimeout(T0);const d=m.at-Date.now();if(d>0&&d<6*3600e3)T0=setTimeout(()=>self.registration.showNotification('FOCO · Último metro',{body:m.body,icon:'icons/icon-192.png',tag:'metro',vibrate:[300,120,300],data:{u:'./?go=volver#noche'}}),d)}
 if(m.t==='grupos'){GR={ids:m.ids||[],api:m.api}}});
self.addEventListener('periodicsync',e=>{if(e.tag!=='foco-grupos'||!GR.api)return;e.waitUntil(Promise.all(GR.ids.slice(0,5).map(id=>fetch(GR.api+'/'+encodeURIComponent(id)).then(r=>r.json()).then(g=>{if(g&&g.n)return self.registration.showNotification('FOCO · '+(g.t||'Plan de grupo'),{body:g.n+' votos. Mira qué gana.',icon:'icons/icon-192.png',tag:'g-'+id,data:{u:'./#grupo-'+id}})}).catch(()=>{}))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow((e.notification.data&&e.notification.data.u)||'./'))});
