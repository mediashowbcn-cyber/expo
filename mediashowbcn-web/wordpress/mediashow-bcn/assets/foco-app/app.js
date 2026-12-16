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

async function load() {
  const [l, e, p] = await Promise.all([
    fetch(url('locales')).then(r => r.json()),
    fetch(url('eventos')).then(r => r.ok ? r.json() : []).catch(() => []),
    fetch(url('planes')).then(r => r.ok ? r.json() : []).catch(() => []),
    fetch(url('metro')).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { MT = Array.isArray(a) ? a : [] }),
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
  const evs = EV.filter(e => e.f >= a && e.f <= b && (!selTipo || (selTipo === 'gratis' ? isFree(e) : byId(e.l) && groupOf(byId(e.l).c).id === selTipo)));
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
  const l = byId(ev.l), txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FOCO//App//ES', 'BEGIN:VEVENT', `UID:${ev.id}@foco`, `DTSTART;TZID=Europe/Madrid:${f(d)}`, `DTEND;TZID=Europe/Madrid:${f(e)}`, `SUMMARY:${ev.t}`, `LOCATION:${l ? l.n + (l.a ? ', ' + l.a : '') : 'Barcelona'}`, `DESCRIPTION:${(ev.d || 'Plan de la app FOCO').replace(/\n/g, ' ')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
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
  const f = { ...basemaps.namedFlavor('dark') };
  Object.assign(f, { background: '#2a2930', earth: '#2f2e35', water: '#1e3442', buildings: '#3b3a42', pedestrian: '#34333a',
    park_a: '#2c3a31', park_b: '#2f4034', wood_a: '#2c3a31', wood_b: '#2f4034', beach: '#3a3630', sand: '#3a3630',
    other: '#45444c', minor_a: '#4a4951', minor_b: '#4a4951', minor_service: '#403f47', link: '#57555d', major: '#5d5b63', highway: '#7a6a62',
    railway: '#55535b', boundaries: '#5a5862' });
  return f;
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
    const protocol = new pmtiles.Protocol(); protocol.add(tiles);
    maplibregl.addProtocol('pmtiles', protocol.tile);
    const style = {
      version: 8, glyphs: 'fglyph://{fontstack}/{range}', sprite: BASE + 'map/sprites/dark',
      sources: { protomaps: { type: 'vector', url: 'pmtiles://' + tiles.source.getKey(), attribution: '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://protomaps.com">Protomaps</a>' } },
      layers: basemaps.layers('protomaps', flavor(), { lang: 'es' })
    };
    map = new maplibregl.Map({ container: 'map', style, center: [2.172, 41.389], zoom: RM ? 13.6 : 12.6, minZoom: 11.5, maxZoom: 18.5, maxBounds: [[2.03, 41.30], [2.28, 41.48]], attributionControl: { compact: true }});
    map.on('load', () => {
      $('#mapload').hidden = true;
      const lbl = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
      map.addLayer({ id: 'edificios-3d', type: 'fill-extrusion', source: 'protomaps', 'source-layer': 'buildings', minzoom: 14.5,
        paint: { 'fill-extrusion-color': '#45434c', 'fill-extrusion-height': ['coalesce', ['get', 'height'], 12], 'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, .85] } }, lbl);
      addPinIcons(); map.addSource('v', { type: 'geojson', data: venuesGeo() });
      map.addLayer({ id: 'cl', type: 'circle', source: 'v', filter: ['has', 'point_count'], paint: { 'circle-color': '#E65837', 'circle-opacity': .92, 'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 26], 'circle-stroke-width': 3, 'circle-stroke-color': 'rgba(230,88,55,.35)' } });
      map.addLayer({ id: 'cl-n', type: 'symbol', source: 'v', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Medium'], 'text-size': 13 }, paint: { 'text-color': '#fff' } });
      // v11: iconos por tipo de sitio con su nombre; si se pisan, el mapa esconde los menos importantes (FOCO primero)
      map.addLayer({ id: 'pt', type: 'symbol', source: 'v', filter: ['!', ['has', 'point_count']], layout: { 'icon-image': ['concat', 'g-', ['get', 'grp']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 12, .62, 15, .9, 17, 1], 'icon-allow-overlap': ['step', ['zoom'], false, 15.6, true], 'icon-padding': 1, 'symbol-sort-key': ['get', 'sk'],
        'text-field': ['step', ['zoom'], '', 13.4, ['case', ['==', ['get', 'foco'], 1], ['get', 'n'], ''], 14.8, ['get', 'n']], 'text-font': ['Noto Sans Medium'], 'text-size': 11.5, 'text-offset': [0, 1.25], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9 },
        paint: { 'text-color': '#F6F2EA', 'text-halo-color': '#1B1A1F', 'text-halo-width': 1.6 } });
      map.addLayer({ id: 'pt-n', type: 'symbol', source: 'v', filter: ['==', ['get', 'id'], '__ninguno__'], layout: {} });
      map.addSource('ruta', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'ruta-l', type: 'line', source: 'ruta', filter: ['==', '$type', 'LineString'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#E65837', 'line-width': 4, 'line-dasharray': [1, 1.6] } });
      map.addLayer({ id: 'ruta-p', type: 'circle', source: 'ruta', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 13, 'circle-color': '#E65837', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
      map.addLayer({ id: 'ruta-n', type: 'symbol', source: 'ruta', filter: ['==', '$type', 'Point'], layout: { 'text-field': ['get', 'i'], 'text-font': ['Noto Sans Medium'], 'text-size': 14, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
      map.addLayer({ id: 'ruta-t', type: 'symbol', source: 'ruta', filter: ['==', '$type', 'Point'], layout: { 'text-field': ['get', 'lab'], 'text-font': ['Noto Sans Medium'], 'text-size': 12.5, 'text-anchor': 'left', 'text-offset': [1.5, 0], 'text-allow-overlap': true }, paint: { 'text-color': '#F6F2EA', 'text-halo-color': '#1B1A1F', 'text-halo-width': 2 } });
      map.addSource('dim', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[1.9, 41.2], [2.4, 41.2], [2.4, 41.6], [1.9, 41.6], [1.9, 41.2]]] } } });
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
    x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fillStyle = COL[g.id]; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1B1A1F'; x.stroke();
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
function skyFor(h) { // del atardecer a la madrugada
  const t = Math.min(1, Math.max(0, (h - 19) / 4)), dawn = Math.max(0, (h - 28.5) / 1.5);
  const mix = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - k) + parseInt(b.slice(1 + i, 3 + i), 16) * k).toString(16).padStart(2, '0')).join('');
  const sky = dawn ? mix('#0b0a14', '#5a4a7a', dawn) : mix('#5b3d6e', '#0b0a14', t), hor = dawn ? mix('#2a1f2e', '#e08a5a', dawn) : mix('#e0784a', '#2a1f2e', t);
  return { sky, hor, bld: dawn ? mix('#3a3842', '#5a5260', dawn) : mix('#5a4c58', '#3a3842', t) };
}
function paintHour() {
  if (!map?.getSource('amb')) return; const h = clockH;
  const pts = mapPts();
  map.getSource('amb').setData({ type: 'FeatureCollection', features: pts.map(l => ({ type: 'Feature', properties: { w: actOf(l, h) }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } })) });
  map.getSource('faros').setData(hexes(pts.filter(l => l.foco || actOf(l, h) > .55), 9, l => 14 + Math.round(actOf(l, h) * 80)));
  const s = skyFor(h); try { map.setSky({ 'sky-color': s.sky, 'horizon-color': s.hor, 'fog-color': '#1b1a1f', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .85, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 12, 1, 17, .4] }) } catch {}
  if (map.getLayer('edificios-3d')) map.setPaintProperty('edificios-3d', 'fill-extrusion-color', s.bld);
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
const badge = l => `<i class="lb" style="--lc:${LCOL[l] || '#888'}">${esc(l)}</i>`;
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
  map.addLayer({ id: 'pie-n', type: 'symbol', source: 'pie', layout: { 'symbol-placement': 'line', 'text-field': ['get', 'm'], 'text-font': ['Noto Sans Medium'], 'text-size': 11 }, paint: { 'text-color': '#F6F2EA', 'text-halo-color': '#1B1A1F', 'text-halo-width': 1.4 } });
  // pines patrocinados (anuncios.json con tipo «pin» y lat/lon)
  const pins = ADS.filter(a => adOn(a) && a.tipo === 'pin' && a.lat && a.lon);
  map.addSource('pins', { type: 'geojson', data: { type: 'FeatureCollection', features: pins.map((a, i) => ({ type: 'Feature', properties: { i, t: a.marca || a.titulo || '' }, geometry: { type: 'Point', coordinates: [+a.lon, +a.lat] } })) } });
  map.addLayer({ id: 'pins-c', type: 'circle', source: 'pins', paint: { 'circle-radius': 9, 'circle-color': '#F2B84B', 'circle-stroke-width': 3, 'circle-stroke-color': '#1B1A1F' } });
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

load().then(() => { if (LANG !== 'es') trNode(document.body); renderNoche(); renderPlanes(); renderExplorar(); renderRevistaArts(); route(); deep(); metroBanner() }).catch(err => { $('#agenda').innerHTML = '<p class="empty">No se han podido cargar los datos. Revisa la conexión.</p>'; console.error(err) });
addEventListener('hashchange', route);
if ('serviceWorker' in navigator && !EMBED && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
