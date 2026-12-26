{
/* FOCO Barcelona · app v2. Datos: data/*.json o, en WordPress, window.FOCO_API = '/wp-json/foco/v1/' */
const API = window.FOCO_API || 'data/', url = n => API + n + (window.FOCO_API ? '' : '.json');
const WA = '34615782087', WA_TXT = '615 78 20 87';
const EMBED = window.top !== window; // dentro de un visor (vista previa): sin ubicación ni avisos
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };

const GROUPS = [
  { id: 'salas', n: 'Salas y clubs', cats: ['Sala / club', 'Espacio de eventos', 'Teatro / espacio', 'Cine / cultura'], img: 'backstage' },
  { id: 'cocteles', n: 'Cócteles', cats: ['Coctelería'], img: 'planes-para-dos' },
  { id: 'bares', n: 'Bares y vinos', cats: ['Bar', 'Bar de vinos', 'Bar / restaurante'], img: 'cronica-amanecer' },
  { id: 'cenar', n: 'Cenar tarde', cats: ['Restaurante', 'Mercado'], img: 'gastronomia' },
  { id: 'cafes', n: 'Cafés', cats: ['Café', 'Café / galería'], img: 'moda' },
  { id: 'hoteles', n: 'Hoteles', cats: ['Hotel', 'Hostel'], img: 'arquitectura' },
  { id: 'otros', n: 'Discos y tattoo', cats: ['Tienda de discos', 'Tatuaje'], img: 'entrevista-tecnico' }];
const groupOf = c => GROUPS.find(g => g.cats.includes(c)) || GROUPS[0];
const imgOf = (l, w = 720) => l.img || `img/${groupOf(l.c).img}-${w}.webp`;

let L = [], EV = [], PL = [], ADS = [], AR = [], NW = [];
let favs = new Set(store.get('foco.favs', []));
const byId = id => L.find(l => l.id === id);

/* ---------- fechas (hora local) ---------- */
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) };
const today = new Date(); today.setHours(0, 0, 0, 0);
const cap = s => s[0].toUpperCase() + s.slice(1);
const fmtLong = d => cap(d.toLocaleDateString({ ca: 'ca-ES', en: 'en-GB' }[window.FOCO_LANG] || 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));

/* ---------- distancias ---------- */
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)) };
const walk = (a, b) => Math.max(1, Math.round(km(a, b) * 1.3 * 1000 / 80)); // ≈ 80 m/min, 30 % más que en línea recta

/* ---------- agenda de muestra ---------- */
function sampleEvents() {
  const T = { salas: [['DJ set: house y disco', '00:30'], ['Concierto: indie de aquí', '21:00'], ['Noche de techno', '01:00'], ['Jam session abierta', '22:30'], ['Directo: soul y funk', '21:30']],
    cocteles: [['Carta nueva de cócteles', '20:00'], ['Vinilos y copas', '22:00']], bares: [['Vermut y vinilos', '19:30'], ['Cata de vinos naturales', '20:30']], cenar: [['Cocina abierta hasta tarde', '23:00']] };
  const pick = (a, i) => a[i % a.length], out = [];
  for (let d = 0; d < 14; d++) {
    const day = new Date(today); day.setDate(day.getDate() + d);
    const wd = day.getDay(), n = wd === 5 || wd === 6 ? 7 : wd === 0 ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const g = i < Math.ceil(n * .55) ? 'salas' : pick(['cocteles', 'bares', 'cenar'], i + d), pool = L.filter(l => groupOf(l.c).id === g);
      if (!pool.length) continue;
      const l = pool[(d * 7 + i * 3) % pool.length], [t, h] = pick(T[g], d + i);
      out.push({ id: `ex-${d}-${i}`, f: dayKey(day), h, t, l: l.id, ex: true });
    }
  }
  return out;
}
const REAL = [
  { id: 'foco-n01', f: '2027-02-03', h: '10:00', t: 'Sale FOCO Nº 01', d: 'Recógela gratis en los puntos FOCO de toda la ciudad.', img: 'img/portada-720.webp', real: true },
  { id: 'foco-session-01', f: '2027-03-18', h: '20:30', t: 'FOCO Session #01', d: 'La primera noche de FOCO, producida por Media Show BCN. Aforo de 90 personas. El lugar se anuncia con la invitación.', img: 'img/backstage-1280.webp', real: true }];

const SIN_METRO = new Set(['Banc', 'Bordeta', 'Correus', 'Ferran', 'Gaudí', 'MNAC', 'Eixample Nord', 'Sant Feliu-Consell Comarcal']); // cerradas o sin abrir: no se puede ir
async function load() {
  const [l, e, p] = await Promise.all([
    fetch(url('locales')).then(r => r.json()),
    fetch(url('eventos')).then(r => r.ok ? r.json() : []).catch(() => []),
    fetch(url('planes')).then(r => r.ok ? r.json() : []).catch(() => []),
    fetch(url('metro')).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { MT = (Array.isArray(a) ? a : []).filter(s => !SIN_METRO.has(s.n)) }),
    fetch(url('anuncios')).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { ADS = Array.isArray(a) ? a : [] }),
    fetch(url('articulos')).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { AR = Array.isArray(a) ? a : [] }),
    fetch(url('noticias')).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { NW = Array.isArray(a) ? a : [] })]);
  L = l; PL = p.filter(x => x.paradas.every(s => byId(s.l)));
  EV = [...REAL, ...(e.length ? e : sampleEvents())].sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h));
}

/* ---------- navegación ---------- */
const TABS = ['noche', 'planes', 'mapa', 'explorar', 'revista', 'guardados'];
function route() {
  const t = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'noche';
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  $$('#tabs a').forEach(a => a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (t === 'mapa') initMap(); else if (route.plan) clearRoute();
  if (t === 'guardados') renderFavs();
  $('#ticker').classList.toggle('on', t === 'noche');
}
$$('.view').forEach(v => v.addEventListener('scroll', () => v.classList.toggle('scrolled', v.scrollTop > 24), { passive: true }));

/* ---------- tarjetas ---------- */
const card = l => `<button class="vc" type="button" data-l="${esc(l.id)}"><div class="ph"><img src="${esc(imgOf(l))}" alt="" loading="lazy">${l.foco ? '<span class="tag">En FOCO Nº 01</span>' : ''}</div><div class="tx"><h4>${esc(l.n)}</h4><p>${esc(l.c)} · ${esc(l.b)}</p></div></button>`;
const row = (l, n) => `<button class="row" type="button" data-l="${esc(l.id)}">${n ? `<span class="n">${n}</span>` : `<img src="${esc(imgOf(l))}" alt="" loading="lazy">`}<div><h4>${esc(l.n)}</h4><p>${esc(l.c)} · ${esc(l.b)}</p></div></button>`;
const planCard = p => `<button class="pc" type="button" data-plan="${esc(p.id)}"><img src="img/${esc(p.img)}-720.webp" alt="" loading="lazy"><div class="in"><span class="tag">${esc(p.para)} · ${esc(p.dur)} · ${esc(p.precio)}</span><h4>${esc(p.t)}</h4><p>${esc(p.d)}</p><ol>${p.paradas.map((s, i) => `<li>${i + 1}. ${esc(byId(s.l).n)}</li>`).join('')}</ol></div></button>`;

/* ---------- PUBLICIDAD: marcas (data/anuncios.json o WordPress) y Google AdSense ---------- */
// Formato de cada anuncio de marca: { id, marca, tipo: 'nativo'|'banner'|'video'|'lista', t, d, img, video, url, cta, donde: ['noche','agenda','planes','explorar','local'], lista, desde, hasta }
const GADS = window.FOCO_ADSENSE || null; // { client: 'ca-pub-…', slot: '…' } se pone en index.html cuando haya cuenta de AdSense
const adOn = a => { const k = dayKey(today); return (!a.desde || a.desde <= k) && (!a.hasta || a.hasta >= k) };
const adsFor = place => ADS.filter(a => adOn(a) && (a.donde || []).includes(place) && a.tipo !== 'lista');
const utm = (u, a, place) => { try { const x = new URL(u); x.searchParams.set('utm_source', 'foco_app'); x.searchParams.set('utm_medium', place); x.searchParams.set('utm_campaign', a.id); return x.href } catch { return u } };
let gadsLoaded = false;
function loadGads() {
  if (!GADS || EMBED || gadsLoaded) return; gadsLoaded = true;
  const sc = document.createElement('script'); sc.async = true; sc.crossOrigin = 'anonymous';
  sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(GADS.client); document.head.append(sc);
}
let adTurn = 0;
function adSlot(place, wide, brandOnly) {
  const list = adsFor(place), a = list.length ? list[(adTurn++ + today.getDate()) % list.length] : null;
  if (a) {
    const href = esc(utm(a.url || '#', a, place)), media = a.tipo === 'video' && a.video
      ? `<video src="${esc(a.video)}" ${a.img ? `poster="${esc(a.img)}"` : ''} muted playsinline loop preload="none" data-autoplay></video>` : a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy">` : '';
    return `<a class="ad ad-${esc(a.tipo || 'nativo')}${wide ? ' wide' : ''}" href="${href}" target="_blank" rel="noopener sponsored" data-ad="${esc(a.id)}"><span class="adl">Publicidad · ${esc(a.marca)}</span>${media ? `<div class="am">${media}</div>` : ''}<div class="at"><b>${esc(a.t)}</b>${a.d ? `<p>${esc(a.d)}</p>` : ''}<span class="acta">${esc(a.cta || 'Ver más')}</span></div></a>`;
  }
  if (brandOnly) return '';
  if (GADS && !EMBED) { loadGads(); return `<div class="ad ad-google"><span class="adl">Publicidad</span><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(GADS.client)}" data-ad-slot="${esc(GADS.slot || '')}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>` }
  return `<button type="button" class="ad ad-casa" data-open="anunciate"><span class="adl">Espacio publicitario</span><div class="at"><b>Tu marca, aquí</b><p>Llega a la gente que sale esta noche en Barcelona. Nativo, banner o vídeo.</p><span class="acta">Anúnciate en FOCO</span></div></button>`;
}
function fillAds(root = document) {
  $$('.ad-google ins.adsbygoogle:not([data-done])', root).forEach(i => { i.dataset.done = 1; try { (window.adsbygoogle = window.adsbygoogle || []).push({}) } catch {} });
  $$('video[data-autoplay]', root).forEach(v => vio.observe(v));
}
const vio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !RM) v.play().catch(() => {}); else v.pause() }), { threshold: .4 }) : { observe() {} };
document.addEventListener('click', e => { if (e.target.closest('.ad-casa')) openForm() });
const listSponsor = id => ADS.find(a => adOn(a) && a.tipo === 'lista' && a.lista === id);

/* ---------- ANIMACIÓN ---------- */
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rio = 'IntersectionObserver' in window && !RM ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' }) : null;
function reveal(root = document) {
  if (!rio) return;
  $$('.vc,.pc,.lc,.slot,.row,.ad,.sh,.gust,.chips.wrap', root).forEach((el, i) => { if (el.dataset.rv) return; el.dataset.rv = 1; el.classList.add('rvl'); el.style.setProperty('--d', (i % 6) * 55 + 'ms'); rio.observe(el) });
}

/* ---------- ESTA NOCHE ---------- */
let selDay = dayKey(today), selWhen = 'hoy', selTipo = '';
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x };
function whenRange(w) {
  if (w === 'hoy') return [today, today];
  if (w === 'manana') return [addD(today, 1), addD(today, 1)];
  if (w === 'finde') { const wd = today.getDay(), toFri = wd === 0 ? -2 : wd === 6 ? -1 : 5 - wd; return [addD(today, Math.max(0, toFri)), addD(today, wd === 0 ? 0 : 7 - wd)] }
  return [today, addD(today, 6)];
}
const WHEN = [['hoy', 'Hoy'], ['manana', 'Mañana'], ['finde', 'Este finde'], ['semana', '7 días']];
const TIPOS = [['', 'Todo'], ['salas', 'Música y clubs'], ['cocteles', 'Copas'], ['bares', 'Bares y vinos'], ['cenar', 'Cenar'], ['gratis', 'Gratis']];
const isFree = e => /gratis|free|^0\s*€?$/i.test((e.p || '').trim());
function renderNoche() {
  $('#hoy').textContent = fmtLong(today);
  hClock();
  const h = new Date().getHours();
  $('#saludo').textContent = h < 6 ? 'todavía es de noche' : h < 14 ? 'esto es lo de esta noche' : h < 20 ? 'la noche se prepara' : 'la ciudad ya se enciende';
  const hero = REAL.find(e => fromKey(e.f) >= today) || REAL[REAL.length - 1], hd = fromKey(hero.f), days = Math.round((hd - today) / 864e5);
  const vid = !RM && !(navigator.connection && navigator.connection.saveData);
  const other = REAL.filter(e => e !== hero && fromKey(e.f) >= today), rep = AR.find(a => a.id === 'reportaje-barrios'), bAd = adsFor('destacado')[0];
  const slides = [`<article class="hero slide" data-fe="${esc(hero.id)}" tabindex="0"><img src="${hero.img}" alt="">${vid ? '<video class="hv" src="vid/noche.mp4" poster="vid/noche.jpg" muted playsinline loop autoplay preload="metadata" aria-hidden="true"></video>' : ''}<div class="in"><span class="tag">${days > 0 ? `Faltan ${days} días` : days === 0 ? 'Hoy' : 'FOCO'}</span><h2>${esc(hero.t)}</h2><p>${esc(fmtLong(hd))} · ${esc(hero.d)}</p></div></article>`,
    ...other.map(e => `<article class="hero slide" data-fe="${esc(e.id)}" tabindex="0"><img src="${esc(e.img)}" alt="" loading="lazy"><div class="in"><span class="tag">${esc(fmtLong(fromKey(e.f)))}</span><h2>${esc(e.t)}</h2><p>${esc(e.d)}</p></div></article>`),
    ...(rep ? [`<article class="hero slide" data-art="${esc(rep.id)}" tabindex="0"><img src="img/${esc(rep.img)}-1280.webp" alt="" loading="lazy"><div class="in"><span class="tag">${esc(rep.tipo)} · ${rep.min} min</span><h2>${esc(rep.t)}</h2><p>${esc(rep.d)}</p></div></article>`] : []),
    bAd ? `<a class="hero slide" href="${esc(utm(bAd.url || '#', bAd, 'destacado'))}" target="_blank" rel="noopener sponsored"><img src="${esc(bAd.img || '')}" alt="" loading="lazy"><span class="adl">Publicidad · ${esc(bAd.marca)}</span><div class="in"><h2>${esc(bAd.t)}</h2>${bAd.d ? `<p>${esc(bAd.d)}</p>` : ''}</div></a>`
      : `<article class="hero slide casa" data-open="anunciate" tabindex="0"><img src="img/gastronomia-1280.webp" alt="" loading="lazy"><span class="adl">Espacio publicitario</span><div class="in"><span class="tag">Portada de la app</span><h2>Tu marca, en la portada</h2><p>El sitio más visto de FOCO. Imagen o vídeo a pantalla completa.</p></div></article>`];
  $('#ftrack').innerHTML = slides.join('');
  $('#fdots').innerHTML = slides.map((_, i) => `<button type="button" aria-label="Destacado ${i + 1}" ${i ? '' : 'aria-current="true"'} data-fd="${i}"></button>`).join('');
  const hv = $('#ftrack .hv'); if (hv) { hv.addEventListener('playing', () => hv.classList.add('ok'), { once: true }); hv.play().catch(() => {}) }
  renderStories(); renderHomeExtras();
  const wd = today.getDay();
  $('#noche-planes').innerHTML = [...PL.slice(wd % PL.length), ...PL.slice(0, wd % PL.length)].map(planCard).join('');
  $('#ad-noche').innerHTML = adSlot('noche', true);
  $('#ad-noche2').innerHTML = adsFor('noche').length > 1 ? `<h3 class="sh">Destacados<small>Publicidad</small></h3><div class="rail ads">${adsFor('noche').map(() => adSlot('noche', false, true)).join('')}</div>` : '';
  const up = EV.filter(e => e.f >= dayKey(today)).slice(0, 8);
  const tk = up.map(e => { const l = byId(e.l); return `<span>${esc(e.f === dayKey(today) ? 'Hoy' : DIAS[fromKey(e.f).getDay()])} ${esc(e.h)} · ${esc(e.t)}${l ? ' · ' + esc(l.n) : ''}</span>` }).join('<i>✦</i>');
  $('#ticker').innerHTML = up.length ? `<div class="tk">${tk}<i>✦</i>${tk}<i>✦</i></div>` : '';
  $('#dias').innerHTML = WHEN.map(([k, n]) => `<button class="chip" role="tab" type="button" aria-selected="${selWhen === k}" data-w="${k}">${n}</button>`).join('');
  $('#tipos').innerHTML = TIPOS.map(([k, n]) => `<button class="chip sm" type="button" aria-pressed="${selTipo === k}" data-t="${k}">${n}</button>`).join('');
  const [a, b] = whenRange(selWhen).map(dayKey);
  const evs = EV.filter(e => e.f >= a && e.f <= b && (!selTipo || (selTipo === 'gratis' ? isFree(e) : selTipo === 'salas' && e.mus || byId(e.l) && groupOf(byId(e.l).c).id === selTipo)));
  let lastF = '';
  let nI = 0;
  $('#agenda').innerHTML = evs.length ? evs.map(e => { const adh = ++nI === 4 ? adSlot('agenda', false, true) : ''; const l = byId(e.l), head = a !== b && e.f !== lastF ? `<h4 class="dayh">${esc(fmtLong(fromKey(e.f)))}</h4>` : ''; lastF = e.f; return `${head}<div class="slot" role="button" tabindex="0" data-e="${esc(e.id)}"><time>${esc(e.h)}</time><div><h3>${esc(e.t)}</h3><p>${l ? esc(l.n) + ' · ' + esc(l.b) : esc(e.d || '')}</p><div class="tags">${l ? `<span class="tag dim">${esc(groupOf(l.c).n)}</span>` : ''}${e.p ? `<span class="tag dim">${esc(e.p)}</span>` : ''}${e.s ? `<span class="tag dim">${esc(e.s)}</span>` : ''}${e.ex ? '<span class="tag ex">Ejemplo</span>' : '<span class="tag">FOCO</span>'}</div></div></div>${adh}` }).join('') : '<p class="empty">No hay planes con esos filtros. Prueba con «7 días» o «Todo».</p>';
  const sl = $$('#agenda .slot'); sl.forEach((x, i) => x.classList.toggle('xtra', i >= 5 && !agOpen));
  $$('#agenda .dayh').forEach(hd => { let n = hd.nextElementSibling; while (n && !n.classList.contains('slot')) n = n.nextElementSibling; hd.classList.toggle('xtra', !!n && n.classList.contains('xtra')) });
  $('#agmore').hidden = agOpen || sl.length <= 5; $('#agmore').textContent = `Ver toda la agenda (${sl.length})`;
  $('#agn').textContent = evs.length ? `${evs.length} planes` : '';
  renderAhora(); renderParaTi(); fillAds($('#v-noche')); reveal($('#v-noche'));
}
function hClock() { const d = new Date(); $('#hclock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
setInterval(hClock, 30000);
let agOpen = false;
$('#agmore').onclick = () => { agOpen = true; renderNoche() };
function renderAhora() { // lo útil de un vistazo: hora, metro, planes de hoy
  const d = new Date(), H = d.getHours() + d.getMinutes() / 60, day = H >= 6 && H < 19, h = H < 6 ? H + 24 : Math.max(22, H);
  const hot = L.filter(l => l.lat && actOf(l, h) > .6).length, m = metroAt(nowHH(d)), k = dayKey(d), nHoy = EV.filter(e => e.f === k).length;
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  $('#ahora').innerHTML = `<button type="button" class="ah1 hot" data-ah="noche"><small>Ahora · ${hm}</small><b>${day ? 'Esta noche' : 'En vivo'}</b><span>${hot} sitios con ambiente${day ? ' hacia las 22h' : ''}</span></button>
    <button type="button" class="ah1 ${m.open ? 'ok' : 'no'}" data-ah="metro"><small>Volver a casa</small><b>${m.open ? (m.end ? `Metro hasta las ${hh(m.end)}` : 'Metro toda la noche') : 'Sin metro: Nitbus'}</b><span>Estaciones y rutas</span></button>
    <button type="button" class="ah1" data-ah="agenda"><small>Hoy</small><b>${nHoy ? `${nHoy} ${nHoy === 1 ? 'plan' : 'planes'}` : 'Planes FOCO'}</b><span>${nHoy ? 'Ver la agenda' : 'Próximos días'}</span></button>`;
}
$('#ahora').addEventListener('click', e => {
  const b = e.target.closest('[data-ah]'); if (!b) return; const k = b.dataset.ah;
  if (k === 'agenda') { $('#h-agenda').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); return }
  location.hash = 'mapa'; const go = () => { if (map && map.getSource('amb')) { if (k === 'noche') setMode('noche'); else openVolver() } else setTimeout(go, 400) }; setTimeout(go, 200);
});
$('#dias').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) { selWhen = b.dataset.w; renderNoche() } });
$('#tipos').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { selTipo = b.dataset.t; renderNoche() } });

/* ---------- PORTADA: destacados, accesos, noticias, artículos ---------- */
const ft = $('#ftrack'); let fTimer = null, fUser = false;
const fStep = () => (ft.children[1] ? ft.children[1].offsetLeft - ft.children[0].offsetLeft : ft.clientWidth) || 1, fIdx = () => Math.round(ft.scrollLeft / fStep());
ft.addEventListener('scroll', () => { const i = fIdx(); $$('#fdots button').forEach((b, j) => j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')) }, { passive: true });
['pointerdown', 'touchstart', 'focusin'].forEach(ev => ft.addEventListener(ev, () => { fUser = true }, { passive: true }));
$('#fdots').addEventListener('click', e => { const b = e.target.closest('[data-fd]'); if (b) { fUser = true; ft.scrollTo({ left: +b.dataset.fd * fStep(), behavior: RM ? 'auto' : 'smooth' }) } });
if (!RM) fTimer = setInterval(() => { if (fUser || document.hidden || !$('#v-noche').classList.contains('on')) return; const n = ft.children.length, i = (fIdx() + 1) % n; ft.scrollTo({ left: i * fStep(), behavior: 'smooth' }) }, 6500);
ft.addEventListener('click', e => {
  const s = e.target.closest('[data-fe]'); if (s) { openEvent(REAL.find(x => x.id === s.dataset.fe)); return }
  const a = e.target.closest('[data-art]'); if (a) openArticle(AR.find(x => x.id === a.dataset.art));
});
const STORIES = [['conc', 'Conciertos', '', 'i-music', 'c1'], ['volver', 'Volver', '', 'i-metro', 'c2'], ['safe', 'Ocio seguro', '', 'i-heart', 'c4'], ['#planes', 'Planes', 'planes-para-dos'], ['#mapa', 'Mapa', 'arquitectura'], ['dado', 'Sorpréndeme', '', 'i-dice', 'c3'], ['cat:cocteles', 'Cócteles', '', 'i-glass', 'c4'], ['cat:cenar', 'Cenar', '', 'i-fork', 'c5'], ['news', 'Noticias', 'agenda'], ['arts', 'Artículos', 'reportaje-calle'], ['lists', 'Listas', 'backstage'], ['barrios', 'Barrios', 'cronica-amanecer'], ['#revista', 'Revista', 'portada'], ['form', 'Anúnciate', 'gastronomia']];
function renderStories() { $('#stories').innerHTML = STORIES.map(([k, n, img, ic, cl]) => `<button type="button" class="st" data-go="${k}"><span class="ring">${ic ? `<i class="sti ${cl}"><svg><use href="#${ic}"/></svg></i>` : `<img src="img/${img}-720.webp" alt="" loading="lazy">`}</span><small>${n}</small></button>`).join('') }
const onMap = fn => { location.hash = 'mapa'; const go = () => { if (map && map.getSource('amb')) fn(); else setTimeout(go, 400) }; setTimeout(go, 200) };
$('#stories').addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return; const k = b.dataset.go;
  if (k[0] === '#') location.hash = k.slice(1); else if (k === 'form') openForm();
  else if (k === 'conc') { selWhen = 'hoy'; selTipo = 'salas'; agOpen = false; renderNoche(); $('#h-agenda').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }) }
  else if (k === 'volver') onMap(openVolver);
  else if (k === 'safe') openSafe();
  else if (k === 'dado') onMap(surprise);
  else if (k.startsWith('cat:')) { selCat = k.slice(4); $('#q').value = ''; renderExplorar(); location.hash = 'explorar' }
  else { const t = { news: '#h-news', arts: '#h-arts', lists: '#h-desc', barrios: '#h-desc' }[k]; if (k === 'lists' || k === 'barrios') descSeg(k); $(t)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }) }
});
const newsCard = n => `<button type="button" class="nc" data-news="${esc(n.id)}"><img src="${esc(n.img)}" alt="" loading="lazy"><span class="tag">Noticia FOCO</span><b>${esc(n.t)}</b><small>${esc(n.cta)}</small></button>`;
const artCard = a => `<button type="button" class="ac" data-art="${esc(a.id)}"><img src="img/${esc(a.img)}-720.webp" alt="" loading="lazy"><div><span class="tag dim">${esc(a.tipo)} · ${a.min} min</span><h4>${esc(a.t)}</h4><p>${esc(a.d)}</p></div></button>`;
const BIMG = ['reportaje-calle', 'cronica-amanecer', 'arquitectura', 'backstage', 'planes-para-dos', 'agenda', 'gastronomia', 'moda', 'entrevista-tecnico'];
const listRow = x => `<button class="drow" type="button" data-list="${x.id}"><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><em>${x.f().length}</em></button>`;
const barrioChip = ([b, n]) => `<button class="chip" type="button" data-barrio="${esc(b)}">${esc(b)} <small>${n}</small></button>`;
function descSeg(k) { $$('#h-desc [data-ds]').forEach(b => b.setAttribute('aria-selected', b.dataset.ds === k)); $('#hlists').hidden = k !== 'lists'; $('#hbarrios').hidden = k !== 'barrios' }
$('#h-desc .dseg').addEventListener('click', e => { const b = e.target.closest('[data-ds]'); if (b) descSeg(b.dataset.ds) });
function renderHomeExtras() {
  $('#news').innerHTML = NW.map(newsCard).join('');
  $('#arts').innerHTML = AR.map(artCard).join('');
  $('#hlists').innerHTML = LISTAS.map(listRow).join('');
  const bars = Object.entries(L.reduce((o, l) => (o[l.b] = (o[l.b] || 0) + 1, o), {})).filter(([b, n]) => n >= 5 && b !== 'Barcelona').sort((a, b) => b[1] - a[1]);
  $('#hbarrios').innerHTML = bars.map(barrioChip).join('');
  $('#h-news').hidden = !NW.length; $('#h-arts').hidden = !AR.length;
}
function openNews(n) {
  openSheet(`<div class="sp"><div class="ph"><img src="${esc(n.img.replace('-720', '-1280'))}" alt=""></div><div class="bd"><span class="tag">Noticia FOCO</span>
    <h2 id="s-title">${esc(n.t)}</h2><p class="meta">${esc(fmtLong(fromKey(n.f)))}</p><p>${esc(n.d)}</p>
    <button type="button" class="btn" data-nact="${esc(n.id)}">${esc(n.cta)}</button>
    <button type="button" class="btn ghost" data-share="n:${esc(n.id)}"><svg><use href="#i-share"/></svg>Compartir</button></div></div>`);
}
function newsAction(n) {
  const a = n.accion || '';
  if (a === 'leer') { closeSheet(); location.hash = 'revista'; openReader(0) }
  else if (a === 'form') openForm();
  else if (a.startsWith('wa:')) open(`https://wa.me/${WA}?text=${encodeURIComponent(a.slice(3))}`, '_blank', 'noopener');
  else if (a[0] === '#') { closeSheet(); location.hash = a.slice(1) }
}
/* ---------- ARTÍCULOS (de la revista) ---------- */
function artBody(a) {
  const blocks = (a.b || []).map(x => x.p ? `<p>${esc(x.p)}</p>` : x.h ? `<h3 class="ah">${esc(x.h)}</h3>` : x.q ? `<p class="aq">${esc(x.q)}</p>` : x.quote ? `<blockquote>«${esc(x.quote)}»</blockquote>` : x.li ? `<ul class="al">${x.li.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : x.li2 ? `<div class="tline"><time>${esc(x.li2[0])}</time><div><b>${esc(x.li2[1])}</b><p>${esc(x.li2[2])}</p></div></div>` : '');
  if (blocks.length > 4) blocks.splice(Math.ceil(blocks.length / 2), 0, adSlot('articulo'));
  const top = a.top ? `<ol class="top">${a.top.map((t, i) => `<li ${t.l ? `data-l="${esc(t.l)}" role="button" tabindex="0"` : ''}><span class="num">${i + 1}</span><div><h4>${esc(t.n)}${t.b ? ` <small>${esc(t.b)}</small>` : ''}</h4><p>${esc(t.t)}</p>${t.l ? '<span class="walk">Ver en FOCO →</span>' : ''}</div></li>`).join('')}</ol>${adSlot('articulo')}` : '';
  const horo = a.horo ? `<div class="horo">${a.horo.map(h => `<div><b>${esc(h.n)}</b><small>${esc(h.b)}</small><p>${esc(h.t)}</p>${h.l ? `<button type="button" class="lk2" data-l="${esc(h.l)}">${esc(h.x)} →</button>` : `<span class="lk2">${esc(h.x)}</span>`}</div>`).join('')}</div>${adSlot('articulo')}` : '';
  return blocks.join('') + top + horo + (a.nota ? `<p class="note">${esc(a.nota)}</p>` : '');
}
function openArticle(a) {
  if (!a) return;
  const rel = AR.filter(x => x.id !== a.id).slice(0, 6);
  openSheet(`<div class="sp art"><div class="prog"><i id="aprog"></i></div><div class="ph"><img src="img/${esc(a.img)}-1280.webp" alt=""></div><div class="bd">
    <span class="tag">${esc(a.tipo)}</span> <span class="tag dim">${a.min} min de lectura</span>
    <h2 id="s-title">${esc(a.t)}</h2><p class="meta lead2">${esc(a.d)}</p><p class="by">FOCO Nº 01 · Invierno 2027 · página ${a.pag}</p>
    <div class="abody">${artBody(a)}</div>
    <div class="acts two"><button type="button" class="act" data-page="${a.pag}"><svg><use href="#i-book"/></svg>Ver en la revista</button><button type="button" class="act" data-share="a:${esc(a.id)}"><svg><use href="#i-share"/></svg>Compartir</button></div>
    <h3 class="sh">Sigue leyendo</h3><div class="rail">${rel.map(artCard).join('')}</div>
    <p class="src">Texto publicado en FOCO Nº 01. Imágenes ilustrativas.</p></div></div>`);
  fillAds($('#sbody')); reveal($('#sbody'));
}
$('#sheet').addEventListener('scroll', () => { const p = $('#aprog'); if (!p) return; const sh = $('#sheet'); p.style.transform = `scaleX(${Math.min(1, sh.scrollTop / Math.max(1, sh.scrollHeight - sh.clientHeight))})` }, { passive: true });
document.addEventListener('click', e => {
  const n = e.target.closest('[data-news]'); if (n) { openNews(NW.find(x => x.id === n.dataset.news)); return }
  const na = e.target.closest('[data-nact]'); if (na) { newsAction(NW.find(x => x.id === na.dataset.nact)); return }
  const ar = e.target.closest('.ac[data-art]'); if (ar) { openArticle(AR.find(x => x.id === ar.dataset.art)); return }
  const pg = e.target.closest('[data-page]'); if (pg) { closeSheet(); location.hash = 'revista'; setTimeout(() => openReader(+pg.dataset.page - 1), 60); return }
  const hl = e.target.closest('#hlists [data-list]'); if (hl) { openList(LISTAS.find(y => y.id === hl.dataset.list)); return }
  const hb = e.target.closest('#hbarrios [data-barrio]'); if (hb) { const n2 = L.filter(l => l.b === hb.dataset.barrio), c = [...new Set(n2.map(l => groupOf(l.c).n))].slice(0, 3).join(', '); openList(null, hb.dataset.barrio, `${n2.length} sitios: ${c}.`) }
});

/* ---------- PARA TI (gustos, como Fever) ---------- */
const GUSTOS = [['salas', 'Música en directo y clubs'], ['cocteles', 'Cócteles'], ['bares', 'Bares y vinos'], ['cenar', 'Cenar tarde'], ['cafes', 'Cafés'], ['otros', 'Vinilos']];
let gustos = store.get('foco.gustos', null);
function renderParaTi() {
  const el = $('#parati');
  if (!gustos) { el.innerHTML = `<div class="gust sm"><h4>¿Qué te gusta? <small>Elige y te enseñamos primero lo tuyo</small></h4><div class="chips">${GUSTOS.map(([k, n]) => `<button class="chip" type="button" aria-pressed="false" data-g="${k}">${n}</button>`).join('')}<button class="chip go" type="button" id="gok">Listo ✓</button></div></div>`; return }
  const pool = L.filter(l => gustos.includes(groupOf(l.c).id)), wd = today.getDay();
  const pick = pool.slice(wd * 3 % Math.max(1, pool.length)).concat(pool).slice(0, 10);
  el.innerHTML = pick.length ? `<h3 class="sh">Para ti<button type="button" class="lk" id="gedit">Cambiar gustos</button></h3><div class="rail">${pick.map(card).join('')}</div>` : '';
}
$('#parati').addEventListener('click', e => {
  const g = e.target.closest('[data-g]'); if (g) g.setAttribute('aria-pressed', g.getAttribute('aria-pressed') !== 'true');
  if (e.target.closest('#gok')) { gustos = $$('#parati [data-g][aria-pressed="true"]').map(b => b.dataset.g); if (!gustos.length) gustos = GUSTOS.map(x => x[0]); store.set('foco.gustos', gustos); renderParaTi(); toast('Listo: verás primero lo tuyo') }
  if (e.target.closest('#gedit')) { gustos = null; renderParaTi() }
});
const openEv = el => { const ev = EV.find(x => x.id === el.dataset.e); if (ev) openEvent(ev) };
$('#agenda').addEventListener('click', e => { const s = e.target.closest('[data-e]'); if (s) openEv(s) });
$('#agenda').addEventListener('keydown', e => { const s = e.target.closest('[data-e]'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEv(s) } });

/* ---------- PLANES ---------- */
let selPara = '';
function renderPlanes() {
  const paras = [...new Set(PL.map(p => p.para))];
  $('#para').innerHTML = ['', ...paras].map(p => `<button class="chip" type="button" aria-pressed="${selPara === p}" data-para="${esc(p)}">${esc(p || 'Todos')}</button>`).join('');
  $('#planes').innerHTML = PL.filter(p => !selPara || p.para === selPara).map((p, i) => planCard(p) + (i === 1 ? adSlot('planes', true) : '')).join('');
  fillAds($('#planes')); reveal($('#planes'));
}
$('#para').addEventListener('click', e => { const b = e.target.closest('[data-para]'); if (b) { selPara = b.dataset.para; renderPlanes() } });
function openPlan(p) {
  const st = p.paradas.map(s => ({ ...s, x: byId(s.l) }));
  openSheet(`<div class="sp"><div class="ph"><img src="img/${esc(p.img)}-1280.webp" alt=""></div><div class="bd">
    <span class="tag">Plan FOCO</span> <span class="tag dim">${esc(p.para)} · ${esc(p.dur)} · ${esc(p.precio)}</span>
    <h2 id="s-title">${esc(p.t)}</h2><p class="meta">${esc(p.d)}</p>
    <button type="button" class="btn" data-route="${esc(p.id)}"><svg><use href="#i-route"/></svg>Ver la ruta en el mapa</button>
    <button type="button" class="btn ghost" data-share="p:${esc(p.id)}"><svg><use href="#i-share"/></svg>Enviar el plan a alguien</button>
    <ol class="stops">${st.map((s, i) => `<li data-l="${esc(s.l)}" role="button" tabindex="0"><span class="num">${i + 1}</span><div><h4>${esc(s.h)} · ${esc(s.x.n)}</h4><p>${esc(s.q)}</p><p>${esc(s.x.c)} · ${esc(s.x.b)}</p>${i < st.length - 1 && s.x.lat && st[i + 1].x.lat ? `<span class="walk">≈ ${walk(s.x, st[i + 1].x)} min andando hasta la siguiente</span>` : ''}</div></li>`).join('')}</ol>
    <a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/${st.map(s => s.x.lat + ',' + s.x.lon).join('/')}">Abrir la ruta en Google Maps</a>
    <p class="src">Horarios orientativos: confirma con cada local. Los minutos andando son aproximados. Fotos ilustrativas.</p></div></div>`);
}

/* ---------- EXPLORAR ---------- */
let selCat = '';
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function renderExplorar() {
  $('#cats').innerHTML = [{ id: '', n: 'Todo' }, ...GROUPS].map(g => `<button class="chip" type="button" aria-pressed="${selCat === g.id}" data-c="${g.id}">${esc(g.n)}</button>`).join('');
  const q = norm($('#q').value.trim());
  const filt = L.filter(l => (!selCat || groupOf(l.c).id === selCat) && (!q || norm(l.n + ' ' + l.b + ' ' + l.c).includes(q)));
  if (q || selCat) {
    $('#shelves').innerHTML = '';
    $('#res').innerHTML = `<h3 class="sh">${filt.length} sitios<small>${esc(selCat ? GROUPS.find(g => g.id === selCat).n : 'Resultados')}</small></h3>` + (filt.length ? `<div class="grid">${filt.map(card).join('')}</div>` : '<p class="empty">No hay nada con ese nombre. Prueba con un barrio: Raval, Gràcia, Born…</p>');
    return;
  }
  $('#res').innerHTML = '';
  const shelf = (t, arr, sub) => arr.length ? `<h3 class="sh">${esc(t)}<small>${esc(sub || arr.length + ' sitios')}</small></h3><div class="rail">${arr.slice(0, 12).map(card).join('')}</div>` : '';
  const top = L.filter(l => groupOf(l.c).id === 'salas').slice(0, 10);
  const bars = Object.entries(L.reduce((o, l) => (o[l.b] = (o[l.b] || 0) + 1, o), {})).filter(([b, n]) => n >= 5 && b !== 'Barcelona').sort((a, b) => b[1] - a[1]);
  $('#shelves').innerHTML = `<h3 class="sh">Listas FOCO<small>Lo mejor, por temas</small></h3><div class="dlist">${LISTAS.map(listRow).join('')}</div>` +
    adSlot('explorar', true) +
    `<h3 class="sh">Guías de barrio<small>${bars.length} barrios</small></h3><div class="chips wrap">${bars.map(barrioChip).join('')}</div>` +
    shelf('Salen en FOCO Nº 01', L.filter(l => l.foco), 'Los de la revista') +
    `<h3 class="sh">Top 10 salas<small>Selección FOCO</small></h3><div>${top.map((l, i) => row(l, i + 1)).join('')}</div>` +
    GROUPS.slice(1, 6).map(g => shelf(g.n, L.filter(l => groupOf(l.c).id === g.id))).join('');
  fillAds($('#shelves')); reveal($('#shelves'));
}
const G = id => L.filter(l => groupOf(l.c).id === id);
const LISTAS = [
  { id: 'cerrar', t: 'Para cerrar la noche', d: 'Salas y clubs donde acabar cuando todo lo demás cierra.', img: 'backstage', f: () => G('salas').filter(l => l.c === 'Sala / club') },
  { id: 'jazz', t: 'Jazz y directo en el centro', d: 'Música en vivo a un paseo de la Rambla.', img: 'cronica-amanecer', f: () => G('salas').filter(l => ['Gòtic', 'Raval', 'Born', 'Rambla'].includes(l.b)) },
  { id: 'cocteles', t: 'Las coctelerías de FOCO', d: 'Barras con nombre propio para la primera o la última.', img: 'planes-para-dos', f: () => G('cocteles') },
  { id: 'cenar', t: 'Cenar cerca del concierto', d: 'Restaurantes junto a las salas, para llegar a tiempo.', img: 'gastronomia', f: () => G('cenar').filter(l => l.lat && G('salas').some(s => s.lat && km(l, s) < .5)) },
  { id: 'vinilo', t: 'Vinilos, cafés y tardes', d: 'Para antes de que empiece la noche.', img: 'moda', f: () => [...G('otros'), ...G('cafes')] },
  { id: 'escenarios', t: 'Teatros y espacios', d: 'Escenarios y salas de eventos para noches distintas.', img: 'arquitectura', f: () => L.filter(l => ['Teatro / espacio', 'Espacio de eventos', 'Cine / cultura'].includes(l.c)) }];
function openList(x, title, sub) {
  const arr = x ? x.f() : L.filter(l => l.b === title);
  const sp = x && listSponsor(x.id);
  openSheet(`<div class="sp"><div class="bd"><span class="tag">${x ? 'Lista FOCO' : 'Guía de barrio'}</span><h2 id="s-title">${esc(x ? x.t : title)}</h2><p class="meta">${esc(x ? x.d : sub)}</p>
    ${sp ? `<a class="presenta" href="${esc(utm(sp.url || '#', sp, 'lista'))}" target="_blank" rel="noopener sponsored">${sp.img ? `<img src="${esc(sp.img)}" alt="">` : ''}<span>Lista presentada por <b>${esc(sp.marca)}</b></span></a>` : ''}
    <div>${arr.map((l, i) => row(l, i + 1)).join('')}</div>
    ${x ? '' : `<button type="button" class="btn ghost" data-mapb="${esc(title)}"><svg><use href="#i-map"/></svg>Ver el barrio en el mapa</button>`}
    <p class="src">Selección de la redacción de FOCO. Confirma horarios con cada local.</p></div></div>`);
}
$('#shelves').addEventListener('click', e => {
  const x = e.target.closest('[data-list]'); if (x) { openList(LISTAS.find(y => y.id === x.dataset.list)); return }
  const b = e.target.closest('[data-barrio]'); if (b) { const n = L.filter(l => l.b === b.dataset.barrio), c = [...new Set(n.map(l => groupOf(l.c).n))].slice(0, 3).join(', '); openList(null, b.dataset.barrio, `${n.length} sitios: ${c}.`) }
});
$('#cats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { selCat = b.dataset.c; renderExplorar() } });
$('#q').addEventListener('input', renderExplorar);
async function share(title, text, hash) {
  const u = location.href.split('#')[0] + (hash || '');
  try { if (navigator.share && !EMBED) { await navigator.share({ title, text, url: u }); return } } catch (err) { if (err.name === 'AbortError') return }
  const t = `${title}: ${text} ${u}`;
  try { await navigator.clipboard.writeText(t); toast('Copiado: pégalo donde quieras'); return } catch {}
  const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy') } catch {} ta.remove();
  if (ok) toast('Copiado: pégalo donde quieras'); else location.href = 'https://wa.me/?text=' + encodeURIComponent(t);
}
function ics(ev) {
  const [H, M] = ev.h.split(':').map(Number), d = fromKey(ev.f); d.setHours(H, M);
  const e = new Date(d.getTime() + 3 * 36e5), f = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}T${String(x.getHours()).padStart(2, '0')}${String(x.getMinutes()).padStart(2, '0')}00`;
  const l = byId(ev.l), txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FOCO//App//ES', 'BEGIN:VEVENT', `UID:${ev.id}@foco`, `DTSTART;TZID=Europe/Madrid:${f(d)}`, `DTEND;TZID=Europe/Madrid:${f(e)}`, `SUMMARY:${ev.t}`, `LOCATION:${l ? l.n + (l.a ? ', ' + l.a : '') : ev.lugar ? [ev.lugar, ev.a, 'Barcelona'].filter(Boolean).join(', ') : 'Barcelona'}`, `DESCRIPTION:${(ev.d || 'Plan de la app FOCO').replace(/\n/g, ' ')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = ev.id + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
document.addEventListener('click', e => {
  const sh = e.target.closest('[data-share]'); if (sh) { const [k, id] = sh.dataset.share.split(':'); const o = k === 'l' ? byId(id) : k === 'p' ? PL.find(p => p.id === id) : k === 'a' ? AR.find(x => x.id === id) : k === 'n' ? NW.find(x => x.id === id) : EV.find(x => x.id === id); share(o.n || o.t, k === 'l' ? `${o.c} en ${o.b}, en la app FOCO` : (o.d || 'Plan en la app FOCO'), k === 'l' ? '#local-' + id : k === 'p' ? '#plan-' + id : k === 'a' ? '#art-' + id : (k === 'e' && o.l) ? '#local-' + o.l : ''); return }
  const ca = e.target.closest('[data-ics]'); if (ca) { ics(EV.find(x => x.id === ca.dataset.ics)); return }
  const mb = e.target.closest('[data-mapb]'); if (mb) { closeSheet(); location.hash = 'mapa'; const n = L.filter(l => l.b === mb.dataset.mapb && l.lat); let tries = 0; const go = () => { if (map && map.getSource('v') && n.length) map.fitBounds(n.reduce((b, l) => b.extend([l.lon, l.lat]), new maplibregl.LngLatBounds([n[0].lon, n[0].lat], [n[0].lon, n[0].lat])), { padding: { top: 120, bottom: 200, left: 40, right: 40 }, maxZoom: 16 }); else if (tries++ < 60) setTimeout(go, 400) }; setTimeout(go, 300); return }
  const r = e.target.closest('[data-route]'); if (r) { closeSheet(); location.hash = 'mapa'; showRoute(PL.find(p => p.id === r.dataset.route)); return }
  const p = e.target.closest('[data-plan]'); if (p) { openPlan(PL.find(x => x.id === p.dataset.plan)); return }
  const b = e.target.closest('[data-l]'); if (b) openLocal(byId(b.dataset.l));
});
document.addEventListener('keydown', e => { const b = e.target.closest?.('li[data-l]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLocal(byId(b.dataset.l)) } });

/* ---------- HOJA ---------- */
let lastFocus = null;
function openSheet(html) {
  if ($('#sheet').hidden) lastFocus = document.activeElement;
  $('#sbody').innerHTML = html;
  $('#scrim').hidden = false; $('#sheet').hidden = false; $('#sheet').scrollTop = 0;
  requestAnimationFrame(() => { $('#scrim').classList.add('on'); $('#sheet').classList.add('on'); $('#sx').focus({ preventScroll: true }) });
}
function closeSheet() {
  $('#scrim').classList.remove('on'); $('#sheet').classList.remove('on'); $('#sheet').style.transform = '';
  setTimeout(() => { if (!$('#sheet').classList.contains('on')) { $('#scrim').hidden = true; $('#sheet').hidden = true } }, 320);
  lastFocus?.focus?.({ preventScroll: true });
}
$('#sx').onclick = closeSheet; $('#scrim').onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#reader').hidden) closeReader(); else if (!$('#sheet').hidden) closeSheet() } });
{
  const sh = $('#sheet'); let y0 = null, dy = 0;
  sh.addEventListener('pointerdown', e => { if (sh.scrollTop > 0 || e.target.closest('a,button,input,select,textarea') || innerWidth >= 900) return; y0 = e.clientY; dy = 0; sh.classList.add('drag') });
  addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translateY(${dy}px)` });
  addEventListener('pointerup', () => { if (y0 === null) return; y0 = null; sh.classList.remove('drag'); if (dy > 110) closeSheet(); else sh.style.transform = '' });
}
const act = (href, icon, label, ok = true) => `<a class="act" href="${ok ? esc(href) : '#'}" ${ok ? 'target="_blank" rel="noopener"' : 'aria-disabled="true" tabindex="-1"'}><svg><use href="#i-${icon}"/></svg>${label}</a>`;
const starsHTML = n => `<span class="stars" aria-label="${n} de 5">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= Math.round(n) ? '' : 'off'}"><use href="#i-star"/></svg>`).join('')}</span>`;
function openLocal(l) {
  if (!l) return;
  const tel = (l.t || '').replace(/[^\d+]/g, ''), ig = (l.ig || '').replace(/^@/, '').split(' ')[0];
  const maps = l.lat ? `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lon}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.n + ' ' + (l.a || '') + ' Barcelona')}`;
  const evs = EV.filter(e => e.l === l.id && fromKey(e.f) >= today).slice(0, 3);
  const inPlans = PL.filter(p => p.paradas.some(s => s.l === l.id));
  const rel = L.filter(x => x.id !== l.id && groupOf(x.c).id === groupOf(l.c).id && x.b === l.b).slice(0, 6);
  openSheet(`<div class="sp"><div class="ph"><img src="${esc(imgOf(l, 1280))}" alt=""></div><div class="bd">
    <span class="tag dim">${esc(groupOf(l.c).n)}</span> ${l.foco ? '<span class="tag">En FOCO Nº 01</span>' : ''}
    <h2 id="s-title">${esc(l.n)}</h2><p class="meta">${esc(l.c)} · ${esc(l.b)}</p>
    <div class="avg" id="avg"></div>
    <button type="button" class="btn ghost fav" aria-pressed="${favs.has(l.id)}" data-fav="${esc(l.id)}"><svg><use href="#i-heart"/></svg><span>${favs.has(l.id) ? 'Guardado' : 'Guardar'}</span></button><button type="button" class="btn ghost fav" data-share="l:${esc(l.id)}"><svg><use href="#i-share"/></svg><span>Compartir</span></button>
    <div class="acts">${act(maps, 'go', 'Cómo llegar')}${act(tel ? 'tel:' + tel : '', 'chat', 'Llamar', !!tel)}${act(ig ? 'https://instagram.com/' + ig : '', 'ig', 'Instagram', !!ig)}${act(l.w || '', 'web', 'Web', /^https?:\/\//.test(l.w || ''))}</div>
    <dl class="info">${l.a ? `<div><dt>Dirección</dt><dd>${esc(l.a)}</dd></div>` : ''}${l.t ? `<div><dt>Teléfono</dt><dd>${esc(l.t)}</dd></div>` : ''}${l.ig ? `<div><dt>Instagram</dt><dd>${esc(l.ig)}</dd></div>` : ''}${l.w ? `<div><dt>Web</dt><dd>${esc(l.w.replace(/^https?:\/\//, ''))}</dd></div>` : ''}</dl>
    ${inPlans.length ? `<h3 class="sh">Está en estos planes</h3><div class="rail">${inPlans.map(planCard).join('')}</div>` : ''}
    ${evs.length ? `<h3 class="sh">Próximos planes</h3>${evs.map(e => `<div class="slot" data-e="${esc(e.id)}" role="button" tabindex="0"><time>${esc(e.h)}</time><div><h3>${esc(e.t)}</h3><p>${esc(fmtLong(fromKey(e.f)))}</p>${e.ex ? '<div class="tags"><span class="tag ex">Ejemplo</span></div>' : ''}</div></div>`).join('')}` : ''}
    <h3 class="sh">Reseñas</h3><div id="rvs" data-local="${esc(l.id)}"><p class="note">Cargando reseñas…</p></div>
    ${rel.length ? `<h3 class="sh">Cerca, en ${esc(l.b)}</h3><div class="rail">${rel.map(card).join('')}</div>` : ''}
    ${adSlot('local')}
    <p class="src">${l.img ? '' : 'Foto ilustrativa. '}Datos: ${esc(l.f || 'FOCO')}.</p></div></div>`);
  fillAds($('#sbody')); Reviews.render(l.id);
}
function openEvent(ev) {
  const l = byId(ev.l);
  if (l && !ev.real) { openLocal(l); return }
  openSheet(`<div class="sp"><div class="ph"><img src="${esc(ev.img || 'img/agenda-1280.webp')}" alt=""></div><div class="bd"><span class="tag">FOCO</span>
    <h2 id="s-title">${esc(ev.t)}</h2><p class="meta">${esc(fmtLong(fromKey(ev.f)))} · ${esc(ev.h)} h</p><p>${esc(ev.d || '')}</p>
    <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent('Hola, quiero información sobre ' + ev.t)}">Pedir invitación por WhatsApp</a>
    <div class="acts two"><button type="button" class="act" data-ics="${esc(ev.id)}"><svg><use href="#i-cal"/></svg>Al calendario</button><button type="button" class="act" data-share="e:${esc(ev.id)}"><svg><use href="#i-share"/></svg>Compartir</button></div>
    <p class="src">WhatsApp ${WA_TXT}</p></div></div>`);
}
$('#sbody').addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (f) { toggleFav(f.dataset.fav); f.setAttribute('aria-pressed', favs.has(f.dataset.fav)); f.querySelector('span').textContent = favs.has(f.dataset.fav) ? 'Guardado' : 'Guardar' }
  const s = e.target.closest('.slot[data-e]'); if (s) openEv(s);
});

/* ---------- RESEÑAS: base de datos compartida (vista previa) o WordPress (web) ---------- */
const Reviews = (() => {
  let failed = false, db = null, user = null, me = null, owner = false, all = {}, ready = false, mode = 'none', unsub = null;
  const boot = (async () => {
    if (window.FOCO_API) { mode = 'wp'; ready = true; return }
    if (!window.claude?.use) return;
    try {
      db = await window.claude.use('db'); user = await window.claude.use('user');
      if (!db || !user) return;
      me = await user.id(); owner = (await user.isOwner?.()) ?? false; mode = 'db';
      unsub = db.collection('resenas').onSnapshot(snap => {
        all = {}; for (const d of snap.docs) all[d.id] = d.data()?.items || {};
        ready = true; const el = $('#rvs'); if (el) render(el.dataset.local);
      }, () => { failed = true; const el = $('#rvs'); if (el) render(el.dataset.local) });
      setTimeout(() => { if (!ready) { failed = true; const el = $('#rvs'); if (el) render(el.dataset.local) } }, 10000);
    } catch { mode = 'none' }
  })();
  const listFor = id => Object.entries(all).flatMap(([uid, items]) => items[id] ? [{ uid, ...items[id] }] : []).sort((a, b) => b.at - a.at);
  let draft = 0;
  async function render(id) {
    const el = $('#rvs'); if (!el || el.dataset.local !== id) return;
    if (mode === 'none') { await Promise.race([boot, new Promise(r => setTimeout(r, 4000))]) }
    if (mode === 'wp') return renderWP(el, id);
    if (mode !== 'db') { el.innerHTML = '<p class="note">Las reseñas se activan en la app publicada.</p>'; return }
    if (!ready) { el.innerHTML = failed ? '<p class="note">No se han podido cargar las reseñas ahora mismo.</p>' : '<p class="note">Cargando reseñas…</p>'; return }
    const list = listFor(id), mine = all[me]?.[id];
    const names = list.length ? await user.profiles(list.map(r => r.uid)).catch(() => ({})) : {};
    const avg = list.length ? list.reduce((s, r) => s + r.s, 0) / list.length : 0;
    const a = $('#avg'); if (a) a.innerHTML = list.length ? `${starsHTML(avg)} ${avg.toFixed(1)} · ${list.length} reseña${list.length > 1 ? 's' : ''}` : '';
    draft = mine?.s || draft || 0;
    el.innerHTML = `<form id="rvf"><p class="meta" style="margin:0">${mine ? 'Tu reseña (puedes cambiarla)' : '¿Has estado? Cuéntalo'}</p>
      <div class="rate" role="radiogroup" aria-label="Puntuación">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === draft}" aria-label="${i} estrellas" data-s="${i}" class="${i <= draft ? 'on' : ''}"><svg><use href="#i-star"/></svg></button>`).join('')}</div>
      <textarea id="rvt" maxlength="500" placeholder="Qué pediste, qué tal la música, el ambiente…"></textarea>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" type="submit">${mine ? 'Actualizar' : 'Publicar reseña'}</button>${mine ? '<button class="btn ghost" type="button" id="rvdel">Borrar la mía</button>' : ''}</div>
      <p class="src">Se publica con tu nombre. Sé respetuoso: FOCO puede retirar reseñas.</p></form>
      <div id="rvl">${list.map(r => `<div class="rv"><header><b></b>${starsHTML(r.s)}</header><p></p>${owner && r.uid !== me ? `<button type="button" data-rmod="${esc(r.uid)}">Retirar</button>` : ''}</div>`).join('') || '<p class="note">Todavía no hay reseñas. Sé el primero.</p>'}</div>`;
    if (mine) $('#rvt').value = mine.t || '';
    $$('#rvl .rv').forEach((n, i) => { n.querySelector('b').textContent = names[list[i].uid]?.name || 'Alguien'; n.querySelector('p').textContent = list[i].t || '' });
  }
  async function save(id, s, t) {
    if (mode !== 'db') return;
    const items = { ...(all[me] || {}) };
    if (s) items[id] = { s, t: t.slice(0, 500), at: Date.now() }; else delete items[id];
    try { await db.doc('resenas/' + me).set({ items }); toast(s ? 'Reseña publicada' : 'Reseña borrada') } catch { toast('No se ha podido guardar. Inténtalo de nuevo.') }
  }
  async function moderate(uid, id) {
    const items = { ...(all[uid] || {}) }; delete items[id];
    try { await db.doc('resenas/' + uid).set({ items }); toast('Reseña retirada') } catch { toast('No se ha podido retirar') }
  }
  async function renderWP(el, id) {
    try {
      const list = await fetch(API + 'resenas?local=' + encodeURIComponent(id)).then(r => r.json());
      const avg = list.length ? list.reduce((s, r) => s + r.s, 0) / list.length : 0;
      const a = $('#avg'); if (a) a.innerHTML = list.length ? `${starsHTML(avg)} ${avg.toFixed(1)} · ${list.length} reseñas` : '';
      el.innerHTML = `<form id="rvf"><div class="rate">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-s="${i}" class="${i <= draft ? 'on' : ''}" aria-label="${i} estrellas"><svg><use href="#i-star"/></svg></button>`).join('')}</div>
        <input id="rvn" placeholder="Tu nombre" maxlength="40" style="width:100%;height:48px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);padding:0 14px;font:16px 'Work Sans';margin-bottom:8px"><textarea id="rvt" maxlength="500" placeholder="Cuéntalo"></textarea>
        <button class="btn" type="submit" style="margin-top:8px">Enviar reseña</button><p class="src">Las reseñas se publican tras revisarlas.</p></form>
        <div id="rvl">${list.map(() => '<div class="rv"><header><b></b><span class="st"></span></header><p></p></div>').join('') || '<p class="note">Todavía no hay reseñas.</p>'}</div>`;
      $$('#rvl .rv').forEach((n, i) => { n.querySelector('b').textContent = list[i].n; n.querySelector('.st').innerHTML = starsHTML(list[i].s); n.querySelector('p').textContent = list[i].t });
    } catch { el.innerHTML = '<p class="note">No se han podido cargar las reseñas.</p>' }
  }
  $('#sbody').addEventListener('click', e => {
    const st = e.target.closest('.rate [data-s]'); if (st) { draft = +st.dataset.s; $$('.rate [data-s]').forEach(b => { b.classList.toggle('on', +b.dataset.s <= draft); b.setAttribute('aria-checked', +b.dataset.s === draft) }) }
    const id = $('#rvs')?.dataset.local;
    if (e.target.id === 'rvdel') { draft = 0; save(id, 0, '') }
    const m = e.target.closest('[data-rmod]'); if (m) moderate(m.dataset.rmod, id);
  });
  $('#sbody').addEventListener('submit', async e => {
    if (e.target.id !== 'rvf') return; e.preventDefault();
    const id = $('#rvs').dataset.local, t = $('#rvt').value.trim();
    if (!draft) { toast('Elige de 1 a 5 estrellas'); return }
    if (mode === 'db') return save(id, draft, t);
    if (mode === 'wp') {
      const n = $('#rvn').value.trim(); if (!n) { toast('Pon tu nombre'); return }
      const r = await fetch(API + 'resenas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ local: id, s: draft, n, t }) }).catch(() => null);
      toast(r?.ok ? 'Gracias. La publicaremos tras revisarla.' : 'No se ha podido enviar');
    }
  });
  return { render };
})();

/* ---------- favoritos ---------- */
function toggleFav(id) { favs.has(id) ? favs.delete(id) : favs.add(id); store.set('foco.favs', [...favs]); toast(favs.has(id) ? 'Guardado en tus sitios' : 'Quitado de guardados') }
function renderFavs() {
  const f = L.filter(l => favs.has(l.id));
  $('#favs').innerHTML = f.length ? `<h3 class="sh">Tus sitios<small>${f.length}</small></h3><div>${f.map(l => row(l)).join('')}</div>` : `<div class="card"><h3>Aún no has guardado nada</h3><p>Toca «Guardar» en la ficha de un local y lo tendrás aquí.</p><a class="btn ghost" href="#explorar">Explorar sitios</a></div>`;
}

/* ---------- anúnciate ---------- */
function openForm() {
  openSheet(`<form class="f" id="fa" novalidate><h2 id="s-title">Sal en FOCO</h2><p class="meta">Te contestamos en menos de 24 horas.</p>
    <label for="fa-n">Tu nombre<input id="fa-n" required autocomplete="name"></label>
    <label for="fa-l">Local o marca<input id="fa-l" required autocomplete="organization"></label>
    <label for="fa-c">WhatsApp o email<input id="fa-c" required autocomplete="tel"></label>
    <label for="fa-i">Me interesa<select id="fa-i"><option>Salir en la guía (gratis)</option><option>Ser punto FOCO y repartir la revista</option><option>Ficha destacada en la app</option><option>Patrocinar un plan FOCO</option><option>Anuncio en la revista</option><option>Publicidad en la app (nativo, banner o vídeo)</option><option>Presentar una Lista FOCO</option><option>Pantallas FOCO</option><option>Pack FOCO 360</option></select></label>
    <button class="btn" type="submit">Enviar</button><p class="src">O escríbenos por WhatsApp al ${WA_TXT}.</p><div id="fa-out"></div></form>`);
}
$$('[data-open=anunciate]').forEach(b => b.onclick = openForm);
$('#sbody').addEventListener('submit', async e => {
  if (e.target.id !== 'fa') return; e.preventDefault();
  const v = id => $('#' + id).value.trim(), d = { nombre: v('fa-n'), local: v('fa-l'), contacto: v('fa-c'), interes: v('fa-i'), canal: 'App FOCO' };
  if (!d.nombre || !d.local || !d.contacto) { toast('Rellena nombre, local y contacto'); return }
  if (window.FOCO_LEAD_URL) {
    try { const r = await fetch(window.FOCO_LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (r.ok) { $('#fa-out').innerHTML = '<p class="meta">Recibido. Te escribimos pronto.</p>'; return } } catch {}
  }
  const txt = `Hola FOCO, soy ${d.nombre} (${d.local}). Me interesa: ${d.interes}. Contacto: ${d.contacto}`;
  $('#fa-out').innerHTML = `<a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(txt)}">Enviar por WhatsApp</a>`;
});

/* ---------- MAPA: MapLibre + Protomaps (OpenStreetMap), recorte de Barcelona servido con la app ---------- */
let map = null, mapCat = '', mapStarted = false, sel = null, mapQ = '', pulse = null, fromScroll = false;
const COL = { salas: '#E65837', cocteles: '#C88BFF', bares: '#F2B84B', cenar: '#4FD1A1', cafes: '#7FB2FF', hoteles: '#C9C2B8', otros: '#FF7BAC' };
let mapPts = () => L.filter(l => l.lat && (!mapCat || groupOf(l.c).id === mapCat) && (!mapQ || norm(l.n + ' ' + l.b + ' ' + l.c).includes(mapQ)));
const BASE = new URL('.', location.href).href;
function flavor() {
  return { ...basemaps.namedFlavor('light'), background: '#F1EFF6', earth: '#F6F4FA', water: '#A9D7F2', buildings: '#E6E2F0', pedestrian: '#EFECF6',
    park_a: '#CDEBCB', park_b: '#BFE4BE', wood_a: '#CDEBCB', wood_b: '#BFE4BE', beach: '#FBEBC4', sand: '#FBEBC4', other: '#ffffff', minor_a: '#ffffff', minor_b: '#ffffff', minor_service: '#ffffff', link: '#ffffff', major: '#ffffff', highway: '#FFD9A8' };
}
function venuesGeo() {
  return { type: 'FeatureCollection', features: mapPts().map(l => ({ type: 'Feature', id: L.indexOf(l), properties: { id: l.id, n: l.n, foco: l.foco ? 1 : 0, col: COL[groupOf(l.c).id], grp: groupOf(l.c).id, sk: l.foco ? 0 : 1 }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } })) };
}
async function fetchProgress(u, onp) {
  const r = await fetch(u); if (!r.ok) throw new Error('mapa ' + r.status);
  const total = +r.headers.get('Content-Length') || 11.3e6, reader = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onp(got, total) }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length } return out.buffer;
}
// El mapa y sus letras viajan como texto base64 (el alojamiento no sirve .pmtiles ni .pbf)
function b64(ab) { const s = atob(new TextDecoder().decode(ab).trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer }
async function initMap() {
  if (mapStarted) { map?.resize(); renderMapList(); return }
  mapStarted = true;
  if (!window.maplibregl || !window.pmtiles) { $('#maptxt').textContent = 'No se ha podido cargar el mapa.'; return }
  try {
    // v10: en la web se piden solo los trozos del mapa que se ven (HTTP Range); si no se puede, el archivo entero en base64
    let tiles = null;
    try { const pt = new pmtiles.PMTiles(new URL(BASE + 'map/bcn.pmtiles', location.href).href); await pt.getHeader(); tiles = pt } catch {}
    if (!tiles) {
      const raw = await fetchProgress('map/bcn.pmtiles.txt', (g, t) => { $('#mapbar').style.width = Math.min(100, g / t * 100) + '%'; $('#maptxt').textContent = `Cargando el mapa de Barcelona… ${(g / 1e6).toFixed(1)} de ${(t / 1e6).toFixed(1)} MB` });
      const buf = b64(raw);
      tiles = new pmtiles.PMTiles({ getKey: () => 'bcn', getBytes: async (off, len) => ({ data: buf.slice(off, off + len) }) });
    }
    maplibregl.addProtocol('fglyph', async p => { const [, f, r] = p.url.match(/^fglyph:\/\/([^/]+)\/(.+)$/); const n = decodeURIComponent(f).split(',')[0].replace(/ /g, '-'); return { data: b64(await (await fetch(BASE + 'map/fonts/' + n + '/' + r + '.pbf.txt')).arrayBuffer()) } });
    // 28.2.2: los alrededores van en un archivo aparte, con menos detalle, debajo de la ciudad: el mapa ya no se corta en los bordes
    let ent = null;
    try { const pe = new pmtiles.PMTiles(new URL(BASE + 'map/entorno.pmtiles', location.href).href); await pe.getHeader(); ent = pe } catch {}
    const protocol = new pmtiles.Protocol(); protocol.add(tiles); if (ent) protocol.add(ent);
    maplibregl.addProtocol('pmtiles', protocol.tile);
    const style = {
      version: 8, glyphs: 'fglyph://{fontstack}/{range}', sprite: BASE + 'map/sprites/dark',
      sources: { protomaps: { type: 'vector', url: 'pmtiles://' + tiles.source.getKey(), attribution: '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://protomaps.com">Protomaps</a>' } },
      layers: basemaps.layers('protomaps', flavor(), { lang: 'es' })
    };
    if (ent) {
      style.sources.entorno = { type: 'vector', url: 'pmtiles://' + ent.source.getKey() };
      const sym = l => l.type === 'symbol', bg = style.layers.filter(l => l.type === 'background'), ciu = style.layers.filter(l => l.type !== 'background');
      const alr = basemaps.layers('entorno', flavor(), { lang: 'es' }).filter(l => l.type !== 'background' && !/^(address_label|pois|buildings)$/.test(l.id)).map(l => ({ ...l, id: 'ent-' + l.id }));
      style.layers = [...bg, ...alr.filter(l => !sym(l)), ...ciu.filter(l => !sym(l)), ...alr.filter(sym), ...ciu.filter(sym)];
    }
    style.layers.forEach(l => { if (/pois$/.test(l.id) && l.layout) delete l.layout['icon-image'] }); // los iconos del fondo son para mapa oscuro: solo el nombre
    map = new maplibregl.Map({ container: 'map', style, center: [2.172, 41.389], zoom: RM ? 13.6 : 12.6, minZoom: 11.5, maxZoom: 18.5, maxBounds: [[2.03, 41.30], [2.28, 41.48]], attributionControl: { compact: true }});
    map.on('load', () => {
      $('#mapload').hidden = true;
      const lbl = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
      map.addLayer({ id: 'edificios-3d', type: 'fill-extrusion', source: 'protomaps', 'source-layer': 'buildings', minzoom: 14.5,
        paint: { 'fill-extrusion-color': '#DDD8EA', 'fill-extrusion-height': ['coalesce', ['get', 'height'], 12], 'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, .85] } }, lbl);
      addPinIcons(); map.addSource('v', { type: 'geojson', data: venuesGeo(), cluster: true, clusterMaxZoom: 13, clusterRadius: 42 });
      map.addLayer({ id: 'cl', type: 'circle', source: 'v', filter: ['has', 'point_count'], paint: { 'circle-color': '#E65837', 'circle-opacity': .92, 'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 26], 'circle-stroke-width': 3, 'circle-stroke-color': 'rgba(230,88,55,.35)' } });
      map.addLayer({ id: 'cl-n', type: 'symbol', source: 'v', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Medium'], 'text-size': 13 }, paint: { 'text-color': '#fff' } });
      // v11: iconos por tipo de sitio con su nombre; si se pisan, el mapa esconde los menos importantes (FOCO primero)
      map.addLayer({ id: 'pt', type: 'symbol', source: 'v', filter: ['!', ['has', 'point_count']], layout: { 'icon-image': ['concat', 'g-', ['get', 'grp']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 12, .62, 15, .9, 17, 1], 'icon-allow-overlap': ['step', ['zoom'], false, 15.6, true], 'icon-padding': 1, 'symbol-sort-key': ['get', 'sk'],
        'text-field': ['step', ['zoom'], '', 13.4, ['case', ['==', ['get', 'foco'], 1], ['get', 'n'], ''], 14.8, ['get', 'n']], 'text-font': ['Noto Sans Medium'], 'text-size': 11.5, 'text-offset': [0, 1.25], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9 },
        paint: { 'text-color': '#1A1238', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } });
      map.addLayer({ id: 'pt-n', type: 'symbol', source: 'v', filter: ['==', ['get', 'id'], '__ninguno__'], layout: {} });
      map.addSource('ruta', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'ruta-l', type: 'line', source: 'ruta', filter: ['==', '$type', 'LineString'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#E65837', 'line-width': 4, 'line-dasharray': [1, 1.6] } });
      map.addLayer({ id: 'ruta-p', type: 'circle', source: 'ruta', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 13, 'circle-color': '#E65837', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
      map.addLayer({ id: 'ruta-n', type: 'symbol', source: 'ruta', filter: ['==', '$type', 'Point'], layout: { 'text-field': ['get', 'i'], 'text-font': ['Noto Sans Medium'], 'text-size': 14, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
      map.addLayer({ id: 'ruta-t', type: 'symbol', source: 'ruta', filter: ['==', '$type', 'Point'], layout: { 'text-field': ['get', 'lab'], 'text-font': ['Noto Sans Medium'], 'text-size': 12.5, 'text-anchor': 'left', 'text-offset': [1.5, 0], 'text-allow-overlap': true }, paint: { 'text-color': '#1A1238', 'text-halo-color': '#ffffff', 'text-halo-width': 2 } });
      map.addSource('dim', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[0, 40], [4, 40], [4, 43], [0, 43], [0, 40]]] } } });
      map.addLayer({ id: 'dim', type: 'fill', source: 'dim', layout: { visibility: 'none' }, paint: { 'fill-color': '#0f0e12', 'fill-opacity': .5 } }, 'ruta-l');
      map.on('click', 'cl', async e => { const f = e.features[0], z = await map.getSource('v').getClusterExpansionZoom(f.properties.cluster_id); map.easeTo({ center: f.geometry.coordinates, zoom: z + .3 }) });
      map.on('click', 'pt', e => selectVenue(e.features[0].properties.id, true, true));
      if (!RM && !route.plan) map.easeTo({ zoom: 13.9, pitch: 38, bearing: -14, duration: 2600, easing: t => 1 - Math.pow(1 - t, 3) });
      map.on('click', 'ruta-p', e => openLocal(byId(e.features[0].properties.id)));
      for (const id of ['cl', 'pt', 'ruta-p']) { map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', id, () => map.getCanvas().style.cursor = '') }
      try { mapVivo() } catch (err) { console.error(err) }
      if (route.plan) showRoute(route.plan);
    });
    if (!EMBED && 'geolocation' in navigator) {
      const geo = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showUserLocation: true });
      map.addControl(geo, 'top-right'); $('#bloc').hidden = false; $('#bloc').onclick = () => geo.trigger();
      geo.on('geolocate', p => { here = { lat: p.coords.latitude, lon: p.coords.longitude }; renderMapList() });
    }
    map.on('moveend', () => { if (selMove) { selMove = false; return } if (route.plan) return; clearTimeout(mvT); mvT = setTimeout(renderMapList, 120) });
    renderMapList();
  } catch (err) { console.error(err); $('#maptxt').textContent = 'No se ha podido cargar el mapa. Revisa la conexión.' }
}
let here = null, selMove = false, mvT = null;
// v11: iconos de los sitios dibujados en el propio móvil (sin descargas)
const ICO = { salas: 'M9 18V5l11-2v13', cocteles: 'M5 4h14l-7 8zM12 12v7M8 20h8', bares: 'M6 7h10v13H6zM16 10h2.5v6H16M6 7a3 3 0 0 1 5-2.5A3 3 0 0 1 16 7', cenar: 'M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 3c-2 0-3 2.5-3 6h3v12', cafes: 'M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3', hoteles: 'M3 18V7M3 13h18v5M11 11h8a2 2 0 0 1 2 2', otros: 'M12 4a8 8 0 1 0 .01 0' };
function addPinIcons() {
  for (const g of GROUPS) {
    const id = 'g-' + g.id; if (map.hasImage(id)) continue;
    const s = 64, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d');
    x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fillStyle = COL[g.id]; x.fill(); x.lineWidth = 5; x.strokeStyle = '#ffffff'; x.stroke();
    x.save(); x.translate(17, 17); x.scale(1.25, 1.25); x.strokeStyle = '#1B1A1F'; x.fillStyle = '#1B1A1F'; x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round';
    x.stroke(new Path2D(ICO[g.id] || ICO.otros));
    if (g.id === 'salas') { x.beginPath(); x.arc(6.5, 18, 2.8, 0, 7); x.arc(17.5, 16, 2.8, 0, 7); x.fill() }
    if (g.id === 'otros') { x.beginPath(); x.arc(12, 12, 2.2, 0, 7); x.fill() }
    if (g.id === 'hoteles') { x.beginPath(); x.arc(7, 10.5, 2, 0, 7); x.fill() }
    x.restore(); map.addImage(id, x.getImageData(0, 0, s, s), { pixelRatio: 2 });
  }
}
function selectVenue(id, open, scrollCard) {
  if (!map) return;
  const i = L.findIndex(l => l.id === id); if (sel !== null) map.setFeatureState({ source: 'v', id: sel }, { sel: false });
  sel = i; map.setFeatureState({ source: 'v', id: i }, { sel: true });
  const l = L[i]; selMove = true; map.easeTo({ center: [l.lon, l.lat], zoom: Math.max(map.getZoom(), 15.5), duration: RM ? 0 : 700, offset: [0, -60] });
  if (!pulse) { const el = document.createElement('div'); el.className = 'pulse'; pulse = new maplibregl.Marker({ element: el }) }
  pulse.getElement().style.setProperty('--pc', COL[groupOf(l.c).id]); pulse.setLngLat([l.lon, l.lat]).addTo(map);
  $$('#maplist [data-near]').forEach(b => b.classList.toggle('on', b.dataset.near === id));
  if (scrollCard) { const c = $(`#maplist [data-near="${CSS.escape(id)}"]`); if (c) { fromScroll = true; c.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); setTimeout(() => fromScroll = false, 700) } }
  if (lay.pie) drawPie();
  if (open) openLocal(l);
}
function renderMapList() {
  $('#mapcats').innerHTML = [{ id: '', n: 'Todo' }, ...GROUPS].map(g => `<button class="chip" type="button" aria-pressed="${mapCat === g.id}" data-mc="${g.id}">${g.id ? `<i class="dot" style="background:${COL[g.id]}"></i>` : ''}${esc(g.n)}</button>`).join('');
  let pts = mapPts(); const inView = map && map.loaded() && !mapQ;
  if (inView) { const bb = map.getBounds(), c = map.getCenter(), ctr = { lat: c.lat, lon: c.lng }; pts = pts.filter(l => bb.contains([l.lon, l.lat])).sort((a, b) => km(here || ctr, a) - km(here || ctr, b) - (b.foco - a.foco) * .15) }
  else pts = here ? pts.sort((a, b) => km(here, a) - km(here, b)) : pts.sort((a, b) => b.foco - a.foco);
  pts = pts.slice(0, 40);
  $('#nmapa').textContent = inView ? `${pts.length}${pts.length === 40 ? '+' : ''} sitios aquí` : `${pts.length} sitios`;
  $('#maplist').innerHTML = pts.length ? `<div class="rail" id="mrail">${pts.map(l => `<button class="row mcard" type="button" data-near="${esc(l.id)}" style="--pc:${COL[groupOf(l.c).id]}"><img src="${esc(imgOf(l))}" alt="" loading="lazy"><div><h4>${esc(l.n)}</h4><p>${here ? `≈ ${walk(here, l)} min · ` : ''}${esc(l.c)} · ${esc(l.b)}</p></div></button>`).join('')}</div>` : `<p class="mempty">${mapQ ? 'Nada con ese nombre. Prueba con un barrio.' : 'Nada por aquí. Aleja el mapa o cambia de tipo de sitio.'}</p>`;
  const mr = $('#mrail'); if (mr) { let tm; mr.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { if (fromScroll) return; const r = mr.getBoundingClientRect(), mid = r.left + r.width / 2; let best = null, bd = 1e9; for (const c of mr.children) { const cr = c.getBoundingClientRect(), d = Math.abs(cr.left + cr.width / 2 - mid); if (d < bd) { bd = d; best = c } } if (best && (sel === null || L[sel].id !== best.dataset.near)) selectVenue(best.dataset.near, false) }, 160) }, { passive: true }) }
  $('#maplist').hidden = !!route.plan || mmode === 'noche';
}
$('#mapcats').addEventListener('click', e => { const b = e.target.closest('[data-mc]'); if (!b) return; mapCat = b.dataset.mc; map?.getSource('v')?.setData(venuesGeo()); renderMapList() });
$('#mq').addEventListener('input', () => { mapQ = norm($('#mq').value.trim()); map?.getSource('v')?.setData(venuesGeo()); renderMapList(); const p = mapPts(); if (map && mapQ && p.length && p.length <= 12) map.fitBounds(p.reduce((b, l) => b.extend([l.lon, l.lat]), new maplibregl.LngLatBounds([p[0].lon, p[0].lat], [p[0].lon, p[0].lat])), { padding: { top: 150, bottom: 220, left: 50, right: 50 }, maxZoom: 16 }) });
$('#maplist').addEventListener('click', e => { const b = e.target.closest('[data-near]'); if (b) selectVenue(b.dataset.near, true) });
$('#b3d').onclick = () => { if (!map) return; const on = map.getPitch() < 10; map.easeTo({ pitch: on ? 58 : 0, bearing: on ? -18 : 0, zoom: on ? Math.max(map.getZoom(), 15.6) : map.getZoom(), duration: 900 }); $('#b3d').setAttribute('aria-pressed', on) };
function showRoute(p) {
  route.plan = p; if (!map || !map.getSource('ruta')) { initMap(); return }
  const st = p.paradas.map(s => ({ s, l: byId(s.l) })).filter(x => x.l && x.l.lat);
  const rp = st.map(({ s, l }, i) => ({ type: 'Feature', properties: { i: String(i + 1), id: l.id, lab: `${s.h || ''} ${l.n}`.trim() }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } }));
  drawLine(st.map(x => [x.l.lon, x.l.lat]), rp);
  const b = new maplibregl.LngLatBounds(); st.forEach(x => b.extend([x.l.lon, x.l.lat]));
  map.fitBounds(b, { padding: { top: 140, bottom: 300, left: 60, right: 110 }, maxZoom: 16.2, pitch: 30, duration: 1200 });
  const mins = st.slice(1).reduce((s, x, i) => s + walk(st[i].l, x.l), 0);
  const rb = $('#routebar'); rb.hidden = false; rb.classList.add('rsheet');
  rb.innerHTML = `<div class="rtop"><b class="rt-t"></b><button type="button" id="rt-play" aria-label="Recorrido en 3D">▶</button><button type="button" id="rt-x" aria-label="Salir del plan">✕</button></div><div class="rsteps" role="tablist">${st.map(({ s }, i) => `<button type="button" role="tab" data-rs="${i}">${i + 1} · ${esc(s.h || '')}</button>`).join('')}</div><div id="rstep"></div>`;
  $('#routebar .rt-t').textContent = `${p.t} · ≈ ${mins} min andando`;
  const step = i => {
    const { s, l } = st[i], nx = st[i + 1];
    $$('#routebar [data-rs]').forEach(x => x.setAttribute('aria-selected', +x.dataset.rs === i));
    $('#rstep').innerHTML = `<h4>${esc(l.n)}</h4><p class="rq">${esc(s.q || l.c)}</p>${nx ? `<p class="rnx">Siguiente: ${esc(nx.l.n)} · <b>${walk(l, nx.l)} min andando</b></p>` : '<p class="rnx">Última parada del plan</p>'}
      <div class="rbtns"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lon}&travelmode=walking">Cómo llegar</a><button type="button" class="btn alt" id="rt-nx">${nx ? 'Siguiente parada →' : 'Ver el plan'}</button></div>`;
    $('#rt-nx').onclick = () => nx ? step(i + 1) : openPlan(p);
    if (i || st.length === 1) map.easeTo({ center: [l.lon, l.lat], zoom: Math.max(map.getZoom(), 16), duration: RM ? 0 : 900, offset: [0, -110] });
  };
  rb.onclick = e => { const t = e.target.closest('[data-rs]'); if (t) step(+t.dataset.rs) };
  $('#rt-x').onclick = clearRoute; $('#rt-play').onclick = () => { if (tourOn) { tourOn = false; map.stop() } else tour(p) };
  step(0);
  setMode('sitios'); $('#mbottom').hidden = true; $('#maplist').hidden = true; $('.mtop')?.classList.add('rhide');
  ['cl', 'cl-n', 'pt', 'pt-n'].forEach(id => map.setLayoutProperty(id, 'visibility', 'none')); map.setLayoutProperty('dim', 'visibility', 'visible');
}
function clearRoute() {
  route.plan = null; tourOn = false; $('#routebar').hidden = true; $('#mbottom').hidden = false; $('#maplist').hidden = mmode === 'noche'; $('.mtop')?.classList.remove('rhide');
  if (map?.getSource('ruta')) { map.getSource('ruta').setData({ type: 'FeatureCollection', features: [] }); ['cl', 'cl-n', 'pt', 'pt-n'].forEach(id => map.setLayoutProperty(id, 'visibility', 'visible')); map.setLayoutProperty('dim', 'visibility', 'none'); map.easeTo({ pitch: 0, bearing: 0 }); renderMapList() }
}

/* ---------- MAPA VIVO (v6): reloj de la noche, ambiente, faros, metro, volver a casa, brújula ---------- */
let MT = [], clockH = null, playT = null, mfil = '', mmode = 'sitios', lay = (({ metro = false, pie = false }) => ({ metro, pie }))(store.get('foco.capas2', {}));
const LCOL = { L1: '#E23A3C', L2: '#9E469C', L3: '#52BA54', L4: '#FEBE14', L5: '#327ACC', L6: '#867EC4', L7: '#AE621C', L8: '#E27AB4', L9: '#F6862C', L9N: '#F6862C', L9S: '#F6862C', L10: '#02AEEC', L10N: '#02AEEC', L10S: '#02AEEC', L11: '#AAD264', L12: '#B6AED8' };
const PEAK = { salas: [26.6, 2.1], cocteles: [23.6, 2], bares: [22.6, 2.3], cenar: [21.4, 1.3], cafes: [19.3, 1.3], hoteles: [23.5, 4], otros: [22.5, 2.6] };
const actOf = (l, h) => { const [p, w] = PEAK[groupOf(l.c).id] || [23, 3]; return Math.exp(-((h - p) ** 2) / (2 * w * w)) };
const hh = h => `${String(Math.floor(h) % 24).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
const nowH = () => { const d = new Date(), h = d.getHours() + (d.getMinutes() >= 30 ? .5 : 0); return h < 6.5 ? h + 24 : h >= 19 ? h : 22 };
function evToday() { const k = dayKey(new Date()); return new Set(EV.filter(e => e.f === k && e.l).map(e => e.l)) }
const _mapPts = mapPts;
mapPts = () => { const p = _mapPts(); if (mfil === 'hoy') { const s = evToday(); return p.filter(l => s.has(l.id)) } if (mfil === 'favs') return p.filter(l => favs.has(l.id)); return p };
function hexes(list, r, hf) { // pequeños prismas hexagonales («faros») sobre cada sitio
  return { type: 'FeatureCollection', features: list.map(l => { const dx = r / (111320 * Math.cos(l.lat * Math.PI / 180)), dy = r / 110540; return { type: 'Feature', properties: { h: hf(l), col: COL[groupOf(l.c).id] }, geometry: { type: 'Polygon', coordinates: [Array.from({ length: 7 }, (_, i) => [l.lon + dx * Math.cos(i * Math.PI / 3), l.lat + dy * Math.sin(i * Math.PI / 3)])] } } }) };
}
function ring(c, m) { const dx = m / (111320 * Math.cos(c.lat * Math.PI / 180)), dy = m / 110540; return Array.from({ length: 65 }, (_, i) => [c.lon + dx * Math.cos(i / 32 * Math.PI), c.lat + dy * Math.sin(i / 32 * Math.PI)]) }
function paintHour() {
  if (!map?.getSource('amb')) return; const h = clockH;
  const pts = mapPts();
  map.getSource('amb').setData({ type: 'FeatureCollection', features: pts.map(l => ({ type: 'Feature', properties: { w: actOf(l, h) }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } })) });
  map.getSource('faros').setData(hexes(pts.filter(l => l.foco || actOf(l, h) > .55), 9, l => 14 + Math.round(actOf(l, h) * 80)));
  try { map.setSky({ 'sky-color': '#BFE3F7', 'horizon-color': '#F6F4FA', 'fog-color': '#F6F4FA', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .85, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 12, 1, 17, .4] }) } catch {}
  const busy = pts.map(l => [l, actOf(l, h)]).sort((a, b) => b[1] - a[1]), hot = busy.filter(x => x[1] > .6).length;
  $('#mclk-t').textContent = hh(h); $('#mclk-s').textContent = `${hot} sitios a tope · ${metroAt(h).txt}`;
  $('#mclk-r').value = h; $('#mclk-r').style.setProperty('--p', ((h - 19) / 11 * 100) + '%');
}
const svcDay = (d = new Date()) => d.getHours() < 5 ? (d.getDay() + 6) % 7 : d.getDay(); // el día «de servicio» empieza a las 05:00
function metroAt(h, sd = svcDay()) { // horario orientativo del metro de Barcelona (TMB); h de 5 a 30 (30 = 06:00 del día siguiente)
  if (h >= 29) return { open: true, txt: 'metro abierto', end: null };
  if (sd === 6) return { open: true, txt: 'metro toda la noche', end: null };
  const close = sd === 5 ? 26 : 24;
  if (h >= 5 && h < close) { const m = Math.round((close - h) * 60); return { open: true, txt: m <= 90 ? `metro: cierra en ${m} min` : `metro hasta las ${hh(close)}`, end: close, m } }
  return { open: false, txt: 'sin metro hasta las 05:00 · Nitbus', end: close };
}
const nowHH = (d = new Date()) => { const h = d.getHours() + d.getMinutes() / 60; return h < 5 ? h + 24 : h };
function setLayer(k, on) {
  lay[k] = on; store.set('foco.capas2', lay); if (k === 'metro') $('#bmetro')?.setAttribute('aria-pressed', on); if (!map) return;
  const ids = { amb: ['amb-h'], metro: ['metro-l', 'metro-c', 'metro-s', 'metro-n'], faros: ['faros-x'], pie: ['pie-f', 'pie-l', 'pie-n'] }[k] || [];
  ids.forEach(id => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
  if (k === 'pie' && on) drawPie();
  $$(`#mlayers [data-lay="${k}"]`).forEach(b => b.setAttribute('aria-pressed', on));
}
function pieCenter() { return sel !== null ? L[sel] : here || (() => { const c = map.getCenter(); return { lat: c.lat, lon: c.lng } })() }
function drawPie() {
  if (!map?.getSource('pie')) return; const c = pieCenter();
  map.getSource('pie').setData({ type: 'FeatureCollection', features: [15, 10, 5].map(m => ({ type: 'Feature', properties: { m: `${m} min`, k: m }, geometry: { type: 'Polygon', coordinates: [ring(c, m * 80 / 1.3)] } })) });
}
function nearSt(p, n = 3) { return MT.map(s => ({ ...s, d: km(p, s) })).sort((a, b) => a.d - b.d).slice(0, n) }
const badge = l => `<i class="lb${/^L(4|11|9|10|5|8|6)$/.test(l) ? ' osc' : ''}" style="--lc:${LCOL[l] || '#888'}">${esc(l)}</i>`;
function mapVivo() {
  const lbl = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
  // metro: las líneas vienen del propio mapa base; las estaciones, de data/metro.json
  const ref = ['coalesce', ['get', 'ref'], ''];
  const lineCol = ['case', ['==', ['get', 'k'], 'tram'], '#3fb59b', ['match', ref, ...Object.entries(LCOL).flat(), '#8d8a96']];
  map.addSource('mlines', { type: 'geojson', data: BASE + 'data/metro-lineas.json' });
  map.addLayer({ id: 'metro-c', type: 'line', source: 'mlines', filter: ['!=', ref, ''], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': lineCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 5, 16, 12], 'line-opacity': .25, 'line-blur': 4 } }, lbl);
  map.addLayer({ id: 'metro-l', type: 'line', source: 'mlines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': lineCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.6, 16, 4], 'line-opacity': ['case', ['==', ref, ''], .35, .95] } }, lbl);
  map.addSource('metro', { type: 'geojson', data: { type: 'FeatureCollection', features: MT.map(s => ({ type: 'Feature', properties: { n: s.n, c: LCOL[s.l[0]] || '#888', ls: s.l.join(' · ') }, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } })) } });
  map.addLayer({ id: 'metro-s', type: 'circle', source: 'metro', minzoom: 13.2, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.2, 2.5, 16, 6], 'circle-color': '#fff', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 12.4, 1.5, 16, 3], 'circle-stroke-color': ['get', 'c'] } });
  map.addLayer({ id: 'metro-n', type: 'symbol', source: 'metro', minzoom: 15, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'text-offset': [0, -1.2], 'text-anchor': 'bottom', 'text-optional': true }, paint: { 'text-color': '#d9d6e0', 'text-halo-color': '#1B1A1F', 'text-halo-width': 1.4 } });
  // ambiente estimado por hora y faros 3D
  map.addSource('amb', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'amb-h', type: 'heatmap', source: 'amb', maxzoom: 16.5, paint: { 'heatmap-weight': ['get', 'w'], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 1.2, 15, 2.4], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 11, 18, 15, 46], 'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, .75, 16.5, 0],
    'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', .2, 'rgba(120,40,120,.35)', .45, 'rgba(200,60,90,.55)', .7, 'rgba(230,88,55,.75)', 1, 'rgba(255,200,120,.9)'] } }, 'cl');
  map.addSource('faros', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'faros-x', type: 'fill-extrusion', source: 'faros', minzoom: 13.6, paint: { 'fill-extrusion-color': ['get', 'col'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': .85, 'fill-extrusion-vertical-gradient': true } }, 'cl');
  map.addSource('pie', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'pie-f', type: 'fill', source: 'pie', paint: { 'fill-color': ['match', ['get', 'k'], 5, '#4FD1A1', 10, '#F2B84B', '#E65837'], 'fill-opacity': .07 } }, 'amb-h');
  map.addLayer({ id: 'pie-l', type: 'line', source: 'pie', paint: { 'line-color': ['match', ['get', 'k'], 5, '#4FD1A1', 10, '#F2B84B', '#E65837'], 'line-width': 1.5, 'line-dasharray': [2, 2] } }, 'amb-h');
  map.addLayer({ id: 'pie-n', type: 'symbol', source: 'pie', layout: { 'symbol-placement': 'line', 'text-field': ['get', 'm'], 'text-font': ['Noto Sans Medium'], 'text-size': 11 }, paint: { 'text-color': '#1A1238', 'text-halo-color': '#ffffff', 'text-halo-width': 1.4 } });
  // pines patrocinados (anuncios.json con tipo «pin» y lat/lon)
  const pins = ADS.filter(a => adOn(a) && a.tipo === 'pin' && a.lat && a.lon);
  map.addSource('pins', { type: 'geojson', data: { type: 'FeatureCollection', features: pins.map((a, i) => ({ type: 'Feature', properties: { i, t: a.marca || a.titulo || '' }, geometry: { type: 'Point', coordinates: [+a.lon, +a.lat] } })) } });
  map.addLayer({ id: 'pins-c', type: 'circle', source: 'pins', paint: { 'circle-radius': 9, 'circle-color': '#F2B84B', 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff' } });
  map.addLayer({ id: 'pins-n', type: 'symbol', source: 'pins', layout: { 'text-field': ['concat', ['get', 't'], '\nPatrocinado'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'text-offset': [0, 1.4], 'text-anchor': 'top' }, paint: { 'text-color': '#F2B84B', 'text-halo-color': '#1B1A1F', 'text-halo-width': 1.4 } });
  map.on('click', 'pins-c', e => { const a = pins[e.features[0].properties.i]; openSheet(`<div class="sp">${a.img ? `<div class="ph"><img src="${esc(a.img)}" alt=""></div>` : ''}<div class="bd" style="padding-top:28px"><span class="adl">Patrocinado</span><h2 id="s-title">${esc(a.titulo || a.marca)}</h2><p>${esc(a.texto || '')}</p>${a.url ? `<a class="btn" target="_blank" rel="noopener sponsored" href="${esc(utm(a.url))}">${esc(a.cta || 'Ver más')}</a>` : ''}</div></div>`) });
  map.on('click', 'metro-s', e => { const p = e.features[0].properties; toast(`Ⓜ ${p.n} · ${p.ls}`) });
  for (const id of ['pins-c', 'metro-s']) { map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', id, () => map.getCanvas().style.cursor = '') }
  map.on('moveend', () => { if (lay.pie && sel === null && !here) drawPie() });
  map.on('click', () => { $('#mlayers').hidden = true; $('#blay').setAttribute('aria-expanded', 'false') });
  Object.keys(lay).forEach(k => setLayer(k, lay[k]));
  clockH = nowH(); paintHour(); setMode(mmode);
}
// panel de capas + reloj
$('#bmetro').onclick = () => { setLayer('metro', !lay.metro); toast(lay.metro ? 'Metro y tranvía a la vista' : 'Metro oculto') };
$('#bmetro').setAttribute('aria-pressed', lay.metro);
$('#mlayers').insertAdjacentHTML('beforeend', [['pie', 'A pie 5·10·15′']].map(([k, n]) => `<button type="button" class="chip" data-lay="${k}" aria-pressed="${!!lay[k]}">${n}</button>`).join('') +
  [['', 'Todos los sitios'], ['hoy', 'Con plan hoy'], ['favs', 'Mis guardados']].map(([k, n]) => `<button type="button" class="chip" data-mf="${k}" aria-pressed="${mfil === k}">${n}</button>`).join('') +
  (!EMBED && navigator.mediaDevices?.getUserMedia && 'ontouchstart' in window ? '<button type="button" class="chip arb" id="bar"><svg><use href="#i-compass"/></svg>Brújula con cámara</button>' : ''));
function setMode(m) { // «Sitios» (tarjetas y grupos) o «La noche en vivo» (reloj, ambiente y faros): nunca las dos a la vez
  mmode = m; $$('#mbottom [data-mm]').forEach(b => b.setAttribute('aria-selected', b.dataset.mm === m));
  const n = m === 'noche'; $('#mclock').hidden = !n; $('#maplist').hidden = n || !!route.plan; if (!n) stopPlay();
  if (!map?.getLayer('amb-h')) return;
  [['amb-h', n], ['faros-x', n], ['cl', !n], ['cl-n', !n]].forEach(([id, on]) => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
  if (n) { clockH = clockH ?? nowH(); paintHour(); if (!RM && map.getPitch() < 30) map.easeTo({ pitch: 52, bearing: -18, zoom: Math.max(map.getZoom(), 13.6), duration: 1400 }) }
}
$('#mbottom').addEventListener('click', e => { const b = e.target.closest('[data-mm]'); if (b) setMode(b.dataset.mm) });
$('#mlayers').addEventListener('click', e => {
  const b = e.target.closest('[data-lay]'); if (b) setLayer(b.dataset.lay, !lay[b.dataset.lay]);
  const f = e.target.closest('[data-mf]'); if (f) { mfil = f.dataset.mf; $$('#mlayers [data-mf]').forEach(x => x.setAttribute('aria-pressed', x === f)); map?.getSource('v')?.setData(venuesGeo()); renderMapList(); paintHour(); if (!mapPts().length) toast(mfil === 'favs' ? 'Aún no has guardado sitios' : 'Hoy no hay planes con sitio en el mapa') }
});
$('#blay').onclick = () => { const p = $('#mlayers'); p.hidden = !p.hidden; $('#blay').setAttribute('aria-expanded', !p.hidden) };
$('#mclk-r').addEventListener('input', e => { stopPlay(); clockH = +e.target.value; paintHour() });
function stopPlay() { clearInterval(playT); playT = null; $('#mclk-p').setAttribute('aria-pressed', 'false'); $('#mclk-p').innerHTML = '▶' }
$('#mclk-p').onclick = () => { if (playT) return stopPlay(); if (clockH >= 30) clockH = 19; $('#mclk-p').setAttribute('aria-pressed', 'true'); $('#mclk-p').innerHTML = '❚❚'; playT = setInterval(() => { clockH += .5; if (clockH > 30) { stopPlay(); clockH = 30 } paintHour() }, RM ? 900 : 420) };
// Sorpréndeme: un sitio al azar según tus gustos (y agitando el móvil)
function surprise() {
  if (!map) return; const pool = mapPts().filter(l => !gustos || gustos.includes(groupOf(l.c).id)), arr = pool.length ? pool : mapPts(); if (!arr.length) return;
  const w = arr.map(l => .15 + actOf(l, clockH ?? 23)), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, l = arr[0]; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) { l = arr[i]; break } }
  map.flyTo({ center: [l.lon, l.lat], zoom: 16.2, pitch: 62, bearing: Math.random() * 120 - 60, duration: RM ? 0 : 2600, curve: 1.6, essential: true });
  setTimeout(() => selectVenue(l.id, false, true), RM ? 0 : 2400); toast(`🎲 ${l.n}`);
}
$('#bdice').onclick = () => { $('#mlayers').hidden = true; $('#blay').setAttribute('aria-expanded', 'false'); surprise() };
if (!EMBED && 'DeviceMotionEvent' in window) { let last = 0; addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || location.hash !== '#mapa') return; const f = Math.abs(a.x) + Math.abs(a.y) + Math.abs(a.z); if (f > 42 && Date.now() - last > 3000) { last = Date.now(); surprise() } }) }
// Cómo vuelvo a casa
function openVolver() {
  const from = sel !== null ? L[sel] : here || (map ? { lat: map.getCenter().lat, lon: map.getCenter().lng } : { lat: 41.3874, lon: 2.1686 });
  const fromTxt = sel !== null ? L[sel].n : here ? 'donde estás' : 'el centro del mapa';
  const m = metroAt(nowHH()), st = nearSt(from, 3), wd = svcDay();
  const plan = m.open ? (m.end ? `<p class="mv ok"><b>Metro abierto</b> ${m.m <= 90 ? `· cierra en <b>${m.m} min</b> (a las ${hh(m.end)})` : `hasta las ${hh(m.end)}`}</p>` : `<p class="mv ok"><b>Metro abierto toda la noche</b> (noche del sábado al domingo)</p>`)
    : `<p class="mv no"><b>Metro cerrado</b> · vuelve a abrir a las 05:00. Tira de <b>Nitbus</b> o taxi.</p>`;
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">Volver a casa · orientativo</span><h2 id="s-title">¿Cómo vuelvo?</h2>${plan}
    <h3 class="sh">Metro más cerca<small>desde ${esc(fromTxt)}</small></h3>
    <div class="mst">${st.map(s => `<button type="button" data-mst="${s.lat},${s.lon}"><b>Ⓜ ${esc(s.n)}</b><span>${s.l.map(badge).join('')}</span><small>≈ ${walk(from, s)} min andando</small></button>`).join('')}</div>
    <h3 class="sh">Horario del metro<small>TMB</small></h3>
    <ul class="mh"><li class="${[0, 1, 2, 3, 4].includes(wd) ? 'on' : ''}"><b>Domingo a jueves</b><span>05:00 – 00:00</span></li><li class="${wd === 5 ? 'on' : ''}"><b>Viernes y vísperas de festivo</b><span>05:00 – 02:00</span></li><li class="${wd === 6 ? 'on' : ''}"><b>Sábado</b><span>toda la noche</span></li></ul>
    <h3 class="sh">De madrugada: Nitbus</h3>
    <p class="note">Los buses nocturnos (líneas N) cubren la noche cuando no hay metro y la mayoría pasan por <b>plaça de Catalunya</b>. Mira tu línea y la próxima salida en la app o la web de AMB/TMB.</p>
    <form id="vform" class="vform"><label for="vdest">¿A dónde vas?</label><div><input id="vdest" type="text" placeholder="Tu calle o barrio" autocomplete="street-address"><button class="btn" type="submit">Ruta en transporte</button></div></form>
    <div class="vlinks"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.tmb.cat/es/horaris">Horarios TMB</a><a class="btn ghost" target="_blank" rel="noopener" href="https://www.ambmobilitat.cat">Nitbus · AMB</a></div>
    <p class="note">Horarios según TMB; pueden cambiar en festivos, verbenas y obras. Compruébalo antes de salir.</p></div></div>`);
  $('#vform').onsubmit = e => { e.preventDefault(); const q = $('#vdest').value.trim(); window.open(`https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lon}${q ? '&destination=' + encodeURIComponent(q + ', Barcelona') : ''}&travelmode=transit`, '_blank', 'noopener') };
  $$('#sbody [data-mst]').forEach(b => b.onclick = () => { const [a, o] = b.dataset.mst.split(',').map(Number); closeSheet(); location.hash = 'mapa'; setLayer('metro', true); map?.flyTo({ center: [o, a], zoom: 16.3, pitch: 50, duration: RM ? 0 : 1800 }) });
}
$('#bhome').onclick = () => { $('#mlayers').hidden = true; $('#blay').setAttribute('aria-expanded', 'false'); openVolver() };
// Brújula (cámara + orientación): los sitios flotan en la dirección real
let arOn = false, arStream = null, arHead = 0;
const bearing = (a, b) => { const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r), x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r); return (Math.atan2(y, x) / r + 360) % 360 };
function arFrame() {
  if (!arOn) return; const me = here, W = innerWidth, fov = 60;
  const pts = me ? mapPts().map(l => ({ l, d: km(me, l), b: bearing(me, l) })).filter(x => x.d < 1.6).sort((a, b) => a.d - b.d).slice(0, 14) : [];
  $('#arl').innerHTML = pts.map(x => { let dif = ((x.b - arHead + 540) % 360) - 180; if (Math.abs(dif) > fov / 2 + 8) return ''; const xp = W / 2 + dif / (fov / 2) * W / 2, yp = 18 + Math.min(60, x.d * 40); return `<button type="button" class="arp" data-l="${esc(x.l.id)}" style="left:${xp}px;top:${yp}%;--pc:${COL[groupOf(x.l.c).id]}"><b>${esc(x.l.n)}</b><small>${x.d < 1 ? Math.round(x.d * 1000) + ' m' : x.d.toFixed(1) + ' km'} · ≈ ${walk(me, x.l)} min</small></button>` }).join('');
  $('#arh').textContent = me ? `${Math.round(arHead)}° · ${pts.length} sitios a menos de 1,6 km` : 'Buscando dónde estás…';
  requestAnimationFrame(arFrame);
}
function onOri(e) { const h = e.webkitCompassHeading ?? (e.absolute || e.alpha != null ? 360 - e.alpha : null); if (h != null) arHead = h }
async function openAR() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission();
    arStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  } catch { toast('Hace falta permiso de cámara y orientación'); return }
  $('#arv').srcObject = arStream; $('#ar').hidden = false; arOn = true;
  addEventListener('deviceorientationabsolute', onOri); addEventListener('deviceorientation', onOri);
  if (!here && navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { here = { lat: p.coords.latitude, lon: p.coords.longitude } }, () => toast('Activa la ubicación'), { enableHighAccuracy: true });
  arFrame();
}
function closeAR() { arOn = false; $('#ar').hidden = true; arStream?.getTracks().forEach(t => t.stop()); arStream = null; removeEventListener('deviceorientationabsolute', onOri); removeEventListener('deviceorientation', onOri) }
$('#mlayers').addEventListener('click', e => { if (e.target.closest('#bar')) { $('#mlayers').hidden = true; openAR() } });
$('#arx').onclick = closeAR;
$('#arl').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { closeAR(); openLocal(byId(b.dataset.l)) } });
// recorrido cinematográfico de un plan
let tourOn = false;
async function tour(p) {
  if (!map) return; const st = p.paradas.map(s => byId(s.l)).filter(l => l.lat); tourOn = true; $('#rt-play').textContent = '■';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < st.length && tourOn; i++) {
    const l = st[i], nx = st[i + 1];
    map.flyTo({ center: [l.lon, l.lat], zoom: 16.8, pitch: 64, bearing: nx ? bearing(l, nx) : map.getBearing() + 40, duration: RM ? 0 : 2600, curve: 1.3, essential: true });
    $('#routebar b').textContent = `${i + 1}/${st.length} · ${p.paradas[i].h} · ${l.n}`; await wait(RM ? 1500 : 3800);
  }
  if (tourOn) { const b = new maplibregl.LngLatBounds(); st.forEach(l => b.extend([l.lon, l.lat])); map.fitBounds(b, { padding: { top: 120, bottom: 200, left: 60, right: 60 }, maxZoom: 16.2, pitch: 45, duration: 1500 }); const mins = st.slice(1).reduce((s, l, i) => s + walk(st[i], l), 0); $('#routebar b').textContent = `${p.t} · ${st.length} paradas · ≈ ${mins} min andando`; toast(`Recorrido hecho: ${st.length} paradas, ≈ ${mins} min a pie`) }
  tourOn = false; if ($('#rt-play')) $('#rt-play').textContent = '▶';
}
function drawLine(coords, pts) { // la línea de la ruta se dibuja poco a poco
  const src = map.getSource('ruta'), seg = [];
  for (let i = 0; i < coords.length - 1; i++) for (let k = 0; k < 30; k++) seg.push([coords[i][0] + (coords[i + 1][0] - coords[i][0]) * k / 30, coords[i][1] + (coords[i + 1][1] - coords[i][1]) * k / 30]); seg.push(coords[coords.length - 1]);
  let n = RM ? seg.length : 2; const step = () => { if (!route.plan) return; n = Math.min(seg.length, n + 2); src.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: seg.slice(0, n) } }, ...pts] }); if (n < seg.length) requestAnimationFrame(step) }; step();
}

/* ---------- REVISTA ---------- */
const PAGES = 48, pn = i => String(i).padStart(2, '0');
function renderRevistaArts() { $('#rarts').innerHTML = AR.map(artCard).join('') + adSlot('revista', true); fillAds($('#rarts')) }
$('#thumbs').innerHTML = Array.from({ length: PAGES }, (_, i) => `<button type="button" data-p="${i}" aria-label="Página ${i + 1}"><img src="p/t${pn(i + 1)}.webp" alt="" loading="lazy"><span>${i + 1}</span></button>`).join('');
$('#rtrack').innerHTML = Array.from({ length: PAGES }, (_, i) => `<figure><img src="p/${pn(i + 1)}.webp" alt="Página ${i + 1}" loading="lazy"></figure>`).join('');
function openReader(i = 0) { $('#reader').hidden = false; const t = $('#rtrack'); t.scrollLeft = i * t.clientWidth; $('#rpage').textContent = `${i + 1} / ${PAGES}`; t.focus({ preventScroll: true }) }
function closeReader() { $('#reader').hidden = true }
const goPage = d => { const t = $('#rtrack'), i = Math.round(t.scrollLeft / t.clientWidth) + d; t.scrollTo({ left: Math.max(0, Math.min(PAGES - 1, i)) * t.clientWidth, behavior: 'smooth' }) };
$('#leer').onclick = () => openReader(0);
$('#thumbs').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) openReader(+b.dataset.p) });
$('#rx').onclick = closeReader; $('#rprev').onclick = () => goPage(-1); $('#rnext').onclick = () => goPage(1);
$('#rtrack').addEventListener('scroll', () => { const t = $('#rtrack'); $('#rpage').textContent = `${Math.round(t.scrollLeft / t.clientWidth) + 1} / ${PAGES}` }, { passive: true });
$('#rtrack').addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); goPage(1) } if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(-1) } });

/* ---------- avisos (solo en la app instalada) ---------- */
if ('Notification' in window && !EMBED) {
  $('#pushcard').hidden = false;
  $('#push').onclick = async () => { try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Avisos activados' : 'Avisos no activados') } catch { toast('Tu navegador no permite avisos') } };
}

let tt; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2400) }

/* ---------- estadísticas sin cookies (solo en la web: WordPress cuenta, no guarda IP ni identifica a nadie) ---------- */
const STATS = window.FOCO_API && !EMBED ? window.FOCO_API + 'hit' : null;
function track(e, k = '') {
  if (!STATS) return;
  const q = new URLSearchParams(location.search), body = JSON.stringify({ e, k: String(k).slice(0, 60), s: (q.get('utm_source') || '').slice(0, 30) });
  try { if (!(navigator.sendBeacon && navigator.sendBeacon(STATS, new Blob([body], { type: 'application/json' })))) fetch(STATS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}) } catch {}
}
{
  const q = new URLSearchParams(location.search);
  if (q.get('utm_medium') === 'qr' && !sessionStorage.getItem('foco.qr')) { try { sessionStorage.setItem('foco.qr', '1') } catch {} track('qr', q.get('utm_content') || 'revista') }
  const vista = () => track('vista', TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'noche');
  vista(); addEventListener('hashchange', vista);
  for (const [n, f] of [['local', l => l?.id], ['plan', p => p?.id], ['articulo', a => a?.id], ['noticia', n => n?.id]]) {
    const name = 'open' + { local: 'Local', plan: 'Plan', articulo: 'Article', noticia: 'News' }[n];
    const orig = { openLocal, openPlan, openArticle, openNews }[name];
    const wrapped = (...a) => { track(n, f(a[0])); return orig(...a) };
    if (name === 'openLocal') openLocal = wrapped; else if (name === 'openPlan') openPlan = wrapped; else if (name === 'openArticle') openArticle = wrapped; else openNews = wrapped;
  }
  const _ov = openVolver; openVolver = (...a) => { track('volver'); return _ov(...a) };
  document.addEventListener('click', e => {
    const ad = e.target.closest('a[data-ad]'); if (ad) track('anuncio', ad.dataset.ad);
    if (e.target.closest('[data-open="anunciate"]')) track('anunciate');
    if (e.target.closest('[data-share]')) track('compartir', e.target.closest('[data-share]').dataset.share);
    const mm = e.target.closest('[data-mm="noche"]'); if (mm) track('noche-en-vivo');
  }, true);
}

/* ---------- v9 · aviso «descarga la app» (solo en navegador, no en la app instalada) ---------- */
(() => {
  const g = document.getElementById('getapp'); if (!g || EMBED) return;
  const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone || document.referrer.startsWith('android-app://');
  const ua = navigator.userAgent, and = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
  if (inst || !(and || ios) || store.get('foco.getapp', 0) > Date.now()) return;
  if (ios) document.getElementById('getapp-t').textContent = 'Añádela a tu iPhone en 3 toques';
  g.hidden = false;
  g.querySelector('a').addEventListener('click', () => typeof track === 'function' && track('descarga', 'banner'));
  g.querySelector('button').addEventListener('click', () => { g.hidden = true; store.set('foco.getapp', Date.now() + 14 * 864e5); });
})();

/* =====================================================================
   v12 · las 12 mejoras
   1 enlaces directos (QR)  2 aviso último metro  4 agenda + publicar evento
   5 planes de grupo  6 catalán / inglés  7 privacidad visible  8 estadísticas para el local
   9 ocio seguro  10 insignia «Bajo el foco» (panel)  11 pasaporte de barrios  12 informe de la noche
   ===================================================================== */
const V12API = window.FOCO_API || null;
const uid = (() => { let u = store.get('foco.uid', ''); if (!u) { u = Math.random().toString(36).slice(2, 12); store.set('foco.uid', u) } return u })();

/* ---------- 1 · enlaces directos: #local-ID, #plan-ID, #art-ID, #lista-ID, #barrio-X, #pag-N, #agenda, #anunciate, #grupo-ID ---------- */
function deep() {
  const h = decodeURIComponent(location.hash.slice(1)); if (!h || TABS.includes(h) || !L.length) return;
  const m = /^(local|plan|art|lista|barrio|pag|grupo)-(.+)$/.exec(h);
  const go = (tab, fn) => { history.replaceState(null, '', '#' + tab); route(); setTimeout(fn, 60) };
  if (h === 'agenda') return go('noche', () => $('#h-agenda').scrollIntoView({ behavior: 'auto', block: 'start' }));
  if (h === 'anunciate') return go('noche', openForm);
  if (h === 'ocio-seguro') return go('noche', openSafe);
  if (!m) return;
  const [, k, id] = m;
  if (k === 'local' && byId(id)) go('explorar', () => openLocal(byId(id)));
  else if (k === 'plan' && PL.find(p => p.id === id)) go('planes', () => openPlan(PL.find(p => p.id === id)));
  else if (k === 'art' && AR.find(a => a.id === id)) go('revista', () => openArticle(AR.find(a => a.id === id)));
  else if (k === 'lista' && LISTAS.find(x => x.id === id)) go('explorar', () => openList(LISTAS.find(x => x.id === id)));
  else if (k === 'barrio') go('explorar', () => openList(null, id, `${L.filter(l => l.b === id).length} sitios en ${id}.`));
  else if (k === 'pag' && +id >= 1 && +id <= PAGES) go('revista', () => openReader(+id - 1));
  else if (k === 'grupo') go('planes', () => openGroup(id));
}
addEventListener('hashchange', () => setTimeout(deep, 0));

/* ---------- 2 · aviso del último metro ---------- */
const metroEnd = () => { const m = metroAt(nowHH()); if (!m.open || !m.end) return null; const d = new Date(); d.setSeconds(0, 0); return new Date(d.getTime() + m.m * 6e4) };
function metroBanner() {
  const b = $('#metrobar'); if (!b) return;
  const end = metroEnd(), alarm = store.get('foco.metroAviso', 0), now = Date.now();
  const left = end ? Math.round((end - now) / 6e4) : null;
  const show = left !== null && left <= 30 && left >= 0;
  b.hidden = !show;
  if (show) b.querySelector('b').textContent = left <= 1 ? T('El último metro sale ya') : T('Último metro en') + ` ${left} min`;
  if (alarm && now >= alarm && now - alarm < 30 * 6e4) {
    store.set('foco.metroAviso', 0);
    toast(T('Quedan 20 minutos para el último metro')); try { navigator.vibrate?.([300, 120, 300]) } catch {}
    if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('FOCO · ' + T('Último metro'), { body: T('Quedan 20 minutos para el último metro'), icon: 'icons/icon-192.png', tag: 'metro' })).catch(() => {});
  }
}
setInterval(metroBanner, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) metroBanner() });
function setMetroAlarm() {
  const end = metroEnd();
  if (!end) { toast(T('Hoy no hace falta: el metro no cierra o ya está cerrado')); return }
  const at = end.getTime() - 20 * 6e4;
  if (at <= Date.now()) { toast(T('Ya quedan menos de 20 minutos')); metroBanner(); return }
  store.set('foco.metroAviso', at); track('metro-aviso');
  if ('Notification' in window && Notification.permission === 'default' && !EMBED) Notification.requestPermission().catch(() => {});
  const t = new Date(at); toast(`${T('Te avisaremos a las')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`);
}
{
  const _ov = openVolver;
  openVolver = (...a) => {
    _ov(...a);
    const end = metroEnd(), alarm = store.get('foco.metroAviso', 0);
    $('#sbody .mv')?.insertAdjacentHTML('afterend', `<div class="v12box">${end ? `<button type="button" class="btn" id="malarm">${alarm > Date.now() ? T('Aviso puesto: 20 min antes') : T('Avísame 20 min antes del último metro')}</button><p class="note">${T('El aviso salta con FOCO abierta o en segundo plano. Con el móvil bloqueado mucho rato, el sistema puede retrasarlo.')}</p>` : ''}<button type="button" class="btn ghost" id="vsafe">${T('Ocio seguro: ayuda y compartir ubicación')}</button></div>`);
    $('#malarm')?.addEventListener('click', e => { setMetroAlarm(); e.target.textContent = T('Aviso puesto: 20 min antes') });
    $('#vsafe').onclick = openSafe;
  };
}

/* ---------- 4 · agenda: publicar un evento ---------- */
const ESTILOS = ['Electrónica', 'Rock / indie', 'Jazz / soul', 'Latino', 'Pop / comercial', 'Hip hop', 'Flamenco', 'Acústico', 'DJ variado', 'Otro'];
function openEventForm() {
  const opts = [...L].sort((a, b) => a.n.localeCompare(b.n)).map(l => `<option value="${esc(l.id)}">${esc(l.n)}</option>`).join('');
  openSheet(`<form class="f" id="fev" novalidate><h2 id="s-title">${T('Publica tu evento en FOCO')}</h2><p class="meta">${T('Gratis. Lo revisamos y sale en la agenda en 24–48 horas.')}</p>
    <label for="ev-l">${T('Local')}<select id="ev-l" required><option value="">${T('Elige el local')}</option>${opts}<option value="otro">${T('Otro (escríbelo abajo)')}</option></select></label>
    <label for="ev-t">${T('Nombre del evento')}<input id="ev-t" required maxlength="90"></label>
    <div class="two"><label for="ev-f">${T('Fecha')}<input id="ev-f" type="date" required min="${dayKey(today)}"></label><label for="ev-h">${T('Hora')}<input id="ev-h" type="time" required></label></div>
    <div class="two"><label for="ev-p">${T('Precio')}<input id="ev-p" placeholder="${T('Gratis, 10 €, 12–15 €…')}" maxlength="30"></label><label for="ev-s">${T('Música')}<select id="ev-s"><option value="">—</option>${ESTILOS.map(s => `<option>${esc(s)}</option>`).join('')}</select></label></div>
    <label for="ev-u">${T('Enlace de entradas o información (opcional)')}<input id="ev-u" type="url" placeholder="https://"></label>
    <label for="ev-d">${T('Descripción corta (opcional)')}<textarea id="ev-d" maxlength="280" rows="3"></textarea></label>
    <label for="ev-c">${T('Tu email o teléfono (no se publica)')}<input id="ev-c" required maxlength="80" autocomplete="email"></label>
    <input id="ev-hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
    <button class="btn" type="submit">${T('Enviar evento')}</button><p class="note">${T('Solo usamos tu contacto para confirmar el evento.')}</p></form>`);
  $('#fev').onsubmit = async e => {
    e.preventDefault(); const v = id => $('#' + id).value.trim();
    const d = { l: v('ev-l'), t: v('ev-t'), f: v('ev-f'), h: v('ev-h'), p: v('ev-p'), s: v('ev-s'), u: v('ev-u'), d: v('ev-d'), c: v('ev-c'), hp: v('ev-hp') };
    if (!d.l || !d.t || !d.f || !d.h || !d.c) { toast(T('Faltan datos: local, nombre, fecha, hora y contacto')); return }
    if (V12API) {
      const r = await fetch(V12API + 'evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }).catch(() => null);
      if (r?.ok) { closeSheet(); toast(T('Recibido. Te avisamos cuando esté publicado.')); track('evento-envio', d.l); return }
    }
    const ln = byId(d.l)?.n || d.l;
    location.href = `https://wa.me/${WA}?text=` + encodeURIComponent(`Evento para FOCO\n${d.t}\n${ln}\n${d.f} ${d.h}\n${d.p}${d.s ? ' · ' + d.s : ''}\n${d.u}\n${d.d}\nContacto: ${d.c}`);
  };
}
$('#evpub')?.addEventListener('click', openEventForm);

/* ---------- 5 · planes de grupo: los amigos votan las paradas ---------- */
const GAPI = V12API ? V12API + 'grupo' : null;
async function newGroup(t, ids, plan = '') {
  ids = [...new Set(ids)].filter(byId).slice(0, 8);
  if (ids.length < 2) { toast(T('Hacen falta al menos 2 sitios')); return }
  if (!GAPI) { toast(T('Los planes de grupo funcionan en la app publicada')); return }
  const r = await fetch(GAPI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t, c: ids, p: plan }) }).catch(() => null);
  const j = r?.ok ? await r.json().catch(() => null) : null;
  if (!j?.id) { toast(T('No se ha podido crear. Prueba otra vez.')); return }
  track('grupo', 'nuevo'); const mine = store.get('foco.grupos', []); mine.unshift({ id: j.id, t }); store.set('foco.grupos', mine.slice(0, 10));
  openGroup(j.id, true);
}
async function openGroup(id, fresh = false) {
  if (!GAPI) { toast(T('Los planes de grupo funcionan en la app publicada')); return }
  const r = await fetch(`${GAPI}/${encodeURIComponent(id)}?u=${uid}`).catch(() => null);
  const g = r?.ok ? await r.json().catch(() => null) : null;
  if (!g?.c) { toast(T('Este plan de grupo ya no existe')); return }
  const mine = g.mio || {}, sc = id2 => (g.v?.[id2]?.[0] || 0) - (g.v?.[id2]?.[1] || 0);
  const order = [...g.c].filter(byId).sort((a, b) => sc(b) - sc(a));
  const top = order.filter(i => sc(i) > 0).slice(0, 3);
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Plan de grupo')}</span><h2 id="s-title">${esc(g.t)}</h2>
    <p class="meta">${g.n || 0} ${T('personas han votado')} · ${T('vota sí o no en cada sitio')}</p>
    ${fresh ? `<p class="note">${T('Envía el enlace al grupo: cada uno vota desde su móvil, sin registrarse.')}</p>` : ''}
    <button type="button" class="btn" id="gshare"><svg><use href="#i-share"/></svg>${T('Enviar al grupo')}</button>
    <div class="gvote">${order.map(i => { const l = byId(i), v = g.v?.[i] || [0, 0]; return `<div class="gv" data-gid="${esc(i)}"><button type="button" class="gl" data-l="${esc(i)}"><b>${esc(l.n)}</b><small>${esc(l.c)} · ${esc(l.b)}</small></button><button type="button" class="gb" data-gv="1" aria-pressed="${mine[i] === 1}" aria-label="${T('Sí')}: ${esc(l.n)}">👍 <span>${v[0]}</span></button><button type="button" class="gb" data-gv="-1" aria-pressed="${mine[i] === -1}" aria-label="${T('No')}: ${esc(l.n)}">👎 <span>${v[1]}</span></button></div>` }).join('')}</div>
    <button type="button" class="btn ghost" id="gsend">${T('Guardar mi voto')}</button>
    ${top.length >= 2 ? `<h3 class="sh">${T('Lo que gana ahora')}</h3><ol class="gtop">${top.map(i => `<li>${esc(byId(i).n)}</li>`).join('')}</ol><button type="button" class="btn" id="groute"><svg><use href="#i-route"/></svg>${T('Ver la ruta del grupo')}</button>` : `<p class="note">${T('Cuando haya votos, aquí sale la ruta ganadora.')}</p>`}
    </div></div>`);
  const votes = { ...mine };
  $$('#sbody .gv').forEach(row => row.addEventListener('click', e => {
    const b = e.target.closest('[data-gv]'); if (!b) return; const i = row.dataset.gid, v = +b.dataset.gv;
    votes[i] = votes[i] === v ? 0 : v; $$('[data-gv]', row).forEach(x => x.setAttribute('aria-pressed', +x.dataset.gv === votes[i]));
  }));
  $('#gshare').onclick = () => share(g.t, T('Vota dónde vamos esta noche'), '#grupo-' + id);
  $('#gsend').onclick = async () => {
    const r2 = await fetch(`${GAPI}/${encodeURIComponent(id)}/voto`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ u: uid, v: votes }) }).catch(() => null);
    if (r2?.ok) { toast(T('Voto guardado')); track('grupo', 'voto'); openGroup(id) } else toast(T('No se ha podido guardar el voto'));
  };
  $('#groute')?.addEventListener('click', () => { const p = { id: 'grupo-' + id, t: g.t, para: T('Grupo'), dur: '', precio: '', img: 'planes-para-dos', d: T('Elegido por el grupo'), paradas: top.map((i, n) => ({ l: i, h: `${n + 1}ª`, q: T('Elegido por el grupo') })) }; closeSheet(); onMap(() => showRoute(p)) });
}
{
  const _op = openPlan;
  openPlan = p => {
    _op(p);
    $('#sbody [data-route]')?.insertAdjacentHTML('afterend', `<button type="button" class="btn ghost" id="pgroup"><svg><use href="#i-heart"/></svg>${T('Votar con amigos')}</button>`);
    $('#pgroup')?.addEventListener('click', () => {
      const ids = p.paradas.map(s => s.l), extra = [];
      p.paradas.forEach(s => { const a = byId(s.l); if (!a?.lat) return; const alt = L.find(x => !ids.includes(x.id) && !extra.includes(x.id) && x.lat && groupOf(x.c).id === groupOf(a.c).id && km(a, x) < .7); if (alt) extra.push(alt.id) });
      newGroup(p.t, [...ids, ...extra], p.id);
    });
  };
}

/* ---------- 6 · idiomas: castellano, català, English (interfaz; los textos de la redacción siguen en castellano) ---------- */
let LANG = store.get('foco.lang', '') || ((navigator.language || 'es').slice(0, 2) === 'ca' ? 'ca' : (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es');
const I18N = window.FOCO_I18N || { ca: {}, en: {}, re: { ca: [], en: [] } };
function T(s) { return LANG === 'es' ? s : (I18N[LANG][s] ?? s) }
const tx = s => { if (LANG === 'es') return null; const k = s.trim(); if (!k) return null; let o = I18N[LANG][k]; if (o == null) for (const [re, rep] of I18N.re[LANG]) if (re.test(k)) { o = k.replace(re, rep); break } return o == null ? null : s.replace(k, o) };
const ORIG = new WeakMap();
function trNode(n) {
  if (n.nodeType === 3) { const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) || p.closest?.('[data-notr]')) return; const src = ORIG.get(n) ?? n.nodeValue; const o = tx(src); if (o !== null) { if (!ORIG.has(n)) ORIG.set(n, src); if (n.nodeValue !== o) n.nodeValue = o } else if (LANG === 'es' && ORIG.has(n)) n.nodeValue = ORIG.get(n); return }
  if (n.nodeType !== 1) return;
  for (const a of ['aria-label', 'placeholder', 'title']) if (n.hasAttribute(a)) { const k = 'data-o-' + a, src = n.getAttribute(k) ?? n.getAttribute(a), o = tx(src); if (o !== null) { if (!n.hasAttribute(k)) n.setAttribute(k, src); n.setAttribute(a, o) } else if (LANG === 'es' && n.hasAttribute(k)) n.setAttribute(a, n.getAttribute(k)) }
  for (const c of n.childNodes) trNode(c);
}
const trObs = new MutationObserver(ms => { if (LANG === 'es') return; trObs.disconnect(); for (const m of ms) { if (m.type === 'characterData') trNode(m.target); else m.addedNodes.forEach(trNode) } observeTr() });
const observeTr = () => trObs.observe(document.body, { childList: true, subtree: true, characterData: true });
function setLang(l) {
  LANG = l; window.FOCO_LANG = l; store.set('foco.lang', l); document.documentElement.lang = l; track('idioma', l);
  trNode(document.body); renderNoche(); renderPlanes(); renderExplorar(); renderFavs(); route();
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
}
document.documentElement.lang = LANG; window.FOCO_LANG = LANG;
observeTr();
document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang) });

/* ---------- 9 · ocio seguro ---------- */
function openSafe() {
  const tc = store.get('foco.confianza', '');
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Ocio seguro')}</span><h2 id="s-title">${T('Si algo va mal')}</h2>
    <div class="safe">
      <a class="sf urg" href="tel:112"><b>112</b><span>${T('Emergencias: policía, ambulancia, bomberos')}</span></a>
      <a class="sf" href="tel:016"><b>016</b><span>${T('Violencia machista. Gratis, 24 horas, no aparece en la factura')}</span></a>
      <a class="sf" href="tel:900900120"><b>900 900 120</b><span>${T('Línea contra la violencia machista de Catalunya, 24 horas')}</span></a>
    </div>
    <h3 class="sh">${T('Compartir dónde estoy')}</h3>
    <label class="tc" for="tcn">${T('Contacto de confianza (se guarda solo en este móvil)')}<input id="tcn" inputmode="tel" placeholder="${T('Ej.: 600 000 000')}" value="${esc(tc)}"></label>
    <div class="acts two"><button type="button" class="act" id="sloc"><svg><use href="#i-go"/></svg>${T('Enviar mi ubicación')}</button><button type="button" class="act" id="shome"><svg><use href="#i-heart"/></svg>${T('Ya estoy en casa')}</button></div>
    <h3 class="sh">${T('Más ayuda')}</h3>
    <div class="vlinks"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.farmaguia.net">${T('Farmacias de guardia')}</a><button type="button" class="btn ghost" id="svol">${T('¿Cómo vuelvo?')}</button></div>
    <ul class="tips"><li>${T('Bebe agua entre copa y copa.')}</li><li>${T('No dejes tu vaso sin vigilar.')}</li><li>${T('Si alguien no está bien, no lo dejes solo y llama al 112.')}</li><li>${T('En fiestas de barrio, busca los puntos lila del Ayuntamiento.')}</li></ul>
    <p class="note">${T('FOCO no guarda tu ubicación: se envía directamente desde tu móvil a quien tú elijas.')}</p></div></div>`);
  track('ocio-seguro');
  const num = () => { const v = $('#tcn').value.replace(/[^\d+]/g, ''); store.set('foco.confianza', $('#tcn').value.trim()); return v ? (v.startsWith('+') ? v.slice(1) : v.length === 9 ? '34' + v : v) : '' };
  const send = txt => { const n = num(); if (n) location.href = `https://wa.me/${n}?text=${encodeURIComponent(txt)}`; else share('FOCO', txt, '') };
  $('#shome').onclick = () => send(T('Ya he llegado a casa. ✔'));
  $('#sloc').onclick = () => {
    if (!navigator.geolocation || EMBED) { toast(T('Tu navegador no deja ver la ubicación')); return }
    navigator.geolocation.getCurrentPosition(p => send(`${T('Estoy aquí')}: https://maps.google.com/?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`), () => toast(T('No se ha podido obtener la ubicación')), { enableHighAccuracy: true, timeout: 12000 });
  };
  $('#svol').onclick = () => { closeSheet(); onMap(openVolver) };
}

/* ---------- 8 · estadísticas para el local + 11 · pasaporte de barrios ---------- */
let sellos = store.get('foco.sellos', {});
document.addEventListener('click', e => {
  const a = e.target.closest('#sbody a.act'); if (!a) return; const id = $('#rvs')?.dataset.local; if (!id) return;
  const h = a.getAttribute('href') || ''; track(h.startsWith('tel:') ? 'llamar' : /google\.com\/maps/.test(h) ? 'llegar' : /instagram/.test(h) ? 'instagram' : 'web', id);
}, true);
{
  const _tf = toggleFav; toggleFav = id => { _tf(id); if (favs.has(id)) track('guardar', id) };
  const _ol = openLocal;
  openLocal = l => {
    _ol(l); if (!l) return;
    const s = sellos[l.id];
    $('#sbody .acts')?.insertAdjacentHTML('afterend', `<button type="button" class="btn ghost sello" id="bsello" aria-pressed="${!!s}">${s ? `✔ ${T('Sellado en tu pasaporte')}` : T('Estoy aquí: sellar pasaporte')}</button>`);
    $('#bsello').onclick = () => {
      if (sellos[l.id]) { location.hash = 'guardados'; closeSheet(); return }
      if (!l.lat || !navigator.geolocation || EMBED) { toast(T('Hace falta tu ubicación para sellar')); return }
      navigator.geolocation.getCurrentPosition(p => {
        const d = km({ lat: p.coords.latitude, lon: p.coords.longitude }, l);
        if (d > .2) { toast(`${T('Tienes que estar en la puerta')} (${Math.round(d * 1000)} m)`); return }
        sellos[l.id] = dayKey(new Date()); store.set('foco.sellos', sellos); track('sello', l.id);
        $('#bsello').textContent = '✔ ' + T('Sellado en tu pasaporte'); $('#bsello').setAttribute('aria-pressed', 'true');
        const n = L.filter(x => x.b === l.b), got = n.filter(x => sellos[x.id]).length; toast(`${T('Sello de')} ${l.b}: ${got}/${n.length}`);
      }, () => toast(T('No se ha podido obtener la ubicación')), { enableHighAccuracy: true, timeout: 12000 });
    };
  };
}
function passport() {
  const bs = Object.entries(L.reduce((o, l) => (l.b !== 'Barcelona' && (o[l.b] = o[l.b] || []).push(l), o), {})).sort((a, b) => b[1].length - a[1].length);
  const mk = dayKey(new Date()).slice(0, 7), mes = Object.values(sellos).filter(d => d.startsWith(mk)).length, tot = Object.keys(sellos).length;
  const done = bs.filter(([, a]) => a.some(l => sellos[l.id])).length;
  return `<section class="pass"><h3 class="sh">${T('Pasaporte de barrios')}<small>${done}/${bs.length}</small></h3>
    <p class="note">${T('Toca «Estoy aquí» en la ficha de un local cuando estés en la puerta y ganas el sello de su barrio.')}</p>
    <div class="reto"><b>${T('Reto del mes')}</b><span>${T('3 sitios nuevos')}: ${Math.min(mes, 3)}/3</span><i style="--p:${Math.min(mes, 3) / 3 * 100}%"></i></div>
    <div class="stamps">${bs.map(([b, a]) => { const g = a.filter(l => sellos[l.id]).length; return `<button type="button" class="stamp${g ? ' on' : ''}" data-mapb="${esc(b)}"><b>${esc(b)}</b><small>${g}/${a.length}</small></button>` }).join('')}</div>
    <p class="note">${tot} ${T('sellos en total')}. ${T('Se guardan solo en este móvil.')}</p></section>`;
}
{
  const _rf = renderFavs;
  renderFavs = () => {
    _rf();
    const gs = store.get('foco.grupos', []);
    $('#favs').insertAdjacentHTML('beforeend', `${favs.size >= 2 ? `<button type="button" class="btn ghost" id="fgroup">${T('Votar con amigos entre mis guardados')}</button>` : ''}
      ${gs.length ? `<h3 class="sh">${T('Tus planes de grupo')}</h3><div>${gs.map(g => `<button type="button" class="drow" data-grp="${esc(g.id)}"><span><b>${esc(g.t)}</b><small>${T('Ver votos')}</small></span></button>`).join('')}</div>` : ''}
      ${passport()}
      <section class="card prefs"><h3>${T('Idioma')}</h3><div class="seg">${[['es', 'Castellano'], ['ca', 'Català'], ['en', 'English']].map(([k, n]) => `<button type="button" class="chip" data-lang="${k}" aria-pressed="${LANG === k}" data-notr>${n}</button>`).join('')}</div>
      <p class="note">${T('Cambia los menús y botones. Los artículos y fichas están en castellano.')}</p></section>
      <section class="card priv"><h3>${T('Tu privacidad')}</h3><p>${T('FOCO no usa cookies ni rastreadores de terceros. Contamos visitas de forma anónima, sin guardar tu IP. Tus guardados, sellos e idioma se quedan en tu móvil.')}</p><a class="btn ghost" href="privacidad.html">${T('Política de privacidad')}</a></section>
      <section class="card"><h3>${T('¿Tienes un evento?')}</h3><p>${T('Publícalo gratis en la agenda de FOCO.')}</p><button type="button" class="btn ghost" id="fevpub">${T('Publicar evento')}</button><p class="note"><a href="informe/">${T('Informe de la noche de Barcelona')}</a></p></section>`);
    $('#fgroup')?.addEventListener('click', () => newGroup(T('Nuestra noche'), [...favs]));
    $('#fevpub').onclick = openEventForm;
    $$('#favs [data-grp]').forEach(b => b.onclick = () => openGroup(b.dataset.grp));
  };
}
$('#metrobar button')?.addEventListener('click', () => onMap(openVolver));

/* =====================================================================
   v25 · las 100 mejoras (+ datos abiertos cruzados y chollos)
   Fuentes abiertas: ATM/AMB GTFS, Open Data BCN, Dades Obertes de Catalunya, Bicing GBFS, Open-Meteo.
   Este bloque se inyecta dentro del bloque principal de app.js, antes de load().
   ===================================================================== */
const V25 = '26.0.0';
const A25 = window.FOCO_API ? window.FOCO_API.replace(/v1\/?$/, 'v25/') : null;
const DATA = n => fetch('data/' + n + '.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(() => window.FOCO_API ? fetch(A25 + 'datos/' + n).then(r => r.ok ? r.json() : null).catch(() => null) : null);
const DCACHE = {};
const need = n => DCACHE[n] || (DCACHE[n] = DATA(n));
const api25 = (path, body) => A25 ? fetch(A25 + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}).then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null);
const CFG = { reto: null, recompensa: '', club: false, donar: '', entradas: '', lila: [], avisos: [], reparto: [], erratas: {}, horarios: {}, hueco: {}, ofertas: [], packs: [], destacados: [], patrocinio: {}, top: [], ...(store.get('foco.cfg25', {})) };
api25('config').then(c => { if (c) { Object.assign(CFG, c); store.set('foco.cfg25', c); document.dispatchEvent(new Event('foco:cfg')) } });

/* ---------- ubicación compartida por todas las mejoras ---------- */
let ME = store.get('foco.me', null); // { lat, lon, t }
function whereAmI(fresh = false) {
  return new Promise(res => {
    if (here) { ME = { ...here, t: Date.now() }; return res(ME) }
    if (!fresh && ME && Date.now() - ME.t < 10 * 6e4) return res(ME);
    if (!navigator.geolocation || EMBED) return res(null);
    navigator.geolocation.getCurrentPosition(p => { ME = { lat: p.coords.latitude, lon: p.coords.longitude, t: Date.now() }; store.set('foco.me', ME); res(ME) }, () => res(null), { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
}
const fmtD = d => d < 1 ? Math.round(d * 1000) + ' m' : d.toFixed(1).replace('.', ',') + ' km';
const fmtLeft = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` };
/* día de servicio: de 05:00 a 04:59 del día siguiente; minutos desde las 00:00 del día de servicio (pueden pasar de 1440) */
function svc25(d = new Date()) {
  const s = new Date(d); if (d.getHours() < 5) s.setDate(s.getDate() - 1);
  const wd = s.getDay(), tipo = wd === 5 ? 'vie' : wd === 6 ? 'sab' : wd === 0 ? 'dom' : 'lab';
  return { tipo, now: d.getHours() * 60 + d.getMinutes() + (d.getHours() < 5 ? 1440 : 0) };
}
const chip25 = (t, cls = '') => `<span class="c25 ${cls}">${esc(t)}</span>`;
const srcNote = t => `<p class="note src25">${T('Fuente')}: ${esc(t)}</p>`;

/* =====================================================================
   NUEVO · «¿Qué me pilla cerca y llego?» — cruce de datos con tu ubicación
   Locales de FOCO + espacios municipales de música y copas (Open Data BCN)
   + salas, teatros, cines y ateneos de la Generalitat; tiempo andando, en Bicing
   y si llegas antes del último metro para volver.
   ===================================================================== */
async function openCerca() {
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Cerca de ti')}</span><h2 id="s-title">${T('¿Qué me pilla cerca?')}</h2><p class="meta" id="cz-st">${T('Buscando dónde estás…')}</p><div id="cz"></div></div></div>`);
  track('cerca');
  const me = await whereAmI(true);
  const [ocio, cult, mu] = await Promise.all([need('ocio-bcn'), need('cultura-cat'), need('metro-ultimo')]);
  const from = me || { lat: 41.3874, lon: 2.1686 };
  if (!$('#cz')) return;
  $('#cz-st').textContent = me ? T('Calculado desde donde estás') : T('Sin ubicación: calculado desde plaça de Catalunya');
  const foco = L.filter(l => l.lat).map(l => ({ k: 'f', n: l.n, t: l.c, b: l.b, lat: l.lat, lon: l.lon, id: l.id }));
  const ext = [...(ocio?.items || []).filter(x => !x.foco).map(x => ({ k: 'o', n: x.n, t: x.t, b: x.b, lat: x.lat, lon: x.lon, tel: x.tel, a: x.a })),
    ...(cult?.items || []).filter(x => !x.foco).map(x => ({ k: 'c', n: x.n, t: x.t, lat: x.lat, lon: x.lon, a: x.a }))];
  const { tipo, now } = svc25();
  const st = mu ? Object.entries(mu.est).map(([n, a]) => ({ n, a, lat: a[0].lat, lon: a[0].lon })) : [];
  const vuelta = p => { // ¿cuánto margen hay para el último metro desde la estación más cercana al sitio?
    if (!st.length) return null;
    const s = st.map(x => ({ ...x, d: km(p, x) })).sort((a, b) => a.d - b.d)[0];
    const last = Math.max(...s.a.map(x => x.u[tipo]).filter(x => x > 0));
    return { s: s.n, w: walk(p, s), left: last - now, last };
  };
  const row = x => {
    const d = km(from, x), w = walk(from, x), v = vuelta(x), bici = Math.max(2, Math.round(d * 1.25 * 1000 / 250));
    const vt = v ? (v.left > 24 * 60 - 300 ? '' : v.left > 0 ? `${T('Último metro desde')} ${esc(v.s)}: ${hm(v.last)} (${T('quedan')} ${fmtLeft(v.left)})` : `${T('Sin metro a esta hora: Nitbus o taxi')}`) : '';
    const tag = x.k === 'f' ? chip25('FOCO', 'f') : x.k === 'o' ? chip25(T('Registro municipal'), 'o') : chip25(T('Generalitat'), 'g');
    return `<button type="button" class="cz" ${x.id ? `data-l="${esc(x.id)}"` : `data-ext="${x.lat},${x.lon}" data-n="${esc(x.n)}"`}><span><b>${esc(x.n)}</b> ${tag}<small>${esc(x.t || '')}${x.b ? ' · ' + esc(x.b) : ''}</small>${vt ? `<small class="vt">${vt}</small>` : ''}</span><span class="czt"><b>${w} min</b><small>${fmtD(d)} · 🚲 ${bici}′</small></span></button>`;
  };
  const near = arr => arr.map(x => ({ x, d: km(from, x) })).sort((a, b) => a.d - b.d);
  const f = near(foco).slice(0, 6).map(o => o.x), e = near(ext).slice(0, 10).map(o => o.x);
  $('#cz').innerHTML = `<div class="seg25" role="tablist"><button type="button" class="chip" aria-pressed="true" data-czf="all">${T('Todo')}</button><button type="button" class="chip" aria-pressed="false" data-czf="noche">${T('Copas y baile')}</button><button type="button" class="chip" aria-pressed="false" data-czf="cultura">${T('Cultura y directo')}</button></div>
    <h3 class="sh">${T('De la guía FOCO')}<small>${T('andando')}</small></h3><div class="czl">${f.map(row).join('')}</div>
    <h3 class="sh">${T('Más sitios abiertos al público')}<small>${T('datos oficiales')}</small></h3><div class="czl" id="czx">${e.map(row).join('')}</div>
    <p class="note">${T('Tiempo andando ≈ 80 m/min con calles reales (+30 %). En Bicing ≈ 15 km/h. Los horarios de apertura no están en los datos públicos: llama antes si vas justo.')}</p>
    ${srcNote('Open Data BCN (espais de música i copes, CC BY 4.0) · Dades Obertes de Catalunya (equipaments culturals) · GTFS ATM (último metro)')}`;
  $$('#cz [data-czf]').forEach(b => b.onclick = () => {
    $$('#cz [data-czf]').forEach(x => x.setAttribute('aria-pressed', x === b));
    const k = b.dataset.czf, ok = x => k === 'all' || (k === 'noche' ? x.k === 'o' : x.k === 'c');
    $('#czx').innerHTML = near(ext.filter(ok)).slice(0, 12).map(o => row(o.x)).join('');
  });
  $('#cz').addEventListener('click', ev => {
    const b = ev.target.closest('[data-ext]'); if (!b) return;
    const [a, o] = b.dataset.ext.split(',').map(Number);
    window.open(`https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lon}&destination=${a},${o}&travelmode=walking`, '_blank', 'noopener'); track('cerca-ir', b.dataset.n);
  });
}

/* =====================================================================
   41–50 · VOLVER Y OCIO SEGURO 2.0
   ===================================================================== */
/* 41 · último metro (y tram, FGC, funicular, Rodalies) según TU estación */
async function lastNear(p) {
  const [mu, tu] = await Promise.all([need('metro-ultimo'), need('transporte-ultimo')]);
  const { tipo, now } = svc25(), out = [];
  for (const [src, data] of [['metro', mu], ['otros', tu]]) if (data) for (const [n, a] of Object.entries(data.est)) {
    const d = km(p, a[0]); if (d > 1.2) continue;
    for (const x of a) { const u = x.u[tipo]; if (u > 0) out.push({ n, m: x.m || 'metro', l: x.l, dest: x.d, last: u, left: u - now, d, w: walk(p, x), first: x.p?.[tipo] }) }
  }
  return out.sort((a, b) => a.d - b.d || a.left - b.left);
}
const MODO = { metro: 'Ⓜ', tram: '🚋', fgc: 'FGC', rodalies: 'R', funicular: '🚠' };
/* 42 · Nitbus: próximas salidas desde las paradas cercanas */
async function nitNear(p, n = 4) {
  const nb = await need('nitbus'); if (!nb) return [];
  const { tipo, now } = svc25();
  return nb.p.map(s => ({ ...s, d: km(p, s) })).sort((a, b) => a.d - b.d).slice(0, n).map(s => ({
    ...s, w: walk(p, s), sal: s.s.map(x => { const arr = x.t.a || x.t[tipo]; if (!arr) return null; let t = 0; const ts = arr.map((v, i) => (t = i ? t + v : v)); const nx = ts.filter(v => v >= now).slice(0, 2); return { l: x.l, d: x.d, nx, col: nb.col?.[x.l] } }).filter(x => x && x.nx.length) }));
}
/* 45 · Bicing en vivo (GBFS público con CORS abierto) */
async function bicingNear(p, n = 3) {
  const info = await need('bicing'); if (!info) return [];
  const near = info.items.map(s => ({ ...s, d: km(p, s) })).sort((a, b) => a.d - b.d).slice(0, n);
  const st = await fetch('https://barcelona-sp.publicbikesystem.net/customer/gbfs/v2/en/station_status').then(r => r.json()).catch(() => null);
  const by = {}; st?.data?.stations?.forEach(s => by[s.station_id] = s);
  return near.map(s => { const x = by[s.id]; return { ...s, w: walk(p, s), bikes: x ? x.num_bikes_available : null, docks: x ? x.num_docks_available : null, live: !!x } });
}
async function openVolver25() {
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Volver a casa')}</span><h2 id="s-title">${T('¿Cómo vuelvo?')}</h2><p class="meta" id="vv-st">${T('Buscando dónde estás…')}</p><div id="vv"></div></div></div>`);
  track('volver25');
  const me = await whereAmI(true), from = (typeof sel !== 'undefined' && sel !== null && L[sel]) ? L[sel] : me || { lat: 41.3874, lon: 2.1686 };
  const [ln, nit, bi, tx, fa] = await Promise.all([lastNear(from), nitNear(from), bicingNear(from), need('taxi'), need('farmacias')]);
  if (!$('#vv')) return;
  $('#vv-st').textContent = me ? T('Desde donde estás') : T('Sin ubicación: desde plaça de Catalunya');
  const { now } = svc25();
  const byStation = {}; ln.forEach(x => (byStation[x.n] = byStation[x.n] || []).push(x));
  const firstOpen = Object.values(byStation).flat().filter(x => x.left > 0).sort((a, b) => a.d - b.d)[0];
  const head = firstOpen ? (firstOpen.left > 1000 ? `<p class="mv ok"><b>${T('Hay servicio toda la noche')}</b> · ${esc(firstOpen.n)}</p>` : `<p class="mv ${firstOpen.left < 25 ? 'no' : 'ok'}"><b>${MODO[firstOpen.m] || ''} ${esc(firstOpen.n)} · ${esc(firstOpen.l)} → ${esc(firstOpen.dest || '')}</b><br>${T('Última salida')} <b>${hm(firstOpen.last)}</b> · ${T('quedan')} <b>${fmtLeft(firstOpen.left)}</b> · ${firstOpen.w} min ${T('andando')}</p>`) : `<p class="mv no"><b>${T('Ya no sale metro ni tren cerca')}</b> · ${T('Tira de Nitbus, Bicing o taxi.')}</p>`;
  const stHtml = Object.entries(byStation).slice(0, 4).map(([n, a]) => `<div class="vst"><b>${MODO[a[0].m] || ''} ${esc(n)}</b><small>${a[0].w} min ${T('andando')}</small><ul>${a.slice(0, 4).map(x => `<li class="${x.left < 0 ? 'past' : x.left < 25 ? 'soon' : ''}"><span>${esc(x.l)} → ${esc(x.dest || '')}</span><b>${x.left < 0 ? T('cerrado') : hm(x.last)}</b></li>`).join('')}</ul></div>`).join('');
  const nitHtml = nit.filter(s => s.sal.length).map(s => `<div class="vst"><b>🌙 ${esc(s.n)}</b><small>${s.w} min ${T('andando')}</small><ul>${s.sal.slice(0, 4).map(x => `<li><span><i class="lb" style="background:${esc(x.col || '#333')}">${esc(x.l)}</i> → ${esc(x.d)}</span><b>${x.nx.map(hm).join(' · ')}</b></li>`).join('')}</ul></div>`).join('');
  const biHtml = bi.map(s => `<li><span>🚲 ${esc(s.n)} · ${s.w} min</span><b>${s.live ? `${s.bikes} ${T('bicis')} · ${s.docks} ${T('anclajes')}` : T('sin dato en vivo')}</b></li>`).join('');
  const txN = tx ? tx.p.map(s => ({ ...s, d: km(from, s) })).sort((a, b) => a.d - b.d).slice(0, 2) : [];
  const faN = fa ? fa.p.map(s => ({ ...s, d: km(from, s) })).sort((a, b) => a.d - b.d) : [];
  const fa24 = faN.find(x => x.h === '24h'), faNear = faN[0];
  $('#vv').innerHTML = `${head}
    ${stHtml ? `<h3 class="sh">${T('Tus estaciones')}<small>${T('última salida de hoy')}</small></h3>${stHtml}` : ''}
    <button type="button" class="btn" id="vv-alarm"><svg><use href="#i-metro"/></svg>${T('Avísame 20 min antes del último')}</button>
    ${nitHtml ? `<h3 class="sh">${T('Nitbus cerca')}<small>${T('próximas salidas')}</small></h3>${nitHtml}` : ''}
    ${biHtml ? `<h3 class="sh">${T('Bicing cerca')}<small>${T('en vivo')}</small></h3><ul class="vli">${biHtml}</ul>` : ''}
    <h3 class="sh">${T('Taxi')}</h3><ul class="vli">${txN.map(s => `<li><span>🚕 ${T('Parada')} ${esc(s.n)}</span><b>${walk(from, s)} min</b></li>`).join('')}</ul>
    <div class="vlinks"><a class="btn ghost" target="_blank" rel="noopener" href="https://taxi.amb.cat/s/es/usuaris.html">${T('Emisoras de taxi registradas (IMET)')}</a></div>
    <h3 class="sh">${T('Farmacias')}</h3><ul class="vli">${faNear ? `<li><span>✚ ${esc(faNear.n)}</span><b>${walk(from, faNear)} min</b></li>` : ''}${fa24 ? `<li><span>✚ ${esc(fa24.n)} · <b>24 h</b></span><b>${walk(from, fa24)} min</b></li>` : ''}</ul>
    <div class="vlinks"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.farmaguia.net">${T('Farmacias de guardia hoy')}</a></div>
    <h3 class="sh">${T('Andando de madrugada')}</h3>
    <p class="note">${T('Ve por avenidas principales y calles con comercio y luz (Gran Via, Diagonal, Paral·lel, ramblas de barrio) aunque tardes unos minutos más. Es una sugerencia, no una garantía de seguridad.')}</p>
    <form id="vform25" class="vform"><label for="vdest25">${T('¿A dónde vas?')}</label><div><input id="vdest25" type="text" placeholder="${T('Tu calle o barrio')}" autocomplete="street-address"><button class="btn" type="submit">${T('Ruta')}</button></div></form>
    ${avisosHTML()}
    <div class="acts two"><button type="button" class="act" id="vv-safe"><svg><use href="#i-heart"/></svg>${T('Ocio seguro')}</button><button type="button" class="act" id="vv-home"><svg><use href="#i-go"/></svg>${T('Ya he llegado')}</button></div>
    ${srcNote('GTFS ATM (metro, tram, FGC, funiculares, Rodalies) · GTFS AMB (Nitbus) · Bicing GBFS · Open Data BCN (taxis, farmacias). Horarios programados: pueden cambiar en festivos y obras.')}`;
  $('#vv-alarm').onclick = () => alarm25(firstOpen);
  $('#vv-safe').onclick = () => openSafe();
  $('#vv-home').onclick = llegado;
  $('#vform25').onsubmit = e => { e.preventDefault(); const q = $('#vdest25').value.trim(); window.open(`https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lon}${q ? '&destination=' + encodeURIComponent(q + ', Barcelona') : ''}&travelmode=transit`, '_blank', 'noopener') };
}
function alarm25(x) {
  if (!x || x.left > 1000) { toast(T('Hoy no hace falta: hay servicio toda la noche')); return }
  const at = Date.now() + (x.left - 20) * 6e4;
  if (x.left <= 20) { toast(T('Ya quedan menos de 20 minutos')); return }
  store.set('foco.metroAviso', at); store.set('foco.metroAvisoTxt', `${x.n} · ${x.l} → ${x.dest || ''} · ${hm(x.last)}`); track('metro-aviso', x.n);
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  sw25({ t: 'alarm', at, body: `${T('Quedan 20 minutos para el último')} · ${x.n} ${hm(x.last)}` });
  toast(`${T('Te aviso a las')} ${hm(new Date(at).getHours() * 60 + new Date(at).getMinutes())}`);
}
const sw25 = msg => navigator.serviceWorker?.controller?.postMessage(msg);
/* 43 · «Ya he llegado» con un toque, desde la portada y desde «cómo vuelvo» */
function llegado() {
  const n = (store.get('foco.confianza', '') || '').replace(/[^\d+]/g, '');
  const txt = T('Ya he llegado a casa. ✔');
  track('llegado');
  if (n) location.href = `https://wa.me/${n.startsWith('+') ? n.slice(1) : n.length === 9 ? '34' + n : n}?text=${encodeURIComponent(txt)}`;
  else { toast(T('Primero guarda tu contacto de confianza')); openSafe() }
}
/* 46 · puntos lila y 50 · avisos de servicio: los publica la redacción desde WordPress (fuentes oficiales) */
function avisosHTML() {
  const hoy = dayKey(new Date());
  const av = (CFG.avisos || []).filter(a => (!a.hasta || a.hasta >= hoy));
  const li = (CFG.lila || []).filter(a => (!a.hasta || a.hasta >= hoy));
  return `${av.length ? `<h3 class="sh">${T('Avisos de servicio')}</h3>${av.map(a => `<p class="mv no">${esc(a.t)}${a.u ? ` · <a href="${esc(a.u)}" target="_blank" rel="noopener">${T('Fuente oficial')}</a>` : ''}</p>`).join('')}` : ''}
    ${li.length ? `<h3 class="sh">${T('Puntos lila')}</h3><ul class="vli">${li.map(a => `<li><span>💜 ${esc(a.n)}</span><b>${esc(a.f || '')}</b></li>`).join('')}</ul>` : ''}`;
}
/* 47 · farmacia más cercana dentro de «ocio seguro» */
{
  const _os = openSafe;
  openSafe = async () => {
    _os();
    const me = await whereAmI(), fa = await need('farmacias'); if (!fa || !$('#sbody .safe')) return;
    const from = me || { lat: 41.3874, lon: 2.1686 }, s = fa.p.map(x => ({ ...x, d: km(from, x) })).sort((a, b) => a.d - b.d);
    const a = s[0], b = s.find(x => x.h === '24h');
    $('#sbody .vlinks')?.insertAdjacentHTML('beforebegin', `<h3 class="sh">${T('Farmacia más cercana')}</h3><ul class="vli"><li><span>✚ ${esc(a.n)}<small>${esc(a.a || '')}</small></span><b>${walk(from, a)} min</b></li>${b ? `<li><span>✚ ${esc(b.n)} · 24 h<small>${esc(b.a || '')}</small></span><b>${walk(from, b)} min</b></li>` : ''}</ul>${avisosHTML()}`);
  };
}
/* 49 · modo batería baja: sin 3D ni animaciones, «cómo vuelvo» primero */
let LOWBAT = false;
navigator.getBattery?.().then(b => { const chk = () => { const low = b.level <= .2 && !b.charging; if (low !== LOWBAT) { LOWBAT = low; document.documentElement.classList.toggle('lowbat', low); if (low) toast(T('Batería baja: FOCO pasa a modo ahorro')) } }; chk(); b.addEventListener('levelchange', chk); b.addEventListener('chargingchange', chk) }).catch(() => {});

/* =====================================================================
   1–10 · AGENDA VIVA
   ===================================================================== */
/* 5 · fuera la agenda de muestra: solo eventos reales */
sampleEvents = () => [];
/* 6 · agenda de la revista Nº 01 (págs. 32–33), con la página de origen. Solo las fechas que la revista da; el resto, «fecha por confirmar» */
REAL.push(
  { id: 'rev-santa-eulalia', f: '2027-02-12', h: 'Todo el día', t: 'Santa Eulàlia', d: 'Fiestas de invierno: gigantes, castellers y correfoc. Ciutat Vella.', img: 'img/cronica-amanecer-720.webp', real: true, pag: 32, rev: true },
  { id: 'rev-sant-medir', f: '2027-03-03', h: 'Todo el día', t: 'Sant Medir', d: 'Carros que lanzan caramelos por las calles de Gràcia. Fecha orientativa.', img: 'img/cronica-amanecer-720.webp', real: true, pag: 32, rev: true },
  { id: 'rev-pascua', f: '2027-03-28', h: 'Todo el día', t: 'Pascua y mona', d: 'El padrino regala la mona; la ciudad entera se la come.', img: 'img/gastronomia-720.webp', real: true, pag: 33, rev: true },
  { id: 'rev-sant-jordi', f: '2027-04-23', h: 'Todo el día', t: 'Sant Jordi', d: 'Libros, rosas y la calle llena.', img: 'img/arquitectura-720.webp', real: true, pag: 33, rev: true });
const REV_SIN_FECHA = [['Llum BCN', 'Poblenou', 'Festival de luz: arte y proyecciones en la calle.', 32], ['Carnaval', 'Barrios y Sitges', 'Disfraces, rúas y la noche más loca del invierno.', 32], ['Mobile World Congress', 'Fira Gran Via', 'La ciudad llena de eventos de empresa.', 33], ['Marató de Barcelona', 'Toda la ciudad', 'Para los que corren por la mañana y salen por la noche.', 33]];
/* 3 · eventos fijos semanales (rep: 'w', hasta) y 8 · eventos de pago marcados (pub) y 9 · duplicados fuera */
{
  const _load = load;
  load = async () => {
    await _load();
    const out = [], seen = new Set(), lim = new Date(today); lim.setMonth(lim.getMonth() + 3);
    const norm9 = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 14);
    for (const e of EV) {
      if (e.ex) continue;
      const add = x => { const k = `${x.l || ''}|${x.f}|${norm9(x.t)}`; if (seen.has(k)) return; seen.add(k); out.push(x) };
      if (e.rep === 'w') { const end = e.hasta ? fromKey(e.hasta) : lim; for (let d = fromKey(e.f); d <= end && d <= lim; d.setDate(d.getDate() + 7)) add({ ...e, id: e.id + '-' + dayKey(d), f: dayKey(d) }) }
      else add(e);
    }
    EV = out.sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h));
  };
}
/* 5 · estado vacío útil + 6 · fechas por confirmar + 10 · feed abierto + 8 · etiqueta Publicidad */
{
  const _rn = renderNoche;
  renderNoche = () => {
    _rn();
    const ag = $('#agenda');
    if (!$('#agenda .slot')) {
      const plans = PL.slice(0, 3).map(p => `<button type="button" class="drow" data-plan="${esc(p.id)}"><span><b>${esc(p.t)}</b><small>${esc(p.para)} · ${esc(p.dur)}</small></span></button>`).join('');
      ag.innerHTML = `<div class="empty25"><b>${T('Esta noche no hay eventos publicados todavía')}</b><p>${T('Mientras tanto, esto funciona cualquier noche:')}</p>${plans}<button type="button" class="btn" data-go25="cerca"><svg><use href="#i-go"/></svg>${T('¿Qué me pilla cerca?')}</button><button type="button" class="btn ghost" data-go25="una">${T('Decide por mí')}</button></div>`;
    }
    $$('#agenda .slot').forEach(s => { const e = EV.find(x => x.id === s.dataset.e); if (e?.pub) { s.classList.add('pub25'); s.querySelector('.tags')?.insertAdjacentHTML('afterbegin', `<span class="tag adt">${T('Publicidad')}</span>`) } if (e?.pag) s.querySelector('.tags')?.insertAdjacentHTML('beforeend', `<span class="tag dim">${T('Revista')} p. ${e.pag}</span>`) });
    $('#h-agenda .note')?.remove();
    if (!$('#rev-sf')) $('#evpub')?.insertAdjacentHTML('afterend', `<details id="rev-sf" class="card25"><summary>${T('En la revista, fecha por confirmar')}</summary>${REV_SIN_FECHA.map(([t, b, d, p]) => `<div class="drow"><span><b>${esc(t)}</b><small>${esc(b)} · ${esc(d)} · ${T('Revista')} p. ${p}</small></span></div>`).join('')}</details>
      <div class="feed25"><a class="btn ghost" href="${A25 ? A25 + 'agenda.ics' : '#'}" data-feed="ics">${T('Añadir la agenda a mi calendario')}</a><a class="link25" href="${A25 ? A25 + 'agenda.json' : '#'}" data-feed="json">${T('Agenda en JSON abierto (cita a FOCO)')}</a></div>`);
  };
}
/* 2 · enlace privado «sube tu evento» del local: #subir-LOCAL-CLAVE (la clave la da el panel; WordPress la comprueba) */
/* 3 · campo «se repite cada semana» en el formulario */
{
  const _oef = openEventForm;
  openEventForm = (pre = null) => {
    _oef();
    const f = $('#sbody form'); if (!f) return;
    $('#ev-d')?.closest('label, div')?.insertAdjacentHTML('afterend', `<label class="chk25"><input type="checkbox" id="ev-rep"> ${T('Se repite cada semana (3 meses)')}</label>`);
    if (pre?.l) { const s = $('#ev-l'); if (s) { s.value = pre.l; s.disabled = true; s.insertAdjacentHTML('afterend', `<input type="hidden" id="ev-key" value="${esc(pre.k)}">`) } }
    f.addEventListener('submit', async e => {
      if (!A25) return; // sin WordPress, sigue el envío por WhatsApp de la v12
      e.preventDefault(); e.stopImmediatePropagation();
      const v = id => ($('#' + id)?.value || '').trim();
      const d = { l: v('ev-l'), t: v('ev-t'), f: v('ev-f'), h: v('ev-h'), p: v('ev-p'), s: v('ev-s'), u: v('ev-u'), d: v('ev-d'), c: v('ev-c'), hp: v('ev-hp'), rep: $('#ev-rep')?.checked ? 'w' : '', k: v('ev-key') };
      if (!d.l || !d.t || !d.f || !d.h || (!d.c && !d.k)) { toast(T('Faltan datos: local, nombre, fecha, hora y contacto')); return }
      const r = await api25('evento', d);
      if (r?.ok) { closeSheet(); toast(r.dup ? T('Ya lo teníamos: lo hemos unido al que existía') : T('Recibido. Te avisamos cuando esté publicado.')); track('evento-envio', d.l) } else toast(T('No se ha podido enviar. Prueba otra vez.'));
    }, true);
  };
}

/* =====================================================================
   11–20 · REVISTA Y APP CONECTADAS
   ===================================================================== */
let REV = null; need('revista-n01').then(r => { REV = r });
/* 12 · cada QR lleva ?qr=pNN: se mide por página  ·  13 · bienvenida «vienes de la revista»  ·  87 · QR de hotel ?h=ID&lang=xx */
{
  const q = new URLSearchParams(location.search), qr = q.get('qr'), ho = q.get('h'), ql = q.get('lang');
  if (ql && ['es', 'ca', 'en', 'fr', 'it'].includes(ql) && ql !== LANG) { store.set('foco.lang', ql); LANG = ql; window.FOCO_LANG = ql; document.documentElement.lang = ql }
  if (ho) { track('hotel', ho.slice(0, 40)); store.set('foco.hotel', ho.slice(0, 40)) }
  if (qr && /^p\d{1,2}$/.test(qr) && !sessionStorage.getItem('foco.qr25')) {
    try { sessionStorage.setItem('foco.qr25', qr) } catch {}
    track('qr', qr);
    document.addEventListener('foco:ready', () => setTimeout(() => bienvenidaRevista(+qr.slice(1)), 500), { once: true });
  }
}
async function bienvenidaRevista(p) {
  const rv = REV || await need('revista-n01'); const pg = rv?.find(x => x.p === p); if (!pg) return;
  const ls = pg.l.map(byId).filter(Boolean), me = await whereAmI();
  const near = me && ls.length ? ls.filter(l => l.lat).sort((a, b) => km(me, a) - km(me, b))[0] : null;
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Vienes de la revista')} · p. ${p}</span><h2 id="s-title">${esc(pg.h || pg.x.split(/\s0?1\s/)[0].slice(0, 60))}</h2>
    ${near ? `<p class="mv ok">${T('El más cercano')}: <b>${esc(near.n)}</b> · ${walk(me, near)} min ${T('andando')}</p>` : ''}
    ${ls.length ? `<h3 class="sh">${T('En esta página')}</h3>${ls.map(l => `<button type="button" class="drow" data-l="${esc(l.id)}"><span><b>${esc(l.n)}</b><small>${esc(l.c)} · ${esc(l.b)}${me && l.lat ? ' · ' + walk(me, l) + ' min' : ''}</small></span></button>`).join('')}` : ''}
    <div class="acts two"><button type="button" class="act" id="bw-read"><svg><use href="#i-book"/></svg>${T('Leer la página')}</button><button type="button" class="act" id="bw-map"><svg><use href="#i-map"/></svg>${T('Ver en el mapa')}</button></div>
    <p class="note">${T('Guarda FOCO en tu pantalla de inicio y tendrás la revista, el mapa y cómo volver siempre a mano.')}</p></div></div>`);
  $('#bw-read').onclick = () => { closeSheet(); location.hash = 'revista'; setTimeout(() => openReader(p - 1), 200) };
  $('#bw-map').onclick = () => { closeSheet(); onMap(() => capaRevista()) };
}
/* 14 · índice tocable y buscador dentro de la revista */
function openIndice() {
  const rv = REV || [];
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">FOCO Nº 01</span><h2 id="s-title">${T('Índice y buscador')}</h2>
    <label class="srch25"><span class="vh">${T('Buscar en la revista')}</span><input id="rv-q" type="search" placeholder="${T('Busca un local, un barrio, una palabra…')}"></label>
    <div id="rv-res">${rv.filter(x => !/^Espacio publicitario/.test(x.t)).map(x => `<button type="button" class="drow" data-rp="${x.p}"><span><b>p. ${x.p} · ${esc(x.h || x.t.slice(0, 48))}</b></span></button>`).join('')}</div></div></div>`);
  $('#rv-q').oninput = () => {
    const q = $('#rv-q').value.trim().toLowerCase(); if (q.length < 2) return;
    const hits = rv.filter(x => x.x.toLowerCase().includes(q)).map(x => { const i = x.x.toLowerCase().indexOf(q); return `<button type="button" class="drow" data-rp="${x.p}"><span><b>p. ${x.p}</b><small>…${esc(x.x.slice(Math.max(0, i - 40), i))}<mark>${esc(x.x.slice(i, i + q.length))}</mark>${esc(x.x.slice(i + q.length, i + q.length + 60))}…</small></span></button>` });
    $('#rv-res').innerHTML = hits.join('') || `<p class="empty">${T('No sale en este número')}</p>`; track('revista-busca', q);
  };
  $('#rv-res').onclick = e => { const b = e.target.closest('[data-rp]'); if (b) { closeSheet(); openReader(+b.dataset.rp - 1) } };
}
/* 15 · «Lo que sale en la revista, en el mapa» */
function capaRevista() {
  const rv = REV || [], ids = {}; rv.forEach(x => x.l.forEach(id => { (ids[id] = ids[id] || []).push(x.p) }));
  const ls = Object.keys(ids).map(byId).filter(l => l?.lat);
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">FOCO Nº 01</span><h2 id="s-title">${T('Lo que sale en la revista')}</h2><p class="meta">${ls.length} ${T('sitios')}</p>
    ${ls.map(l => `<button type="button" class="drow" data-fly="${l.lat},${l.lon}" data-l2="${esc(l.id)}"><span><b>${esc(l.n)}</b><small>${esc(l.b)} · ${T('Revista')} p. ${[...new Set(ids[l.id])].join(', ')}</small></span></button>`).join('')}</div></div>`);
  $('#sbody').onclick = e => { const b = e.target.closest('[data-fly]'); if (!b) return; const [a, o] = b.dataset.fly.split(',').map(Number); closeSheet(); if (!location.hash.includes('mapa')) location.hash = 'mapa'; setTimeout(() => map?.flyTo({ center: [o, a], zoom: 16.5, duration: RM ? 0 : 1400 }), 300) };
}
/* 16 · fe de erratas en vivo · 84 · ficha de accesibilidad · 24 · horario confirmado · 55 · oferta · 56 · hoy hay hueco · 59 · reservas · 76 · fotos · 72 · recompensa */
{
  const _ol2 = openLocal;
  openLocal = l => {
    _ol2(l); if (!l) return;
    const x = CFG.locales?.[l.id] || {}, er = CFG.erratas?.[l.id], of = (CFG.ofertas || []).find(o => o.l === l.id && (!o.hasta || o.hasta >= dayKey(new Date())));
    const hu = CFG.hueco?.[l.id] === dayKey(new Date()), ac = x.acc, hor = x.hor;
    const html = `${er ? `<p class="mv no">⚠ ${T('Corrección')}: ${esc(er)}</p>` : ''}
      ${hu ? `<p class="mv ok">✔ ${T('Hoy hay hueco: el local dice que tiene sitio esta noche')}</p>` : ''}
      ${of ? `<div class="of25"><span class="tag adt">${T('Promoción')}</span><b>${esc(of.t)}</b>${of.hasta ? `<small>${T('hasta')} ${esc(of.hasta)}</small>` : ''}</div>` : ''}
      ${hor ? `<p class="meta">🕘 ${esc(hor)} · <small>${T('horario confirmado por el local')}</small></p>` : ''}
      ${ac ? `<p class="meta">♿ ${esc(ac)}</p>` : ''}
      ${x.res ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(x.res)}" data-track="reserva">${T('Reservar')}</a>` : ''}
      ${x.rec ? `<p class="note">🎟 ${T('Recompensa por sellos')}: ${esc(x.rec)}</p>` : ''}
      ${(x.fotos || []).length ? `<div class="rail ph25">${x.fotos.map(u => `<img src="${esc(u)}" alt="${T('Foto de un usuario')}" loading="lazy">`).join('')}</div>` : ''}
      <button type="button" class="link25" id="l-foto">${T('Enviar una foto de este sitio')}</button>`;
    $('#sbody .acts')?.insertAdjacentHTML('beforebegin', html);
    $('#l-foto').onclick = () => subirFoto(l);
    $('#sbody [data-track="reserva"]')?.addEventListener('click', () => track('reserva', l.id));
    store.set('foco.ultimo', { k: 'l', id: l.id, t: Date.now() });
  };
}
/* 17 · puntos de reparto (los gestiona la redacción; el local marca «agotado» desde su panel) */
function openReparto() {
  const r = CFG.reparto || [];
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Revista en papel')}</span><h2 id="s-title">${T('Dónde conseguir FOCO')}</h2>
    ${r.length ? r.map(x => { const l = byId(x.l); return `<button type="button" class="drow" ${l ? `data-l="${esc(l.id)}"` : ''}><span><b>${esc(l?.n || x.n)}</b><small>${esc(l?.b || x.b || '')}${x.agotado ? ' · ' + T('Agotado de momento') : ''}</small></span></button>` }).join('')
      : `<p class="empty">${T('La lista de puntos de reparto se publica con el Nº 01, el 3 de febrero de 2027.')}</p>`}
    <p class="note">${T('¿Tienes un bar, un hotel o una sala? Hazte punto FOCO: te llevamos los ejemplares gratis cada trimestre.')}</p>
    <a class="btn ghost" href="https://wa.me/${WA}?text=${encodeURIComponent('Quiero ser punto FOCO')}">${T('Quiero ser punto FOCO')}</a></div></div>`);
}
/* 19 · audio de los reportajes (voz del sistema, sin servidores) · 90 · lectura en voz alta de cualquier pantalla */
function leer(txt) {
  if (!('speechSynthesis' in window)) { toast(T('Tu navegador no puede leer en voz alta')); return }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt.slice(0, 12000)); u.lang = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' }[LANG] || 'es-ES'; u.rate = 1;
  speechSynthesis.speak(u); track('audio');
}
{
  const _oa = openArticle;
  openArticle = a => {
    _oa(a); if (!a) return;
    $('#sbody h2')?.insertAdjacentHTML('afterend', `<button type="button" class="btn ghost aud25" id="a-aud"><svg><use href="#i-music"/></svg>${T('Escuchar')} · ${a.min || 2} min</button>`);
    $('#a-aud').onclick = () => { if (speechSynthesis.speaking) { speechSynthesis.cancel(); return } leer($('#sbody').innerText) };
    store.set('foco.ultimo', { k: 'a', id: a.id, t: Date.now() });
  };
  const _cs = closeSheet; closeSheet = () => { try { speechSynthesis?.cancel() } catch {} _cs() };
}
/* 18 · contraportada interactiva · 20 · archivo de números */
function renderRevista25() {
  const v = $('#v-revista'); if (!v || $('#rv25')) return;
  const back = adsFor('contraportada')[0];
  v.querySelector('.pad, .bd, main, section')?.insertAdjacentHTML('afterbegin', '');
  $('#leer')?.insertAdjacentHTML('afterend', `<div id="rv25" class="rv25">
    <button type="button" class="btn ghost" data-go25="indice"><svg><use href="#i-search"/></svg>${T('Índice y buscador')}</button>
    <button type="button" class="btn ghost" data-go25="capa"><svg><use href="#i-map"/></svg>${T('Lo que sale en la revista, en el mapa')}</button>
    <button type="button" class="btn ghost" data-go25="reparto">${T('Dónde conseguirla en papel')}</button>
    ${back ? `<a class="card25 back25" href="${esc(utm(back.url || '#', back, 'contraportada'))}" target="_blank" rel="noopener sponsored" data-ad="${esc(back.id || back.marca)}"><span class="tag adt">${T('Publicidad')}</span><b>${esc(back.marca)}</b><small>${esc(back.t || '')}</small></a>` : ''}
    <h3 class="sh">${T('Números')}</h3>
    <div class="drow"><span><b>Nº 01 · ${T('Invierno 2027')}</b><small>${T('Sale el 3 de febrero de 2027')} · 48 ${T('páginas')}</small></span></div>
    <p class="note">${T('Cada número nuevo se suma aquí y el anterior queda navegable. Próximo: Nº 02, primavera de 2027.')}</p></div>`);
}

/* =====================================================================
   21–30 · ESTA NOCHE: PRIMERA VISITA
   ===================================================================== */
/* 21 · instalar en el momento justo: después de guardar algo o crear un grupo, nunca al entrar */
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e });
function askInstall(why) {
  if (matchMedia('(display-mode: standalone)').matches || store.get('foco.instNo', 0) > Date.now()) return;
  setTimeout(() => {
    const ios = /iphone|ipad/i.test(navigator.userAgent);
    openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">FOCO</span><h2 id="s-title">${T('Tenlo a mano esta noche')}</h2><p class="meta">${esc(why)}</p>
      ${installEv ? `<button type="button" class="btn" id="in-ok">${T('Añadir a la pantalla de inicio')}</button>` : ios ? `<p class="note">${T('En iPhone: toca Compartir y después «Añadir a pantalla de inicio».')}</p>` : `<a class="btn" href="descargar/">${T('Descargar la app')}</a>`}
      <button type="button" class="btn ghost" id="in-no">${T('Ahora no')}</button></div></div>`);
    $('#in-ok')?.addEventListener('click', async () => { installEv.prompt(); const r = await installEv.userChoice.catch(() => null); track('instalar', r?.outcome || ''); installEv = null; closeSheet() });
    $('#in-no').onclick = () => { store.set('foco.instNo', Date.now() + 14 * 864e5); closeSheet() };
  }, 900);
}
{ const _tf2 = toggleFav; toggleFav = id => { _tf2(id); if (favs.has(id) && favs.size === 1) askInstall(T('Has guardado tu primer sitio. Con FOCO en la pantalla de inicio lo tienes a un toque.')) } }
/* 22 · saludo por hora: la portada cambia de prioridad · 25 · portada distinta por día */
function saludo25() {
  const h = new Date().getHours(), wd = new Date().getDay();
  const [t, k] = h >= 18 && h < 21 ? ['¿Dónde cenamos?', 'cenar'] : h >= 21 || h < 1 ? ['¿Dónde seguimos?', 'seguir'] : h >= 1 && h < 6 ? ['¿Cómo vuelves?', 'volver'] : ['¿Qué hacemos esta noche?', 'planear'];
  const dia = ['Domingo de vermut', 'Lunes tranquilo', 'Martes de barra', 'Miércoles de directo', 'Jueves de conciertos', 'Viernes de copas', 'Sábado largo'][wd];
  const b = $('#saludo25') || ($('#ahora')?.insertAdjacentHTML('beforebegin', '<div id="saludo25" class="sal25"></div>'), $('#saludo25'));
  if (!b) return;
  const btn = k === 'volver' ? `<button type="button" class="btn" data-go25="volver">${T('Ver cómo vuelvo')}</button>` : k === 'cenar' ? `<button type="button" class="btn" data-go25="cat:cenar">${T('Cenar tarde cerca')}</button>` : `<button type="button" class="btn" data-go25="cerca">${T('¿Qué me pilla cerca?')}</button>`;
  b.innerHTML = `<small>${T(dia)}</small><b>${T(t)}</b><div class="sal25b">${btn}<button type="button" class="btn ghost" data-go25="una">${T('Decide por mí')}</button></div>${tiempoHTML()}`;
  // 25 · orden de bloques por día: jueves conciertos, viernes y sábado copas, domingo vermut
  const ord = { 4: 'salas', 5: 'cocteles', 6: 'salas', 0: 'bares' }[wd];
  if (ord) { const sel2 = $$('#v-noche .rail').find(r => r.id === 'noche-planes'); sel2?.parentElement && sel2.parentElement.classList.add('ord-' + ord) }
  if (k === 'volver') $('#metrobar')?.classList.add('prio25');
}
/* 23 · primera visita en tres toques */
function primeraVisita() {
  if (store.get('foco.onb25', 0)) return;
  const st = {};
  const paso = (n, q, ops) => `<div class="onb" data-step="${n}"><small>${n}/3</small><h2 id="s-title">${T(q)}</h2><div class="onbo">${ops.map(([k, t]) => `<button type="button" class="chip" data-o="${k}">${T(t)}</button>`).join('')}</div></div>`;
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px" id="onb">${paso(1, '¿Con quién sales?', [['solo', 'Solo'], ['pareja', 'En pareja'], ['amigos', 'Con amigos']])}</div></div>`);
  const go = async () => {
    const me = await whereAmI(true), from = me || { lat: 41.3874, lon: 2.1686 };
    const g = { musica: ['salas'], copas: ['cocteles', 'bares'], cenar: ['cenar'], tranqui: ['cafes', 'bares'] }[st.q] || ['salas'];
    const pool = L.filter(l => l.lat && g.includes(groupOf(l.c).id)).sort((a, b) => km(from, a) - km(from, b)).slice(0, 3);
    store.set('foco.onb25', 1); store.set('foco.gusto25', st); track('onboarding', `${st.c}-${st.q}`);
    $('#onb').innerHTML = `<span class="tag">${T('Para ti, ahora')}</span><h2 id="s-title">${T('Tres sitios reales cerca')}</h2>${pool.map(l => `<button type="button" class="drow" data-l="${esc(l.id)}"><span><b>${esc(l.n)}</b><small>${esc(l.c)} · ${esc(l.b)} · ${walk(from, l)} min</small></span></button>`).join('')}<p class="note">${me ? '' : T('Sin ubicación: cerca de plaça de Catalunya.')}</p>`;
  };
  $('#onb').addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return; const s = +b.closest('[data-step]').dataset.step;
    if (s === 1) { st.c = b.dataset.o; $('#onb').innerHTML = paso(2, '¿Qué te apetece?', [['musica', 'Música'], ['copas', 'Copas'], ['cenar', 'Cenar'], ['tranqui', 'Algo tranquilo']]) }
    else if (s === 2) { st.q = b.dataset.o; $('#onb').innerHTML = paso(3, '¿Dónde estás?', [['gps', 'Usar mi ubicación'], ['centro', 'Por el centro']]) }
    else go();
  });
}
/* 24 · contador honesto «abierto ahora»: solo cuenta horarios confirmados por el local */
function abiertoAhora() {
  const H = CFG.horarios || {}, d = new Date(), wd = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
  let n = 0, conf = 0;
  for (const [id, h] of Object.entries(H)) { const r = h[wd]; if (!r) continue; conf++; const [a, b] = r.split('-').map(x => { const [hh, mm] = x.split(':').map(Number); return hh * 60 + (mm || 0) }); const bb = b <= a ? b + 1440 : b; if ((m >= a && m < bb) || (m + 1440 >= a && m + 1440 < bb)) n++ }
  return { n, conf };
}
/* 26 · lo más guardado esta semana (datos anónimos agregados) */
function topSemana() { const t = (CFG.top || []).map(byId).filter(Boolean).slice(0, 8); return t.length ? `<h3 class="sh">${T('Lo más guardado esta semana')}<small>${T('anónimo')}</small></h3><div class="rail">${t.map(card).join('')}</div>` : '' }
/* 27 · tiempo y plan (Open-Meteo, sin clave): si llueve, interior y conciertos primero */
let METEO = store.get('foco.meteo', null);
function tiempoHTML() {
  if (!METEO) return ''; const c = METEO.code, llueve = c >= 51 && c <= 99;
  return `<p class="met25">${llueve ? '🌧' : c <= 1 ? '🌙' : '☁'} ${Math.round(METEO.t)} °C · ${llueve ? T('Lluvia: mejor bajo techo, salas y conciertos') : T('Noche seca: terrazas y paseo')}</p>`;
}
if (!METEO || Date.now() - METEO.at > 30 * 6e4) fetch('https://api.open-meteo.com/v1/forecast?latitude=41.39&longitude=2.17&current=temperature_2m,weather_code&timezone=Europe%2FMadrid').then(r => r.json()).then(j => { METEO = { t: j.current.temperature_2m, code: j.current.weather_code, at: Date.now() }; store.set('foco.meteo', METEO); saludo25() }).catch(() => {});
/* 28 · «la última vez que viniste» */
function ultimaVez() {
  const u = store.get('foco.ultimo', null); if (!u || Date.now() - u.t > 30 * 864e5 || Date.now() - u.t < 30 * 6e4) return '';
  const o = u.k === 'l' ? byId(u.id) : u.k === 'p' ? PL.find(p => p.id === u.id) : AR.find(a => a.id === u.id); if (!o) return '';
  return `<button type="button" class="ult25" ${u.k === 'l' ? `data-l="${esc(o.id)}"` : u.k === 'p' ? `data-plan="${esc(o.id)}"` : `data-art25="${esc(o.id)}"`}><small>${T('La última vez mirabas')}</small><b>${esc(o.n || o.t)}</b></button>`;
}
{ const _op2 = openPlan; openPlan = p => { _op2(p); if (p) { store.set('foco.ultimo', { k: 'p', id: p.id, t: Date.now() }); store.set('foco.planes25', [p.id, ...store.get('foco.planes25', []).filter(x => x !== p.id)].slice(0, 5)) } } }
/* 30 · modo «solo una cosa»: un botón que decide entre lo que hay */
async function unaCosa() {
  const me = await whereAmI(), from = me || { lat: 41.3874, lon: 2.1686 }, h = new Date().getHours();
  const g = h >= 18 && h < 22 ? ['cenar', 'bares', 'cocteles'] : h >= 22 || h < 4 ? ['salas', 'cocteles', 'bares'] : ['cafes', 'bares'];
  const H = CFG.horarios || {};
  const pool = L.filter(l => l.lat && g.includes(groupOf(l.c).id) && km(from, l) < 2.5);
  const abiertos = pool.filter(l => H[l.id]), base = abiertos.length ? abiertos : pool;
  const l = base[Math.floor(Math.random() * base.length)] || L[Math.floor(Math.random() * L.length)];
  track('una-cosa', l.id); openLocal(l);
  $('#sbody .bd')?.insertAdjacentHTML('afterbegin', `<p class="mv ok">🎲 ${T('FOCO ha elegido por ti')} · ${l.lat ? walk(from, l) + ' min ' + T('andando') : ''}</p>`);
}
/* 29 · accesos de pantalla de inicio (atajos del icono en Android): ver manifest.webmanifest */

/* =====================================================================
   31–40 · PLANES Y GRUPOS 2.0
   ===================================================================== */
/* 31 · tarjeta del grupo lista para WhatsApp (imagen con los candidatos) */
async function tarjetaGrupo(t, ids, link) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  await document.fonts?.ready;
  x.fillStyle = '#1B1A1F'; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#E65837'; x.fillRect(0, 0, 1080, 14);
  x.fillStyle = '#F4EFE6'; x.font = '700 64px "Bebas Neue", Impact, sans-serif'; x.fillText('FOCO · ' + T('VOTA DÓNDE VAMOS'), 80, 150);
  x.font = '600 52px "Work Sans", system-ui, sans-serif'; wrap(x, t, 80, 250, 920, 62);
  ids.slice(0, 3).forEach((id, i) => { const l = byId(id); const y = 470 + i * 230; x.fillStyle = '#2A2830'; x.fillRect(80, y, 920, 190); x.fillStyle = '#E65837'; x.font = '700 90px "Bebas Neue", Impact, sans-serif'; x.fillText(String(i + 1), 110, y + 125); x.fillStyle = '#F4EFE6'; x.font = '600 46px "Work Sans", system-ui, sans-serif'; x.fillText(l.n.slice(0, 26), 220, y + 90); x.font = '400 34px "Work Sans", system-ui, sans-serif'; x.fillStyle = '#B9B3A8'; x.fillText(`${l.c} · ${l.b}`.slice(0, 40), 220, y + 145) });
  x.fillStyle = '#F4EFE6'; x.font = '400 34px "Work Sans", system-ui, sans-serif'; x.fillText(T('Vota en el enlace, sin registrarte'), 80, 1240); x.fillStyle = '#E65837'; x.fillText(link.replace(/^https?:\/\//, '').slice(0, 52), 80, 1290);
  return new Promise(r => c.toBlob(b => r(b), 'image/png'));
}
function wrap(x, s, X, Y, W, lh) { const w = String(s).split(' '); let line = ''; for (const p of w) { const t = line ? line + ' ' + p : p; if (x.measureText(t).width > W && line) { x.fillText(line, X, Y); line = p; Y += lh } else line = t } x.fillText(line, X, Y) }
async function compartirGrupo(g, id) {
  const link = location.origin + location.pathname.replace(/index\.html$/, '') + 'votar/?g=' + encodeURIComponent(id) + (LANG !== 'es' ? '&lang=' + LANG : '');
  const blob = await tarjetaGrupo(g.t, g.c, link), file = blob && new File([blob], 'foco-grupo.png', { type: 'image/png' });
  const txt = `${T('Vota dónde vamos esta noche')}: ${g.t}${g.cierre ? ` · ${T('se cierra a las')} ${g.cierre}` : ''}\n${link}`;
  if (file && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file], text: txt }).catch(() => {}) }
  else location.href = 'https://wa.me/?text=' + encodeURIComponent(txt);
  track('grupo', 'tarjeta');
}
/* 32 · cierre del voto con hora · 35 · ruta con horario · 36 · presupuesto · 39 · grupo en directo (opt-in) · 34 · votar sin app (página votar/) */
{
  const _og = openGroup;
  openGroup = async (id, fresh = false) => {
    await _og(id, fresh);
    if (!GAPI || !$('#gshare')) return;
    const g = await fetch(`${GAPI}/${encodeURIComponent(id)}?u=${uid}`).then(r => r.json()).catch(() => null); if (!g) return;
    const x = await api25('grupo/' + encodeURIComponent(id)) || {};
    const cierre = x.cierre || '', cerrado = cierre && new Date() > new Date(dayKey(new Date()) + 'T' + cierre);
    $('#gshare').onclick = () => compartirGrupo({ ...g, cierre }, id);
    const sc = i => (g.v?.[i]?.[0] || 0) - (g.v?.[i]?.[1] || 0), order = [...g.c].filter(byId).sort((a, b) => sc(b) - sc(a));
    const presu = x.presu ? Object.values(x.presu) : [], minP = presu.length ? Math.min(...presu) : 0;
    $('#gshare').insertAdjacentHTML('afterend', `
      ${cierre ? `<p class="mv ${cerrado ? 'no' : 'ok'}">${cerrado ? `${T('Votación cerrada')} · ${T('gana')} <b>${esc(byId(order[0])?.n || '')}</b>` : `${T('La votación se cierra a las')} <b>${esc(cierre)}</b>`}</p>` : `<label class="row25">${T('Cerrar la votación a las')} <input type="time" id="g-cierre"><button type="button" class="chip" id="g-cok">${T('Fijar')}</button></label>`}
      <label class="row25">${T('Mi presupuesto')} <select id="g-pres"><option value="">—</option><option value="1">€ (${T('hasta')} 20 €)</option><option value="2">€€ (20–40 €)</option><option value="3">€€€ (40 € +)</option></select></label>
      ${minP ? `<p class="meta">${T('Presupuesto del grupo (el más bajo manda)')}: <b>${'€'.repeat(minP)}</b></p>` : ''}
      <label class="chk25"><input type="checkbox" id="g-live"> ${T('Compartir mi posición con el grupo esta noche (se borra en 6 h)')}</label><div id="g-livel"></div>`);
    $('#g-cok')?.addEventListener('click', async () => { const v = $('#g-cierre').value; if (!v) return; await api25('grupo/' + encodeURIComponent(id), { cierre: v, u: uid }); toast(T('Hecho: el grupo verá la hora de cierre')); openGroup(id) });
    $('#g-pres').onchange = async e => { await api25('grupo/' + encodeURIComponent(id), { presu: +e.target.value || 0, u: uid }); toast(T('Presupuesto guardado')) };
    const live = $('#g-live'); live.checked = !!store.get('foco.live.' + id, 0);
    const pintaLive = async () => { const r = await api25('grupo/' + encodeURIComponent(id) + '/pos'); $('#g-livel').innerHTML = (r?.pos || []).map(p => `<a class="drow" target="_blank" rel="noopener" href="https://maps.google.com/?q=${p.lat},${p.lon}"><span><b>${esc(p.alias || T('Alguien del grupo'))}</b><small>${T('hace')} ${Math.round((Date.now() / 1000 - p.t) / 60)} min</small></span></a>`).join('') };
    const enviaPos = async () => { const me = await whereAmI(true); if (me) await api25('grupo/' + encodeURIComponent(id) + '/pos', { u: uid, lat: +me.lat.toFixed(4), lon: +me.lon.toFixed(4), alias: store.get('foco.alias', '') }) };
    live.onchange = async () => { store.set('foco.live.' + id, live.checked ? 1 : 0); if (live.checked) { await enviaPos(); pintaLive() } else api25('grupo/' + encodeURIComponent(id) + '/pos', { u: uid, off: 1 }) };
    if (live.checked) { enviaPos(); pintaLive() }
    // 35 · ruta con horario
    const gr = $('#groute');
    if (gr) { const nb = gr.cloneNode(true); gr.replaceWith(nb); const top = order.filter(i => sc(i) > 0).slice(0, 3); nb.onclick = () => { const p = { id: 'grupo-' + id, t: g.t, para: T('Grupo'), dur: '', precio: '', img: 'planes-para-dos', d: T('Elegido por el grupo'), paradas: conHorario(top) }; closeSheet(); onMap(() => showRoute(p)) } }
  };
  const _ng = newGroup; newGroup = async (...a) => { await _ng(...a); askInstall(T('Has creado un plan de grupo. Instala FOCO para ver los votos al momento.')) };
}
/* 35 · plan del grupo con horario: las paradas ganadoras reciben hora y minutos andando */
const conHorario = ids => { let t = 21 * 60; return ids.map((id, i) => { const l = byId(id), prev = i ? byId(ids[i - 1]) : null; if (prev?.lat && l?.lat) t += 90 + walk(prev, l); return { l: id, h: hm(t), q: prev?.lat && l?.lat ? `≈ ${walk(prev, l)} min ${T('andando')}` : '' } }) };
/* 33 · proponer desde el mapa: mantener pulsado un local → «añadir al grupo» */
let DRAFT = store.get('foco.draft25', []);
function addDraft(id) {
  if (!byId(id)) return; DRAFT = [...new Set([...DRAFT, id])].slice(0, 8); store.set('foco.draft25', DRAFT);
  toast(`${T('Añadido al grupo')} (${DRAFT.length})`); track('grupo', 'mapa');
  draftBar();
}
function draftBar() {
  let b = $('#draft25'); if (!DRAFT.length) { b?.remove(); return }
  if (!b) { document.body.insertAdjacentHTML('beforeend', '<div id="draft25" class="draft25" role="status"></div>'); b = $('#draft25') }
  b.innerHTML = `<span>${DRAFT.length} ${T('en tu grupo')}</span><button type="button" class="chip" id="d-go">${T('Crear votación')}</button><button type="button" class="chip" id="d-x" aria-label="${T('Vaciar')}">✕</button>`;
  $('#d-go').onclick = () => { const ids = DRAFT; DRAFT = []; store.set('foco.draft25', []); draftBar(); newGroup(T('Nuestra noche'), ids) };
  $('#d-x').onclick = () => { DRAFT = []; store.set('foco.draft25', []); draftBar() };
}
{
  let lpT = null;
  document.addEventListener('pointerdown', e => { const c = e.target.closest?.('#map canvas, .maplibregl-canvas'); if (!c || !map) return; const pt = [e.offsetX, e.offsetY]; lpT = setTimeout(() => { const f = map.queryRenderedFeatures(pt).find(x => x.properties?.id && byId(x.properties.id)); if (f) { try { navigator.vibrate?.(30) } catch {} addDraft(f.properties.id) } }, 600) });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => document.addEventListener(ev, e => { if (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(lpT) }));
  // también desde la ficha
  const _ol3 = openLocal; openLocal = l => { _ol3(l); if (l) $('#sbody .acts')?.insertAdjacentHTML('afterend', `<button type="button" class="link25" data-draft="${esc(l.id)}">+ ${T('Añadir a un plan de grupo')}</button>`) };
  document.addEventListener('click', e => { const d = e.target.closest('[data-draft]'); if (d) addDraft(d.dataset.draft) });
}
/* 37 · repetir un plan en un toque */
function repetirHTML() { const ids = store.get('foco.planes25', []).map(id => PL.find(p => p.id === id)).filter(Boolean); return ids.length ? `<h3 class="sh">${T('Repetir un plan')}</h3>${ids.slice(0, 3).map(p => `<button type="button" class="drow" data-route="${esc(p.id)}"><span><b>↺ ${esc(p.t)}</b><small>${T('Abrir la ruta otra vez')}</small></span></button>`).join('')}` : '' }
/* 38 · planes de la comunidad (los revisa la redacción) */
function proponerPlan() {
  const opts = [...L].sort((a, b) => a.n.localeCompare(b.n)).map(l => `<option value="${esc(l.id)}">${esc(l.n)}</option>`).join('');
  openSheet(`<form class="f" id="pp25"><h2 id="s-title">${T('Propón tu plan')}</h2><p class="meta">${T('La redacción elige los que salen. Sin datos personales.')}</p>
    <label>${T('Título')}<input id="pp-t" required maxlength="70"></label>
    ${[1, 2, 3].map(i => `<label>${T('Parada')} ${i}<select id="pp-${i}" ${i < 3 ? 'required' : ''}><option value="">—</option>${opts}</select></label>`).join('')}
    <label>${T('Por qué funciona')}<textarea id="pp-d" maxlength="240" rows="3"></textarea></label>
    <label>${T('Tu alias (opcional)')}<input id="pp-a" maxlength="30" value="${esc(store.get('foco.alias', ''))}"></label>
    <button class="btn" type="submit">${T('Enviar')}</button></form>`);
  $('#pp25').onsubmit = async e => { e.preventDefault(); const v = id => $('#' + id).value.trim(); const r = await api25('plan', { t: v('pp-t'), p: [v('pp-1'), v('pp-2'), v('pp-3')].filter(Boolean), d: v('pp-d'), a: v('pp-a') }); toast(r?.ok ? T('Gracias. Lo revisamos.') : T('No se ha podido enviar. Prueba otra vez.')); if (r?.ok) closeSheet() };
}
/* 40 · planes para visitantes: el enlace del grupo lleva el idioma de quien lo comparte y votar/ deja elegir el suyo */

/* =====================================================================
   NUEVO · CHOLLOS Y PAQUETES DE EXPERIENCIA
   Solo ofertas reales: las que publica cada local desde su panel (55) y los
   paquetes que da de alta la redacción. Todo marcado «Promoción» y medido.
   Arranca con el pack real de Media Show BCN publicado en la revista (p. 38).
   ===================================================================== */
const PACK_MSB = { id: 'msb-fiesta', t: 'Fiesta privada con sonido, luz y música', d: '7 horas de sonido, luz y música para cumpleaños y celebraciones. Montaje, técnico en sala y desmontaje incluidos.', precio: '690 €', de: 'Media Show BCN', pag: 38, wa: 'Quiero el pack Fiesta privada de 690 € que vi en FOCO', nota: 'Precio según la oferta vigente de Media Show BCN; confírmalo al reservar.' };
function chollos() {
  const hoy = dayKey(new Date());
  const of = (CFG.ofertas || []).filter(o => !o.hasta || o.hasta >= hoy).map(o => ({ ...o, k: 'of', loc: byId(o.l) }));
  const pk = [...(CFG.packs || []).filter(p => !p.hasta || p.hasta >= hoy), PACK_MSB].map(p => ({ ...p, k: 'pk' }));
  return { of, pk };
}
async function openChollos() {
  const { of, pk } = chollos(), me = await whereAmI();
  track('chollos');
  const ofs = me ? of.sort((a, b) => (a.loc?.lat ? km(me, a.loc) : 99) - (b.loc?.lat ? km(me, b.loc) : 99)) : of;
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag adt">${T('Promoción')}</span><h2 id="s-title">${T('Chollos y experiencias')}</h2>
    <p class="meta">${T('Ofertas que publican los propios locales y paquetes de experiencias. FOCO no cobra al lector.')}</p>
    <h3 class="sh">${T('Ofertas de esta noche')}<small>${ofs.length}</small></h3>
    ${ofs.length ? ofs.map(o => `<div class="ch25"><span class="tag adt">${T('Promoción')}</span><b>${esc(o.t)}</b><small>${o.loc ? `${esc(o.loc.n)} · ${esc(o.loc.b)}${me && o.loc.lat ? ' · ' + walk(me, o.loc) + ' min' : ''}` : ''}${o.hasta ? ' · ' + T('hasta') + ' ' + esc(o.hasta) : ''}</small>${o.cod ? `<p class="cod25">${T('Código')}: <b>${esc(o.cod)}</b></p>` : ''}${o.loc ? `<button type="button" class="chip" data-l="${esc(o.loc.id)}" data-chollo="${esc(o.id || o.l)}">${T('Ver el sitio')}</button>` : ''}</div>`).join('')
      : `<p class="empty">${T('Todavía no hay ofertas activas. Los locales las publican desde su panel FOCO.')}</p>`}
    <h3 class="sh">${T('Paquetes de experiencia')}</h3>
    ${pk.map(p => `<div class="ch25 pk"><span class="tag adt">${p.de === 'Media Show BCN' ? T('De la casa') : T('Promoción')}</span><b>${esc(T(p.t))}</b><p>${esc(T(p.d))}</p><p class="pr25">${esc(p.precio || '')}</p><small>${esc(p.de || '')}${p.pag ? ` · ${T('Revista')} p. ${p.pag}` : ''}</small>${p.nota ? `<p class="note">${esc(T(p.nota))}</p>` : ''}<a class="btn" href="${p.u ? esc(p.u) : `https://wa.me/${WA}?text=${encodeURIComponent(p.wa || p.t)}`}" target="_blank" rel="noopener" data-chollo="${esc(p.id)}">${T('Lo quiero')}</a></div>`).join('')}
    <p class="note">${T('¿Tienes un local? Publica tu oferta gratis desde tu panel FOCO: una activa a la vez.')}</p></div></div>`);
  $('#sbody').addEventListener('click', e => { const c = e.target.closest('[data-chollo]'); if (c) track('chollo', c.dataset.chollo) });
}

/* =====================================================================
   61–70 · INGRESOS (siempre marcados y medibles)
   ===================================================================== */
/* 61 · local destacado (29 €/mes, primer mes gratis para puntos FOCO): sale primero y con etiqueta */
function destacados() { const hoy = dayKey(new Date()); return (CFG.destacados || []).filter(d => !d.hasta || d.hasta >= hoy).map(d => byId(d.l)).filter(Boolean) }
/* 63 · patrocinio de una sección: «Cómo volver, presentado por…» */
function patro(sec) { const p = CFG.patrocinio?.[sec]; return p ? `<a class="pat25" href="${esc(p.u || '#')}" target="_blank" rel="noopener sponsored" data-ad="pat-${esc(sec)}"><small>${T('Presentado por')}</small> <b>${esc(p.marca)}</b> <span class="tag adt">${T('Publicidad')}</span></a>` : '' }
/* 62 · página «Anúnciate»: tarifas del dossier y cada solicitud registrada */
{
  const _of = openForm;
  openForm = () => {
    _of();
    $('#sbody form, #sbody .bd')?.insertAdjacentHTML('afterbegin', `<div class="card25"><b>${T('Tarifas y dossier')}</b><p>${T('Destacado en la app: 29 € al mes, primer mes gratis para los puntos FOCO. Revista: del faldón a la contraportada.')}</p><a class="btn ghost" href="https://mediashowbcn.com/revista/" target="_blank" rel="noopener">${T('Ver el dossier comercial')}</a></div>`);
    const f = $('#sbody form'); f?.addEventListener('submit', () => { const d = {}; $$('#sbody form input, #sbody form select, #sbody form textarea').forEach(i => { if (i.id) d[i.id] = i.value.slice(0, 200) }); api25('anunciate', d) }, true);
  };
}
/* 64 · entradas de FOCO Session (proveedor externo; mientras no haya enlace, lista de espera) · 68 · FOCO Club · 70 · donaciones · 69 · marketplace de producción */
function openApoyo() {
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">FOCO</span><h2 id="s-title">${T('Entradas, Club y apoyo')}</h2>
    <div class="card25"><b>FOCO Session #01</b><p>${T('Marzo de 2027 · 90 personas · lugar secreto.')}</p>${CFG.entradas ? `<a class="btn" href="${esc(CFG.entradas)}" target="_blank" rel="noopener" data-track25="entradas">${T('Comprar entrada')}</a>` : `<button type="button" class="btn" data-lista="session">${T('Apuntarme a la lista de espera')}</button>`}</div>
    <div class="card25"><b>FOCO Club</b><p>${T('Suscripción opcional: preventa de Session, revista en casa y ventajas en locales.')}</p>${CFG.club ? `<a class="btn ghost" href="${esc(CFG.club)}" target="_blank" rel="noopener">${T('Hacerme socio')}</a>` : `<button type="button" class="btn ghost" data-lista="club">${T('Avisadme cuando abra')}</button>`}</div>
    ${CFG.donar ? `<div class="card25"><b>${T('Invita a FOCO a un café')}</b><p>${T('La revista es gratis. Si quieres apoyarla, aquí puedes.')}</p><a class="btn ghost" href="${esc(CFG.donar)}" target="_blank" rel="noopener" data-track25="donar">☕ ${T('Invitar')}</a></div>` : ''}
    <div class="card25"><b>${T('¿Montas una fiesta o un evento?')}</b><p>${T('Media Show BCN pone sonido, luz, pantallas y técnico. Presupuesto en 24 h.')}</p><a class="btn ghost" href="https://wa.me/${WA}?text=${encodeURIComponent('Presupuesto de producción desde FOCO')}" data-track25="produccion">${T('Pedir presupuesto')}</a></div></div></div>`);
  $('#sbody').addEventListener('click', async e => {
    const t = e.target.closest('[data-track25]'); if (t) track(t.dataset.track25);
    const l = e.target.closest('[data-lista]'); if (!l) return;
    const c = prompt(T('Tu email (solo para avisarte; no lo compartimos)')); if (!c || !/.+@.+\..+/.test(c)) return;
    const r = await api25('lista', { l: l.dataset.lista, c }); toast(r?.ok ? T('Apuntado. Te avisamos.') : T('No se ha podido enviar. Prueba otra vez.'));
  });
}
/* 65 · códigos de descuento por campaña (?cod=XXX se cuenta sin datos personales) · 67 · afiliación: enlaces de entradas con utm de FOCO */
{ const c = new URLSearchParams(location.search).get('cod'); if (c) track('codigo', c.slice(0, 30)) }
document.addEventListener('click', e => { const a = e.target.closest('#sbody a[href^="http"]'); if (!a || a.dataset.aff) return; const ev = EV.find(x => x.u && a.href.startsWith(x.u)); if (ev) { a.dataset.aff = 1; const u = new URL(a.href); u.searchParams.set('utm_source', 'foco'); u.searchParams.set('utm_medium', 'app'); if (CFG.afiliado) u.searchParams.set(CFG.afiliado.k, CFG.afiliado.v); a.href = u; track('entradas', ev.id) } }, true);

/* =====================================================================
   71–80 · COMUNIDAD Y PASAPORTE 2.0
   ===================================================================== */
/* 71 · reto del Nº 01: 5 locales de la revista antes del 31 de marzo (la recompensa la fija la redacción) */
function retoHTML() {
  const rv = REV || [], ids = new Set(rv.flatMap(x => x.l)), got = [...ids].filter(id => sellos[id]).length;
  const fin = '2027-03-31', vivo = dayKey(new Date()) <= fin;
  return vivo ? `<div class="reto"><b>${T('Reto del Nº 01')}</b><span>${T('Sella 5 locales de la revista antes del 31 de marzo')}: ${Math.min(got, 5)}/5</span><i style="--p:${Math.min(got, 5) / 5 * 100}%"></i>${CFG.recompensa ? `<small>🎁 ${esc(CFG.recompensa)}</small>` : `<small>${T('La recompensa se anuncia en FOCO Session.')}</small>`}</div>` : '';
}
/* 73 · pasaporte compartible (imagen para historias) */
async function pasaporteImg() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'); await document.fonts?.ready;
  x.fillStyle = '#1B1A1F'; x.fillRect(0, 0, 1080, 1920); x.fillStyle = '#E65837'; x.font = '700 120px "Bebas Neue", Impact, sans-serif'; x.fillText(T('MI PASAPORTE'), 80, 220);
  x.fillStyle = '#F4EFE6'; x.font = '700 70px "Bebas Neue", Impact, sans-serif'; x.fillText('FOCO BARCELONA', 80, 310);
  const bs = [...new Set(L.filter(l => sellos[l.id]).map(l => l.b))], all = [...new Set(L.map(l => l.b))].filter(b => b !== 'Barcelona');
  all.slice(0, 24).forEach((b, i) => { const col = i % 3, row = Math.floor(i / 3), X = 80 + col * 320, Y = 400 + row * 170, on = bs.includes(b); x.strokeStyle = on ? '#E65837' : '#3A3840'; x.lineWidth = 6; x.beginPath(); x.arc(X + 70, Y + 60, 56, 0, 7); x.stroke(); if (on) { x.fillStyle = '#E65837'; x.fill() } x.fillStyle = on ? '#F4EFE6' : '#77727C'; x.font = '500 30px "Work Sans", system-ui, sans-serif'; x.fillText(b.slice(0, 14), X + 140, Y + 72) });
  x.fillStyle = '#F4EFE6'; x.font = '600 54px "Work Sans", system-ui, sans-serif'; x.fillText(`${bs.length} ${T('barrios')} · ${Object.keys(sellos).length} ${T('sellos')}`, 80, 1820);
  const b = await new Promise(r => c.toBlob(r, 'image/png')); const f = new File([b], 'foco-pasaporte.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f], text: 'FOCO Barcelona' }).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'foco-pasaporte.png'; a.click() }
  track('pasaporte-compartir');
}
/* 74 · rutas de sellos por barrio: 4 paradas cercanas entre sí */
function rutasSellos() {
  const by = L.reduce((o, l) => (l.lat && l.b !== 'Barcelona' && (o[l.b] = o[l.b] || []).push(l), o), {});
  return Object.entries(by).filter(([, a]) => a.length >= 4).map(([b, a]) => { const c = a[0], st = a.sort((x, y) => km(c, x) - km(c, y)).slice(0, 4); return { b, st, mins: st.slice(1).reduce((s, x, i) => s + walk(st[i], x), 0) } });
}
/* 78 · insignias de temporada (solo existen unas semanas) */
const TEMPORADA = [['invierno27', 'Invierno FOCO', '2027-02-03', '2027-03-20'], ['santjordi27', 'Sant Jordi', '2027-04-20', '2027-04-26'], ['terrazas27', 'Verano de terrazas', '2027-06-21', '2027-09-22'], ['merce27', 'La Mercè', '2027-09-20', '2027-09-27']];
function insignias() { const ins = store.get('foco.ins25', {}); const hoy = dayKey(new Date()); for (const d of Object.values(sellos)) for (const [k, , a, b] of TEMPORADA) if (d >= a && d <= b) ins[k] = 1; store.set('foco.ins25', ins); return TEMPORADA.map(([k, n, a, b]) => `<span class="ins25${ins[k] ? ' on' : ''}" title="${esc(a)} – ${esc(b)}">${ins[k] ? '★' : hoy < a ? '◌' : '·'} ${esc(T(n))}</span>`).join('') }
/* 75 · reseñas verificadas por sello: la reseña lleva la marca si sellaste en ese local */
{ const _f = window.fetch; window.fetch = (u, o) => { try { if (o?.method === 'POST' && typeof u === 'string' && /resena|review/.test(u) && o.body) { const b = JSON.parse(o.body); if (b.local && sellos[b.local]) { b.sello = sellos[b.local]; o = { ...o, body: JSON.stringify(b) } } } } catch {} return _f(u, o) } }
/* 76 · fotos de usuarios con permiso (la redacción revisa antes de publicar) */
function subirFoto(l) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return; if (!confirm(T('Confirmo que la foto es mía, que no salen caras reconocibles sin permiso y que FOCO puede publicarla.'))) return;
    const img = await createImageBitmap(f).catch(() => null); if (!img) return;
    const s = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', .82);
    const r = await api25('foto', { l: l.id, img: data, a: store.get('foco.alias', '') }); toast(r?.ok ? T('Gracias. La revisamos antes de publicarla.') : T('No se ha podido enviar. Prueba otra vez.')); track('foto', l.id);
  };
  i.click();
}
/* 77 · perfil opcional sin datos personales: alias + código de recuperación (copia en la nube) */
async function perfil() {
  const al = store.get('foco.alias', ''), cod = store.get('foco.cod25', '');
  openSheet(`<form class="f" id="pf25"><h2 id="s-title">${T('Tu perfil (opcional)')}</h2><p class="meta">${T('Sin email ni teléfono. Un alias y un código para recuperar tus sellos y guardados en otro móvil.')}</p>
    <label>${T('Alias')}<input id="pf-a" maxlength="24" value="${esc(al)}"></label>
    ${cod ? `<p class="cod25">${T('Tu código de recuperación')}: <b>${esc(cod)}</b></p>` : ''}
    <button class="btn" type="submit">${cod ? T('Guardar copia') : T('Crear mi código')}</button>
    <label>${T('¿Tienes un código? Recupera tu pasaporte')}<input id="pf-c" maxlength="14" placeholder="XXXX-XXXX-XXXX"></label><button type="button" class="btn ghost" id="pf-r">${T('Recuperar')}</button></form>`);
  $('#pf25').onsubmit = async e => { e.preventDefault(); store.set('foco.alias', $('#pf-a').value.trim()); const r = await api25('perfil', { cod: cod || '', a: $('#pf-a').value.trim(), d: { favs: [...favs], sellos, ins: store.get('foco.ins25', {}) } }); if (r?.cod) { store.set('foco.cod25', r.cod); toast(T('Copia guardada')); perfil() } else toast(T('No se ha podido guardar')) };
  $('#pf-r').onclick = async () => { const r = await api25('perfil/' + encodeURIComponent($('#pf-c').value.trim().toUpperCase())); if (!r?.d) { toast(T('Código no encontrado')); return } sellos = { ...sellos, ...r.d.sellos }; store.set('foco.sellos', sellos); favs = new Set([...favs, ...(r.d.favs || [])]); store.set('foco.favs', [...favs]); store.set('foco.cod25', $('#pf-c').value.trim().toUpperCase()); store.set('foco.alias', r.a || ''); toast(T('Pasaporte recuperado')); closeSheet(); renderFavs() };
}
/* 79 · embajadores de barrio: proponer un local · 80 · encuentros FOCO para quien completa retos */
function proponerLocal() {
  openSheet(`<form class="f" id="pl25"><h2 id="s-title">${T('Propón un sitio')}</h2><p class="meta">${T('Si conoces un local que debería estar en FOCO, cuéntanoslo. La redacción decide.')}</p>
    <label>${T('Nombre')}<input id="pl-n" required maxlength="70"></label><label>${T('Barrio')}<input id="pl-b" maxlength="40"></label><label>${T('Por qué')}<textarea id="pl-d" rows="3" maxlength="240"></textarea></label>
    <button class="btn" type="submit">${T('Enviar')}</button></form>`);
  $('#pl25').onsubmit = async e => { e.preventDefault(); const r = await api25('propuesta', { n: $('#pl-n').value, b: $('#pl-b').value, d: $('#pl-d').value, a: store.get('foco.alias', '') }); toast(r?.ok ? T('Gracias. Lo revisamos.') : T('No se ha podido enviar. Prueba otra vez.')); if (r?.ok) closeSheet() };
}
{
  const _rf2 = renderFavs;
  renderFavs = () => {
    _rf2();
    const rs = rutasSellos().slice(0, 6), retos = Object.keys(sellos).length;
    $('.pass')?.insertAdjacentHTML('beforeend', `${retoHTML()}<div class="ins25w">${insignias()}</div>
      <button type="button" class="btn ghost" id="ps-img">${T('Compartir mi pasaporte')}</button>
      <h3 class="sh">${T('Rutas de sellos')}<small>${T('4 paradas por barrio')}</small></h3>
      ${rs.map(r => `<button type="button" class="drow" data-rs="${esc(r.b)}"><span><b>${esc(r.b)}</b><small>${r.st.map(l => esc(l.n)).join(' → ')} · ≈ ${r.mins} min</small></span><em>${r.st.filter(l => sellos[l.id]).length}/4</em></button>`).join('')}
      ${retos >= 5 ? `<div class="card25"><b>${T('Encuentros FOCO')}</b><p>${T('Has completado el reto: te avisamos de la próxima quedada en un local de la revista.')}</p><button type="button" class="btn ghost" data-lista="encuentros">${T('Quiero ir')}</button></div>` : ''}`);
    $('#ps-img')?.addEventListener('click', pasaporteImg);
    $$('#favs [data-rs]').forEach(b => b.onclick = () => { const r = rs.find(x => x.b === b.dataset.rs); onMap(() => showRoute({ id: 'sellos-' + r.b, t: T('Ruta de sellos') + ' · ' + r.b, para: '', dur: '', precio: '', img: 'cronica-amanecer', d: '', paradas: r.st.map((l, i) => ({ l: l.id, h: `${i + 1}ª`, q: '' })) })) });
    $('#favs [data-lista="encuentros"]')?.addEventListener('click', async () => { const c = prompt(T('Tu email (solo para avisarte; no lo compartimos)')); if (c && /.+@.+\..+/.test(c)) { await api25('lista', { l: 'encuentros', c }); toast(T('Apuntado. Te avisamos.')) } });
    $('#favs').insertAdjacentHTML('beforeend', `<section class="card prefs"><h3>${T('Más')}</h3><div class="vlinks">
      <button type="button" class="btn ghost" data-go25="perfil">${T('Mi perfil y código')}</button><button type="button" class="btn ghost" data-go25="proplocal">${T('Propón un sitio')}</button><button type="button" class="btn ghost" data-go25="proplan">${T('Propón un plan')}</button><button type="button" class="btn ghost" data-go25="apoyo">${T('Entradas, Club y apoyo')}</button><button type="button" class="btn ghost" data-go25="ajustes">${T('Accesibilidad e idioma')}</button></div>${repetirHTML()}</section>`);
  };
}

/* =====================================================================
   81–90 · IDIOMAS, ACCESIBILIDAD Y VISITANTES
   ===================================================================== */
/* 83 · francés e italiano en la interfaz (i18n-v25.js) · 81 · contenidos traducidos (planes, artículos, categorías) */
for (const k of ['ca', 'en', 'fr', 'it']) { I18N[k] = I18N[k] || {}; I18N.re = I18N.re || {}; I18N.re[k] = I18N.re[k] || [] }
if (window.FOCO_I18N25) for (const [k, d] of Object.entries(window.FOCO_I18N25)) { Object.assign(I18N[k], d.s || {}); if (d.re) I18N.re[k].push(...d.re) }
need('contenido-i18n').then(c => { if (!c) return; for (const k of ['ca', 'en', 'fr', 'it']) Object.assign(I18N[k], c[k] || {}); if (LANG !== 'es') trNode(document.body) });
const IDIOMAS = [['es', 'Castellano'], ['ca', 'Català'], ['en', 'English'], ['fr', 'Français'], ['it', 'Italiano']];
/* 85 · letra grande · 82 · contraste alto y toques grandes · 90 · leer la pantalla en voz alta */
const A11Y = store.get('foco.a11y', {});
const aplicaA11y = () => { const r = document.documentElement; r.classList.toggle('big25', !!A11Y.big); r.classList.toggle('hc25', !!A11Y.hc); r.classList.toggle('rm25', !!A11Y.rm) };
aplicaA11y();
function openAjustes() {
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Ajustes')}</span><h2 id="s-title">${T('Accesibilidad e idioma')}</h2>
    <h3 class="sh">${T('Idioma')}</h3><div class="seg">${IDIOMAS.map(([k, n]) => `<button type="button" class="chip" data-lang="${k}" aria-pressed="${LANG === k}" data-notr>${n}</button>`).join('')}</div>
    <h3 class="sh">${T('Leer mejor')}</h3>
    <label class="chk25"><input type="checkbox" data-a11y="big" ${A11Y.big ? 'checked' : ''}> ${T('Letra grande')}</label>
    <label class="chk25"><input type="checkbox" data-a11y="hc" ${A11Y.hc ? 'checked' : ''}> ${T('Más contraste')}</label>
    <label class="chk25"><input type="checkbox" data-a11y="rm" ${A11Y.rm ? 'checked' : ''}> ${T('Sin animaciones')}</label>
    <button type="button" class="btn ghost" id="aj-leer"><svg><use href="#i-music"/></svg>${T('Leer esta pantalla en voz alta')}</button>
    <h3 class="sh">${T('Visitantes')}</h3>
    <button type="button" class="btn ghost" data-go25="guia">${T('Barcelona para recién llegados')}</button>
    <button type="button" class="btn ghost" data-go25="vocab">${T('Vocabulario de la noche')}</button>
    <button type="button" class="btn ghost" data-go25="sinalcohol">${T('Planes sin alcohol')}</button></div></div>`);
  $$('#sbody [data-a11y]').forEach(i => i.onchange = () => { A11Y[i.dataset.a11y] = i.checked; store.set('foco.a11y', A11Y); aplicaA11y(); track('a11y', i.dataset.a11y) });
  $('#aj-leer').onclick = () => { closeSheet(); setTimeout(() => leer($('.view.on')?.innerText || ''), 350) };
}
/* 86 · Barcelona para recién llegados */
const GUIA = [
  ['Horarios', 'Se cena tarde: de 21:00 a 23:00. Los bares se llenan después de cenar y los clubs, a partir de la 1:00.'],
  ['Metro', 'De domingo a jueves hasta medianoche, viernes y vísperas hasta las 2:00 y la noche del sábado, toda la noche. Después, Nitbus (líneas N).'],
  ['Pagar', 'Casi todo se paga con tarjeta o con el móvil. La propina no es obligatoria; redondear está bien.'],
  ['Convivencia', 'En la calle, voz baja de madrugada: los vecinos duermen. Beber en la vía pública puede multarse.'],
  ['Idiomas', 'Catalán y castellano son oficiales. Un «bon vespre» (buenas noches) siempre se agradece.'],
  ['Emergencias', '112 para todo. 016 para violencia machista. Guarda la ubicación de tu alojamiento en el móvil.'],
  ['Bolsillos', 'En zonas con mucha gente, el móvil y la cartera en un bolsillo delantero o en el bolso cerrado.']];
function openGuia() { openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Visitantes')}</span><h2 id="s-title">${T('Barcelona para recién llegados')}</h2>${GUIA.map(([t, d]) => `<h3 class="sh">${T(t)}</h3><p>${T(d)}</p>`).join('')}<button type="button" class="btn" data-go25="volver">${T('¿Cómo vuelvo?')}</button></div></div>`); track('guia') }
/* 88 · vocabulario de la noche: catalán – castellano – inglés (y el glosario de la revista, p. 44) */
const VOCAB = [['Bon vespre', 'Buenas noches (al llegar)', 'Good evening'], ['Una canya, si us plau', 'Una caña, por favor', 'A small beer, please'], ['Un got d\'aigua', 'Un vaso de agua', 'A glass of water'], ['Quant és?', '¿Cuánto es?', 'How much is it?'], ['On és el lavabo?', '¿Dónde está el baño?', 'Where is the toilet?'], ['Sense alcohol', 'Sin alcohol', 'Alcohol-free'], ['Puc pagar amb targeta?', '¿Puedo pagar con tarjeta?', 'Can I pay by card?'], ['L\'última!', '¡La última!', 'Last one!'], ['Bona nit', 'Buenas noches (al irse)', 'Good night'], ['Previa', 'Lo que se hace antes de salir', 'Pre-drinks'], ['Vermut', 'Ritual de mediodía', 'Vermouth hour'], ['Pista', 'Donde pasa todo', 'Dance floor'], ['Cabina', 'El sitio del DJ', 'DJ booth'], ['Afterhours', 'Cuando la noche no acepta un no', 'Afterparty']];
function openVocab() { openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Visitantes')}</span><h2 id="s-title">${T('Vocabulario de la noche')}</h2><table class="voc25" data-notr><thead><tr><th>Català</th><th>Castellano</th><th>English</th></tr></thead><tbody>${VOCAB.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">${T('Las cinco últimas, del glosario de la revista (p. 44).')}</p></div></div>`); track('vocab') }
/* 89 · planes sin alcohol: cafés, cultura, cine y directo con entrada */
function openSinAlcohol() {
  const ids = L.filter(l => ['cafes'].includes(groupOf(l.c).id) || /Cine|Teatro|cultura/i.test(l.c)).slice(0, 14);
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${T('Colección')}</span><h2 id="s-title">${T('Planes sin alcohol')}</h2><p class="meta">${T('Cafés con horario largo, cine, teatro y música. Pide tu bebida sin alcohol en cualquier barra: es lo normal.')}</p>${ids.map(l => `<button type="button" class="drow" data-l="${esc(l.id)}"><span><b>${esc(l.n)}</b><small>${esc(l.c)} · ${esc(l.b)}</small></span></button>`).join('')}</div></div>`); track('sin-alcohol');
}
/* 84 · ficha de accesibilidad: la confirma el local en su panel (se muestra en openLocal) */
/* 87 · hoteles como puntos FOCO: ?h=HOTEL&lang=xx (ver revista) */

/* =====================================================================
   91–100 · TÉCNICA, DATOS Y RENDIMIENTO
   ===================================================================== */
/* 92 · alertas de errores: se registran (sin datos personales) y WordPress avisa si se repiten */
{
  let n = 0; const send = (m, s) => { if (++n > 5 || !A25) return; api25('error', { m: String(m).slice(0, 200), s: String(s || '').slice(0, 120), v: V25, ua: (navigator.userAgent.match(/(Android|iPhone|iPad|Windows|Mac)/) || [''])[0] }) };
  addEventListener('error', e => send(e.message, e.filename + ':' + e.lineno));
  addEventListener('unhandledrejection', e => send(e.reason?.message || e.reason, 'promise'));
}
/* 97 · velocidad real en móviles: tiempo de carga en tramos, anónimo */
addEventListener('load', () => setTimeout(() => { const n = performance.getEntriesByType('navigation')[0]; if (!n) return; const ms = n.domContentLoadedEventEnd; const b = ms < 1000 ? '<1s' : ms < 2000 ? '1-2s' : ms < 4000 ? '2-4s' : '>4s'; track('velocidad', b + (navigator.connection?.effectiveType ? '·' + navigator.connection.effectiveType : '')) }, 0));
/* 98 · notificaciones con permiso: el aviso del último metro lo lanza el service worker aunque cierres la pestaña (mientras el navegador lo mantenga) y, si hay soporte, la sincronización periódica revisa los grupos */
async function avisos25() {
  if (!('Notification' in window)) { toast(T('Tu navegador no permite avisos')); return }
  const p = await Notification.requestPermission().catch(() => 'denied');
  if (p !== 'granted') { toast(T('Avisos no activados')); return }
  const r = await navigator.serviceWorker?.ready; try { await r?.periodicSync?.register('foco-grupos', { minInterval: 3 * 3600e3 }) } catch {}
  sw25({ t: 'grupos', ids: store.get('foco.grupos', []).map(g => g.id), api: GAPI });
  toast(T('Avisos activados')); track('avisos', 'si');
}
/* 99 · versión en Google Play: el APK (TWA) ya existe; assetlinks en .well-known (lo sube la sesión web) */
/* 100 · datos abiertos de la noche: /wp-json/foco/v25/datos-abiertos (agregado por barrio y hora, sin datos personales) */

/* =====================================================================
   ARRANQUE v25: accesos nuevos, delegación de clics y pantalla inicial
   ===================================================================== */
STORIES.splice(0, 0, ['cerca', 'Cerca', '', 'i-go', 'c3'], ['chollos', 'Chollos', '', 'i-heart', 'c1']);
STORIES.splice(3, 0, ['una', 'Decide por mí', '', 'i-dice', 'c5']);
const GO25 = { cerca: openCerca, chollos: openChollos, una: unaCosa, volver: openVolver25, indice: openIndice, capa: capaRevista, reparto: openReparto, perfil, proplocal: proponerLocal, proplan: proponerPlan, apoyo: openApoyo, ajustes: openAjustes, guia: openGuia, vocab: openVocab, sinalcohol: openSinAlcohol, avisos: avisos25, llegado };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go25], #stories [data-go]'); if (!b) return;
  const k = b.dataset.go25 || b.dataset.go;
  if (k.startsWith('cat:') && b.dataset.go25) { e.stopPropagation(); closeSheet(); selCat = k.slice(4); $('#q').value = ''; renderExplorar(); location.hash = 'explorar'; return }
  if (!GO25[k]) return;
  e.stopPropagation(); e.preventDefault(); GO25[k]();
}, true);
document.addEventListener('click', e => { const a = e.target.closest('[data-art25]'); if (a) openArticle(AR.find(x => x.id === a.dataset.art25)) });
openVolver = openVolver25;
$('#metrobar button')?.addEventListener('click', e => { e.stopImmediatePropagation(); openVolver25() }, true);
/* 53 y 60 · el kit del local y el informe trimestral se imprimen desde panel/ (ver panel/kit.html) */
function init25() {
  saludo25(); renderRevista25(); draftBar();
  $('#ahora')?.insertAdjacentHTML('afterend', ultimaVez());
  const ab = abiertoAhora();
  if (ab.conf) $('#ahora')?.insertAdjacentHTML('beforeend', `<button type="button" class="ah1 ok" data-go25="cerca"><small>${T('Abierto ahora')}</small><b>${ab.n} ${T('sitios')}</b><span>${T('de')} ${ab.conf} ${T('con horario confirmado')} · ${T('orientativo')}</span></button>`);
  $('#noche-planes')?.insertAdjacentHTML('afterend', topSemana());
  const d = destacados(); if (d.length) $('#noche-planes')?.insertAdjacentHTML('beforebegin', `<h3 class="sh">${T('Destacados')}<small>${T('Publicidad')}</small></h3><div class="rail ads">${d.map(card).join('')}</div>`);
  if ($('#pushcard')) $('#push').onclick = avisos25;
  if (!store.get('foco.onb25', 0) && !location.hash.slice(1).includes('-') && !new URLSearchParams(location.search).get('qr')) setTimeout(primeraVisita, 1200);
  document.addEventListener('foco:cfg', () => { saludo25() });
  const go = new URLSearchParams(location.search).get('go'); if (GO25[go]) setTimeout(GO25[go], 700);
  document.dispatchEvent(new Event('foco:ready'));
}
{ const _rn2 = renderNoche; renderNoche = () => { _rn2(); if (document.readyState !== 'loading' && L.length) { saludo25() } } }
/* contadores propios de v25 para el panel del local y el resumen semanal (además de las estadísticas v12) */
{
  const _tr = track, H25 = new Set(['local', 'llegar', 'llamar', 'web', 'instagram', 'qr', 'anuncio', 'chollo', 'reserva', 'hotel', 'codigo', 'velocidad', 'cerca', 'volver25', 'entradas']);
  track = (e, k = '') => { _tr(e, k); if (A25 && !EMBED && H25.has(e)) { const b = JSON.stringify({ e, k: String(k).slice(0, 60) }); try { navigator.sendBeacon?.(A25 + 'hit', new Blob([b], { type: 'application/json' })) || fetch(A25 + 'hit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b, keepalive: true }).catch(() => {}) } catch {} } };
  const _tf3 = toggleFav; toggleFav = id => { _tf3(id); if (favs.has(id)) api25('guardado', { l: id }) };
}
/* 2 · enlace privado «sube tu evento»: #subir-LOCAL-CLAVE abre el formulario con el local ya puesto */
function subirDesdeEnlace() {
  const m = /^#subir-([a-z0-9-]+)-([a-f0-9]{16})$/.exec(location.hash); if (!m) return false;
  const id = m[1], k = m[2]; if (!byId(id)) return false;
  history.replaceState(null, '', '#noche'); route(); setTimeout(() => openEventForm({ l: id, k }), 80); track('subir-enlace', id); return true;
}
addEventListener('hashchange', subirDesdeEnlace);
document.addEventListener('foco:ready', subirDesdeEnlace);

/* =====================================================================
   FOCO v26 · 1 · MENÚ NUEVO, CHOLLOS Y EXPERIENCIAS, NOTICIAS MÁS VISIBLES, «TÚ»
   Solo datos reales: los chollos salen del panel de la redacción (CFG.chollos),
   de las ofertas que publica cada local (CFG.ofertas), de los paquetes (CFG.packs)
   y del pack de Media Show BCN publicado en la revista (p. 38). Sin inventar nada.
   ===================================================================== */
const V26 = '29.0.0';
TABS.push('chollos');

/* ---------- navegación: «Noticias» abre la revista en su pestaña ---------- */
function revSeg(k) {
  $$('#v-revista [data-rv]').forEach(b => b.setAttribute('aria-selected', b.dataset.rv === k));
  ['news', 'n01', 'arts'].forEach(x => { const el = $('#rv-' + x); if (el) el.hidden = x !== k });
  if (k === 'news') { renderNewsAll(); store.set('foco.news26', NW.map(n => n.id)); badges26() }
}
$('#v-revista .rseg')?.addEventListener('click', e => { const b = e.target.closest('[data-rv]'); if (b) { revSeg(b.dataset.rv); track('revista-seg', b.dataset.rv) } });
{
  const _route = route;
  route = () => {
    const h = location.hash.slice(1);
    if (h === 'noticias') { history.replaceState(null, '', '#revista'); _route(); revSeg('news'); markNav('noticias'); return }
    _route();
    if (h === 'chollos') renderChollos();
    if (h === 'guardados') renderTu();
    if (h === 'revista' && !$$('#v-revista [data-rv][aria-selected="true"]').length) revSeg('n01');
  };
}
function markNav(t) { $$('#tabs a').forEach(a => a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')) }

/* ---------- avisos en el menú: chollos activos, noticias nuevas, sellos ---------- */
const isNew = n => n.f && (Date.now() - fromKey(n.f).getTime()) / 864e5 <= 7;
function badges26() {
  const nc = chollos26().filter(c => c.hoy).length, seen = new Set(store.get('foco.news26', [])), nn = NW.filter(n => isNew(n) && !seen.has(n.id)).length;
  const set = (id, n) => { const el = $('#' + id); if (!el) return; el.hidden = !n; el.textContent = !n ? '' : n > 9 ? '9+' : n };
  set('nb-chollos', nc); set('nb-news', nn);
}

/* ---------- NOTICIAS: arriba en «Hoy», grandes y con «Nuevo»; todas en Revista › Noticias ---------- */
const newsAccion = n => /^#/.test(n.accion || '') ? n.cta : n.cta || T('Leer');
const newsCard26 = (n, big) => `<button type="button" class="nc nc26${big ? ' big' : ''}" data-news="${esc(n.id)}"><img src="${esc(n.img)}" alt="" loading="lazy"><span class="ntags"><span class="tag">${T('Noticia FOCO')}</span>${isNew(n) ? `<span class="tag nw">${T('Nuevo')}</span>` : ''}</span><b>${esc(n.t)}</b><p>${esc(n.d || '')}</p><small>${n.f ? esc(fmtLong(fromKey(n.f))) + ' · ' : ''}${esc(newsAccion(n))}</small></button>`;
const newsSorted = () => [...NW].sort((a, b) => (b.f || '').localeCompare(a.f || ''));
function renderNews26() {
  const el = $('#news'); if (!el) return;
  const ns = newsSorted();
  el.innerHTML = ns.slice(0, 6).map((n, i) => newsCard26(n, i === 0)).join('');
  $('#h-news').hidden = !NW.length;
}
function renderNewsAll() {
  const el = $('#news-all'); if (!el) return;
  el.innerHTML = NW.length ? newsSorted().map((n, i) => newsCard26(n, i === 0)).join('') : `<p class="empty">${T('Todavía no hay noticias publicadas.')}</p>`;
  if (LANG !== 'es') trNode(el);
}
{ const _rhe = renderHomeExtras; renderHomeExtras = () => { _rhe(); renderNews26() } }

/* ---------- CHOLLOS Y EXPERIENCIAS ---------- */
const CH_TIPOS = [['', 'Todo'], ['cena', 'Cenas'], ['copas', 'Copas'], ['musica', 'Música y fiesta'], ['experiencia', 'Experiencias'], ['privada', 'Fiestas privadas']];
const CH_WHEN = [['hoy', 'Esta noche'], ['finde', 'Este finde'], ['todo', 'Todos']];
let chTipo = '', chWhen = 'todo';
const tipoDeLocal = l => ({ cenar: 'cena', cocteles: 'copas', bares: 'copas', salas: 'musica' }[groupOf(l?.c || '').id] || 'experiencia');
function activo(c, d) { const k = dayKey(d); return (!c.desde || c.desde <= k) && (!c.hasta || c.hasta >= k) && (!c.dias || !c.dias.length || c.dias.includes(d.getDay())) }
function chollos26() {
  const now = new Date(), finde = [0, 1, 2, 3, 4, 5, 6].map(i => addD(today, i)).filter(d => [5, 6, 0].includes(d.getDay())).slice(0, 3);
  const red = (CFG.chollos || []).map(c => ({ ...c, src: 'red', loc: byId(c.l), tipo: c.tipo || tipoDeLocal(byId(c.l)) }));
  const of = (CFG.ofertas || []).map(o => ({ ...o, src: 'local', loc: byId(o.l), tipo: tipoDeLocal(byId(o.l)) }));
  const pk = (CFG.packs || []).map(p => ({ ...p, src: 'pack', tipo: p.tipo || 'experiencia' }));
  const msb = { ...PACK_MSB, src: 'casa', tipo: 'privada', siempre: true };
  return [...red, ...of, ...pk, msb].filter(c => c.siempre || !c.hasta || c.hasta >= dayKey(now)).map(c => ({ ...c, hoy: c.siempre ? false : activo(c, now), finde: !c.siempre && finde.some(d => activo(c, d)) }));
}
function quedan(c) {
  if (!c.hasta) return '';
  const fin = fromKey(c.hasta); fin.setHours(23, 59, 59); const ms = fin - Date.now(); if (ms <= 0) return '';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
  return d >= 1 ? `${T('Acaba en')} ${d} ${d === 1 ? T('día') : T('días')}` : `${T('Último día')} · ${T('quedan')} ${h} h`;
}
const chImg = c => c.img || (c.loc ? imgOf(c.loc) : c.src === 'casa' ? 'img/backstage-720.webp' : 'img/planes-para-dos-720.webp');
const chHref = c => c.u ? c.u : `https://wa.me/${WA}?text=${encodeURIComponent(c.wa || (T('Hola, quiero este chollo que vi en FOCO') + ': ' + c.t))}`;
function chCard(c, me) {
  const tag = c.src === 'casa' ? T('De la casa') : T('Promoción'), q = quedan(c), dist = me && c.loc?.lat ? ` · ≈ ${walk(me, c.loc)} min` : '';
  return `<article class="chc">
    <div class="chi"><img src="${esc(chImg(c))}" alt="" loading="lazy"><span class="tag adt">${esc(tag)}</span>${c.hoy ? `<span class="tag hoy">${T('Esta noche')}</span>` : ''}</div>
    <div class="chb"><small class="chk">${esc(T((CH_TIPOS.find(x => x[0] === c.tipo) || ['', ''])[1]))}${c.loc ? ` · ${esc(c.loc.n)} · ${esc(c.loc.b)}` : c.de ? ` · ${esc(c.de)}` : ''}${dist}</small>
    <h4>${esc(T(c.t))}</h4>${c.d ? `<p>${esc(T(c.d))}</p>` : ''}
    <div class="chp">${c.precio ? `<b>${esc(c.precio)}</b>` : ''}${c.antes ? `<s>${esc(c.antes)}</s>` : ''}${q ? `<em>${esc(q)}</em>` : ''}${c.pag ? `<em>${T('Revista')} p. ${c.pag}</em>` : ''}</div>
    ${c.cod ? `<p class="cod25">${T('Código')}: <b>${esc(c.cod)}</b></p>` : ''}${c.nota ? `<p class="note">${esc(T(c.nota))}</p>` : ''}
    <div class="chbt">${c.src === 'local' && !c.u ? '' : `<a class="btn" href="${esc(chHref(c))}" target="_blank" rel="noopener sponsored" data-chollo="${esc(c.id || c.l || c.t)}">${T('Lo quiero')}</a>`}${c.loc ? `<button type="button" class="btn ghost" data-l="${esc(c.loc.id)}" data-chollo="${esc(c.id || c.l)}">${T('Ver el sitio')}</button>` : ''}</div></div></article>`;
}
async function renderChollos() {
  const all = chollos26();
  $('#ch-when').innerHTML = CH_WHEN.map(([k, n]) => `<button type="button" class="chip" role="tab" aria-pressed="${chWhen === k}" data-chw="${k}">${T(n)} <small>${k === 'todo' ? all.length : all.filter(c => c[k]).length}</small></button>`).join('');
  $('#ch-tipo').innerHTML = CH_TIPOS.filter(([k]) => !k || all.some(c => c.tipo === k)).map(([k, n]) => `<button type="button" class="chip" aria-pressed="${chTipo === k}" data-cht="${k}">${T(n)}</button>`).join('');
  const me = ME && Date.now() - ME.t < 30 * 6e4 ? ME : here;
  let list = all.filter(c => (chWhen === 'todo' || c[chWhen]) && (!chTipo || c.tipo === chTipo));
  list.sort((a, b) => (b.hoy - a.hoy) || (me && a.loc?.lat && b.loc?.lat ? km(me, a.loc) - km(me, b.loc) : 0) || (a.src === 'casa') - (b.src === 'casa'));
  { const n = all.filter(c => c.hoy).length; $('#nchollos').textContent = n ? `${n} ${T('esta noche')}` : '' };
  $('#ch-list').innerHTML = list.length ? list.map(c => chCard(c, me)).join('')
    : `<div class="empty25"><p>${chWhen === 'hoy' ? T('Esta noche todavía no hay chollos publicados.') : T('No hay chollos de este tipo ahora mismo.')}</p><p>${T('Los publican los propios locales desde su panel FOCO y la redacción. Vuelve pronto o activa los avisos.')}</p></div>`;
  if (LANG !== 'es') trNode($('#v-chollos'));
  reveal($('#v-chollos'));
}
$('#v-chollos')?.addEventListener('click', e => {
  const w = e.target.closest('[data-chw]'); if (w) { chWhen = w.dataset.chw; renderChollos(); return }
  const t = e.target.closest('[data-cht]'); if (t) { chTipo = t.dataset.cht; renderChollos(); return }
  const c = e.target.closest('[data-chollo]'); if (c) track('chollo', c.dataset.chollo);
});
openChollos = () => { closeSheet(); location.hash = 'chollos' };

/* ---------- «TÚ»: guardados, tu ciudad (pasaporte de barrios), atajos y ajustes ---------- */
function renderTu() {
  const el = $('#tu26'); if (!el) return;
  const ns = Object.keys(sellos).length, B = window.BARRIS26, lit = B ? B.features.filter(f => f.properties.L.some(id => sellos[id])).length : 0, tot = B ? B.features.filter(f => f.properties.L.length).length : 0;
  el.innerHTML = `<div class="tu26">
    <button type="button" class="tuc city" data-tu="ciudad"><span class="tun">${lit}<small>/${tot}</small></span><span><b>${T('Tu ciudad encendida')}</b><small>${ns ? `${ns} ${ns === 1 ? T('sitio sellado') : T('sitios sellados')} · ${T('enciende cada barrio que visitas')}` : T('Sella tu primer sitio en la puerta y tu barrio se enciende en el mapa')}</small></span></button>
    <div class="tug">
      <a class="tuc" href="#planes"><svg><use href="#i-route"/></svg><b>${T('Planes')}</b></a>
      <a class="tuc" href="#explorar"><svg><use href="#i-search"/></svg><b>${T('Explorar')}</b></a>
      <button type="button" class="tuc" data-go="volver"><svg><use href="#i-metro"/></svg><b>${T('Volver a casa')}</b></button>
      <button type="button" class="tuc" data-go="safe"><svg><use href="#i-heart"/></svg><b>${T('Ocio seguro')}</b></button>
    </div></div>`;
  if (LANG !== 'es') trNode(el);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-tu="ciudad"]'); if (b) { location.hash = 'mapa'; setTimeout(() => ciudad26(true), 350) } });
$('#tu26')?.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && !$('#stories')?.contains(g)) { e.stopPropagation(); const k = g.dataset.go; if (k === 'volver') onMap(openVolver); else if (k === 'safe') openSafe() } });

function init26menu() {
  renderNews26(); badges26();
  if (location.hash === '#chollos') renderChollos();
  if (location.hash === '#guardados') renderTu();
  document.addEventListener('foco:cfg', () => { badges26(); if (location.hash === '#chollos') renderChollos() });
}

/* =====================================================================
   FOCO v26 · 2 · EL MAPA PARA QUEDARSE A EXPLORAR
   - grupos de sitios (clusters) y menos botones encima del mapa
   - «Tu ciudad»: los 73 barrios oficiales (Open Data BCN, CC BY 4.0); cada barrio
     se enciende cuando sellas un sitio suyo, el resto queda en penumbra
   - portada de cada barrio, hecha solo con datos reales de la app
   - deslizar para explorar: tarjetas grandes de sitios y de barrios que mueven el mapa
   - rutas de la revista (Top 10 salas, 12 restaurantes, música en directo)
   - Sorpréndeme con motivo (sitios donde no has estado, cerca, con plan esta noche)
   - «Lo que hay alrededor»: a 5, 10 y 15 minutos andando, con metro, Bicing y farmacia
   - capas: esta noche, chollos, Bicing en vivo, Nitbus, farmacias y cultura
   ===================================================================== */
let BAR = null, cityOn = false, barSel = null;
const lay26 = { hoy: true, chollos: true, bicing: false, nitbus: false, farmacias: false, cultura: false, ...store.get('foco.capas26', {}) };
const deart = s => s.replace(/^(el|la|els|les|l')\s*/i, '').replace(/^l'/i, '');
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c };
const inGeom = (g, lon, lat) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(p => inRing(lon, lat, p[0]) && !p.slice(1).some(h => inRing(lon, lat, h)));
const barOf = l => BAR?.features.find(f => f.properties.L.includes(l.id));
async function loadBarris() {
  if (BAR) return BAR; const b = await need('barris'); if (!b) return null;
  BAR = window.BARRIS26 = b; return b;
}
function barStats(f) {
  const P = f.properties, vs = P.L.map(byId).filter(Boolean), done = vs.filter(l => sellos[l.id]).length;
  return { vs, done, n: vs.length, lit: done > 0 };
}
function barrisGeo() {
  return { type: 'FeatureCollection', features: BAR.features.map(f => { const s = barStats(f); return { type: 'Feature', id: f.id, properties: { n: f.properties.n, nv: s.n, sv: s.done, lit: s.lit ? 1 : 0, sel: barSel === f.id ? 1 : 0 }, geometry: f.geometry } }) };
}
function barrisLbl() {
  return { type: 'FeatureCollection', features: BAR.features.map(f => { const s = barStats(f); return { type: 'Feature', properties: { t: s.n ? `${f.properties.n}\n${s.done}/${s.n}` : f.properties.n, nv: s.n, lit: s.lit ? 1 : 0 }, geometry: { type: 'Point', coordinates: f.properties.c } } }) };
}

/* ---------- capas nuevas sobre el mapa ---------- */
const fc = a => ({ type: 'FeatureCollection', features: a });
const pt = (lon, lat, p) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [lon, lat] } });
async function mapa26() {
  if (!map || map.getSource('barris')) return;
  const before = map.getLayer('pie-f') ? 'pie-f' : 'cl';
  // esta noche: un halo bajo los sitios que tienen plan hoy
  map.addSource('hoy26', { type: 'geojson', data: fc([]) });
  map.addLayer({ id: 'hoy26', type: 'circle', source: 'hoy26', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 9, 16, 20], 'circle-color': '#E65837', 'circle-opacity': .22, 'circle-blur': .6, 'circle-stroke-width': 1.5, 'circle-stroke-color': 'rgba(230,88,55,.7)' } }, 'pt');
  // chollos: etiqueta «€» sobre los sitios con oferta
  map.addSource('ch26', { type: 'geojson', data: fc([]) });
  map.addLayer({ id: 'ch26', type: 'symbol', source: 'ch26', minzoom: 12.5, layout: { 'text-field': '€', 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-offset': [1.05, -1.05], 'text-allow-overlap': true }, paint: { 'text-color': '#1B1A1F', 'text-halo-color': '#F2B84B', 'text-halo-width': 6 } });
  // datos abiertos: aparecen al acercarte
  const dot = (id, col, mz) => { map.addSource(id, { type: 'geojson', data: fc([]) }); map.addLayer({ id, type: 'circle', source: id, minzoom: mz, layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], mz, 3, 17, 7], 'circle-color': col, 'circle-stroke-width': 1.5, 'circle-stroke-color': '#ffffff' } }, 'hoy26') };
  dot('bicing', '#E3352B', 14); dot('nitbus', '#F2B84B', 13.5); dot('farmacias', '#4FD1A1', 13.5); dot('cultura', '#C88BFF', 13.8);
  map.addLayer({ id: 'bicing-n', type: 'symbol', source: 'bicing', minzoom: 15.4, layout: { visibility: 'none', 'text-field': ['get', 'k'], 'text-font': ['Noto Sans Medium'], 'text-size': 10.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true }, paint: { 'text-color': '#ffd2cf', 'text-halo-color': '#1B1A1F', 'text-halo-width': 1.4 } });
  // los barrios oficiales
  await loadBarris(); if (!BAR) return;
  map.addSource('barris', { type: 'geojson', data: barrisGeo() });
  map.addSource('barris-c', { type: 'geojson', data: barrisLbl() });
  map.addLayer({ id: 'bar-f', type: 'fill', source: 'barris', layout: { visibility: 'none' }, paint: { 'fill-color': ['case', ['==', ['get', 'lit'], 1], '#E65837', '#0c0b10'], 'fill-opacity': ['case', ['==', ['get', 'sel'], 1], .12, ['==', ['get', 'lit'], 1], .3, ['>', ['get', 'nv'], 0], .42, .66] } }, before);
  map.addLayer({ id: 'bar-l', type: 'line', source: 'barris', layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': ['case', ['==', ['get', 'sel'], 1], '#F6F2EA', ['==', ['get', 'lit'], 1], '#FF8A5C', '#6a6772'], 'line-width': ['case', ['==', ['get', 'sel'], 1], 3, ['==', ['get', 'lit'], 1], 2, .8] } }, before);
  map.addLayer({ id: 'bar-n', type: 'symbol', source: 'barris-c', layout: { visibility: 'none', 'text-field': ['get', 't'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11.5, ['case', ['>', ['get', 'nv'], 0], 11, 8.5], 14, 13], 'text-max-width': 7, 'symbol-sort-key': ['-', 0, ['get', 'nv']] }, paint: { 'text-color': ['case', ['==', ['get', 'lit'], 1], '#FFB08F', ['>', ['get', 'nv'], 0], '#F6F2EA', '#8d8a96'], 'text-halo-color': '#111015', 'text-halo-width': 1.6 } });
  map.on('click', 'bar-f', e => { if (!cityOn) return; const f = BAR.features.find(x => x.id === e.features[0].id); if (f) portada26(f) });
  map.on('mouseenter', 'bar-f', () => { if (cityOn) map.getCanvas().style.cursor = 'pointer' }); map.on('mouseleave', 'bar-f', () => map.getCanvas().style.cursor = '');
  for (const id of ['bicing', 'nitbus', 'farmacias', 'cultura']) { map.on('click', id, e => infoPunto(id, e.features[0].properties)); map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', id, () => map.getCanvas().style.cursor = '') }
  pintar26(); Object.keys(lay26).forEach(k => setLay26(k, lay26[k], true));
}
function pintar26() {
  if (!map?.getSource('hoy26')) return;
  const s = evToday(), vis = new Set(mapPts().map(l => l.id));
  map.getSource('hoy26').setData(fc(L.filter(l => l.lat && s.has(l.id) && vis.has(l.id)).map(l => pt(l.lon, l.lat, { id: l.id }))));
  const ch = new Set(chollos26().filter(c => c.loc && (c.hoy || c.finde)).map(c => c.loc.id));
  map.getSource('ch26').setData(fc(L.filter(l => l.lat && ch.has(l.id) && vis.has(l.id)).map(l => pt(l.lon, l.lat, { id: l.id }))));
  if (BAR && map.getSource('barris')) { map.getSource('barris').setData(barrisGeo()); map.getSource('barris-c').setData(barrisLbl()) }
}
async function setLay26(k, on, quiet) {
  lay26[k] = on; store.set('foco.capas26', lay26);
  $$(`#mlay26 [data-l26="${k}"]`).forEach(b => b.setAttribute('aria-pressed', on));
  if (!map?.getSource('hoy26')) return;
  const ids = { hoy: ['hoy26'], chollos: ['ch26'], bicing: ['bicing', 'bicing-n'], nitbus: ['nitbus'], farmacias: ['farmacias'], cultura: ['cultura'] }[k] || [];
  ids.forEach(id => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
  if (!on) return;
  if (k === 'bicing') {
    const info = await need('bicing'); if (!info) return;
    const st = await fetch('https://barcelona-sp.publicbikesystem.net/customer/gbfs/v2/en/station_status').then(r => r.json()).catch(() => null), by = {};
    st?.data?.stations?.forEach(s => by[s.station_id] = s);
    map.getSource('bicing').setData(fc(info.items.map(s => { const x = by[s.id]; return pt(s.lon, s.lat, { n: s.n, b: x ? x.num_bikes_available : -1, d: x ? x.num_docks_available : -1, k: x ? `🚲 ${x.num_bikes_available}` : '' }) })));
    if (!quiet) toast(st ? T('Bicing en vivo: acércate para ver las bicis libres') : T('Bicing: sin datos en vivo ahora, se ven las estaciones'));
  }
  if (k === 'nitbus') { const nb = await need('nitbus'); nb && map.getSource('nitbus').setData(fc(nb.p.map(s => pt(s.lon, s.lat, { n: s.n, ls: s.s.map(x => x.l).join(' · ') })))); if (!quiet) toast(T('Paradas de Nitbus: acércate al mapa')) }
  if (k === 'farmacias') { const fa = await need('farmacias'); fa && map.getSource('farmacias').setData(fc(fa.p.map(s => pt(s.lon, s.lat, { n: s.n, a: s.a || '', t: s.t || '' })))); if (!quiet) toast(T('Farmacias de guardia nocturna')) }
  if (k === 'cultura') { const [c, o] = await Promise.all([need('cultura-cat'), need('ocio-bcn')]); map.getSource('cultura').setData(fc([...(c?.items || []), ...(o?.items || [])].filter(x => x.lat && !x.foco).map(s => pt(s.lon, s.lat, { n: s.n, a: s.a || '', t: s.t || '' })))); if (!quiet) toast(T('Salas, teatros, ateneos y bares musicales con licencia')) }
}
function infoPunto(k, p) {
  const t = { bicing: p.b >= 0 ? `🚲 ${p.n} · ${p.b} ${T('bicis')} · ${p.d} ${T('anclajes libres')}` : `🚲 ${p.n}`, nitbus: `🚌 ${p.n} · ${p.ls}`, farmacias: `✚ ${p.n}${p.a ? ' · ' + p.a : ''}${p.t ? ' · ☎ ' + p.t : ''}`, cultura: `🎭 ${p.n}${p.t ? ' · ' + p.t : ''}${p.a ? ' · ' + p.a : ''}` }[k];
  toast(t);
}
const L26 = [['hoy', '🔥 Con plan esta noche'], ['chollos', '€ Chollos'], ['bicing', '🚲 Bicing en vivo'], ['nitbus', '🚌 Nitbus'], ['farmacias', '✚ Farmacias de noche'], ['cultura', '🎭 Cultura y directo']];
function panel26() {
  const el = $('#mlay26'); if (!el) return;
  el.innerHTML = L26.map(([k, n]) => `<button type="button" class="chip" data-l26="${k}" aria-pressed="${!!lay26[k]}">${T(n)}</button>`).join('') +
    `<small class="mlh">${T('Rutas de la revista')}</small>` + RUTAS26.map(p => `<button type="button" class="chip" data-r26="${esc(p.id)}">${esc(p.t)}</button>`).join('');
  // en el móvil los tipos de sitio pasan dentro de «Capas» para despejar el mapa
  if (matchMedia('(max-width: 899px)').matches && $('#mapcats') && !$('#mlayers').contains($('#mapcats'))) $('#mlayers').prepend(Object.assign(document.createElement('small'), { className: 'mlh', textContent: T('Tipo de sitio') }), $('#mapcats'));
}
$('#mlayers').addEventListener('click', e => {
  const b = e.target.closest('[data-l26]'); if (b) { setLay26(b.dataset.l26, !lay26[b.dataset.l26]); return }
  const r = e.target.closest('[data-r26]'); if (r) { $('#mlayers').hidden = true; $('#blay').setAttribute('aria-expanded', 'false'); ruta26(r.dataset.r26) }
});

/* ---------- TU CIUDAD: los barrios se encienden con tus sellos ---------- */
function ciudad26(on) {
  if (!map || !map.getSource('barris')) { if (on) onMap(() => setTimeout(() => ciudad26(true), 300)); return }
  cityOn = on; $('#bciudad')?.setAttribute('aria-pressed', on); $('.mapwrap')?.classList.toggle('city', on);
  ['bar-f', 'bar-l', 'bar-n'].forEach(id => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
  map.setPaintProperty('pt', 'icon-opacity', on ? .55 : 1);
  if (!on) { barSel = null; pintar26(); $('#city26')?.remove(); renderMapList(); return }
  if (route.plan) clearRoute(); setMode('sitios');
  pintar26(); track('ciudad');
  const withV = BAR.features.filter(f => f.properties.L.length), lit = withV.filter(f => barStats(f).lit);
  map.easeTo({ center: [2.165, 41.392], zoom: RM ? 12.4 : 12.2, pitch: 0, bearing: 0, duration: RM ? 0 : 1400 });
  $('#city26')?.remove();
  $('.mapwrap').insertAdjacentHTML('beforeend', `<div id="city26" class="city26"><div class="ctop"><span><b>${T('Tu ciudad')}</b><small>${lit.length} ${T('de')} ${withV.length} ${T('barrios encendidos')} · ${Object.keys(sellos).length} ${T('sellos')}</small></span><button type="button" class="x26" id="cityx" aria-label="${T('Salir')}">✕</button></div>
    <div class="cbar"><i style="width:${withV.length ? Math.round(lit.length / withV.length * 100) : 0}%"></i></div>
    <div class="rail crail" id="crail">${[...withV].sort((a, b) => barStats(b).lit - barStats(a).lit || b.properties.L.length - a.properties.L.length).map(f => { const s = barStats(f); return `<button type="button" class="bcard${s.lit ? ' lit' : ''}" data-bar="${f.id}"><b>${esc(f.properties.n)}</b><small>${esc(f.properties.d)}</small><span class="bprog"><i style="width:${s.n ? s.done / s.n * 100 : 0}%"></i></span><em>${s.done}/${s.n} ${T('sitios FOCO')}</em></button>` }).join('')}</div>
    <p class="csrc">${T('Desliza para recorrer los barrios · toca uno para ver su portada')} · ${T('Límites')}: Ajuntament de Barcelona (CC BY 4.0)</p></div>`);
  $('#maplist').hidden = true;
  $('#cityx').onclick = () => ciudad26(false);
  const cr = $('#crail');
  cr.addEventListener('click', e => { const b = e.target.closest('[data-bar]'); if (b) portada26(BAR.features.find(f => f.id === +b.dataset.bar)) });
  let tm; cr.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { const r = cr.getBoundingClientRect(), mid = r.left + r.width / 2; let best = null, bd = 1e9; for (const c of cr.children) { const cc = c.getBoundingClientRect(), d = Math.abs(cc.left + cc.width / 2 - mid); if (d < bd) { bd = d; best = c } } if (best) volarBarrio(BAR.features.find(f => f.id === +best.dataset.bar), false) }, 180) }, { passive: true });
  if (LANG !== 'es') trNode($('#city26'));
}
function volarBarrio(f, fuerte) {
  if (!f || !map) return; barSel = f.id; pintar26();
  $$('#crail [data-bar]').forEach(b => b.classList.toggle('on', +b.dataset.bar === f.id));
  const [a, b, c, d] = f.properties.bb;
  map.fitBounds([[a, b], [c, d]], { padding: { top: 90, bottom: fuerte ? 320 : 230, left: 40, right: 70 }, maxZoom: 15.6, pitch: fuerte ? 45 : 20, bearing: fuerte ? -12 : 0, duration: RM ? 0 : 1100 });
}
$('#bciudad')?.addEventListener('click', () => ciudad26(!cityOn));

/* ---------- PORTADA DEL BARRIO: todo lo que hay, con datos reales ---------- */
let PAGS = null;
async function portada26(f) {
  if (!f) return; volarBarrio(f, true); track('barrio', f.properties.n);
  const s = barStats(f), P = f.properties, hoyK = dayKey(new Date()), ids = new Set(P.L);
  const porTipo = GROUPS.map(g => [g, s.vs.filter(l => groupOf(l.c).id === g.id).length]).filter(x => x[1]);
  const top = [...s.vs].sort((a, b) => (b.foco - a.foco) || a.n.localeCompare(b.n)).slice(0, 6);
  const ev = EV.filter(e => e.f === hoyK && ids.has(e.l));
  const ch = chollos26().filter(c => c.loc && ids.has(c.loc.id));
  const portada = s.vs.find(l => l.img) || top[0];
  openSheet(`<div class="sp bar26"><div class="ph"><img src="${esc(portada ? imgOf(portada, 1280) : 'img/reportaje-calle-1280.webp')}" alt=""><div class="phx"><span class="tag">${T('Portada del barrio')}</span><h2 id="s-title">${esc(P.n)}</h2><small>${esc(P.d)}</small></div></div><div class="bd">
    <div class="bst"><span><b>${s.n}</b><small>${T('sitios FOCO')}</small></span><span><b>${ev.length}</b><small>${T('planes hoy')}</small></span><span><b>${ch.length}</b><small>${T('chollos')}</small></span><span class="${s.lit ? 'lit' : ''}"><b>${s.done}/${s.n}</b><small>${T('sellados')}</small></span></div>
    ${porTipo.length ? `<div class="chips wrap">${porTipo.map(([g, n]) => `<span class="chip"><i class="dot" style="background:${COL[g.id]}"></i>${esc(T(g.n))} <small>${n}</small></span>`).join('')}</div>` : `<p class="note">${T('Aún no tenemos sitios FOCO en este barrio. ¿Conoces uno? Propónlo.')}</p>`}
    ${ev.length ? `<h3 class="sh">${T('Esta noche aquí')}</h3>${ev.slice(0, 5).map(e => `<button type="button" class="drow" data-l="${esc(e.l)}"><span><b>${esc(e.h)} · ${esc(e.t)}</b><small>${esc(byId(e.l)?.n || '')}${e.ex ? ' · ' + T('ejemplo') : ''}</small></span></button>`).join('')}` : ''}
    ${top.length ? `<h3 class="sh">${T('Los sitios del barrio')}<small>${s.n}</small></h3><div>${top.map(l => row(l)).join('')}</div>` : ''}
    ${ch.length ? `<h3 class="sh">${T('Chollos aquí')}</h3>${ch.map(c => `<button type="button" class="drow" data-l="${esc(c.loc.id)}"><span><b>€ ${esc(T(c.t))}</b><small>${esc(c.loc.n)}${c.precio ? ' · ' + esc(c.precio) : ''}</small></span></button>`).join('')}` : ''}
    <div id="bar26x"><p class="meta">${T('Buscando metro, cultura y la revista…')}</p></div>
    <div class="rbtns">${s.n >= 2 ? `<button type="button" class="btn" id="bar26r"><svg><use href="#i-route"/></svg>${T('Ruta por el barrio')}</button>` : ''}<button type="button" class="btn ghost" id="bar26m">${T('Ver en el mapa')}</button></div>
    <p class="src25">${T('Límites del barrio')}: Ajuntament de Barcelona · Open Data BCN (CC BY 4.0). ${T('Sitios y planes: guía FOCO.')}</p></div></div>`);
  $('#bar26m').onclick = () => { closeSheet(); volarBarrio(f, true) };
  $('#bar26r') && ($('#bar26r').onclick = () => { closeSheet(); ciudad26(false); const p = rutaDe(`barrio-${f.id}`, `${T('Ruta por')} ${P.n}`, s.vs.filter(l => l.lat).sort((a, b) => b.foco - a.foco).slice(0, 4), l => l.c); showRoute(p) });
  // lo que tarda un poco: metro y último tren, cultura dentro del barrio y páginas de la revista
  const [c, o, mu] = await Promise.all([need('cultura-cat'), need('ocio-bcn'), need('metro-ultimo')]);
  if (!PAGS) PAGS = await need('revista-n01') || [];
  if (!$('#bar26x')) return;
  const ext = [...(c?.items || []), ...(o?.items || [])].filter(x => x.lat && inGeom(f.geometry, x.lon, x.lat));
  const ctr = { lon: P.c[0], lat: P.c[1] }, { tipo, now } = svc25();
  const st = mu ? Object.entries(mu.est).map(([n, a]) => ({ n, a, d: km(ctr, a[0]) })).sort((x, y) => x.d - y.d).slice(0, 2) : [];
  const keys = [...new Set([deart(P.n), ...s.vs.map(l => l.b)])].map(norm).filter(k => k.length >= 4 && k !== 'barcelona');
  const pags = PAGS.filter(p => p.h && keys.some(k => norm(p.x).includes(k))).slice(0, 4).map(p => { const t = norm(p.x), k = keys.find(k => t.includes(k)), i = t.indexOf(k); return { p, ex: p.x.slice(Math.max(0, i - 50), i + 90).trim() } });
  $('#bar26x').innerHTML = `
    ${st.length ? `<h3 class="sh">${T('Metro más cerca')}<small>${T('último tren de hoy')}</small></h3>${st.map(x => { const u = Math.max(...x.a.map(y => y.u[tipo]).filter(v => v > 0)); return `<div class="drow"><span><b>Ⓜ ${esc(x.n)}<span class="lbs">${[...new Set(x.a.map(y => y.l))].map(badge).join('')}</span></b><small>${u > 0 ? `${T('Último')}: ${hm(u)}${u - now > 0 && u - now < 180 ? ` · ${T('quedan')} ${fmtLeft(u - now)}` : ''}` : ''}</small></span></div>` }).join('')}` : ''}
    ${ext.length ? `<h3 class="sh">${T('Más cultura y música')}<small>${ext.length} · ${T('datos oficiales')}</small></h3><p class="note">${ext.slice(0, 6).map(x => esc(x.n)).join(' · ')}${ext.length > 6 ? ' …' : ''}</p><button type="button" class="chip" id="bar26c">🎭 ${T('Verlos en el mapa')}</button>` : ''}
    ${pags.length ? `<h3 class="sh">${T('En la revista')}<small>Nº 01</small></h3>${pags.map(({ p, ex }) => `<button type="button" class="drow" data-rp="${p.p - 1}"><span><b>p. ${p.p} · ${esc(p.h)}</b><small>«…${esc(ex)}…»</small></span></button>`).join('')}` : ''}`;
  $('#bar26c') && ($('#bar26c').onclick = () => { closeSheet(); setLay26('cultura', true); volarBarrio(f, true) });
  $$('#bar26x [data-rp]').forEach(b => b.onclick = () => { closeSheet(); openReader(+b.dataset.rp) });
  if (LANG !== 'es') trNode($('#sbody'));
}

/* ---------- RUTAS DE LA REVISTA: las páginas del Nº 01 convertidas en recorridos ---------- */
function rutaDe(id, t, vs, q, extra = {}) {
  // orden por vecino más cercano, empezando por el más al oeste
  const rest = vs.filter(l => l?.lat), out = []; if (!rest.length) return null;
  let cur = rest.sort((a, b) => a.lon - b.lon).shift(); out.push(cur);
  while (rest.length) { rest.sort((a, b) => km(cur, a) - km(cur, b)); cur = rest.shift(); out.push(cur) }
  const mins = out.slice(1).reduce((s, l, i) => s + walk(out[i], l), 0);
  return { id, t, d: extra.d || `${out.length} ${T('paradas')}`, para: T('De la revista'), dur: mins > 90 ? `${Math.round(mins / 60)} h ${T('andando')}` : `${mins} min`, precio: extra.precio || '€€', img: extra.img || 'agenda', revista: true,
    paradas: out.map(l => ({ l: l.id, h: l.b, q: typeof q === 'function' ? q(l) : q })) };
}
const RUTAS26 = [];
function rutasRevista() {
  const P = id => PAGS?.find(p => p.p === id)?.l || [];
  const def = [
    ['rev-top10', 'Top 10 salas (p. 21)', 21, 'backstage', 'Las diez salas del Nº 01, de oeste a este. Mejor en metro entre barrios.'],
    ['rev-12rest', '12 restaurantes (p. 28-29)', [28, 29], 'gastronomia', 'Los doce restaurantes de la revista, ordenados para ir de uno a otro.'],
    ['rev-directo', 'Música en directo (p. 36)', 36, 'entrevista-tecnico', 'La guía de música en directo del Nº 01, parada a parada.']];
  RUTAS26.length = 0;
  for (const [id, t, pg, img, d] of def) {
    const ids = [...new Set([].concat(pg).flatMap(P))], vs = ids.map(byId).filter(Boolean);
    const r = vs.length >= 2 && rutaDe(id, t, vs, l => `${l.c} · ${T('en la revista')}, p. ${[].concat(pg).join('-')}`, { img, d });
    if (r) RUTAS26.push(r);
  }
  // también salen en «Planes» con la etiqueta «De la revista»
  for (const r of RUTAS26) if (!PL.some(p => p.id === r.id)) PL.push(r);
}
function ruta26(id) { const p = RUTAS26.find(r => r.id === id) || PL.find(r => r.id === id); if (!p) return; if (cityOn) ciudad26(false); track('ruta-revista', id); location.hash = 'mapa'; showRoute(p) }

/* ---------- SORPRÉNDEME con motivo ---------- */
surprise = async function () {
  if (!map) return; if (cityOn) ciudad26(false);
  const c = map.getCenter(), from = here || { lat: c.lat, lon: c.lng }, s = evToday();
  const pool = mapPts().filter(l => l.lat && !sellos[l.id] && (!gustos || gustos.includes(groupOf(l.c).id)));
  const arr = (pool.length ? pool : mapPts().filter(l => l.lat)); if (!arr.length) return;
  const w = arr.map(l => { const d = km(from, l); return (.2 + actOf(l, clockH ?? nowH())) * (s.has(l.id) ? 2.2 : 1) * (d < 1.5 ? 2 : d < 3 ? 1.2 : .6) * (l.foco ? 1.4 : 1) });
  let r = Math.random() * w.reduce((a, b) => a + b, 0), l = arr[0]; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) { l = arr[i]; break } }
  const why = [!sellos[l.id] && T('aún no has estado'), s.has(l.id) && T('tiene plan esta noche'), km(from, l) < 3 && `${T('a')} ${walk(from, l)} min ${T('andando')}${here ? '' : ' ' + T('del centro del mapa')}`, l.foco && T('sale en la revista'), actOf(l, nowH()) > .6 && T('a esta hora suele estar animado')].filter(Boolean);
  const e = EV.find(x => x.l === l.id && x.f === dayKey(new Date()));
  map.flyTo({ center: [l.lon, l.lat], zoom: 16.4, pitch: 58, bearing: Math.random() * 120 - 60, offset: [0, -150], duration: RM ? 0 : 2600, curve: 1.6, essential: true });
  track('sorpresa', l.id);
  setTimeout(() => {
    selectVenue(l.id, false, true);
    $('#sur26')?.remove();
    $('.mapwrap').insertAdjacentHTML('beforeend', `<div id="sur26" class="sur26" role="status"><span class="tag">🎲 ${T('Te proponemos')}</span><h4>${esc(l.n)}</h4><p>${esc(l.c)} · ${esc(l.b)}</p>${e ? `<p class="e">${esc(e.h)} · ${esc(e.t)}</p>` : ''}<p class="why">${why.map(esc).join(' · ')}</p><div class="rbtns"><button type="button" class="btn" data-l="${esc(l.id)}">${T('Ver ficha')}</button><button type="button" class="btn ghost" id="sur26o">🎲 ${T('Otro')}</button><button type="button" class="x26" id="sur26x" aria-label="${T('Cerrar')}">✕</button></div></div>`);
    $('#sur26o').onclick = () => surprise(); $('#sur26x').onclick = () => $('#sur26')?.remove();
    if (LANG !== 'es') trNode($('#sur26'));
  }, RM ? 0 : 2300);
};
$('#bdice2')?.addEventListener('click', () => surprise());
$('#bdice').onclick = () => { $('#mlayers').hidden = true; $('#blay').setAttribute('aria-expanded', 'false'); surprise() };

/* ---------- LO QUE HAY ALREDEDOR: 5, 10 y 15 minutos andando ---------- */
async function alrededor26() {
  if (!map) return; if (cityOn) ciudad26(false); $('#sur26')?.remove();
  const me = await whereAmI(), c = map.getCenter(), from = me || { lat: c.lat, lon: c.lng };
  if (sel !== null) { map.setFeatureState({ source: 'v', id: sel }, { sel: false }); sel = null; pulse?.remove() }
  setLayer('pie', true); drawPie(); track('alrededor', me ? 'gps' : 'mapa');
  map.easeTo({ center: [from.lon, from.lat], zoom: 14.9, pitch: 35, duration: RM ? 0 : 1200 });
  const vs = L.filter(l => l.lat).map(l => ({ l, w: walk(from, l) })).filter(x => x.w <= 15).sort((a, b) => a.w - b.w), s = evToday();
  const by = m => vs.filter(x => x.w <= m && x.w > (m === 5 ? 0 : m - 5));
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><span class="tag">${me ? T('Desde donde estás') : T('Desde el centro del mapa')}</span><h2 id="s-title">${T('Lo que hay alrededor')}</h2>
    <p class="meta">${vs.length} ${T('sitios FOCO a menos de 15 minutos andando')}${vs.filter(x => s.has(x.l.id)).length ? ` · ${vs.filter(x => s.has(x.l.id)).length} ${T('con plan esta noche')}` : ''}</p>
    ${[5, 10, 15].map(m => { const a = by(m); return a.length ? `<h3 class="sh"><i class="ring26 r${m}"></i>${T('A')} ${m} min<small>${a.length}</small></h3>${a.slice(0, 6).map(({ l, w }) => `<button type="button" class="drow" data-l="${esc(l.id)}"><span><b>${esc(l.n)}${s.has(l.id) ? ' 🔥' : ''}${sellos[l.id] ? ' ✔' : ''}</b><small>${esc(l.c)} · ${esc(l.b)}</small></span><em>${w}′</em></button>`).join('')}` : '' }).join('') || `<p class="empty">${T('No hay sitios FOCO tan cerca. Prueba «Sorpréndeme» o mueve el mapa.')}</p>`}
    <div id="alr26"><p class="meta">${T('Buscando metro, Bicing y farmacia…')}</p></div></div></div>`);
  const [ln, bi, fa] = await Promise.all([lastNear(from), bicingNear(from, 2), need('farmacias')]);
  if (!$('#alr26')) return; const { now } = svc25(), seen = new Set();
  const lines = ln.filter(x => !seen.has(x.n + x.l) && seen.add(x.n + x.l)).slice(0, 3);
  const f = fa?.p?.map(p => ({ p, d: km(from, p) })).sort((a, b) => a.d - b.d)[0];
  $('#alr26').innerHTML = `${lines.length ? `<h3 class="sh">${T('Para volver')}</h3>${lines.map(x => `<div class="drow"><span><b>${MODO[x.m] || 'Ⓜ'} ${esc(x.n)}<span class="lbs">${badge(x.l)}</span></b><small>${T('hacia')} ${esc(x.dest)} · ${T('último')} ${hm(x.last)}${x.left > 0 && x.left < 300 ? ` · ${T('quedan')} ${fmtLeft(x.left)}` : ''}</small></span><em>${x.w}′</em></div>`).join('')}` : ''}
    ${bi.length ? `<h3 class="sh">Bicing<small>${bi[0].live ? T('en vivo') : T('sin datos en vivo')}</small></h3>${bi.map(b => `<div class="drow"><span><b>🚲 ${esc(b.n)}</b><small>${b.live ? `${b.bikes} ${T('bicis')} · ${b.docks} ${T('anclajes')}` : ''}</small></span><em>${b.w}′</em></div>`).join('')}` : ''}
    ${f ? `<h3 class="sh">${T('Farmacia de noche más cerca')}</h3><div class="drow"><span><b>✚ ${esc(f.p.n)}</b><small>${esc(f.p.a || '')}${f.p.t ? ` · <a href="tel:${esc(f.p.t)}">${esc(f.p.t)}</a>` : ''}</small></span><em>${walk(from, f.p)}′</em></div>` : ''}
    ${srcNote('GTFS ATM · Bicing GBFS · Open Data BCN. Tiempos andando orientativos (≈ 80 m/min).')}`;
  if (LANG !== 'es') trNode($('#sbody'));
}
$('#balr')?.addEventListener('click', () => alrededor26());

/* ---------- DESLIZAR PARA EXPLORAR: tarjetas grandes con lo de esta noche ---------- */
{
  const _rml = renderMapList;
  renderMapList = () => {
    _rml(); if (cityOn) { $('#maplist').hidden = true; return }
    const hoyK = dayKey(new Date()), ch = new Set(chollos26().filter(c => c.loc && c.hoy).map(c => c.loc.id));
    $$('#maplist [data-near]').forEach(b => {
      const id = b.dataset.near, e = EV.find(x => x.l === id && x.f === hoyK), d = b.querySelector('div');
      if (!d || d.querySelector('.mx26')) return;
      d.insertAdjacentHTML('beforeend', `<p class="mx26">${e ? `<span class="h">🔥 ${esc(e.h)} · ${esc(e.t)}</span>` : ''}${ch.has(id) ? `<span class="c">€ ${T('chollo')}</span>` : ''}${sellos[id] ? `<span class="s">✔ ${T('sellado')}</span>` : ''}</p>`);
    });
    if ($('#mrail') && !$('#mlist26')) $('#maplist').insertAdjacentHTML('afterbegin', `<button type="button" class="mlist26" id="mlist26">☰ ${T('Ver en lista')} · ${esc($('#nmapa').textContent)}</button>`);
    pintar26();
  };
}
$('#maplist').addEventListener('click', e => { if (e.target.closest('#mlist26')) { e.stopPropagation(); listaMapa26() } }, true);
function listaMapa26() {
  const bb = map?.getBounds(), pts = mapPts().filter(l => l.lat && (!bb || bb.contains([l.lon, l.lat]))), s = evToday();
  pts.sort((a, b) => (s.has(b.id) - s.has(a.id)) || (b.foco - a.foco) || a.n.localeCompare(b.n));
  openSheet(`<div class="sp"><div class="bd" style="padding-top:36px"><h2 id="s-title">${T('En esta zona del mapa')}</h2><p class="meta">${pts.length} ${T('sitios')}</p>${pts.slice(0, 80).map(l => row(l)).join('')}</div></div>`);
}
// al deslizar las tarjetas, el mapa se inclina un poco para dar sensación de recorrido
{ const _sv = selectVenue; selectVenue = (id, open, sc) => { _sv(id, open, sc); if (!open && map && !RM && map.getPitch() < 30 && !route.plan) map.easeTo({ pitch: 40, duration: 700 }) } }
// si cambian los sellos, la ciudad se vuelve a pintar
{ const _ol2 = openLocal; openLocal = l => { _ol2(l); $('#bsello')?.addEventListener('click', () => setTimeout(() => { pintar26(); if (cityOn) ciudad26(true) }, 1500)) } }
// el plan de la revista no tiene página propia de «Plan»: al final de la ruta abre la ficha de la última parada
{ const _op = openPlan; openPlan = p => { _op(p); if (p?.revista) $('#sbody [data-share]')?.remove() } }

async function init26mapa() {
  if (!PAGS) PAGS = await need('revista-n01') || [];
  rutasRevista(); panel26(); loadBarris();
  try { renderPlanes() } catch {}
  const go = () => { if (map && map.getSource('amb')) mapa26().catch(console.error); else setTimeout(go, 500) };
  if (location.hash === '#mapa') go(); else addEventListener('hashchange', function h() { if (location.hash === '#mapa') { removeEventListener('hashchange', h); go() } });
  document.addEventListener('foco:cfg', pintar26);
  const q = new URLSearchParams(location.search).get('ver'); if (q === 'ciudad') onMap(() => setTimeout(() => ciudad26(true), 400));
}

/* =====================================================================
   FOCO v26 · 3 · arranque
   ===================================================================== */
function init26() {
  try { init26menu() } catch (e) { console.error(e) }
  init26mapa().catch(console.error);
  document.documentElement.dataset.v = V26;
  try { Object.defineProperty(window, 'focoMap', { get: () => map }) } catch {} // para las pruebas automáticas
}

/* v26.1 · la cinta de abajo en «Hoy» se edita desde Redacción › Cinta de abajo.
   CFG.cinta: mensajes de la redacción { id, t, accion, desde, hasta, dias }.
   CFG.cinta_eventos: false para quitar los próximos eventos de la agenda de la cinta. */
const cintaActivos = () => {
  const hoy = dayKey(new Date()), wd = new Date().getDay();
  return (CFG.cinta || []).filter(m => m && m.t && (!m.desde || m.desde <= hoy) && (!m.hasta || m.hasta >= hoy) && (!m.dias || !m.dias.length || m.dias.includes(wd)));
};
function cinta26() {
  const tk = $('#ticker'); if (!tk) return;
  const msgs = cintaActivos(), conEventos = CFG.cinta_eventos !== false;
  if (!msgs.length && conEventos) return; // sin mensajes: la cinta de siempre, con la agenda
  const up = conEventos ? EV.filter(e => e.f >= dayKey(today)).slice(0, 8) : [];
  const parts = [
    ...msgs.map((m, i) => m.accion ? `<a class="tkm" href="#" data-cinta="${i}">${esc(m.t)}</a>` : `<span class="tkm">${esc(m.t)}</span>`),
    ...up.map(e => { const l = byId(e.l); return `<span>${esc(e.f === dayKey(today) ? T('Hoy') : DIAS[fromKey(e.f).getDay()])} ${esc(e.h)} · ${esc(e.t)}${l ? ' · ' + esc(l.n) : ''}</span>` })
  ];
  if (!parts.length) { tk.innerHTML = ''; return }
  const s = parts.join('<i>✦</i>');
  tk.innerHTML = `<div class="tk">${s}<i>✦</i>${s}<i>✦</i></div>`;
  tk.classList.toggle('links', msgs.some(m => m.accion));
}
function cintaAccion(m) {
  const a = m.accion || '';
  if (/^https?:\/\//.test(a)) open(a, '_blank', 'noopener');
  else newsAction({ accion: a });
}
{
  const _rnc = renderNoche;
  renderNoche = () => { _rnc(); try { cinta26() } catch (e) {} };
  document.addEventListener('foco:cfg', () => { try { cinta26() } catch (e) {} });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cinta]'); if (!a) return;
    e.preventDefault(); const m = cintaActivos()[+a.dataset.cinta]; if (m) cintaAccion(m);
  });
}

/* v26.1 · compartir en redes y «Síguenos».
   - Cada ficha con «Compartir» (artículos, noticias, locales, planes, eventos) lleva una fila:
     WhatsApp · Telegram · X · Facebook · Instagram/TikTok (historia) · Copiar enlace.
   - «Síguenos» sale solo con las redes que la redacción da de alta en Redacción › Redes de FOCO
     (CFG.redes). Sin redes dadas de alta no se enseña nada: no se inventan perfiles. */
const RED26 = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', x: 'X', youtube: 'YouTube', threads: 'Threads', telegram: 'Telegram', whatsapp: 'Canal de WhatsApp', spotify: 'Spotify' };
function shareInfo(k, id) {
  const o = k === 'l' ? byId(id) : k === 'p' ? PL.find(p => p.id === id) : k === 'a' ? AR.find(x => x.id === id) : k === 'n' ? NW.find(x => x.id === id) : EV.find(x => x.id === id);
  if (!o) return null;
  const hash = k === 'l' ? '#local-' + id : k === 'p' ? '#plan-' + id : k === 'a' ? '#art-' + id : (k === 'e' && o.l) ? '#local-' + o.l : '';
  return { t: o.n || o.t, d: k === 'l' ? `${o.c} en ${o.b}, en la app FOCO` : (o.d || 'En la app FOCO'), u: location.href.split('#')[0] + hash };
}
const shareRow26 = (k, id) => `<div class="sh26" role="group" aria-label="${esc(T('Compartir en'))}"><small>${esc(T('Compartir en'))}</small>
  <button type="button" data-sh26="wa" data-k="${k}" data-id="${esc(id)}">WhatsApp</button>
  <button type="button" data-sh26="ig" data-k="${k}" data-id="${esc(id)}">Instagram · TikTok</button>
  <button type="button" data-sh26="tg" data-k="${k}" data-id="${esc(id)}">Telegram</button>
  <button type="button" data-sh26="x" data-k="${k}" data-id="${esc(id)}">X</button>
  <button type="button" data-sh26="fb" data-k="${k}" data-id="${esc(id)}">Facebook</button>
  <button type="button" data-sh26="copy" data-k="${k}" data-id="${esc(id)}">${esc(T('Copiar enlace'))}</button></div>`;
const redes26 = () => (CFG.redes || []).filter(r => r && r.u && /^https:\/\//.test(r.u));
function siguenos26(cls = '') {
  const R = redes26(); if (!R.length) return '';
  return `<div class="sig26 ${cls}"><b>${esc(T('Síguenos'))}</b><p>${esc(T('La noche de Barcelona, también en redes.'))}</p><div>${R.map(r => `<a href="${esc(r.u)}" target="_blank" rel="noopener" data-red="${esc(r.red || '')}">${esc(RED26[r.red] || r.red || 'Web')}${r.t ? ` <span>${esc(r.t)}</span>` : ''}</a>`).join('')}</div></div>`;
}
async function copiar26(txt, ok) {
  try { await navigator.clipboard.writeText(txt); toast(ok); return true } catch {}
  const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
  let r = false; try { r = document.execCommand('copy') } catch {} ta.remove(); if (r) toast(ok); return r;
}
function compartir26(red, k, id) {
  const s = shareInfo(k, id); if (!s) return;
  const u = encodeURIComponent(s.u), tx = encodeURIComponent(`${s.t} · FOCO Barcelona`);
  try { track('compartir', `${k}:${id}:${red}`) } catch {}
  if (red === 'wa') open(`https://wa.me/?text=${encodeURIComponent(`${s.t} · FOCO Barcelona ${s.u}`)}`, '_blank', 'noopener');
  else if (red === 'tg') open(`https://t.me/share/url?url=${u}&text=${tx}`, '_blank', 'noopener');
  else if (red === 'x') open(`https://x.com/intent/post?text=${tx}&url=${u}`, '_blank', 'noopener');
  else if (red === 'fb') open(`https://www.facebook.com/sharer/sharer.php?u=${u}`, '_blank', 'noopener');
  else if (red === 'copy') copiar26(s.u, T('Enlace copiado'));
  else if (red === 'ig') {
    // Instagram y TikTok no tienen botón web para compartir: se abre el menú del móvil o se copia el enlace para la historia
    if (navigator.share && !EMBED) navigator.share({ title: s.t, text: s.d, url: s.u }).catch(() => {});
    else copiar26(s.u, T('Enlace copiado: pégalo en tu historia de Instagram o TikTok'));
  }
}
function redesSheet26() {
  const b = $('#sbody'); if (!b || b.querySelector('.sh26, .fi29') || (navigator.share && !EMBED)) return; // el móvil ya abre su propio menú de compartir
  const sh = b.querySelector('[data-share]');
  if (sh) { const [k, id] = sh.dataset.share.split(':'); (sh.closest('.acts') || sh).insertAdjacentHTML('afterend', shareRow26(k, id)) }
  if (b.querySelector('.abody')) { const s = siguenos26('in-sheet'); if (s) (b.querySelector('.src') || b.lastElementChild).insertAdjacentHTML('beforebegin', s) }
}
function siguenosVistas26() {
  const s = siguenos26();
  let t = $('#sig26-tu'); if (!t && $('#tu26')) { t = document.createElement('div'); t.id = 'sig26-tu'; $('#tu26').after(t) } if (t) t.innerHTML = s;
  let r = $('#sig26-rev'); if (!r && $('#v-revista')) { r = document.createElement('div'); r.id = 'sig26-rev'; $('#v-revista').append(r) } if (r) r.innerHTML = s;
}
{
  const _os = openSheet; openSheet = html => { _os(html); try { redesSheet26() } catch (e) {} };
  document.addEventListener('click', e => { const b = e.target.closest('[data-sh26]'); if (b) compartir26(b.dataset.sh26, b.dataset.k, b.dataset.id) });
  document.addEventListener('foco:cfg', () => { try { siguenosVistas26() } catch (e) {} });
  const _rt = renderTu; renderTu = () => { _rt(); try { siguenosVistas26() } catch (e) {} };
}
{ const _i26 = init26; init26 = () => { _i26(); try { siguenosVistas26() } catch (e) {} } }

/* v26.1.1 · quien llega por un enlace compartido (#art-…, #local-…, #plan-…, #chollos…) ve primero lo que le han enviado.
   El cuestionario de primera visita no se abre encima: se guarda para la siguiente vez que abra la app sin enlace. */
const HASH26 = decodeURIComponent(location.hash.slice(1));
const ENLACE26 = !!HASH26 && HASH26 !== 'noche' || new URLSearchParams(location.search).has('qr');
{
  const _pv = primeraVisita;
  primeraVisita = () => {
    if (ENLACE26) return;               // vino por un enlace: no tapar lo que viene a ver
    if (!$('#sheet').hidden) return;    // ya hay una ficha abierta
    _pv();
  };
}

/* v26.1.2 · el botón de una noticia con un enlace https:// lo abre en otra pestaña (antes no hacía nada).
   Lo demás (leer, form, #sección, wa:texto) sigue igual. */
{
  const _na = newsAction;
  newsAction = n => {
    const a = (n && n.accion || '').trim();
    if (/^https:\/\//i.test(a)) { open(a, '_blank', 'noopener'); return }
    _na(n);
  };
}


/* v26.2 · agenda de la ciudad (Open Data BCN), música en directo y miradores.
   La agenda llega de /foco/v26/agenda-bcn (WordPress la actualiza cada noche). Si no hay, sale la de data/agenda-bcn.json.
   Solo entra lo que aún no ha pasado. Los eventos de la ciudad llevan bcn: true y no van al feed ICS de FOCO. */
const A26 = window.FOCO_API ? window.FOCO_API.replace(/v1\/?$/, 'v26/') : null;
const NO_MUS26 = new Set(['Humor', 'Danza', 'Espectáculo']);
const precio26 = p => p === 'Gratis' ? T('Gratis') : p.replace(/^Desde/, T('Desde'));
function agendaBcn26() {
  const api = A26 ? fetch(A26 + 'agenda-bcn').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null);
  const espera = new Promise(r => setTimeout(() => r(null), 4000));
  return Promise.race([api, espera]).then(a => a?.items?.length ? a : DATA('agenda-bcn')).then(a => {
    const hoy = dayKey(today);
    return (a?.items || []).filter(i => i && i.f >= hoy && i.t && /^\d{1,2}:\d{2}$/.test(i.h || '')).map(i => ({
      id: String(i.id), f: i.f, h: i.h, t: i.t, d: [i.lugar || i.a, i.b].filter(Boolean).join(' · '), p: i.p || '', s: i.cat || '',
      u: /^https?:\/\//.test(i.u || '') ? i.u : '', lugar: i.lugar || '', a: i.a || '', b: i.b || '', lat: i.lat, lon: i.lon, bcn: true, mus: !NO_MUS26.has(i.cat) }));
  }).catch(() => []);
}
{
  const _ld = load;
  load = async () => {
    const [, bcn] = await Promise.all([_ld(), agendaBcn26()]);
    if (bcn.length) EV = [...EV, ...bcn].sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h));
  };
}
{
  const _rn = renderNoche;
  renderNoche = () => {
    _rn();
    $$('#agenda .slot').forEach(s => { const e = EV.find(x => x.id === s.dataset.e); if (!e?.bcn) return; const t = [...s.querySelectorAll('.tag')].find(x => x.textContent === 'FOCO'); if (t) { t.textContent = T('Agenda BCN'); t.className = 'tag dim bcn26' } s.querySelectorAll('.tag.dim:not(.bcn26)').forEach(x => { if (x.textContent === e.p) x.textContent = precio26(e.p); else if (x.textContent === e.s) x.textContent = T(e.s) }) });
  };
}
{
  const _oe = openEvent;
  openEvent = ev => {
    if (!ev?.bcn) return _oe(ev);
    const dest = ev.lat ? `${ev.lat},${ev.lon}` : encodeURIComponent([ev.lugar, ev.a, 'Barcelona'].filter(Boolean).join(', '));
    openSheet(`<div class="sp"><div class="ph"><img src="img/agenda-1280.webp" alt=""></div><div class="bd"><span class="tag dim">${esc(T('Agenda de la ciudad'))}</span>${ev.s ? ` <span class="tag dim">${esc(T(ev.s))}</span>` : ''}
      <h2 id="s-title">${esc(ev.t)}</h2><p class="meta">${esc(fmtLong(fromKey(ev.f)))} · ${esc(ev.h)} h${ev.p ? ' · ' + esc(precio26(ev.p)) : ''}</p>
      <p>${ev.lugar ? `<b>${esc(ev.lugar)}</b><br>` : ''}${esc([ev.a, ev.b].filter(Boolean).join(' · '))}</p>
      ${ev.u ? `<a class="btn" target="_blank" rel="noopener" href="${esc(ev.u)}">${T('Entradas e información')}</a>` : ''}
      <div class="acts">${act(`https://www.google.com/maps/dir/?api=1&destination=${dest}`, 'go', T('Cómo llegar'))}<button type="button" class="act" data-ics="${esc(ev.id)}"><svg><use href="#i-cal"/></svg>${T('Al calendario')}</button><button type="button" class="act" data-share="e:${esc(ev.id)}"><svg><use href="#i-share"/></svg>${T('Compartir')}</button></div>
      <p class="src">${T('Fuente: Ajuntament de Barcelona · Open Data BCN (CC BY 4.0). Confirma la hora y el precio en la web del organizador.')}</p></div></div>`);
  };
}
/* capas «Música en directo» (salas con licencia de música en viu) y «Miradores» */
lay26.directo = !!lay26.directo; lay26.miradores = !!lay26.miradores;
L26.push(['directo', '🎸 Música en directo'], ['miradores', '🌃 Miradores']);
{
  const _m26 = mapa26;
  mapa26 = async () => {
    const nuevo = map && !map.getSource('barris');
    await _m26();
    if (!nuevo || !map || map.getSource('directo')) return;
    const capa = (id, col, mz) => { map.addSource(id, { type: 'geojson', data: fc([]) }); map.addLayer({ id, type: 'circle', source: id, minzoom: mz, layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], mz, 4, 17, 9], 'circle-color': col, 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' } }, map.getLayer('hoy26') ? 'hoy26' : undefined); map.on('click', id, e => infoPunto(id, e.features[0].properties)); map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', id, () => map.getCanvas().style.cursor = '') };
    capa('directo', '#FF5FA2', 11.5); capa('miradores', '#7FD3FF', 11);
    ['directo', 'miradores'].forEach(k => lay26[k] && setLay26(k, true, true));
  };
}
{
  const _sl = setLay26;
  setLay26 = async (k, on, quiet) => {
    if (k !== 'directo' && k !== 'miradores') return _sl(k, on, quiet);
    lay26[k] = on; store.set('foco.capas26', lay26);
    $$(`#mlay26 [data-l26="${k}"]`).forEach(b => b.setAttribute('aria-pressed', on));
    if (!map?.getLayer(k)) return;
    map.setLayoutProperty(k, 'visibility', on ? 'visible' : 'none');
    if (!on) return;
    const d = await need(k === 'directo' ? 'salas-directo' : 'miradores'); if (!d) return;
    const hoy = dayKey(today), conPlan = [...new Set(EV.filter(e => e.bcn && e.f === hoy).map(e => (e.lugar || '').toLowerCase()).filter(Boolean))];
    map.getSource(k).setData(fc(d.items.map(s => { const n = s.n.toLowerCase(); return pt(s.lon, s.lat, { n: s.n, b: s.b || '', a: s.a || '', hoy: conPlan.some(x => x.includes(n) || n.includes(x)) ? 1 : 0 }) })));
    if (!quiet) toast(k === 'directo' ? T('Salas con licencia de música en directo') : T('Miradores de la ciudad. Algunos parques cierran de noche.'));
  };
}
{
  const _ip = infoPunto;
  infoPunto = (k, p) => {
    if (k === 'directo') return toast(`🎸 ${p.n}${p.b ? ' · ' + p.b : ''}${+p.hoy ? ' · ' + T('hoy hay concierto en la agenda') : ''}`);
    if (k === 'miradores') return toast(`🌃 ${p.n}${p.a ? ' · ' + p.a : ''}${p.b ? ' · ' + p.b : ''}`);
    return _ip(k, p);
  };
}


/* v26.3 · mapa limpio y «Gratis esta noche».
   Mapa: arriba solo el buscador y «Capas»; tres modos (Esta noche · Explorar · Volver) que encienden sus capas;
   abajo un panel que se arrastra en tres alturas (resumen, tarjetas, lista); los grupos de puntos toman el color del tipo que más hay.
   Chollos: arriba salen los planes gratis de esta noche (agenda FOCO + Agenda BCN). No son promociones y no llevan esa etiqueta. */
const MODOS263 = [['noche', 'Esta noche'], ['explorar', 'Explorar'], ['volver', 'Volver']];
const PRESET263 = {
  noche: { metro: false, l26: { hoy: true, chollos: true, directo: true, miradores: false, cultura: false, bicing: false, nitbus: false, farmacias: false } },
  explorar: { metro: false, l26: { hoy: true, chollos: true, directo: false, miradores: true, cultura: true, bicing: false, nitbus: false, farmacias: false } },
  volver: { metro: true, l26: { hoy: false, chollos: false, directo: false, miradores: false, cultura: false, bicing: true, nitbus: true, farmacias: true } }
};
let modo263 = store.get('foco.modo263', 'noche'), hoja263 = 'mid';
if (!PRESET263[modo263]) modo263 = 'noche';
// los grupos de puntos cuentan cuántos sitios hay de cada tipo (para pintarlos del color del tipo dominante)
{
  const _as = maplibregl.Map.prototype.addSource;
  maplibregl.Map.prototype.addSource = function (id, src) {
    if (id === 'v' && src && src.cluster && !src.clusterProperties) src = { ...src, clusterProperties: Object.fromEntries(GROUPS.map(g => [g.id, ['+', ['case', ['==', ['get', 'grp'], g.id], 1, 0]]])) };
    return _as.call(this, id, src);
  };
}
function colorGrupos263() {
  if (!map?.getLayer('cl')) return;
  const ex = ['case']; for (const g of GROUPS) ex.push(['all', ...GROUPS.filter(o => o !== g).map(o => ['>=', ['get', g.id], ['get', o.id]])], COL[g.id]); ex.push('#E65837');
  map.setPaintProperty('cl', 'circle-color', ex); map.setPaintProperty('cl', 'circle-stroke-color', '#ffffff'); map.setPaintProperty('cl', 'circle-stroke-width', 3);
  map.setPaintProperty('cl-n', 'text-color', '#1B1A1F');
}
function aplicarModo263(m, quiet) {
  modo263 = m; store.set('foco.modo263', m);
  $$('#modos263 [data-m263]').forEach(b => b.setAttribute('aria-selected', b.dataset.m263 === m));
  $('.mapwrap')?.setAttribute('data-modo', m);
  const p = PRESET263[m];
  if (!!lay.metro !== p.metro) setLayer('metro', p.metro);
  for (const [k, on] of Object.entries(p.l26)) if (!!lay26[k] !== on) setLay26(k, on, true);
  if (mmode === 'noche') setMode('sitios');
  if (cityOn) ciudad26(false);
  if (!quiet) { track('modo-mapa', m); toast(T({ noche: 'Esta noche: planes, conciertos y chollos', explorar: 'Explorar: sitios, miradores y cultura', volver: 'Volver: metro, Nitbus, Bicing y farmacias' }[m])) }
  if (m === 'volver' && hoja263 === 'full') hoja263Set('mid');
  peek263(); ordenar263();
}
function hoja263Set(s) {
  hoja263 = s; const h = $('#mbottom'); if (!h) return;
  h.dataset.s = s; $('#mgrab263')?.setAttribute('aria-expanded', s !== 'peek');
  if (s === 'full') lista263();
  peek263();
}
function enVista263() {
  const bb = map?.loaded() ? map.getBounds() : null;
  return mapPts().filter(l => l.lat && (!bb || bb.contains([l.lon, l.lat])));
}
function peek263() {
  const el = $('#mpeek263'); if (!el) return;
  if (modo263 === 'volver') {
    const m = metroAt(nowHH()), toda = m.txt === 'metro toda la noche';
    el.innerHTML = `<span><b>${esc(T(!m.open ? 'Metro cerrado' : toda ? 'Metro toda la noche' : 'Metro abierto'))}</b><small>${esc(toda ? T('Noche del sábado al domingo') : T(m.txt))}</small></span><button type="button" class="btn" id="bvolver263">${T('¿Cómo vuelvo?')}</button>`;
  } else {
    const vs = enVista263(), s = evToday(), n = vs.filter(l => s.has(l.id)).length;
    if ($('#nmapa')) $('#nmapa').textContent = `${vs.length} ${T(vs.length === 1 ? 'sitio aquí' : 'sitios aquí')}`;
    el.innerHTML = `<span><b>${vs.length} ${T(vs.length === 1 ? 'sitio aquí' : 'sitios aquí')}</b><small>${n ? `🔥 ${n} ${T('con plan esta noche')}` : T(mmode === 'noche' ? 'Mueve la hora para ver el ambiente' : { peek: 'Desliza hacia arriba para verlos', mid: 'Desliza hacia arriba para ver la lista', full: 'Desliza hacia abajo para ver el mapa' }[hoja263])}</small></span>`;
  }
  if (LANG !== 'es') trNode(el);
}
function ordenar263() {
  // en «Esta noche» van primero las tarjetas de sitios con plan hoy
  const r = $('#mrail'); if (!r || modo263 !== 'noche') return;
  [...r.children].filter(c => c.querySelector('.mx26 .h')).reverse().forEach(c => r.prepend(c));
}
// tarjetas con foto arriba y datos claros (estilo guía de experiencias), con los colores de FOCO
function deco263() {
  $$('#maplist [data-near]').forEach(b => {
    if (b.querySelector('.cat263')) return; const l = byId(b.dataset.near); if (!l) return;
    b.classList.add('g263');
    b.insertAdjacentHTML('afterbegin', `<span class="cat263"><i style="background:${COL[groupOf(l.c).id]}"></i>${esc(T(groupOf(l.c).n))}</span>${favs.has(l.id) ? '<span class="fav263" aria-label="' + T('Guardado') + '">♥</span>' : ''}${l.foco ? `<span class="rev263">${T('En la revista')}</span>` : ''}`);
  });
}
function fila263(l, s) {
  const me = here, w = me ? `≈ ${walk(me, l)} min · ` : '';
  return `<button class="row g263f" type="button" data-l="${esc(l.id)}"><img src="${esc(imgOf(l))}" alt="" loading="lazy"><div><small class="k263"><i style="background:${COL[groupOf(l.c).id]}"></i>${esc(T(groupOf(l.c).n))}${l.foco ? ' · ' + T('En la revista') : ''}</small><h4>${esc(l.n)}</h4><p>${w}${esc(l.c)} · ${esc(l.b)}</p>${s.has(l.id) || favs.has(l.id) ? `<p class="mx26">${s.has(l.id) ? `<span class="h">🔥 ${T('Plan esta noche')}</span>` : ''}${favs.has(l.id) ? `<span class="s">♥ ${T('Guardado')}</span>` : ''}</p>` : ''}</div></button>`;
}
function lista263() {
  const el = $('#mfull263'); if (!el) return;
  const s = evToday(), pts = enVista263().sort((a, b) => (s.has(b.id) - s.has(a.id)) || (b.foco - a.foco) || a.n.localeCompare(b.n));
  el.innerHTML = pts.length ? pts.slice(0, 80).map(l => fila263(l, s)).join('') : `<p class="mempty">${T('Nada por aquí. Aleja el mapa o cambia de tipo de sitio.')}</p>`;
}
function montarMapa263() {
  const top = $('.mtop'), lab = top?.querySelector('.msearch'), wrap = $('.mapwrap'), hoja = $('#mbottom');
  if (!top || !lab || !hoja || $('#modos263')) return;
  // fila de arriba: buscador + «Capas»
  $('#mq').placeholder = T('Busca sitio o barrio');
  const fila = document.createElement('div'); fila.className = 'mrow263'; lab.before(fila); fila.append(lab, $('#blay'));
  top.insertAdjacentHTML('beforeend', `<div class="modos263" id="modos263" role="tablist" aria-label="${T('Modo del mapa')}">${MODOS263.map(([k, n]) => `<button type="button" role="tab" data-m263="${k}" aria-selected="${k === modo263}">${T(n)}</button>`).join('')}</div>`);
  // botones flotantes: dónde estoy y cómo vuelvo
  hoja.insertAdjacentHTML('afterbegin', `<div class="mfab263" id="mfab263"><button type="button" id="bvolverf263" aria-label="${T('¿Cómo vuelvo?')}"><svg><use href="#i-metro"/></svg></button></div>`);
  $('#mfab263').prepend($('#bloc'));
  // lo que había en la fila de botones pasa al panel de capas
  $('#mlayers .mact')?.insertAdjacentHTML('afterbegin', `<button type="button" class="chip" data-x263="ciudad"><svg><use href="#i-city"/></svg>${T('Tu ciudad')}</button><button type="button" class="chip" data-x263="alrededor"><svg><use href="#i-around"/></svg>${T('Lo que hay alrededor')}</button><button type="button" class="chip" data-x263="vivo">🌙 ${T('La noche en vivo')}</button>`);
  // el panel de abajo: asa, resumen, tarjetas y lista
  hoja.classList.add('msheet263'); hoja.dataset.s = hoja263;
  $('#mfab263').insertAdjacentHTML('afterend', `<button type="button" class="mgrab263" id="mgrab263" aria-label="${T('Mostrar u ocultar la lista')}" aria-expanded="true"><i></i></button><div class="mpeek263" id="mpeek263"></div>`);
  hoja.insertAdjacentHTML('beforeend', `<div class="mfull263" id="mfull263"></div>`);
  wrap.dataset.modo = modo263;
  // arrastrar el panel
  let y0 = null, t0 = 0;
  const down = e => { y0 = e.clientY; t0 = Date.now(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} };
  const up = e => {
    if (y0 === null) return; const dy = e.clientY - y0; y0 = null;
    const order = ['peek', 'mid', 'full'], i = order.indexOf(hoja263);
    if (Math.abs(dy) < 8 && Date.now() - t0 < 400) { if (e.target.closest('#mgrab263')) hoja263Set(hoja263 === 'peek' ? 'mid' : hoja263 === 'mid' ? (modo263 === 'volver' ? 'peek' : 'full') : 'mid'); return }
    if (dy < -30) hoja263Set(order[Math.min(i + 1, modo263 === 'volver' ? 1 : 2)]); else if (dy > 30) hoja263Set(order[Math.max(i - 1, 0)]);
  };
  for (const el of [$('#mgrab263'), $('#mpeek263')]) { el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => y0 = null) }
  $('#mgrab263').addEventListener('keydown', e => { if (e.key === 'ArrowUp') hoja263Set(hoja263 === 'peek' ? 'mid' : 'full'); if (e.key === 'ArrowDown') hoja263Set(hoja263 === 'full' ? 'mid' : 'peek') });
  $('#mgrab263').addEventListener('click', e => { if (e.detail === 0) hoja263Set(hoja263 === 'peek' ? 'mid' : 'peek') });
  $('#modos263').addEventListener('click', e => { const b = e.target.closest('[data-m263]'); if (b && b.dataset.m263 !== modo263) aplicarModo263(b.dataset.m263) });
  hoja.addEventListener('click', e => { if (e.target.closest('#bvolver263')) openVolver() });
  $('#bvolverf263').onclick = () => openVolver();
  $('#mlayers').addEventListener('click', e => {
    const x = e.target.closest('[data-x263]'); if (!x) return;
    $('#mlayers').hidden = true; $('#blay').setAttribute('aria-expanded', 'false');
    const k = x.dataset.x263;
    if (k === 'ciudad') ciudad26(!cityOn); else if (k === 'alrededor') alrededor26(); else if (k === 'vivo') { setMode(mmode === 'noche' ? 'sitios' : 'noche'); hoja263Set('mid') }
  });
  if (LANG !== 'es') trNode(wrap);
}
montarMapa263();
{
  const _rml = renderMapList;
  renderMapList = () => { _rml(); $('#mlist26')?.remove(); deco263(); ordenar263(); peek263(); if (hoja263 === 'full') lista263() };
}
{
  const _sv = selectVenue;
  let pin263 = null;
  selectVenue = (id, open, sc) => {
    if (!open && hoja263 === 'peek') hoja263Set('mid'); _sv(id, open, sc);
    const l = byId(id); if (!map || !l?.lat) return;
    if (!pin263) { const el = document.createElement('div'); el.className = 'pin263'; pin263 = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -20] }) }
    const el = pin263.getElement(); el.style.setProperty('--pc', COL[groupOf(l.c).id]);
    el.innerHTML = `<i></i>${esc(l.n)}`; pin263.setLngLat([l.lon, l.lat]).addTo(map);
  };
  const _cr = clearRoute; clearRoute = () => { pin263?.remove(); _cr() };
}
{
  const _m26 = mapa26;
  mapa26 = async () => { await _m26(); colorGrupos263(); aplicarModo263(modo263, true); $('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show') };
}
{
  // la noche en vivo tiene su propio botón para salir
  const _sm = setMode;
  setMode = m => { _sm(m); $('.mapwrap')?.classList.toggle('vivo263', m === 'noche'); peek263(); $$('#mlayers [data-x263="vivo"]').forEach(b => b.setAttribute('aria-pressed', m === 'noche')) };
  $('#mclock')?.insertAdjacentHTML('beforeend', `<button type="button" class="x26" id="mclkx263" aria-label="${T('Salir de la noche en vivo')}">✕</button>`);
  $('#mclkx263')?.addEventListener('click', () => setMode('sitios'));
}

/* ---------- Chollos: «Gratis esta noche» ---------- */
function gratis263() {
  const hoy = dayKey(new Date()), ahora = new Date(), hh = ahora.getHours() * 60 + ahora.getMinutes();
  const futuro = e => { const [h, m] = (e.h || '0:0').split(':').map(Number), t = h * 60 + m; return e.f !== hoy || t >= hh - 90 || t < 6 * 60 };
  const libres = EV.filter(e => isFree(e) && !e.ex && futuro(e));
  let lista = libres.filter(e => e.f === hoy), cuando = 'hoy';
  if (!lista.length) { const fin = dayKey(addD(today, 3)); lista = libres.filter(e => e.f > hoy && e.f <= fin); cuando = 'pronto' }
  return { lista: lista.sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h)).slice(0, 8), cuando, total: lista.length };
}
{
  const _rc = renderChollos;
  renderChollos = async () => {
    await _rc();
    $('#ch-gratis263')?.remove();
    const { lista, cuando, total } = gratis263(); if (!lista.length) return;
    const fila = e => { const l = byId(e.l), donde = l ? `${l.n} · ${l.b}` : e.d || ''; return `<div class="slot gr263" role="button" tabindex="0" data-e="${esc(e.id)}"><time>${esc(e.h)}</time><div><h3>${esc(e.t)}</h3><p>${cuando === 'pronto' ? esc(fmtLong(fromKey(e.f))) + ' · ' : ''}${esc(donde)}</p><div class="tags"><span class="tag gratis263">${T('Gratis')}</span>${e.s ? `<span class="tag dim">${esc(T(e.s))}</span>` : ''}<span class="tag dim">${e.bcn ? T('Agenda BCN') : 'FOCO'}</span></div></div></div>` };
    $('#ch-when').insertAdjacentHTML('beforebegin', `<section class="gr263w" id="ch-gratis263" aria-labelledby="gr263t"><h2 id="gr263t" class="sh">${T(cuando === 'hoy' ? 'Gratis esta noche' : 'Gratis los próximos días')}<small>${total}</small></h2>
      <p class="note">${T('Planes con entrada libre de la agenda. No son promociones.')}</p>${lista.map(fila).join('')}
      ${cuando === 'hoy' && total > lista.length ? `<a class="btn ghost" href="#noche" id="gr263m">${T('Ver todos en la agenda')}</a>` : ''}</section>`);
    $('#ch-gratis263').addEventListener('click', e => { const s = e.target.closest('[data-e]'); if (s) { track('gratis', s.dataset.e); openEv(s) } });
    $('#ch-gratis263').addEventListener('keydown', e => { const s = e.target.closest('[data-e]'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEv(s) } });
    $('#gr263m')?.addEventListener('click', () => { selTipo = 'gratis'; setTimeout(() => { try { renderNoche() } catch {} }, 50) });
    const n = $('#nchollos'); if (n && cuando === 'hoy') n.textContent = `${n.textContent} · ${total} ${T('gratis')}`;
    if (LANG !== 'es') trNode($('#ch-gratis263'));
  };
}

/* v26.4 · «Barcelona ahora»: tarjeta flotante en Hoy con hora, tiempo, sol, metro, tráfico y el dato del día.
   Tiempo: Open-Meteo (sin clave). Tráfico: /foco/v26/trafico (Open Data BCN, resumen de toda la ciudad, ahora y en ~15 min).
   Festivos: calendario de Barcelona; los de 2027 son orientativos hasta que la Generalitat publique el oficial. */
const FEST26 = {
  '2026-12-25': 'Navidad', '2026-12-26': 'Sant Esteve',
  '2027-01-01': 'Año Nuevo', '2027-01-06': 'Reyes', '2027-03-26': 'Viernes Santo', '2027-03-29': 'Lunes de Pascua',
  '2027-05-01': 'Fiesta del Trabajo', '2027-05-17': 'Segunda Pascua', '2027-06-24': 'Sant Joan', '2027-08-15': 'La Asunción',
  '2027-09-11': 'Diada', '2027-09-24': 'La Mercè', '2027-10-12': 'Fiesta Nacional', '2027-11-01': 'Todos los Santos',
  '2027-12-06': 'Constitución', '2027-12-08': 'La Inmaculada', '2027-12-25': 'Navidad', '2027-12-26': 'Sant Esteve',
};
const VISP26 = { '12-31': 'Nochevieja: metro toda la noche', '06-23': 'Revetlla de Sant Joan: verbenas y petardos', '01-05': 'Cabalgata de Reyes por la tarde' };
let DIA26 = store.get('foco.dia26', null), TRAF26 = null, ah26open = store.get('foco.ah26', false);

const wmo26 = (c, noche) => c <= 1 ? [noche ? '🌙' : '☀️', c ? 'Poco nuboso' : 'Despejado'] : c === 2 ? ['⛅', 'Poco nuboso'] : c === 3 ? ['☁️', 'Nublado']
  : c <= 48 ? ['🌫', 'Niebla'] : c <= 57 ? ['🌦', 'Llovizna'] : c <= 67 ? ['🌧', 'Lluvia'] : c <= 77 ? ['🌨', 'Nieve'] : c <= 82 ? ['🌧', 'Chubascos'] : ['⛈', 'Tormenta'];
const hm26 = s => s ? s.slice(11, 16) : '';
function tiempo26() {
  if (DIA26 && Date.now() - DIA26.at < 30 * 6e4) return Promise.resolve(DIA26);
  return fetch('https://api.open-meteo.com/v1/forecast?latitude=41.39&longitude=2.17&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&forecast_days=2&timezone=Europe%2FMadrid')
    .then(r => r.json()).then(j => {
      const k = dayKey(new Date()), i23 = j.hourly.time.indexOf(k + 'T23:00');
      DIA26 = { at: Date.now(), t: j.current.temperature_2m, c: j.current.weather_code, dia: j.current.is_day,
        max: j.daily.temperature_2m_max[0], min: j.daily.temperature_2m_min[0], lluvia: j.daily.precipitation_probability_max[0],
        sale: j.daily.sunrise[0], pone: j.daily.sunset[0], t23: i23 >= 0 ? j.hourly.temperature_2m[i23] : null, ll23: i23 >= 0 ? j.hourly.precipitation_probability[i23] : null };
      store.set('foco.dia26', DIA26); return DIA26;
    }).catch(() => DIA26);
}
function trafico26() {
  if (!A26) return Promise.resolve(null);
  if (TRAF26 && Date.now() - TRAF26.got < 5 * 6e4) return Promise.resolve(TRAF26);
  return fetch(A26 + 'trafico').then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.ok || !d.ahora || (d.at && Date.now() - Date.parse(d.at) > 60 * 6e4)) return TRAF26 = null; // sin dato o de hace más de 1 h: no se enseña
    return TRAF26 = { ...d, got: Date.now() };
  }).catch(() => null);
}
function datoDia26() {
  const d = new Date(), k = dayKey(d), m = new Date(d.getTime() + 864e5), km = dayKey(m), md = k.slice(5);
  if (FEST26[k]) return `🎉 ${T('Hoy es festivo')}: ${FEST26[k]}. ${T('Muchas tiendas cierran; bares y salas, abiertos')}`;
  if (VISP26[md]) return `✨ ${T(VISP26[md])}`;
  if (FEST26[km]) return `📅 ${T('Mañana es festivo')}: ${FEST26[km]}. ${T('Noche de víspera')}`;
  const n = EV.filter(e => e.f === k).length;
  return n ? `🔥 ${n} ${T(n === 1 ? 'plan hoy en la agenda' : 'planes hoy en la agenda')}` : '';
}
const ICO_TR = { 'fluido': '🟢', 'moderado': '🟡', 'denso': '🟠', 'muy denso': '🔴' };
function ahora26() {
  const sec = $('#v-noche'); if (!sec) return;
  let el = $('#ah26');
  if (!el) {
    el = document.createElement('div'); el.id = 'ah26'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Barcelona ahora');
    sec.appendChild(el);
    el.addEventListener('click', e => {
      if (e.target.closest('[data-ah26]')) { ah26open = !ah26open; store.set('foco.ah26', ah26open); pinta26(); if (ah26open) { tiempo26().then(pinta26); trafico26().then(pinta26) } }
    });
  }
  pinta26();
}
function pinta26() {
  const el = $('#ah26'); if (!el) return;
  const d = new Date(), hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const fecha = d.toLocaleDateString(LANG === 'es' ? 'es-ES' : LANG, { weekday: 'long', day: 'numeric', month: 'short' });
  const W = DIA26, noche = W && !W.dia, [ic, tx] = W ? wmo26(W.c, noche) : ['', ''];
  const tr = TRAF26, m = metroAt(nowHH()), dato = datoDia26();
  el.classList.toggle('open', ah26open);
  if (!ah26open) {
    el.innerHTML = `<button type="button" class="ah26c" data-ah26 aria-expanded="false"><b>${hora}</b>${W ? `<span>${ic} ${Math.round(W.t)}°</span>` : ''}${tr ? `<span>${ICO_TR[tr.ahora] || '🚗'} ${esc(T('Tráfico'))}</span>` : ''}<i aria-hidden="true">›</i></button>`;
  } else {
    const fila = (i, t, s) => `<li><span class="i">${i}</span><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></li>`;
    el.innerHTML = `<div class="ah26p"><header><div><small>${esc(T('Barcelona ahora'))} · <span class="fe">${esc(fecha)}</span></small><b class="hora">${hora}</b></div><button type="button" class="x" data-ah26 aria-label="${esc(T('Cerrar'))}" aria-expanded="true">×</button></header><ul>
      ${W ? fila(ic, `${Math.round(W.t)} °C · ${esc(T(tx))}`, `${esc(T('Máx.'))} ${Math.round(W.max)}° · ${esc(T('mín.'))} ${Math.round(W.min)}° · ${esc(T('lluvia'))} ${W.lluvia ?? 0} %${W.t23 != null && d.getHours() >= 12 && d.getHours() < 22 ? ` · ${esc(T('a las 23 h'))} ${Math.round(W.t23)}°` : ''}`) : ''}
      ${W ? fila('🌅', `${esc(T('Se pone el sol'))} ${hm26(W.pone)}`, `${esc(T('Sale'))} ${hm26(W.sale)}`) : ''}
      ${fila('🚇', esc(T(m.txt)), '')}
      ${tr ? fila(ICO_TR[tr.ahora] || '🚗', `${esc(T('Tráfico'))}: ${esc(T(tr.ahora))}`, `${tr.ahora_pct ?? 0} % ${esc(T('de calles densas o atascadas'))} · ${esc(T('en 15 min'))}: ${esc(T(tr.luego || tr.ahora))}${tr.cortados ? ` · ${tr.cortados} ${esc(T('tramos cortados'))}` : ''}`) : ''}
      ${dato ? fila('📌', esc(T('Dato del día')), esc(dato)) : ''}
    </ul><p class="src">${esc(T('Fuentes'))}: Open-Meteo${tr ? ' · Ajuntament de Barcelona (Open Data BCN)' : ''}</p></div>`;
  }
  if (LANG !== 'es') trNode(el);
}
{
  const _rn = renderNoche;
  renderNoche = () => { _rn(); try { ahora26() } catch (e) {} };
  tiempo26().then(() => { try { pinta26() } catch (e) {} });
  trafico26().then(() => { try { pinta26() } catch (e) {} });
  setInterval(() => { if (!document.hidden && $('#ah26')) { pinta26(); if (ah26open) { tiempo26().then(pinta26); trafico26().then(pinta26) } } }, 60e3);
}

/* v26.5–27 · compartir lleva a lo compartido: noticias (#noticia-…) y eventos (#evento-…) con enlace propio y, en la web,
   enlaces /revista/app/compartir/{n|a|l|p|e}/{id} con título, texto y foto propios en la vista previa de Facebook, WhatsApp, X o Telegram. */
const SHARE_BASE26 = window.FOCO_API ? location.origin + '/revista/app/compartir/' : null;
{
  const _si = shareInfo;
  shareInfo = (k, id) => {
    const s = _si(k, id); if (!s) return s;
    if (k === 'n') s.u = location.href.split('#')[0] + '#noticia-' + id;
    if (k === 'e') { const ev = EV.find(x => x.id === id); s.u = location.href.split('#')[0] + '#evento-' + id; if (ev) s.d = [ev.h, ev.lugar].filter(Boolean).join(' · ') || s.d }
    if (SHARE_BASE26 && 'nalpe'.includes(k) && /^[A-Za-z0-9._-]{1,80}$/.test(id)) s.u = SHARE_BASE26 + k + '/' + encodeURIComponent(id);
    return s;
  };
  // El botón grande «Compartir» (data-share) también usa el enlace propio, no la portada de la app.
  document.addEventListener('click', async e => {
    const sh = e.target.closest('[data-share]'); if (!sh) return;
    const [k, id] = sh.dataset.share.split(':'); const s = shareInfo(k, id); if (!s) return;
    e.stopPropagation(); e.preventDefault();
    try { track('compartir', sh.dataset.share) } catch {}
    if (navigator.share && !EMBED) { try { await navigator.share({ title: s.t, text: s.d, url: s.u }); return } catch (err) { if (err.name === 'AbortError') return } }
    copiar26(s.u, T('Enlace copiado'));
  }, true);
  const _dp = deep;
  deep = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    let m = /^noticia-(.+)$/.exec(h); const n = m && NW.find(x => x.id === m[1]);
    if (n) { route(); setTimeout(() => openNews(n), 60); return }
    m = /^evento-(.+)$/.exec(h); const ev = m && EV.find(x => x.id === m[1]);
    if (ev) { route(); setTimeout(() => openEvent(ev), 60); return }
    _dp();
  };
}



/* ---------- 27.2 · Chollos: descuento, qué incluye, ordenar, filtros, guardados y «Acaban pronto» ----------
   Solo datos del panel: el descuento sale de «precio» y «antes»; si falta uno de los dos, no se muestra. */
const CH_ORD = [['rec', 'Recomendados'], ['barato', 'Más baratos'], ['dto', 'Mayor descuento'], ['cerca', 'Más cerca'], ['fin', 'Acaban antes']];
const CH_MAX = [[0, 'Cualquier precio'], [15, 'Hasta 15 €'], [30, 'Hasta 30 €'], [50, 'Hasta 50 €']];
let chOrd = 'rec', chMax = 0, chCerca = false, chSolo = false, chGuard = new Set(store.get('foco.chguard', []));
const euros = s => { const m = String(s || '').replace(/(\d)\.(\d{3})/g, '$1$2').replace(',', '.').match(/\d+(\.\d+)?/); return m ? +m[0] : NaN };
const dto27 = c => { const a = euros(c.precio), b = euros(c.antes); return a > 0 && b > a ? Math.round((1 - a / b) * 100) : 0 };
const fin27 = c => c.hasta ? fromKey(c.hasta).setHours(23, 59, 59) - Date.now() : Infinity;
const key27 = c => String(c.id || c.l || c.t);
const me27 = () => ME && Date.now() - ME.t < 30 * 6e4 ? ME : here;
const heart27 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
chCard = (c, me) => {
  const d = dto27(c), q = quedan(c), w = me && c.loc?.lat ? walk(me, c.loc) : 0, k = key27(c);
  const inc = String(c.inc || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 6);
  const tipo = T((CH_TIPOS.find(x => x[0] === c.tipo) || ['', ''])[1]);
  const quien = [tipo, c.loc ? c.loc.n : c.de, c.loc?.b].filter(Boolean).map(esc).join(' · ');
  return `<article class="chc ch27${c.dest ? ' dest' : ''}" data-chk="${esc(k)}">
    <div class="chi"><img src="${esc(chImg(c))}" alt="" loading="lazy">
      <div class="ch27t">${d ? `<span class="ch27d">${T('Hasta')} −${d} %</span>` : ''}<span class="tag adt">${esc(c.src === 'casa' || c.de === 'Media Show BCN' ? T('De la casa') : T('Promoción'))}</span>${c.dest ? `<span class="ch27s">${T('Destacado')}</span>` : ''}${c.hoy ? `<span class="tag hoy">${T('Esta noche')}</span>` : ''}</div>
      <button type="button" class="ch27f" data-chg="${esc(k)}" aria-pressed="${chGuard.has(k)}" aria-label="${esc(T('Guardar chollo'))}">${heart27}</button>
      <h4>${esc(T(c.t))}</h4></div>
    <div class="chb"><small class="chk">${quien}${w ? ` · ${T('a')} ${w} min ${T('a pie')}` : ''}</small>
    ${inc.length ? `<ul class="ch27i">${inc.map(x => `<li>${esc(T(x))}</li>`).join('')}</ul>` : ''}${c.d ? `<p>${esc(T(c.d))}</p>` : ''}
    <div class="ch27p"><div>${c.precio ? `<small>${c.para ? `${T('Para')} ${esc(c.para)} ${T('desde')}` : T('Desde')}</small><b>${esc(c.precio)}</b>` : ''}${c.antes ? `<s>${esc(c.antes)}</s>` : ''}</div>${q ? `<em>${esc(q)}</em>` : ''}${c.pag ? `<em>${T('Revista')} p. ${c.pag}</em>` : ''}</div>
    ${c.cod ? `<p class="cod25">${T('Código')}: <b>${esc(c.cod)}</b></p>` : ''}${c.nota ? `<p class="note">${esc(T(c.nota))}</p>` : ''}
    <div class="chbt">${c.src === 'local' && !c.u ? '' : `<a class="btn" href="${esc(chHref(c))}" target="_blank" rel="noopener sponsored" data-chollo="${esc(c.id || c.l || c.t)}">${T('Lo quiero')}</a>`}${c.loc ? `<button type="button" class="btn ghost" data-l="${esc(c.loc.id)}" data-chollo="${esc(c.id || c.l)}">${T('Ver el sitio')}</button>` : ''}</div></div></article>`;
};
function chollos272() {
  const all = chollos26(), me = me27(), list0 = all.filter(c => chWhen === 'todo' || c[chWhen]);
  const pasa = c => (!chMax || euros(c.precio) <= chMax) && (!chCerca || (me && c.loc?.lat && walk(me, c.loc) <= 15)) && (!chSolo || chGuard.has(key27(c)));
  const base = list0.filter(pasa);
  $('#ch-tipo').innerHTML = CH_TIPOS.filter(([k]) => !k || all.some(c => c.tipo === k)).map(([k, n]) => `<button type="button" class="chip" aria-pressed="${chTipo === k}" data-cht="${k}">${T(n)} <small>${k ? base.filter(c => c.tipo === k).length : base.length}</small></button>`).join('');
  let bar = $('#ch27bar'); if (!bar) { $('#ch-tipo').insertAdjacentHTML('afterend', '<div class="ch27bar" id="ch27bar"></div>'); bar = $('#ch27bar') }
  bar.innerHTML = `<label class="ch27sel"><span>${T('Ordenar')}</span><select id="ch27ord">${CH_ORD.map(([k, n]) => `<option value="${k}"${k === chOrd ? ' selected' : ''}>${T(n)}</option>`).join('')}</select></label>
    <label class="ch27sel"><span>${T('Precio')}</span><select id="ch27max">${CH_MAX.map(([k, n]) => `<option value="${k}"${k === chMax ? ' selected' : ''}>${T(n)}</option>`).join('')}</select></label>
    <button type="button" class="chip" aria-pressed="${chCerca}" id="ch27cerca">${T('A 15 min a pie')}</button>
    ${chGuard.size ? `<button type="button" class="chip" aria-pressed="${chSolo}" id="ch27solo">${heart27} ${T('Guardados')} <small>${chGuard.size}</small></button>` : ''}
    <button type="button" class="chip" id="ch27mapa">${T('Ver en el mapa')}</button>`;
  let pr = $('#ch27pronto'); if (!pr) { $('#ch-when').insertAdjacentHTML('afterend', '<section class="ch27pr" id="ch27pronto" aria-labelledby="ch27prt"></section>'); pr = $('#ch27pronto') }
  const pronto = all.filter(c => fin27(c) > 0 && fin27(c) < 2 * 864e5).sort((a, b) => fin27(a) - fin27(b)).slice(0, 8);
  pr.hidden = !pronto.length;
  pr.innerHTML = pronto.length ? `<h2 class="sh" id="ch27prt">${T('Acaban pronto')}</h2><div class="ch27pl">${pronto.map(c => `<button type="button" class="ch27pc" data-ch27go="${esc(key27(c))}"><img src="${esc(chImg(c))}" alt="" loading="lazy"><span><em>${esc(quedan(c))}</em><b>${esc(T(c.t))}</b>${c.precio ? `<small>${esc(c.precio)}${dto27(c) ? ` · −${dto27(c)} %` : ''}</small>` : ''}</span></button>`).join('')}</div>` : '';
  const list = base.filter(c => !chTipo || c.tipo === chTipo), wk = c => me && c.loc?.lat ? walk(me, c.loc) : 1e9, eu = c => isNaN(euros(c.precio)) ? 1e9 : euros(c.precio);
  const ord = { rec: (a, b) => (!!b.dest - !!a.dest) || (b.hoy - a.hoy) || ((a.src === 'casa' || a.de === 'Media Show BCN') - (b.src === 'casa' || b.de === 'Media Show BCN')) || (wk(a) - wk(b)), barato: (a, b) => eu(a) - eu(b), dto: (a, b) => dto27(b) - dto27(a), cerca: (a, b) => wk(a) - wk(b), fin: (a, b) => fin27(a) - fin27(b) };
  list.sort(ord[chOrd] || ord.rec);
  $('#ch-list').innerHTML = list.length ? list.map(c => chCard(c, me)).join('')
    : `<div class="empty25"><p>${T('Ningún chollo cumple estos filtros.')}</p><p>${T('Quita algún filtro o mira todos los chollos.')}</p><button type="button" class="btn" id="ch27reset">${T('Quitar filtros')}</button></div>`;
  if (LANG !== 'es') trNode($('#v-chollos'));
}
{
  const _rc27 = renderChollos;
  renderChollos = async () => { await _rc27(); try { chollos272() } catch (e) { console.warn('chollos272', e) } };
  const v = $('#v-chollos');
  v?.addEventListener('change', e => {
    if (e.target.id === 'ch27ord') { chOrd = e.target.value; chollos272() }
    if (e.target.id === 'ch27max') { chMax = +e.target.value; chollos272() }
  });
  v?.addEventListener('click', e => {
    const g = e.target.closest('[data-chg]');
    if (g) { const k = g.dataset.chg; chGuard.has(k) ? chGuard.delete(k) : chGuard.add(k); store.set('foco.chguard', [...chGuard]); toast(T(chGuard.has(k) ? 'Chollo guardado' : 'Quitado de guardados')); if (!chGuard.size) chSolo = false; chollos272(); return }
    if (e.target.closest('#ch27cerca')) { if (!me27()) { toast(T('Activa la ubicación para ver lo que tienes cerca')); whereAmI().then(m => { if (m) { chCerca = true; chollos272() } }); return } chCerca = !chCerca; chollos272(); return }
    if (e.target.closest('#ch27solo')) { chSolo = !chSolo; chollos272(); return }
    if (e.target.closest('#ch27reset')) { chTipo = ''; chWhen = 'todo'; chMax = 0; chCerca = false; chSolo = false; chOrd = 'rec'; renderChollos(); return }
    if (e.target.closest('#ch27mapa')) { lay26.chollos = true; store.set('foco.capas26', lay26); location.hash = 'mapa'; return }
    const go = e.target.closest('[data-ch27go]');
    if (go) { chTipo = ''; chMax = 0; chCerca = false; chSolo = false; chollos272(); const a = $(`[data-chk="${CSS.escape(go.dataset.ch27go)}"]`); a?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); a?.classList.add('ch27fx'); setTimeout(() => a?.classList.remove('ch27fx'), 1600) }
  });
}

/* =====================================================================
   FOCO v29 · CLARO Y ENTRADAS
   - portada clara con buscador, carteles de esta noche, tipos de plan y fin de semana
   - «Entradas»: la agenda oficial de la ciudad (Open Data BCN) y las entradas que vende FOCO en un solo catálogo,
     con buscador, fechas, tipos, precio y distancia
   - ficha del evento con fechas, metro más cercano, dónde ir antes y después, y compra en dos pasos
   Los eventos de la agenda no traen foto: cada uno lleva un cartel tipográfico, sin imágenes inventadas.
   ===================================================================== */
TABS.push('entradas');
const EN_API = window.FOCO_API ? window.FOCO_API.replace(/foco\/v1\/?$/, 'foco/v28/') : null;
const PRUEBAS29 = new URLSearchParams(location.search).get('pruebas') === '1';
let EN = null, enCargando = null;
const misEntradas = () => store.get('foco.entradas', []);
const euros29 = n => n > 0 ? n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }) : T('Gratis');
function enCargar() {
  if (EN) return Promise.resolve(EN);
  if (!EN_API) return Promise.resolve(EN = []);
  return enCargando || (enCargando = fetch(EN_API + 'entradas' + (PRUEBAS29 ? '?pruebas=1' : ''), { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { EN = Array.isArray(a) ? a : []; enCargando = null; return EN }));
}

/* ---------- catálogo: una ficha por evento, con todas sus fechas ---------- */
const TIPO29 = { 'Pop y rock': ['pop', 'Pop y rock'], 'Música': ['mus', 'Música'], 'Clásica': ['cla', 'Clásica'], 'Ópera': ['cla', 'Clásica'], 'Jazz y blues': ['jaz', 'Jazz y blues'], 'Danza': ['dan', 'Danza'], 'Espectáculo': ['dan', 'Danza'], 'Humor': ['hum', 'Humor'], 'Flamenco': ['fla', 'Flamenco'], 'Electrónica': ['ele', 'Electrónica'], 'DJ': ['ele', 'Electrónica'], 'Cantautores': ['can', 'Cantautores'], 'Experimental': ['mus', 'Música'], 'Músicas del mundo': ['mus', 'Música'] };
const hash29 = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h };
// «Concert "Alba Reche"» → «Alba Reche»; lo que va detrás de las comillas queda como subtítulo
function titulo29(t) {
  t = t.replace(/\s+/g, ' ').trim();
  const m = /^["'“‘«]*\s*(?:Concerts?|Espectacles?|Monòleg|Teatre)(?:\s+de\s+(?:dansa|música|teatre))?\s*["'“‘«]{1,2}\s*(.{2,}?)\s*["'”’»]{1,2}(?=$|[\s,.])[,.]?\s*(.*)$/i.exec(t);
  if (m) return [m[1], m[2].replace(/^[-–:,\s]+/, '')];
  const q = /^["'“‘«](.+?)["'”’»],\s*(.+)$/.exec(t); if (q) return [cap(q[1]), q[2]];
  const d = /^Concert (?:de |d['’]|a càrrec de )(.+)$/i.exec(t);
  return [cap((d ? d[1] : t).replace(/["“”«»]/g, '')), ''];
}
let CAT29 = null, CAT29k = null;
function catalogo29() {
  if (CAT29 && CAT29k[0] === EV && CAT29k[1] === EN) return CAT29;
  CAT29k = [EV, EN];
  const g = new Map();
  for (const e of EV) {
    if (!e.bcn) continue;
    const [n, sub] = titulo29(e.t), k = norm(n) + '|' + norm(e.lugar), tp = TIPO29[e.s] || ['mus', 'Música'], pr = e.p === 'Gratis' ? 0 : parseFloat((/[\d.,]+/.exec(e.p) || ['NaN'])[0].replace(/\.(?=\d{3})/g, '').replace(',', '.'));
    if (!g.has(k)) g.set(k, { id: e.id, n, sub, k: tp[0], tipo: tp[1], lugar: e.lugar, a: e.a, b: e.b, lat: +e.lat || null, lon: +e.lon || null, pr: pr >= 0 ? pr : null, ses: [], h: hash29(n) });
    const x = g.get(k); if (!x.ses.some(s => s.f === e.f && s.h === e.h)) x.ses.push({ id: e.id, f: e.f, h: e.h, u: e.u });
    if (pr >= 0 && (x.pr === null || pr < x.pr)) x.pr = pr;
  }
  const own = (EN || []).map(e => ({ id: 'foco-' + e.id, own: e, n: e.t, sub: '', k: 'foc', tipo: 'FOCO', lugar: e.lugar, a: e.direccion, b: '', lat: null, lon: null, pr: e.desde, img: e.img, ses: [{ id: 'foco-' + e.id, f: e.fecha || dayKey(today), h: e.hora }], h: hash29(e.t) }));
  CAT29 = [...own, ...g.values()];
  CAT29.forEach(x => { x.q = norm([x.n, x.sub, x.lugar, x.b, x.tipo].join(' ')); x.loc = x.lugar && x.lugar.length > 3 ? L.find(l => l.n.length > 3 && norm(x.lugar).includes(norm(l.n))) || null : null });
  return CAT29;
}
const ahora29 = () => { const d = new Date(Date.now() - 45 * 6e4); return dayKey(d) + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') };
const sesiones29 = (x, a = '', b = '9999') => { const n = ahora29(); return x.ses.filter(s => s.f >= a && s.f <= b && s.f + (s.h || '23:59') >= n) };
const enFechas29 = (a, b) => catalogo29().map(x => ({ x, s: sesiones29(x, a, b) })).filter(r => r.s.length).sort((p, q) => (p.s[0].f + p.s[0].h).localeCompare(q.s[0].f + q.s[0].h));
const LC29 = () => ({ ca: 'ca-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' }[LANG] || 'es-ES');
function dia29(f) {
  const d = Math.round((fromKey(f) - today) / 864e5);
  return d === 0 ? T('Hoy') : d === 1 ? T('Mañana') : cap(fromKey(f).toLocaleDateString(LC29(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(',', ''));
}
const precio29 = x => x.pr === null ? '' : x.pr === 0 ? T('Gratis') : `${T('Desde')} ${euros29(x.pr)}`;
const favev = () => store.get('foco.favev', []);

/* ---------- piezas ---------- */
function cartel29(x, txt = true) {
  if (x.img) return `<span class="po foto"><img src="${esc(x.img)}" alt="" loading="lazy"></span>`;
  const w = Math.max(...x.n.split(/[\s/-]+/).map(p => p.length)), l = x.n.length, fs = Math.min(l <= 9 ? 34 : l <= 16 ? 26 : l <= 28 ? 20 : l <= 46 ? 15.5 : 12, 205 / w);
  return `<span class="po ${x.k} v${x.h % 6}" aria-hidden="true"><i></i><i></i>${txt ? `<b style="font-size:${fs.toFixed(1)}cqw">${esc(x.n)}</b>` : ''}</span>`;
}
const corazon29 = x => x.own ? '' : `<button type="button" class="fv29" data-fv29="${esc(x.id)}" aria-pressed="${favev().includes(x.id)}" aria-label="${T('Guardar')} ${esc(x.n)}"><svg><use href="#i-heart"/></svg></button>`;
const tarjeta29 = ({ x, s }) => `<article class="ev29"><button type="button" class="ev29b" data-ev29="${esc(x.id)}" data-ses="${esc(s[0].id)}" aria-label="${esc(x.n)}">${cartel29(x)}<span class="ev29t"><b>${esc(dia29(s[0].f))}${s[0].h ? ', ' + esc(s[0].h) : ''}</b><span>${esc(x.lugar || x.a || x.b || 'Barcelona')}</span><em class="${x.pr === 0 ? 'gr' : ''}">${esc(precio29(x))}</em></span></button>${corazon29(x)}</article>`;
const fila29 = ({ x, s }) => { const d = fromKey(s[0].f);
  return `<article class="er29"><button type="button" class="er29b" data-ev29="${esc(x.id)}" data-ses="${esc(s[0].id)}">
    <span class="er29i">${cartel29(x, false)}${x.img ? '' : `<span class="er29d"><b>${d.getDate()}</b>${esc(d.toLocaleDateString(LC29(), { month: 'short' }).replace('.', ''))}</span>`}</span>
    <span class="er29t"><b>${esc(x.n)}</b><span>${esc([s[0].h, x.lugar || x.a || x.b].filter(Boolean).join(', '))}</span><span class="er29p"><em class="${x.pr === 0 ? 'gr' : ''}">${esc(precio29(x))}</em>${s.length > 1 ? `<small>${s.length} ${T('fechas')}</small>` : ''}${x.own ? `<small class="foc">${T('Se compra aquí')}</small>` : ''}</span></span></button>${corazon29(x)}</article>` };
const carril29 = (t, rs, go, n = 10) => rs.length ? `<section><h3 class="sh">${esc(T(t))}${go ? `<button type="button" class="lk" data-ir29="${esc(go)}">${T('Ver todo')}</button>` : ''}</h3><div class="rail r29">${rs.slice(0, n).map(tarjeta29).join('')}</div></section>` : '';

/* ---------- portada ---------- */
const VERT29 = [['pop', 'Pop y rock', 'i-music'], ['jaz', 'Jazz y blues', 'i-glass'], ['ele', 'Electrónica', 'i-around'], ['cla', 'Clásica', 'i-star'], ['fla', 'Flamenco', 'i-heart'], ['hum', 'Humor', 'i-chat'], ['dan', 'Danza', 'i-user'], ['can', 'Cantautores', 'i-book'], ['mus', 'Música', 'i-music']];
function portada29() {
  const pad = $('#v-noche .pad'); if (!pad) return;
  if (!$('#ciu29')) {
    ($('#ahora') || $('#hoy29')).insertAdjacentHTML('afterend', '<div id="ciu29"></div><div id="mas29"></div>');
    const ar = $('#h-arts'); if (ar) ar.before($('#h-news'));
  }
  if ($('#ticker').parentElement.id !== 'ciu29') $('#ciu29').append($('#ticker'));
  const ah = $('#ah26'); if (ah && ah.parentElement?.id !== 'ciu29') $('#ciu29').append(ah);
  const hoy = dayKey(today), man = dayKey(addD(today, 1)), noche = enFechas29(hoy, hoy), [fa, fb] = whenRange('finde').map(dayKey);
  const foco = r => (r.x.loc ? 0 : 1) + (r.x.pr === 0 ? .5 : 0), orden = a => [...a].sort((p, q) => foco(p) - foco(q));
  const usados = new Set(), sin = a => a.filter(r => !usados.has(r.x.id)), toma = (a, n = 10) => { const o = sin(a).slice(0, n); o.forEach(r => usados.add(r.x.id)); return o };
  const primera = toma(orden(noche)), falta = primera.length < 4, manana = falta ? toma(enFechas29(man, man), 8) : [];
  const venta = catalogo29().filter(x => x.own).map(x => ({ x, s: sesiones29(x) })).filter(r => r.s.length); venta.forEach(r => usados.add(r.x.id));
  const cuantos = Object.fromEntries(VERT29.map(([k]) => [k, catalogo29().filter(x => x.k === k && sesiones29(x).length).length]));
  const tot = enFechas29('', '9999').length;
  $('#v-noche').classList.add('ok29');
  $('#hoy29').innerHTML = `${carril29('Para hoy', primera, 'hoy')}${carril29('Mañana', manana, 'manana')}
    ${tot ? `<h3 class="sh">${T('Elige tu noche')}<button type="button" class="lk" data-ir29="todo">${tot} ${T('eventos')}</button></h3><div class="ti29">${VERT29.filter(([k]) => cuantos[k]).map(([k, n]) => `<button type="button" class="${k}" data-ir29="t:${k}"><i aria-hidden="true"></i><b>${T(n)}</b><small>${cuantos[k]}</small></button>`).join('')}</div>` : ''}
    ${carril29('Entradas de FOCO', venta, '')}`;
  $('#mas29').innerHTML = carril29('Este fin de semana', toma(orden(enFechas29(fa, fb))), 'finde')
    + carril29('En las salas de la revista', toma(enFechas29(man, '9999').filter(r => r.x.loc?.foco && r.x.pr !== 0), 12), 'todo')
    + carril29('Gratis los próximos días', toma(enFechas29(hoy, '9999').filter(r => r.x.pr === 0)), 'gratis');
  if (LANG !== 'es') { trNode($('.he29')); trNode($('#hoy29')); trNode($('#mas29')) }
}
function ir29(k, foco) {
  Object.assign(F29, { q: '', cu: 'todo', dia: '', t: '', pr: '', n: 30 });
  if (k === 'gratis') F29.pr = '0'; else if (k.startsWith('t:')) F29.t = k.slice(2); else if (k) F29.cu = k;
  $('#en-q') && ($('#en-q').value = ''); location.hash = 'entradas'; renderEntradas(); $('#v-entradas').scrollTop = 0;
  if (foco) setTimeout(() => $('#en-q').focus(), 60);
}

/* ---------- «Entradas»: el catálogo ---------- */
const F29 = { q: '', cu: 'todo', dia: '', t: '', pr: '', or: 'fecha', n: 30 };
const CU29 = [['todo', 'Todas las fechas'], ['hoy', 'Hoy'], ['manana', 'Mañana'], ['finde', 'Este finde'], ['semana', '7 días']];
function filtra29() {
  const [a, b] = F29.dia ? [F29.dia, F29.dia] : F29.cu === 'todo' ? ['', '9999'] : whenRange(F29.cu).map(dayKey), q = norm(F29.q.trim()).split(/\s+/).filter(Boolean);
  let r = enFechas29(a, b).filter(({ x }) => (!F29.t || x.k === F29.t) && (F29.pr === '' || (x.pr !== null && x.pr <= +F29.pr)) && q.every(p => x.q.includes(p)));
  if (F29.or === 'precio') r.sort((p, s) => (p.x.pr ?? 1e6) - (s.x.pr ?? 1e6));
  if (F29.or === 'cerca' && ME) r = r.filter(p => p.x.lat).sort((p, s) => km(ME, p.x) - km(ME, s.x));
  return r;
}
function enMias() {
  const m = misEntradas().filter(x => !x.fecha || x.fecha >= dayKey(today));
  return m.length ? `<section class="mi29"><h3 class="sh">${T('Tus entradas')}</h3>${m.map(ticket29).join('')}</section>` : '';
}
const ticket29 = x => `<a class="tk29" href="${esc(x.url)}" target="_blank" rel="noopener"><span class="tk29a"><b>${esc(x.t)}</b><span>${esc([x.fecha ? dia29(x.fecha) : '', x.hora, x.lugar].filter(Boolean).join(', '))}</span><small>${esc(x.tipo)}</small></span><span class="tk29q"><img src="${esc(x.url.replace(/\/$/, '.png'))}" alt="${T('Código QR de la entrada')}" loading="lazy" width="84" height="84"></span></a>`;
function renderEntradas() {
  const box = $('#en-list'); if (!box) return;
  if (EN === null) enCargar().then(() => { renderEntradas(); try { portada29() } catch (e) {} });
  $('#en-mias').innerHTML = enMias();
  const chip = (g, k, n, on) => `<button type="button" class="chip" data-f29="${g}:${k}" aria-pressed="${on}">${T(n)}</button>`;
  $('#en-cuando').innerHTML = CU29.map(([k, n]) => chip('cu', k, n, !F29.dia && F29.cu === k)).join('') + `<label class="chip di29${F29.dia ? ' on' : ''}"><svg><use href="#i-cal"/></svg><span>${F29.dia ? esc(dia29(F29.dia)) : T('Elegir día')}</span><input type="date" id="en-dia" min="${dayKey(today)}" value="${F29.dia}" aria-label="${T('Elegir día')}"></label>`;
  $('#en-tipo').innerHTML = chip('t', '', 'Todo', !F29.t) + VERT29.map(([k, n]) => chip('t', k, n, F29.t === k)).join('');
  const r = filtra29(), sel = (id, v, o) => `<select id="${id}" aria-label="${id === 'en-pr' ? T('Precio') : T('Ordenar')}">${o.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${T(n)}</option>`).join('')}</select>`;
  $('#en-res').innerHTML = `<b>${r.length} ${r.length === 1 ? T('evento') : T('eventos')}</b><span>${sel('en-pr', F29.pr, [['', 'Precio'], ['0', 'Gratis'], ['15', 'Hasta 15 €'], ['30', 'Hasta 30 €']])}${sel('en-or', F29.or, [['fecha', 'Por fecha'], ['precio', 'Más baratos'], ['cerca', 'Cerca de mí']])}</span>`;
  let ult = '';
  box.innerHTML = r.length ? r.slice(0, F29.n).map(p => { const f = p.s[0].f, h = F29.or === 'fecha' && f !== ult ? `<h4 class="dayh">${esc(fmtLong(fromKey(f)))}</h4>` : ''; ult = f; return h + fila29(p) }).join('') + (r.length > F29.n ? `<button type="button" class="btn ghost more" data-mas29>${T('Ver más eventos')}</button>` : '')
    : `<div class="va29"><h4>${T('Nada con esos filtros')}</h4><p>${T('Prueba con otra fecha o quita el tipo de música.')}</p><button type="button" class="btn" data-ir29="todo">${T('Ver todos los eventos')}</button></div>`;
  if (LANG !== 'es') trNode($('#v-entradas'));
}
$('#v-entradas').addEventListener('click', e => {
  const c = e.target.closest('[data-f29]'); if (c) { const [g, k] = c.dataset.f29.split(':'), y = $('#en-tipo').scrollLeft, z = $('#en-cuando').scrollLeft; F29[g] = k; if (g === 'cu') F29.dia = ''; F29.n = 30; renderEntradas(); $('#en-tipo').scrollLeft = y; $('#en-cuando').scrollLeft = z; track('filtro-entradas', c.dataset.f29); return }
  if (e.target.closest('[data-mas29]')) { F29.n += 40; renderEntradas() }
});
$('#v-entradas').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'en-dia') { F29.dia = t.value; F29.n = 30; renderEntradas() }
  if (t.id === 'en-pr') { F29.pr = t.value; renderEntradas() }
  if (t.id === 'en-or') { if (t.value !== 'cerca') { F29.or = t.value; renderEntradas() } else whereAmI().then(p => { if (p) F29.or = 'cerca'; else toast(T('Activa la ubicación para ordenar por distancia')); renderEntradas() }) }
});
let qT29; $('#en-q').addEventListener('input', e => { clearTimeout(qT29); qT29 = setTimeout(() => { F29.q = e.target.value; F29.n = 30; renderEntradas() }, 140) });

/* ---------- ficha del evento ---------- */
const hecho29 = (ic, a, b) => `<li><svg><use href="#i-${ic}"/></svg><span><b>${a}</b>${b ? `<span>${b}</span>` : ''}</span></li>`;
function ficha29(x, sid) {
  const ses = sesiones29(x), s = ses.find(o => o.id === sid) || ses[0] || x.ses[0], p = x.lat ? x : x.loc?.lat ? x.loc : null;
  const st = p ? nearSt(p, 1)[0] : null, dest = p ? `${p.lat},${p.lon}` : encodeURIComponent([x.lugar, x.a, 'Barcelona'].filter(Boolean).join(', '));
  const cerca = p ? ['cenar', 'cocteles', 'bares'].map(g => L.filter(l => l.lat && l.id !== x.loc?.id && groupOf(l.c).id === g && km(p, l) < .9).sort((a, b) => km(p, a) - km(p, b)).slice(0, 2)).flat().slice(0, 4) : [];
  const mas = enFechas29(s.f, s.f).filter(r => r.x.id !== x.id).sort((a, b) => (b.x.k === x.k) - (a.x.k === x.k)).slice(0, 8);
  const web = s.u ? new URL(s.u).hostname.replace(/^www\./, '') : '', o = x.own;
  openSheet(`<div class="fi29"><div class="fi29c">${cartel29(x)}</div><div class="fi29b">
    ${x.own ? '' : `<p class="fi29k">${esc(T(x.tipo))}</p>`}
    <h2 id="s-title"${x.img || x.n.length > 46 ? '' : ' class="vh"'}>${esc(x.n)}</h2>${x.sub ? `<p class="fi29s">${esc(cap(x.sub))}</p>` : ''}${o?.d ? `<p class="fi29s">${esc(o.d)}</p>` : ''}
    <div class="fi29a">${o ? '' : `<button type="button" data-fv29="${esc(x.id)}" aria-pressed="${favev().includes(x.id)}"><svg><use href="#i-heart"/></svg>${T('Guardar')}</button>`}<button type="button" ${o ? `data-comp29="${o.id}"` : `data-share="e:${esc(s.id)}"`}><svg><use href="#i-share"/></svg>${T('Compartir')}</button><button type="button" data-cal29="${esc(x.id)}|${esc(s.id)}"><svg><use href="#i-cal"/></svg>${T('Calendario')}</button></div>
    ${ses.length > 1 ? `<h3 class="sh">${T('Elige la fecha')}</h3><div class="chips">${ses.map(d => `<button type="button" class="chip" aria-pressed="${d === s}" data-ev29="${esc(x.id)}" data-ses="${esc(d.id)}">${esc(dia29(d.f))}, ${esc(d.h)}</button>`).join('')}</div>` : ''}
    <ul class="he29l">
      ${hecho29('cal', esc(fmtLong(fromKey(s.f))), s.h ? `${o ? T('Puertas a las') : T('Empieza a las')} ${esc(s.h)}` : '')}
      ${x.lugar || x.a ? hecho29('loc', esc(x.lugar || x.a), esc([x.lugar && x.a, x.b].filter(Boolean).join(', '))) : ''}
      ${st ? hecho29('metro', `${T('Metro')} ${esc(st.n)}`, `${st.l.map(badge).join(' ')} ${T('a unos')} ${walk(p, st)} ${T('min andando')}`) : ''}
    </ul>
    ${x.lugar ? `<div class="fi29m"><a class="btn ghost" href="https://www.google.com/maps/dir/?api=1&destination=${dest}" target="_blank" rel="noopener">${T('Cómo llegar')}</a>${x.loc ? `<button type="button" class="btn ghost" data-l="${esc(x.loc.id)}">${T('Ver la sala')}</button>` : ''}</div>` : ''}
    ${cerca.length ? `<h3 class="sh">${T('Antes y después, a un paso')}</h3><div class="ce29">${cerca.map(l => `<button type="button" data-l="${esc(l.id)}"><i class="g-${groupOf(l.c).id}"></i><span><b>${esc(l.n)}</b><span>${esc(T(l.c))}</span></span><em>${walk(p, l)} min</em></button>`).join('')}</div>` : ''}
    ${mas.length ? `<h3 class="sh">${T('Más ese mismo día')}</h3><div class="rail r29">${mas.map(tarjeta29).join('')}</div>` : ''}
    <p class="src">${o ? T('Vende las entradas FOCO, una publicación de Media Show BCN. Cada QR vale para una persona.') : T('Fuente: Ajuntament de Barcelona · Open Data BCN (CC BY 4.0). Confirma la hora y el precio en la web del organizador.')}</p>
    </div><div class="co29"><span><b>${esc(o ? (o.agotado ? T('Agotadas') : precio29(x)) : precio29(x) || T('Consulta el precio'))}</b><small>${o ? T('por persona, con QR') : web ? `${T('Se compra en')} ${esc(web)}` : T('Sin venta anticipada en la web')}</small></span>
    ${o ? `<button type="button" class="btn" data-en="${o.id}"${o.agotado ? ' disabled' : ''}>${o.desde > 0 ? T('Comprar') : T('Conseguir')}</button>` : web ? `<a class="btn" href="${esc(s.u)}" target="_blank" rel="noopener" data-sale29="${esc(s.id)}">${x.pr === 0 ? T('Reservar') : T('Ver entradas')}</a>` : ''}</div></div>`);
  if (LANG !== 'es') trNode($('#sbody'));
}
{ const _oe = openEvent; openEvent = ev => { const x = ev?.bcn && catalogo29().find(c => c.ses.some(s => s.id === ev.id)); if (x) ficha29(x, ev.id); else _oe(ev) } }

/* ---------- comprar una entrada de FOCO: cuántas y a nombre de quién ---------- */
function enComprar(e) {
  const tipos = e.tipos.filter(t => t.ok); let t = tipos[0], n = 1, paso = 1; if (!t) return;
  const max = () => Math.min(10, t.quedan ?? 10), dat = { nombre: '', email: '' };
  const pinta = () => {
    n = Math.max(1, Math.min(max(), n)); const tot = t.precio * n;
    const barra = (txt, attr) => `<div class="co29"><span><b>${euros29(tot)}</b><small>${n} ${n === 1 ? T('entrada') : T('entradas')}</small></span><button class="btn" ${attr}>${txt}</button></div>`;
    openSheet(`<form id="en28form" class="cp29" novalidate><header><small>${T('Paso')} ${paso} ${T('de')} 2</small><h2 id="s-title">${paso === 1 ? T('Elige tus entradas') : T('¿A nombre de quién?')}</h2><p>${esc([e.t, e.fecha ? dia29(e.fecha) : '', e.hora].filter(Boolean).join(', '))}</p></header>
    ${paso === 1 ? `<div class="tp29" role="radiogroup" aria-label="${T('Tipo de entrada')}">${tipos.map(o => `<label class="${o === t ? 'on' : ''}"><input type="radio" name="tipo" value="${o.id}"${o === t ? ' checked' : ''}><span><b>${esc(o.n)}</b>${o.quedan !== null && o.quedan <= 20 ? `<small>${T('Quedan')} ${o.quedan}</small>` : ''}</span><em>${esc(T(o.txt))}</em></label>`).join('')}</div>
      <div class="ct29"><span>${T('Cuántas')}</span><button type="button" data-q="-1" aria-label="${T('Una menos')}"${n <= 1 ? ' disabled' : ''}>−</button><output aria-live="polite">${n}</output><button type="button" data-q="1" aria-label="${T('Una más')}"${n >= max() ? ' disabled' : ''}>+</button></div>
      ${barra(T('Continuar'), 'type="submit"')}`
    : `<div class="ca29"><label>${T('Nombre y apellido')}<input name="nombre" autocomplete="name" required maxlength="80" value="${esc(dat.nombre)}"></label>
      <label>${T('Correo')}<input name="email" type="email" inputmode="email" autocomplete="email" required maxlength="120" value="${esc(dat.email)}"><small>${T('Aquí te llegan las entradas con su QR.')}</small></label>
      <input name="web" tabindex="-1" autocomplete="off" class="vh" aria-hidden="true">
      <label class="ok29"><input type="checkbox" name="acepto" required><span>${T('Uso mis datos solo para emitir y enviarte las entradas.')} <a href="/revista/?privacidad=1" target="_blank" rel="noopener">${T('Privacidad')}</a></span></label>
      <p class="en28e" id="en28e" role="alert"></p><button type="button" class="lk" data-atras29>${T('Cambiar entradas')}</button></div>
      ${barra(tot > 0 ? T('Ir a pagar') : T('Conseguir entradas'), 'type="submit" id="en28go"')}`}</form>`);
    const f = $('#en28form');
    f.addEventListener('change', ev => { if (ev.target.name === 'tipo') { t = tipos.find(o => String(o.id) === ev.target.value); pinta() } });
    f.addEventListener('click', ev => { const b = ev.target.closest('[data-q]'); if (b) { n += +b.dataset.q; pinta() } if (ev.target.closest('[data-atras29]')) { dat.nombre = f.nombre.value; dat.email = f.email.value; paso = 1; pinta() } });
    f.addEventListener('submit', ev => {
      ev.preventDefault(); if (paso === 1) { paso = 2; pinta(); setTimeout(() => $('#en28form [name=nombre]')?.focus(), 380); return }
      const err = $('#en28e'), go = $('#en28go'), txt = go.textContent; err.textContent = '';
      if (!f.nombre.value.trim()) { err.textContent = T('Escribe tu nombre y apellido.'); f.nombre.focus(); return }
      if (!f.email.checkValidity()) { err.textContent = T('Revisa el correo: ahí te llegan las entradas.'); f.email.focus(); return }
      if (!f.acepto.checked) { err.textContent = T('Marca la casilla de privacidad para seguir.'); f.acepto.focus(); return }
      go.disabled = true; go.textContent = T('Un momento…');
      fetch(EN_API + 'comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: e.id, tipo: t.id, n, nombre: f.nombre.value, email: f.email.value, acepto: true, web: f.web.value }) })
        .then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
          if (!ok || !j.ok) throw new Error(j.message || T('No se ha podido completar la compra. Prueba de nuevo.'));
          track('entrada-compra', String(e.id));
          if (j.pago) { location.href = j.pago; return }
          store.set('foco.entradas', [...(j.entradas || []), ...misEntradas()].slice(0, 40));
          EN = null; const mail = f.email.value; renderEntradas();
          openSheet(`<div class="cp29 fin29"><header><h2 id="s-title">${T('Nos vemos allí')}</h2><p>${T('Tus entradas están en esta app y en')} <b>${esc(mail)}</b>.</p></header>${(j.entradas || []).map(ticket29).join('')}<p class="note">${T('Toca una entrada para abrirla en grande en la puerta.')}</p></div>`);
        }).catch(x => { err.textContent = x.message || T('No se ha podido completar la compra. Prueba de nuevo.'); go.disabled = false; go.textContent = txt });
    });
  };
  pinta();
}

/* ---------- toques ---------- */
document.addEventListener('click', ev => {
  const q = s => ev.target.closest(s); let b;
  if (b = q('[data-fv29]')) { const id = b.dataset.fv29, a = favev(), on = !a.includes(id); store.set('foco.favev', on ? [id, ...a].slice(0, 100) : a.filter(x => x !== id)); $$(`[data-fv29="${CSS.escape(id)}"]`).forEach(x => x.setAttribute('aria-pressed', on)); toast(on ? T('Guardado en Tú') : T('Quitado de tus guardados')); if (location.hash === '#guardados') renderTu(); return }
  if (b = q('[data-ev29]')) { const x = catalogo29().find(c => c.id === b.dataset.ev29); if (x) { ficha29(x, b.dataset.ses); track('evento', x.id) } return }
  if (b = q('[data-busca29]')) return ir29('todo', true);
  if (b = q('[data-ir29]')) return ir29(b.dataset.ir29);
  if (b = q('[data-en]')) { const e = (EN || []).find(x => String(x.id) === b.dataset.en); if (e) enComprar(e); return }
  if (b = q('[data-sale29]')) return track('entradas', b.dataset.sale29);
  if (b = q('[data-cal29]')) { const [i, s] = b.dataset.cal29.split('|'), x = catalogo29().find(c => c.id === i), d = x?.ses.find(o => o.id === s); if (d) ics({ id: s, t: x.n, f: d.f, h: d.h || '21:00', d: [x.lugar, x.a].filter(Boolean).join(', '), lugar: x.lugar, a: x.a, b: x.b, bcn: true }); return }
  if (b = q('[data-comp29]')) { const u = location.href.split('#')[0].split('?')[0] + '#entrada-' + b.dataset.comp29, e = EN.find(x => String(x.id) === b.dataset.comp29); if (navigator.share && !EMBED) navigator.share({ title: e?.t, url: u }).catch(() => {}); else copiar26(u, T('Enlace copiado')) }
});
{
  const _r = route; route = () => { _r(); if (location.hash.slice(1) === 'entradas') renderEntradas() };
  const _dp = deep; deep = () => { const h = location.hash.slice(1), m = /^entrada-(\d+)$/.exec(h); if (h === 'agenda') return ir29('todo'); if (!m) return _dp(); enCargar().then(() => { const x = catalogo29().find(c => c.id === 'foco-' + m[1]); history.replaceState(null, '', '#entradas'); route(); if (x) ficha29(x) }) };
  const _rn = renderNoche; renderNoche = () => { _rn(); try { portada29() } catch (e) { console.error('portada29', e) } };
  const _rt = renderTu; renderTu = () => { _rt();
    const g = favev().map(id => catalogo29().find(x => x.id === id)).filter(Boolean).map(x => ({ x, s: sesiones29(x) })).filter(r => r.s.length), t = $('#tu26'); if (!t) return;
    t.insertAdjacentHTML('afterbegin', enMias()); $('#favs').hidden = !favs.size && (g.length || misEntradas().length); if (g.length) t.insertAdjacentHTML('beforeend', `<h3 class="sh">${T('Eventos guardados')}</h3>${g.map(fila29).join('')}`) };
  $('#ahora').addEventListener('click', e => { if (e.target.closest('[data-ah="agenda"]')) { e.stopImmediatePropagation(); ir29('hoy') } }, true);
  enCargar().then(() => { if (EN.length && EV.length) { portada29(); if (location.hash === '#entradas') renderEntradas() } });
}

load().then(() => { if (LANG !== 'es') trNode(document.body); renderNoche(); renderPlanes(); renderExplorar(); renderRevistaArts(); route(); deep(); metroBanner() ; init25(); init26() }).catch(err => { $('#agenda').innerHTML = '<p class="empty">No se han podido cargar los datos. Revisa la conexión.</p>'; console.error(err) });
addEventListener('hashchange', route);
if ('serviceWorker' in navigator && !EMBED && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
