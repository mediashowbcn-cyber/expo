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

let L = [], EV = [], PL = [], ADS = [];
let favs = new Set(store.get('foco.favs', []));
const byId = id => L.find(l => l.id === id);

/* ---------- fechas (hora local) ---------- */
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) };
const today = new Date(); today.setHours(0, 0, 0, 0);
const cap = s => s[0].toUpperCase() + s.slice(1);
const fmtLong = d => cap(d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));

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
    fetch(url('anuncios')).then(r => r.ok ? r.json() : []).catch(() => []).then(a => { ADS = Array.isArray(a) ? a : [] })]);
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
function adSlot(place, wide) {
  const list = adsFor(place), a = list.length ? list[(adTurn++ + today.getDate()) % list.length] : null;
  if (a) {
    const href = esc(utm(a.url || '#', a, place)), media = a.tipo === 'video' && a.video
      ? `<video src="${esc(a.video)}" ${a.img ? `poster="${esc(a.img)}"` : ''} muted playsinline loop preload="none" data-autoplay></video>` : a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy">` : '';
    return `<a class="ad ad-${esc(a.tipo || 'nativo')}${wide ? ' wide' : ''}" href="${href}" target="_blank" rel="noopener sponsored" data-ad="${esc(a.id)}"><span class="adl">Publicidad · ${esc(a.marca)}</span>${media ? `<div class="am">${media}</div>` : ''}<div class="at"><b>${esc(a.t)}</b>${a.d ? `<p>${esc(a.d)}</p>` : ''}<span class="acta">${esc(a.cta || 'Ver más')}</span></div></a>`;
  }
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
const TIPOS = [['', 'Todo'], ['salas', 'Música y clubs'], ['cocteles', 'Copas'], ['bares', 'Bares y vinos'], ['cenar', 'Cenar']];
function renderNoche() {
  $('#hoy').textContent = fmtLong(today);
  const h = new Date().getHours();
  $('#saludo').textContent = h < 6 ? 'todavía es de noche' : h < 14 ? 'esto es lo de esta noche' : h < 20 ? 'la noche se prepara' : 'la ciudad ya se ha apagado';
  const hero = REAL.find(e => fromKey(e.f) >= today) || REAL[REAL.length - 1], hd = fromKey(hero.f), days = Math.round((hd - today) / 864e5);
  const vid = !RM && !(navigator.connection && navigator.connection.saveData);
  $('#hero').innerHTML = `<img src="${hero.img}" alt="">${vid ? '<video class="hv" src="vid/noche.mp4" poster="vid/noche.jpg" muted playsinline loop autoplay preload="metadata" aria-hidden="true"></video>' : ''}<div class="in"><span class="tag">${days > 0 ? `Faltan ${days} días` : days === 0 ? 'Hoy' : 'FOCO'}</span><h2>${esc(hero.t)}</h2><p>${esc(fmtLong(hd))} · ${esc(hero.d)}</p></div>`;
  $('#hero').onclick = () => openEvent(hero);
  const hv = $('#hero .hv'); if (hv) { hv.addEventListener('playing', () => hv.classList.add('ok'), { once: true }); hv.play().catch(() => {}) }
  const wd = today.getDay();
  $('#noche-planes').innerHTML = [...PL.slice(wd % PL.length), ...PL.slice(0, wd % PL.length)].map(planCard).join('');
  $('#ad-noche').innerHTML = adSlot('noche', true);
  const up = EV.filter(e => e.f >= dayKey(today)).slice(0, 8);
  const tk = up.map(e => { const l = byId(e.l); return `<span>${esc(e.f === dayKey(today) ? 'Hoy' : DIAS[fromKey(e.f).getDay()])} ${esc(e.h)} · ${esc(e.t)}${l ? ' · ' + esc(l.n) : ''}</span>` }).join('<i>✦</i>');
  $('#ticker').innerHTML = up.length ? `<div class="tk">${tk}<i>✦</i>${tk}<i>✦</i></div>` : '';
  $('#dias').innerHTML = WHEN.map(([k, n]) => `<button class="chip" role="tab" type="button" aria-selected="${selWhen === k}" data-w="${k}">${n}</button>`).join('');
  $('#tipos').innerHTML = TIPOS.map(([k, n]) => `<button class="chip sm" type="button" aria-pressed="${selTipo === k}" data-t="${k}">${n}</button>`).join('');
  const [a, b] = whenRange(selWhen).map(dayKey);
  const evs = EV.filter(e => e.f >= a && e.f <= b && (!selTipo || (byId(e.l) && groupOf(byId(e.l).c).id === selTipo)));
  let lastF = '';
  let nI = 0;
  $('#agenda').innerHTML = evs.length ? evs.map(e => { const adh = ++nI === 4 ? adSlot('agenda') : ''; const l = byId(e.l), head = a !== b && e.f !== lastF ? `<h4 class="dayh">${esc(fmtLong(fromKey(e.f)))}</h4>` : ''; lastF = e.f; return `${head}<div class="slot" role="button" tabindex="0" data-e="${esc(e.id)}"><time>${esc(e.h)}</time><div><h3>${esc(e.t)}</h3><p>${l ? esc(l.n) + ' · ' + esc(l.b) : esc(e.d || '')}</p><div class="tags">${l ? `<span class="tag dim">${esc(groupOf(l.c).n)}</span>` : ''}${e.ex ? '<span class="tag ex">Ejemplo</span>' : '<span class="tag">FOCO</span>'}</div></div></div>${adh}` }).join('') : '<p class="empty">No hay planes con esos filtros. Prueba con «7 días» o «Todo».</p>';
  renderParaTi(); fillAds($('#v-noche')); reveal($('#v-noche'));
}
$('#dias').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) { selWhen = b.dataset.w; renderNoche() } });
$('#tipos').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { selTipo = b.dataset.t; renderNoche() } });

