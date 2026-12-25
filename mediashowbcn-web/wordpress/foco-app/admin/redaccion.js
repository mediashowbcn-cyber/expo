/* FOCO v26 · Panel de la redacción. Formularios sobre /wp-json/foco/v26/admin/ (con el nonce de WordPress). */
(() => {
  const C = window.FOCO26, api = wp.apiFetch, root = document.getElementById('foco26');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hoy = () => new Date().toISOString().slice(0, 10);
  let E = null, col = 'noticias', items = [], q = '', edit = null, dirty = false, cintaEv = true;

  const CATS = ['Sala / club', 'Espacio de eventos', 'Teatro / espacio', 'Cine / cultura', 'Coctelería', 'Bar', 'Bar de vinos', 'Bar / restaurante', 'Restaurante', 'Mercado', 'Café', 'Café / galería', 'Hotel', 'Hostel', 'Tienda de discos', 'Tatuaje'];
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const LOC = () => E.locales.map(l => [l.id, `${l.n} · ${l.b}`]);
  /* cada colección: nombre, ayuda, cómo se ve en la lista y sus campos */
  const COLS = {
    noticias: { n: 'Noticias', h: 'Salen arriba del todo en «Hoy» y en Revista › Noticias. Las de menos de 7 días llevan la etiqueta «Nuevo».', t: x => x.t, s: x => `${x.f || 'sin fecha'} · ${x.cta || ''}`, img: x => x.img, orden: (a, b) => (b.f || '').localeCompare(a.f || ''),
      f: [['t', 'Titular', 'text', { req: 1 }], ['f', 'Fecha', 'date', { def: hoy }], ['d', 'Texto', 'area'], ['img', 'Foto', 'img'], ['cta', 'Texto del botón', 'text', { ph: 'Leer más' }], ['accion', 'Qué hace el botón', 'accion']] },
    cinta: { n: 'Cinta de abajo', h: 'Los mensajes que pasan de derecha a izquierda abajo del todo en «Hoy». Salen primero, por orden; los que tienen botón se pueden tocar. Fuera de sus fechas no salen.', t: x => x.t, s: x => `${x.desde || '…'} → ${x.hasta || '…'}${(x.dias || []).length ? ' · solo algunos días' : ''}${x.accion ? ' · con enlace' : ''}`, img: () => '',
      f: [['t', 'Mensaje', 'text', { req: 1, ph: 'Ya en la calle FOCO Nº 01 · gratis en 120 locales' }], ['accion', 'Al tocarlo (opcional)', 'accion'], ['desde', 'Desde', 'date'], ['hasta', 'Hasta', 'date'], ['dias', 'Solo estos días de la semana', 'dias']] },
    redes: { n: 'Redes de FOCO', h: 'Los perfiles oficiales de FOCO. Salen en el bloque «Síguenos» de la app (pestaña Tú, Revista y al final de cada artículo). Pon solo cuentas que existan y sean vuestras; sin ninguna, el bloque no sale.', t: x => (({ instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', x: 'X', youtube: 'YouTube', threads: 'Threads', telegram: 'Telegram', whatsapp: 'Canal de WhatsApp', spotify: 'Spotify' })[x.red] || x.red) + (x.t ? ' · ' + x.t : ''), s: x => x.u || '', img: () => '',
      f: [['red', 'Red', 'sel', { req: 1, o: [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['facebook', 'Facebook'], ['x', 'X'], ['youtube', 'YouTube'], ['threads', 'Threads'], ['telegram', 'Telegram'], ['whatsapp', 'Canal de WhatsApp'], ['spotify', 'Spotify']] }], ['u', 'Enlace del perfil', 'url', { req: 1 }], ['t', 'Nombre que se ve (opcional)', 'text', { ph: '@usuario' }]] },
    chollos: { n: 'Chollos y experiencias', h: 'Ofertas reales con precio. Salen en la pestaña Chollos, en el mapa (con «€») y en la portada del barrio. Se ocultan solos al pasar la fecha «hasta».', t: x => x.t, s: x => `${x.precio || ''}${x.antes ? ' (antes ' + x.antes + ')' : ''} · ${x.hasta ? 'hasta ' + x.hasta : 'sin fecha de fin'}`, img: x => x.img,
      f: [['t', 'Título', 'text', { req: 1, ph: 'Menú de noche para dos con vino' }], ['tipo', 'Tipo', 'sel', { o: [['cena', 'Cena'], ['copas', 'Copas'], ['musica', 'Música y fiesta'], ['experiencia', 'Experiencia'], ['privada', 'Fiesta privada']] }], ['l', 'Local (si es de un local de la guía)', 'local'], ['de', 'Lo ofrece (si no es un local de la guía)', 'text'], ['d', 'Descripción', 'area'], ['inc', 'Qué incluye (etiquetas separadas por comas)', 'text', { ph: '2 copas, Entrada, DJ' }], ['para', 'Para cuántas personas', 'text', { ph: '2' }], ['precio', 'Precio', 'text', { ph: '35 €' }], ['antes', 'Precio normal (para tacharlo)', 'text', { ph: '50 €' }], ['desde', 'Desde', 'date'], ['hasta', 'Hasta', 'date'], ['dias', 'Solo estos días de la semana', 'dias'], ['u', 'Enlace para reservar', 'url'], ['wa', 'O mensaje de WhatsApp a Media Show BCN', 'text'], ['cod', 'Código de descuento', 'text'], ['img', 'Foto', 'img'], ['dest', 'Destacado de pago: sale el primero, con la etiqueta «Destacado»', 'bool']] },
    locales: { n: 'Locales', h: 'La guía de sitios: mapa, Explorar, barrios y planes. Si no conoces el sitio, no lo añadas: todo lo de la guía tiene que ser verificable.', t: x => x.n, s: x => `${x.c || ''} · ${x.b || ''}${x.foco ? ' · En FOCO Nº 01' : ''}`, img: x => x.img, orden: (a, b) => (a.n || '').localeCompare(b.n || ''),
      f: [['n', 'Nombre', 'text', { req: 1 }], ['c', 'Tipo', 'sel', { o: CATS.map(c => [c, c]) }], ['b', 'Barrio', 'text', { ph: 'Gràcia' }], ['a', 'Dirección', 'text'], ['pos', 'Posición en el mapa', 'mapa'], ['t', 'Teléfono', 'text'], ['w', 'Web', 'url'], ['ig', 'Instagram', 'text', { ph: '@local' }], ['img', 'Foto (del propio local, con permiso)', 'img'], ['foco', 'Sale en la revista', 'bool'], ['f', 'Fuente de los datos', 'text', { ph: 'Web oficial' }], ['id', 'Identificador (no se cambia)', 'text', { ro: 1 }]] },
    planes: { n: 'Planes', h: 'Rutas de varias paradas para la pestaña Planes y el mapa.', t: x => x.t, s: x => `${x.para || ''} · ${(x.paradas || []).length} paradas · ${x.dur || ''}`, img: x => x.img ? `${C.app}img/${x.img}-720.webp` : '',
      f: [['t', 'Título', 'text', { req: 1 }], ['d', 'Descripción', 'area'], ['para', 'Para', 'text', { ph: 'En pareja' }], ['precio', 'Precio', 'sel', { o: [['€', '€'], ['€€', '€€'], ['€€€', '€€€']] }], ['dur', 'Duración', 'text', { ph: '4 h' }], ['img', 'Imagen', 'imgapp'], ['paradas', 'Paradas', 'paradas']] },
    anuncios: { n: 'Anuncios', h: 'Publicidad de marcas: siempre sale marcada como «Publicidad». Usa las fechas para que se apaguen solos.', t: x => `${x.marca || ''} · ${x.t || x.titulo || ''}`, s: x => `${x.tipo || ''} · ${(x.donde || []).join(', ')} · ${x.desde || '…'} → ${x.hasta || '…'}`, img: x => x.img,
      f: [['marca', 'Marca', 'text', { req: 1 }], ['tipo', 'Formato', 'sel', { o: [['nativo', 'Nativo'], ['banner', 'Banner'], ['video', 'Vídeo'], ['lista', 'Patrocina una lista'], ['pin', 'Pin en el mapa'], ['contraportada', 'Contraportada de la revista']] }], ['t', 'Titular', 'text'], ['d', 'Texto', 'area'], ['img', 'Imagen', 'img'], ['video', 'Vídeo (mp4)', 'url'], ['url', 'Enlace', 'url'], ['cta', 'Texto del botón', 'text'], ['donde', 'Dónde sale', 'multi', { o: [['noche', 'Hoy'], ['agenda', 'Agenda'], ['planes', 'Planes'], ['explorar', 'Explorar'], ['local', 'Ficha de local'], ['revista', 'Revista']] }], ['lista', 'Lista patrocinada (id)', 'text'], ['desde', 'Desde', 'date'], ['hasta', 'Hasta', 'date'], ['pos', 'Posición (solo pin)', 'mapa']] },
    destacados: { n: 'Destacados', h: 'Locales que salen primero con la etiqueta «Destacado · Publicidad» (local destacado de pago).', t: x => (E.locales.find(l => l.id === x.l) || {}).n || x.l, s: x => x.hasta ? 'hasta ' + x.hasta : 'sin fecha de fin', img: () => '',
      f: [['l', 'Local', 'local', { req: 1 }], ['hasta', 'Hasta', 'date']] },
    eventos: { n: 'Eventos publicados', h: 'La agenda que sale en la app (además de los que llegan por el formulario y apruebas en «Pendientes»).', t: x => x.t, s: x => `${x.f || ''} ${x.h || ''} · ${(E.locales.find(l => l.id === x.l) || {}).n || 'sin local'}${x.rep ? ' · cada semana' : ''}`, img: () => '', orden: (a, b) => ((a.f || '') + (a.h || '')).localeCompare((b.f || '') + (b.h || '')),
      f: [['t', 'Título', 'text', { req: 1 }], ['l', 'Local', 'local'], ['f', 'Fecha', 'date', { req: 1, def: hoy }], ['h', 'Hora', 'time', { req: 1, def: () => '22:00' }], ['d', 'Descripción', 'area'], ['p', 'Precio', 'text', { ph: 'Gratis / 12 €' }], ['u', 'Entradas o más info', 'url'], ['rep', 'Se repite cada semana', 'bool'], ['hasta', 'Repetir hasta', 'date']] },
  };

  /* ---------- estructura ---------- */
  async function start() {
    try { E = await api({ path: C.api + 'estado' }) } catch (e) { root.innerHTML = `<div class="notice notice-error"><p>No se ha podido abrir el panel: ${esc(e.message)}</p></div>`; return }
    root.innerHTML = `<div class="f26"><nav class="f26n">${Object.entries(COLS).map(([k, c]) => `<button type="button" data-col="${k}">${esc(c.n)}<em>${E.n[k] ?? ''}</em></button>`).join('')}<button type="button" data-col="pendientes" class="pend">Pendientes de aprobar<em>${E.pend}</em></button>
      <a class="f26app" href="${esc(C.app)}" target="_blank" rel="noopener">Abrir la app ↗</a>${C.admin ? `<a class="f26app" href="tools.php?page=foco-v25">Estadísticas y avanzado</a>` : ''}
      <div class="f26log"><b>Últimos cambios</b>${(E.log || []).map(l => `<small>${esc(l.f.slice(5, 16))} · ${esc(l.u)} · ${esc(l.c)}</small>`).join('') || '<small>Todavía ninguno</small>'}</div></nav><section class="f26m" id="f26m"></section></div>`;
    root.querySelector('.f26n').addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (b) abrir(b.dataset.col) });
    abrir(new URLSearchParams(location.search).get('col') || 'noticias');
  }
  async function abrir(c) {
    if (dirty && !confirm('Hay cambios sin guardar. ¿Salir sin guardar?')) return;
    dirty = false; edit = null; col = c; q = '';
    root.querySelectorAll('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col === c));
    const m = document.getElementById('f26m'); m.innerHTML = '<p>Cargando…</p>';
    if (c === 'pendientes') return pendientes();
    const r = await api({ path: C.api + c }); items = r.items || [];
    if (c === 'cinta') { try { cintaEv = (await api({ path: C.api + 'cinta-modo' })).eventos } catch (e) { cintaEv = true } }
    lista(r.editado);
  }
  function lista(editado) {
    const D = COLS[col], m = document.getElementById('f26m');
    const vis = items.map((x, i) => ({ x, i })).filter(({ x }) => !q || JSON.stringify(x).toLowerCase().includes(q)).sort((a, b) => D.orden ? D.orden(a.x, b.x) : 0);
    const caduca = x => x.hasta && x.hasta < hoy();
    m.innerHTML = `<header class="f26h"><div><h2>${esc(D.n)}</h2><p>${esc(D.h)}</p></div><button type="button" class="button button-primary button-hero" id="f26add">+ Añadir</button></header>
      <div class="f26bar"><input type="search" id="f26q" placeholder="Buscar en ${esc(D.n.toLowerCase())}…" value="${esc(q)}"><span>${vis.length} de ${items.length}</span>${editado === false ? '<em>Ahora se usan los datos de serie del plugin. Al guardar, pasan a ser los vuestros.</em>' : ''}<button type="button" class="button" id="f26undo" title="Vuelve a la versión anterior al último guardado">Deshacer el último guardado</button></div>
      <div class="f26list">${vis.map(({ x, i }) => { const im = D.img(x); return `<article class="f26it${caduca(x) ? ' old' : ''}" data-i="${i}">${im ? `<img src="${esc(/^(img|p)\//.test(im) ? C.app + im : im)}" alt="" loading="lazy">` : '<span class="ph"></span>'}<div><b>${esc(D.t(x) || '(sin título)')}</b><small>${esc(D.s(x))}${caduca(x) ? ' · caducado' : ''}</small></div><button type="button" class="button" data-ed="${i}">Editar</button><button type="button" class="button-link-delete" data-del="${i}">Borrar</button></article>` }).join('') || '<p class="f26empty">Todavía no hay nada aquí. Pulsa «+ Añadir».</p>'}</div>`;
    if (col === 'cinta') {
      const bx = document.createElement('label'); bx.className = 'f26modo';
      bx.innerHTML = `<input type="checkbox" id="f26cev"${cintaEv ? ' checked' : ''}> Mostrar también los próximos eventos de la agenda detrás de vuestros mensajes <small>${items.length ? '' : '(sin mensajes, la cinta enseña solo la agenda)'}</small>`;
      m.querySelector('.f26bar').after(bx);
      bx.querySelector('input').onchange = async e => { try { cintaEv = (await api({ path: C.api + 'cinta-modo', method: 'POST', data: { eventos: e.target.checked } })).eventos; aviso(cintaEv ? 'La agenda vuelve a salir en la cinta.' : 'La cinta enseña solo vuestros mensajes.') } catch (err) { e.target.checked = !e.target.checked; aviso('No se ha guardado: ' + err.message, 1) } };
    }
    m.querySelector('#f26q').oninput = e => { q = e.target.value.toLowerCase(); lista(editado); const i = document.getElementById('f26q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length) };
    m.querySelector('#f26add').onclick = () => form(null);
    m.querySelector('#f26undo').onclick = async () => { if (!confirm('¿Volver a la versión anterior al último guardado?')) return; try { const r = await api({ path: C.api + col + '/deshacer', method: 'POST' }); items = r.items; lista(true); aviso('Hecho: se ha vuelto a la versión anterior.') } catch (e) { aviso(e.message, 1) } };
    m.querySelector('.f26list').addEventListener('click', async e => {
      const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]');
      if (ed) form(+ed.dataset.ed);
      if (del) { const x = items[+del.dataset.del]; if (!confirm(`¿Borrar «${D.t(x)}»? Se puede deshacer justo después.`)) return; const nx = items.filter((_, j) => j !== +del.dataset.del); await guardar(nx, 'Borrado.') }
    });
  }
  async function guardar(nx, ok) {
    try { const r = await api({ path: C.api + col, method: 'POST', data: { items: nx } }); items = r.items; dirty = false; edit = null; E.n[col] = items.length; const b = root.querySelector(`[data-col="${col}"] em`); if (b) b.textContent = items.length; lista(true); aviso(ok + ' Ya se ve en la app (puede tardar un par de minutos por la caché).'); return true }
    catch (e) { aviso('No se ha guardado: ' + (e.message || 'error'), 1); return false }
  }
  function aviso(t, err) { const n = document.createElement('div'); n.className = `notice ${err ? 'notice-error' : 'notice-success'} is-dismissible f26msg`; n.innerHTML = `<p>${esc(t)}</p>`; document.querySelectorAll('.f26msg').forEach(x => x.remove()); document.getElementById('f26m').prepend(n); setTimeout(() => n.remove(), 7000) }

  /* ---------- formulario ---------- */
  function campo([k, lab, tipo, o = {}], x) {
    const v = x[k] ?? '', id = 'f26-' + k, req = o.req ? ' required' : '';
    const L = (inner, help) => `<div class="f26f f26-${tipo}"><label for="${id}">${esc(lab)}${o.req ? ' *' : ''}</label>${inner}${help ? `<small>${help}</small>` : ''}</div>`;
    switch (tipo) {
      case 'area': return L(`<textarea id="${id}" name="${k}" rows="4">${esc(v)}</textarea>`);
      case 'date': case 'time': return L(`<input type="${tipo}" id="${id}" name="${k}" value="${esc(v)}"${req}>`);
      case 'url': return L(`<input type="url" id="${id}" name="${k}" value="${esc(v)}" placeholder="https://">`);
      case 'bool': return `<div class="f26f f26-bool"><label><input type="checkbox" name="${k}"${v ? ' checked' : ''}> ${esc(lab)}</label></div>`;
      case 'sel': return L(`<select id="${id}" name="${k}"${req}><option value="">—</option>${o.o.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`);
      case 'local': return L(`<input id="${id}" name="${k}" list="f26locs" value="${esc(v)}"${req} placeholder="Escribe para buscar"><datalist id="f26locs">${LOC().map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join('')}</datalist>`, v ? esc((E.locales.find(l => l.id === v) || {}).n || '⚠ No es un local de la guía') : 'El identificador del local (aparece al escribir el nombre)');
      case 'multi': return L(`<div class="f26chk">${o.o.map(([a, b]) => `<label><input type="checkbox" name="${k}" value="${esc(a)}"${(v || []).includes(a) ? ' checked' : ''}> ${esc(b)}</label>`).join('')}</div>`);
      case 'dias': return L(`<div class="f26chk">${DIAS.map((d, i) => `<label><input type="checkbox" name="${k}" value="${i}"${(v || []).includes(i) ? ' checked' : ''}> ${d}</label>`).join('')}</div>`, 'Déjalos sin marcar si vale todos los días');
      case 'img': return L(`<div class="f26img"><img id="${id}-p" src="${esc(v ? (/^(img|p)\//.test(v) ? C.app + v : v) : '')}" alt=""${v ? '' : ' hidden'}><input id="${id}" name="${k}" value="${esc(v)}" placeholder="Elige una foto o pega su enlace"><button type="button" class="button" data-media="${k}">Elegir foto</button></div>`, 'Solo fotos reales con permiso. Si es una imagen generada con IA, indícalo en el texto: «Imagen generada con IA».');
      case 'imgapp': return L(`<select id="${id}" name="${k}">${E.img.map(a => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select>`);
      case 'accion': return L(`<input id="${id}" name="${k}" value="${esc(v)}" placeholder="leer · form · #mapa · wa:Hola, quiero… · https://…">`, '«leer» abre la revista · «form» el formulario de anunciantes · «#mapa», «#planes», «#chollos»… una sección · «wa:texto» un WhatsApp · o un enlace');
      case 'mapa': return L(`<div class="f26map"><div id="f26map"></div><div class="f26ll"><input name="lat" id="f26lat" value="${esc(x.lat ?? '')}" placeholder="latitud" inputmode="decimal"><input name="lon" id="f26lon" value="${esc(x.lon ?? '')}" placeholder="longitud" inputmode="decimal"><input id="f26gm" placeholder="o pega aquí un enlace de Google Maps"></div></div>`, 'Toca el mapa en la puerta del local, arrastra el punto o pega un enlace de Google Maps.');
      case 'paradas': return L(`<div id="f26par">${(v || []).map(parada).join('')}</div><button type="button" class="button" id="f26padd">+ Añadir parada</button>`);
      default: return L(`<input id="${id}" name="${k}" value="${esc(v)}"${req}${o.ro ? ' readonly' : ''} placeholder="${esc(o.ph || '')}">`);
    }
  }
  const parada = (p = {}) => `<div class="f26pa"><input name="pl" list="f26locs2" value="${esc(p.l || '')}" placeholder="Local"><input name="ph" value="${esc(p.h || '')}" placeholder="Hora" size="6"><input name="pq" value="${esc(p.q || '')}" placeholder="Qué pedir o hacer"><button type="button" class="button-link-delete" data-rmp>✕</button></div>`;
  function form(i) {
    const D = COLS[col], x = i === null ? {} : JSON.parse(JSON.stringify(items[i])); edit = i;
    if (i === null) D.f.forEach(([k, , , o = {}]) => { if (o.def) x[k] = o.def() });
    const m = document.getElementById('f26m');
    m.innerHTML = `<header class="f26h"><div><h2>${i === null ? 'Añadir' : 'Editar'} · ${esc(D.n)}</h2><p>${esc(D.h)}</p></div></header>
      <form id="f26form" class="f26form" novalidate>${D.f.map(f => campo(f, x)).join('')}<datalist id="f26locs2">${LOC().map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join('')}</datalist>
      <div class="f26act"><button class="button button-primary button-hero">Guardar</button><button type="button" class="button button-hero" id="f26cancel">Cancelar</button>${i !== null && col === 'locales' ? `<a class="button button-hero" target="_blank" rel="noopener" href="${esc(C.app)}#local-${esc(x.id)}">Ver en la app ↗</a>` : ''}</div></form>`;
    const fm = m.querySelector('#f26form');
    fm.addEventListener('input', () => dirty = true);
    m.querySelector('#f26cancel').onclick = () => { if (dirty && !confirm('¿Salir sin guardar?')) return; dirty = false; lista(true) };
    fm.addEventListener('click', e => {
      const md = e.target.closest('[data-media]'); if (md) { const k = md.dataset.media, fr = wp.media({ title: 'Elige una foto', library: { type: 'image' }, multiple: false }); fr.on('select', () => { const a = fr.state().get('selection').first().toJSON(), u = (a.sizes?.large || a.sizes?.full || a).url; fm.querySelector(`[name="${k}"]`).value = u; const p = document.getElementById('f26-' + k + '-p'); p.src = u; p.hidden = false; dirty = true }); fr.open() }
      if (e.target.id === 'f26padd') { document.getElementById('f26par').insertAdjacentHTML('beforeend', parada()); dirty = true }
      if (e.target.closest('[data-rmp]')) { e.target.closest('.f26pa').remove(); dirty = true }
    });
    fm.querySelectorAll('[name="img"]').forEach(inp => inp.addEventListener('change', () => { const p = document.getElementById('f26-img-p'); if (p) { p.src = inp.value; p.hidden = !inp.value } }));
    if (fm.querySelector('#f26map')) mapa(x);
    fm.onsubmit = async e => {
      e.preventDefault(); const y = { ...x };
      for (const [k, , tipo, o = {}] of D.f) {
        if (tipo === 'mapa') { const la = parseFloat(fm.querySelector('#f26lat').value.replace(',', '.')), lo = parseFloat(fm.querySelector('#f26lon').value.replace(',', '.')); if (isFinite(la) && isFinite(lo)) { y.lat = +la.toFixed(6); y.lon = +lo.toFixed(6) } else { delete y.lat; delete y.lon } continue }
        if (tipo === 'bool') { y[k] = fm.querySelector(`[name="${k}"]`).checked; continue }
        if (tipo === 'multi' || tipo === 'dias') { y[k] = [...fm.querySelectorAll(`[name="${k}"]:checked`)].map(c => tipo === 'dias' ? +c.value : c.value); continue }
        if (tipo === 'paradas') { y[k] = [...fm.querySelectorAll('.f26pa')].map(r => ({ l: r.querySelector('[name=pl]').value.trim(), h: r.querySelector('[name=ph]').value.trim(), q: r.querySelector('[name=pq]').value.trim() })).filter(p => p.l); continue }
        const el = fm.querySelector(`[name="${k}"]`); if (el) y[k] = el.value.trim();
        if (o.req && !y[k]) { aviso(`Falta «${D.f.find(f => f[0] === k)[1]}».`, 1); el?.focus(); return }
      }
      if (col === 'locales' && (y.lat == null)) { aviso('Coloca el local en el mapa antes de guardar.', 1); return }
      if (col === 'locales' && !y.id) y.id = y.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
      if (y.l && !E.locales.some(l => l.id === y.l) && col !== 'locales') { if (!confirm('El local escrito no está en la guía. ¿Guardar igualmente?')) return }
      const nx = [...items]; if (i === null) nx.push(y); else nx[i] = y;
      await guardar(nx, i === null ? 'Añadido.' : 'Guardado.');
    };
  }

  /* ---------- mapa para colocar locales (el mismo mapa de la app) ---------- */
  let MAPOK = false;
  function mapa(x) {
    const el = document.getElementById('f26map'), la = document.getElementById('f26lat'), lo = document.getElementById('f26lon');
    let mk = null;
    const set = (a, o, fly) => { la.value = a.toFixed(6); lo.value = o.toFixed(6); dirty = true; if (!m) return; if (!mk) mk = new maplibregl.Marker({ color: '#E65837', draggable: true }).setLngLat([o, a]).addTo(m).on('dragend', () => { const p = mk.getLngLat(); set(p.lat, p.lng) }); else mk.setLngLat([o, a]); if (fly) m.flyTo({ center: [o, a], zoom: 17 }) };
    document.getElementById('f26gm').addEventListener('input', e => { const s = e.target.value, r = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || s.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/); if (r) { set(+r[1], +r[2], true); e.target.value = '✔ Posición tomada del enlace' } else if (s.length > 10) e.target.title = 'No encuentro coordenadas en ese enlace: abre el sitio en Google Maps y copia el enlace largo de la barra.' });
    [la, lo].forEach(i => i.addEventListener('change', () => { const a = parseFloat(la.value), o = parseFloat(lo.value); if (isFinite(a) && isFinite(o)) set(a, o, true) }));
    let m = null;
    if (!window.maplibregl || !window.pmtiles) { el.innerHTML = '<p>El mapa no ha cargado: escribe la latitud y la longitud o pega el enlace de Google Maps.</p>'; return }
    try {
      if (!MAPOK) { const p = new pmtiles.Protocol(); maplibregl.addProtocol('pmtiles', p.tile); MAPOK = true }
      m = new maplibregl.Map({ container: el, style: { version: 8, sources: { protomaps: { type: 'vector', url: 'pmtiles://' + C.app + 'map/bcn.pmtiles', attribution: '© OpenStreetMap · Protomaps' } }, layers: basemaps.layers('protomaps', basemaps.namedFlavor('dark'), { lang: 'es' }).filter(l => l.type !== 'symbol') }, center: x.lon ? [x.lon, x.lat] : [2.17, 41.39], zoom: x.lon ? 16.5 : 12.5, maxBounds: [[2.03, 41.30], [2.28, 41.48]] });
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }));
      m.on('click', e => set(e.lngLat.lat, e.lngLat.lng));
      m.on('load', () => { if (x.lat) set(x.lat, x.lon); dirty = false;
        m.addSource('otros', { type: 'geojson', data: { type: 'FeatureCollection', features: E.locales.filter(l => l.lat && l.id !== x.id).map(l => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } })) } });
        m.addLayer({ id: 'otros', type: 'circle', source: 'otros', paint: { 'circle-radius': 4, 'circle-color': '#B2ACA3', 'circle-stroke-width': 1, 'circle-stroke-color': '#1B1A1F' } }) });
    } catch (err) { el.innerHTML = '<p>El mapa no ha cargado: escribe la latitud y la longitud o pega el enlace de Google Maps.</p>' }
  }

  /* ---------- eventos que llegan por el formulario ---------- */
  async function pendientes() {
    const m = document.getElementById('f26m'), q = await api({ path: C.api + 'pendientes' });
    const n = id => (E.locales.find(l => l.id === id) || {}).n || id || 'sin local';
    m.innerHTML = `<header class="f26h"><div><h2>Pendientes de aprobar</h2><p>Eventos que han enviado locales y lectores. Al aprobar, salen en la agenda y se avisa a quien lo envió si dejó su email.</p></div></header>
      <div class="f26list">${q.map(e => `<article class="f26it"><span class="ph"></span><div><b>${esc(e.t)}</b><small>${esc(e.f)} ${esc(e.h)} · ${esc(n(e.l))}${e.rep ? ' · cada semana' : ''}${e.de_local ? ' · enviado por el local' : ''}</small>${e.d ? `<p>${esc(e.d)}</p>` : ''}</div><button type="button" class="button button-primary" data-ok="${esc(e.id)}">Aprobar y publicar</button><button type="button" class="button-link-delete" data-no="${esc(e.id)}">Rechazar</button></article>`).join('') || '<p class="f26empty">No hay nada pendiente. 🎉</p>'}</div>`;
    m.querySelector('.f26list').addEventListener('click', async e => { const b = e.target.closest('[data-ok],[data-no]'); if (!b) return; b.disabled = true; await api({ path: C.api + 'pendientes', method: 'POST', data: { id: b.dataset.ok || b.dataset.no, si: !!b.dataset.ok } }); E.pend = Math.max(0, E.pend - 1); root.querySelector('[data-col="pendientes"] em').textContent = E.pend; pendientes() });
  }
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = '' } });
  start();
})();