/* ---------- PARA TI (gustos, como Fever) ---------- */
const GUSTOS = [['salas', 'Música en directo y clubs'], ['cocteles', 'Cócteles'], ['bares', 'Bares y vinos'], ['cenar', 'Cenar tarde'], ['cafes', 'Cafés'], ['otros', 'Vinilos']];
let gustos = store.get('foco.gustos', null);
function renderParaTi() {
  const el = $('#parati');
  if (!gustos) { el.innerHTML = `<div class="gust"><h4>¿Qué te gusta?</h4><p>Elige y te enseñamos primero lo tuyo.</p><div class="chips wrap">${GUSTOS.map(([k, n]) => `<button class="chip" type="button" aria-pressed="false" data-g="${k}">${n}</button>`).join('')}</div><button class="btn" type="button" id="gok">Listo</button></div>`; return }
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
  $('#shelves').innerHTML = `<h3 class="sh">Listas FOCO<small>Lo mejor, por temas</small></h3><div class="rail lists">${LISTAS.map(x => `<button class="lc" type="button" data-list="${x.id}"><img src="img/${x.img}-720.webp" alt="" loading="lazy"><span><b>${esc(x.t)}</b><small>${x.f().length} sitios</small></span></button>`).join('')}</div>` +
    adSlot('explorar', true) +
    `<h3 class="sh">Guías de barrio<small>${bars.length} barrios</small></h3><div class="chips wrap">${bars.map(([b, n]) => `<button class="chip" type="button" data-barrio="${esc(b)}">${esc(b)} <small>${n}</small></button>`).join('')}</div>` +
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
  const sh = e.target.closest('[data-share]'); if (sh) { const [k, id] = sh.dataset.share.split(':'); const o = k === 'l' ? byId(id) : k === 'p' ? PL.find(p => p.id === id) : EV.find(x => x.id === id); share(o.n || o.t, k === 'l' ? `${o.c} en ${o.b}, en la app FOCO` : (o.d || 'Plan en la app FOCO'), k === 'p' ? '#planes' : ''); return }
  const ca = e.target.closest('[data-ics]'); if (ca) { ics(EV.find(x => x.id === ca.dataset.ics)); return }
  const mb = e.target.closest('[data-mapb]'); if (mb) { closeSheet(); location.hash = 'mapa'; const n = L.filter(l => l.b === mb.dataset.mapb && l.lat); let tries = 0; const go = () => { if (map && map.getSource('v') && n.length) map.fitBounds(n.reduce((b, l) => b.extend([l.lon, l.lat]), new maplibregl.LngLatBounds([n[0].lon, n[0].lat], [n[0].lon, n[0].lat])), { padding: { top: 120, bottom: 200, left: 40, right: 40 }, maxZoom: 16 }); else if (tries++ < 60) setTimeout(go, 400) }; setTimeout(go, 300); return }
  const r = e.target.closest('[data-route]'); if (r) { closeSheet(); location.hash = 'mapa'; showRoute(PL.find(p => p.id === r.dataset.route)); return }
  const p = e.target.closest('[data-plan]'); if (p) { openPlan(PL.find(x => x.id === p.dataset.plan)); return }
  const b = e.target.closest('[data-l]'); if (b) openLocal(byId(b.dataset.l));
});
document.addEventListener('keydown', e => { const b = e.target.closest('li[data-l]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLocal(byId(b.dataset.l)) } });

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
let map = null, mapCat = '', mapStarted = false, sel = null;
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
  return { type: 'FeatureCollection', features: L.filter(l => l.lat && (!mapCat || groupOf(l.c).id === mapCat)).map(l => ({ type: 'Feature', id: L.indexOf(l), properties: { id: l.id, n: l.n, foco: l.foco ? 1 : 0 }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } })) };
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
    const raw = await fetchProgress('map/bcn.pmtiles.txt', (g, t) => { $('#mapbar').style.width = Math.min(100, g / t * 100) + '%'; $('#maptxt').textContent = `Cargando el mapa de Barcelona… ${(g / 1e6).toFixed(1)} de ${(t / 1e6).toFixed(1)} MB` });
    const buf = b64(raw);
    maplibregl.addProtocol('fglyph', async p => { const [, f, r] = p.url.match(/^fglyph:\/\/([^/]+)\/(.+)$/); const n = decodeURIComponent(f).split(',')[0].replace(/ /g, '-'); return { data: b64(await (await fetch(BASE + 'map/fonts/' + n + '/' + r + '.pbf.txt')).arrayBuffer()) } });
    const src = { getKey: () => 'bcn', getBytes: async (off, len) => ({ data: buf.slice(off, off + len) }) };
    const protocol = new pmtiles.Protocol(); protocol.add(new pmtiles.PMTiles(src));
    maplibregl.addProtocol('pmtiles', protocol.tile);
    const style = {
      version: 8, glyphs: 'fglyph://{fontstack}/{range}', sprite: BASE + 'map/sprites/dark',
      sources: { protomaps: { type: 'vector', url: 'pmtiles://bcn', attribution: '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://protomaps.com">Protomaps</a>' } },
      layers: basemaps.layers('protomaps', flavor(), { lang: 'es' })
    };
    map = new maplibregl.Map({ container: 'map', style, center: [2.172, 41.389], zoom: 13.6, minZoom: 11.5, maxZoom: 18.5, maxBounds: [[2.03, 41.30], [2.28, 41.48]], attributionControl: { compact: true }});
    map.on('load', () => {
      $('#mapload').hidden = true;
      const lbl = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
      map.addLayer({ id: 'edificios-3d', type: 'fill-extrusion', source: 'protomaps', 'source-layer': 'buildings', minzoom: 14.5,
        paint: { 'fill-extrusion-color': '#45434c', 'fill-extrusion-height': ['coalesce', ['get', 'height'], 12], 'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, .85] } }, lbl);
      map.addSource('v', { type: 'geojson', data: venuesGeo(), cluster: true, clusterRadius: 38, clusterMaxZoom: 14 });
      map.addLayer({ id: 'cl', type: 'circle', source: 'v', filter: ['has', 'point_count'], paint: { 'circle-color': '#E65837', 'circle-opacity': .92, 'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 26], 'circle-stroke-width': 3, 'circle-stroke-color': 'rgba(230,88,55,.35)' } });
      map.addLayer({ id: 'cl-n', type: 'symbol', source: 'v', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Medium'], 'text-size': 13 }, paint: { 'text-color': '#fff' } });
      map.addLayer({ id: 'pt', type: 'circle', source: 'v', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': ['case', ['boolean', ['feature-state', 'sel'], false], '#ffffff', ['==', ['get', 'foco'], 1], '#E65837', '#F6F2EA'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 5, 16, 9], 'circle-stroke-width': 2, 'circle-stroke-color': ['case', ['boolean', ['feature-state', 'sel'], false], '#E65837', '#1B1A1F'] } });
      map.addLayer({ id: 'pt-n', type: 'symbol', source: 'v', filter: ['!', ['has', 'point_count']], minzoom: 14.8, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-offset': [0, 1.3], 'text-anchor': 'top', 'text-optional': true }, paint: { 'text-color': '#F6F2EA', 'text-halo-color': '#1B1A1F', 'text-halo-width': 1.6 } });
      map.addSource('ruta', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'ruta-l', type: 'line', source: 'ruta', filter: ['==', '$type', 'LineString'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#E65837', 'line-width': 4, 'line-dasharray': [1, 1.6] } });
      map.addLayer({ id: 'ruta-p', type: 'circle', source: 'ruta', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 13, 'circle-color': '#E65837', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
      map.addLayer({ id: 'ruta-n', type: 'symbol', source: 'ruta', filter: ['==', '$type', 'Point'], layout: { 'text-field': ['get', 'i'], 'text-font': ['Noto Sans Medium'], 'text-size': 14, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
      map.on('click', 'cl', async e => { const f = e.features[0], z = await map.getSource('v').getClusterExpansionZoom(f.properties.cluster_id); map.easeTo({ center: f.geometry.coordinates, zoom: z + .3 }) });
      map.on('click', 'pt', e => selectVenue(e.features[0].properties.id, true));
      map.on('click', 'ruta-p', e => openLocal(byId(e.features[0].properties.id)));
      for (const id of ['cl', 'pt', 'ruta-p']) { map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', id, () => map.getCanvas().style.cursor = '') }
      if (route.plan) showRoute(route.plan);
    });
    if (!EMBED && 'geolocation' in navigator) {
      const geo = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showUserLocation: true });
      map.addControl(geo, 'top-right'); $('#bloc').hidden = false; $('#bloc').onclick = () => geo.trigger();
      geo.on('geolocate', p => { here = { lat: p.coords.latitude, lon: p.coords.longitude }; renderMapList() });
    }
    renderMapList();
  } catch (err) { console.error(err); $('#maptxt').textContent = 'No se ha podido cargar el mapa. Revisa la conexión.' }
}
let here = null;
function selectVenue(id, open) {
  if (!map) return;
  const i = L.findIndex(l => l.id === id); if (sel !== null) map.setFeatureState({ source: 'v', id: sel }, { sel: false });
  sel = i; map.setFeatureState({ source: 'v', id: i }, { sel: true });
  const l = L[i]; map.easeTo({ center: [l.lon, l.lat], zoom: Math.max(map.getZoom(), 15.5), duration: 600 });
  if (open) openLocal(l);
}
function renderMapList() {
  $('#mapcats').innerHTML = [{ id: '', n: 'Todo' }, ...GROUPS].map(g => `<button class="chip" type="button" aria-pressed="${mapCat === g.id}" data-mc="${g.id}">${esc(g.n)}</button>`).join('');
  let pts = L.filter(l => l.lat && (!mapCat || groupOf(l.c).id === mapCat));
  pts = here ? pts.sort((a, b) => km(here, a) - km(here, b)) : pts.sort((a, b) => b.foco - a.foco);
  $('#nmapa').textContent = `${pts.length} sitios`;
  $('#maplist').innerHTML = `<div class="rail">${pts.slice(0, 40).map(l => `<button class="row" type="button" data-near="${esc(l.id)}"><img src="${esc(imgOf(l))}" alt="" loading="lazy"><div><h4>${esc(l.n)}</h4><p>${here ? `≈ ${walk(here, l)} min · ` : ''}${esc(l.c)} · ${esc(l.b)}</p></div></button>`).join('')}</div>`;
  $('#maplist').hidden = !!route.plan;
}
$('#mapcats').addEventListener('click', e => { const b = e.target.closest('[data-mc]'); if (!b) return; mapCat = b.dataset.mc; map?.getSource('v')?.setData(venuesGeo()); renderMapList() });
$('#maplist').addEventListener('click', e => { const b = e.target.closest('[data-near]'); if (!b) return; const id = b.dataset.near; if (sel !== null && L[sel]?.id === id) openLocal(byId(id)); else selectVenue(id, false) });
$('#b3d').onclick = () => { if (!map) return; const on = map.getPitch() < 10; map.easeTo({ pitch: on ? 58 : 0, bearing: on ? -18 : 0, zoom: on ? Math.max(map.getZoom(), 15.6) : map.getZoom(), duration: 900 }); $('#b3d').setAttribute('aria-pressed', on) };
function showRoute(p) {
  route.plan = p; if (!map || !map.getSource('ruta')) { initMap(); return }
  const st = p.paradas.map(s => byId(s.l)).filter(l => l.lat);
  map.getSource('ruta').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: st.map(l => [l.lon, l.lat]) } }, ...st.map((l, i) => ({ type: 'Feature', properties: { i: String(i + 1), id: l.id }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } }))] });
  const b = new maplibregl.LngLatBounds(); st.forEach(l => b.extend([l.lon, l.lat]));
  map.fitBounds(b, { padding: { top: 120, bottom: 200, left: 60, right: 60 }, maxZoom: 16.2, pitch: 45, duration: 1200 });
  const mins = st.slice(1).reduce((s, l, i) => s + walk(st[i], l), 0);
  $('#routebar').hidden = false; $('#routebar').innerHTML = `<b></b><button type="button" id="rt-open">Ver plan</button><button type="button" id="rt-x" aria-label="Quitar la ruta">✕</button>`;
  $('#routebar b').textContent = `${p.t} · ≈ ${mins} min andando`;
  $('#rt-open').onclick = () => openPlan(p); $('#rt-x').onclick = clearRoute;
  $('#maplist').hidden = true; ['cl', 'cl-n', 'pt', 'pt-n'].forEach(id => map.setLayoutProperty(id, 'visibility', 'none'));
}
function clearRoute() {
  route.plan = null; $('#routebar').hidden = true; $('#maplist').hidden = false;
  if (map?.getSource('ruta')) { map.getSource('ruta').setData({ type: 'FeatureCollection', features: [] }); ['cl', 'cl-n', 'pt', 'pt-n'].forEach(id => map.setLayoutProperty(id, 'visibility', 'visible')); map.easeTo({ pitch: 0, bearing: 0 }) }
}

/* ---------- REVISTA ---------- */
const PAGES = 48, pn = i => String(i).padStart(2, '0');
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

load().then(() => { renderNoche(); renderPlanes(); renderExplorar(); route() }).catch(err => { $('#agenda').innerHTML = '<p class="empty">No se han podido cargar los datos. Revisa la conexión.</p>'; console.error(err) });
addEventListener('hashchange', route);
if ('serviceWorker' in navigator && !EMBED && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
