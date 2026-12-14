/* Media Show BCN — briefing de presupuesto por pasos. Datos en window.MSB_PRESU. */
(function () {
  const P = window.MSB_PRESU || {};
  const form = document.getElementById('b-form');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const steps = [...form.querySelectorAll('.b-step')];
  const tabs = [...form.querySelectorAll('.b-steps li')];
  const num = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const eur = v => num(v) + ' €';
  const KEY = 'msb_briefing_v1';
  let cur = 0, maxSeen = 0;

  document.body.classList.add('b-js');
  $('b-t0').value = Math.floor(Date.now() / 1000);

  /* Personas: barra y número sincronizados */
  const pr = $('b-personas'), pn = $('b-personas-n'), pv = $('b-personas-v');
  const setPeople = (v, from) => {
    v = Math.max(1, Math.min(100000, parseInt(v, 10) || 1));
    if (from !== pr) pr.value = Math.min(1000, v);
    if (from !== pn) pn.value = v;
    pv.textContent = v >= 1000 && from === pr ? '1.000 o más' : num(v);
    pr.dataset.v = v;
  };
  pr.addEventListener('input', () => setPeople(pr.value, pr));
  pn.addEventListener('input', () => setPeople(pn.value, pn));
  pr.dataset.v = pr.value;

  /* Bloques que dependen de los servicios marcados */
  const subs = [...form.querySelectorAll('.b-sub')];
  const syncSubs = () => {
    const on = new Set([...form.querySelectorAll('input[name="servicios[]"]:checked')].map(i => i.value));
    subs.forEach(s => { s.hidden = !s.dataset.when.split(' ').some(k => on.has(k)); });
  };

  /* Cantidades de extras */
  form.querySelectorAll('.b-qty').forEach(q => {
    const inp = q.querySelector('input');
    q.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const max = parseInt(inp.max, 10) || 99;
      inp.value = Math.max(0, Math.min(max, (parseInt(inp.value, 10) || 0) + parseInt(b.dataset.q, 10)));
      q.closest('.b-extra').classList.toggle('is-on', inp.value > 0);
      update();
    });
    inp.addEventListener('input', () => q.closest('.b-extra').classList.toggle('is-on', inp.value > 0));
  });

  /* Pasos */
  const show = i => {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    maxSeen = Math.max(maxSeen, cur);
    steps.forEach((s, k) => s.classList.toggle('is-on', k === cur));
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === cur); t.classList.toggle('is-done', k < cur || k <= maxSeen && k !== cur); });
    $('b-prev').hidden = cur === 0;
    $('b-next').hidden = cur === steps.length - 1;
    $('b-send').hidden = cur !== steps.length - 1;
    $('b-bar').style.width = ((cur + 1) / steps.length * 100) + '%';
  };
  const scrollTop = () => {
    const top = form.getBoundingClientRect().top + window.scrollY - 84;
    if (Math.abs(window.scrollY - top) > 40) window.scrollTo({ top, behavior: 'smooth' });
  };
  const fail = (msg, el) => {
    $('b-msg').textContent = msg;
    if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return false;
  };
  const check = i => {
    const s = steps[i];
    if (i === 0) {
      if (!form.querySelector('input[name="tipo"]:checked')) return fail('Elige el tipo de evento.', form.querySelector('input[name="tipo"]'));
      const f = form.elements.fecha;
      if (!f.value) return fail('Indica la fecha del evento (aunque sea aproximada).', f);
    }
    if (i === 1 && !form.elements.ciudad.value.trim()) return fail('Indica la dirección o el municipio.', form.elements.ciudad);
    if (i === 5) {
      const n = form.elements.nombre, m = form.elements.email, t = form.elements.telefono;
      if (n.value.trim().length < 2) return fail('Indica tu nombre.', n);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.value.trim())) return fail('Revisa el correo electrónico.', m);
      if (t.value.replace(/\D/g, '').length < 9) return fail('Revisa el teléfono: necesitamos al menos 9 cifras.', t);
      if (!form.elements.privacidad.checked) return fail('Acepta la política de privacidad para enviar el briefing.', form.elements.privacidad);
    }
    const bad = [...s.querySelectorAll('input[type="url"], input[type="email"]')].find(x => x.value && !x.checkValidity());
    if (bad) return fail('Revisa este campo: ' + (bad.closest('label') ? bad.closest('label').firstChild.textContent.trim() : ''), bad);
    return true;
  };
  $('b-next').addEventListener('click', () => { if (check(cur)) { $('b-msg').textContent = ''; show(cur + 1); scrollTop(); } });
  $('b-prev').addEventListener('click', () => { $('b-msg').textContent = ''; show(cur - 1); scrollTop(); });
  tabs.forEach((t, k) => t.querySelector('button').addEventListener('click', () => {
    if (k <= cur) { $('b-msg').textContent = ''; show(k); scrollTop(); return; }
    for (let i = cur; i < k; i++) { show(i); if (!check(i)) return; }
    $('b-msg').textContent = ''; show(k); scrollTop();
  }));

  /* Resumen y estimación */
  const label = inp => { const l = inp && inp.closest('label'); return l ? l.textContent.trim() : ''; };
  const update = () => {
    syncSubs();
    const g = n => form.querySelector(`input[name="${n}"]:checked`);
    const rows = [];
    const tipo = g('tipo'); rows.push(['Tipo', tipo ? label(tipo) : '—']);
    const f = form.elements.fecha.value;
    if (f) rows.push(['Fecha', new Date(f + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })]);
    rows.push(['Personas', num(parseInt(pr.dataset.v, 10) || 0)]);
    if (form.elements.ciudad.value.trim()) rows.push(['Lugar', [form.elements.lugar.value.trim(), form.elements.ciudad.value.trim()].filter(Boolean).join(', ')]);
    const serv = [...form.querySelectorAll('input[name="servicios[]"]:checked')].map(label);
    if (serv.length) rows.push(['Servicios', serv.join(', ')]);
    const pk = g('pack');
    let total = 0, parts = 0;
    if (pk && pk.value !== '0') { rows.push(['Pack', pk.dataset.name]); total += parseFloat(pk.dataset.price) || 0; parts++; }
    const ex = [...form.querySelectorAll('.b-extra input')].filter(i => i.value > 0);
    if (ex.length) rows.push(['Extras', ex.map(i => i.value + ' × ' + i.dataset.name).join(', ')]);
    ex.forEach(i => { total += (parseFloat(i.dataset.price) || 0) * i.value; });
    const hx = Math.max(0, parseInt(form.elements.horas_extra.value, 10) || 0);
    if (hx) { rows.push(['Horas extra', hx + ' h']); total += hx * (P.extraHour || 0); }
    const r = form.elements.render;
    if (r.checked) { rows.push(['Render 3D', 'Sí']); total += parseFloat(r.dataset.price) || 0; }
    $('b-sum').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd></dd></div>`).join('');
    [...$('b-sum').querySelectorAll('dd')].forEach((dd, k) => { dd.textContent = rows[k][1]; });
    if (parts) {
      $('b-est').textContent = 'Desde ' + eur(total);
      $('b-est-note').textContent = 'Más IVA. El precio final lo cerramos contigo según el espacio y el horario.';
    } else {
      $('b-est').textContent = total > 0 ? eur(total) + ' en extras' : 'A medida';
      $('b-est-note').textContent = 'Elige un pack para ver un precio de referencia. Precios sin IVA.';
    }
    save();
  };

  /* Borrador en el navegador para no perder lo escrito */
  const save = () => {
    try {
      const d = {};
      new FormData(form).forEach((v, k) => { if (['web', 't0', 'privacidad'].includes(k)) return; (d[k] = d[k] || []).push(v); });
      d.__step = [String(maxSeen)];
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch (e) { /* sin almacenamiento */ }
  };
  const restore = () => {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    if (!d) return;
    const fromUrl = new URLSearchParams(location.search);
    Object.keys(d).forEach(k => {
      if (k === '__step') return;
      if ((k === 'pack' && fromUrl.has('pack')) || (k === 'render' && fromUrl.has('render'))) return;
      form.querySelectorAll(`[name="${CSS.escape(k)}"]`).forEach(el => {
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = d[k].includes(el.value);
        else el.value = d[k][0];
      });
    });
    form.querySelectorAll('.b-extra input').forEach(i => i.closest('.b-extra').classList.toggle('is-on', i.value > 0));
    const more = form.querySelector('.b-more');
    if (more && form.querySelector('.b-extra.is-on')) more.open = true;
    if (d.personas) setPeople(d.personas[0]);
    maxSeen = Math.min(steps.length - 1, parseInt((d.__step || ['0'])[0], 10) || 0);
  };

  form.addEventListener('input', update);
  form.addEventListener('change', update);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    for (let i = 0; i < steps.length; i++) { show(i); if (!check(i)) return; }
    const btn = $('b-send');
    btn.disabled = true; btn.textContent = 'Enviando…';
    const fd = new FormData(form);
    fd.set('personas', pr.dataset.v);
    fd.append('action', 'msb_briefing');
    try {
      const res = await fetch(P.ajax, { method: 'POST', body: fd, credentials: 'same-origin' });
      const j = await res.json().catch(() => null);
      if (!j || !j.success) throw new Error(j && j.data && j.data.message ? j.data.message : 'No hemos podido enviar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.');
      try { localStorage.removeItem(KEY); } catch (er) { /* nada */ }
      const tipo = form.querySelector('input[name="tipo"]:checked');
      const txt = `Hola Media Show BCN, soy ${form.elements.nombre.value.trim()}. Acabo de enviar el briefing ${j.data.ref}` + (tipo ? ` (${label(tipo)}` + (form.elements.fecha.value ? `, ${form.elements.fecha.value}` : '') + ')' : '') + '.';
      $('b-wa').href = 'https://wa.me/' + P.whatsapp + '?text=' + encodeURIComponent(txt);
      $('b-ref').textContent = j.data.ref;
      $('b-done-msg').textContent = j.data.message;
      form.hidden = true;
      document.querySelector('.b-side').hidden = true;
      $('b-done').hidden = false;
      $('b-done').focus();
      $('b-done').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      fail(err.message);
      btn.disabled = false; btn.textContent = 'Enviar y recibir mi presupuesto';
    }
  });

  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  form.elements.fecha.min = today.toISOString().slice(0, 10);
  restore();
  show(0);
  update();
})();
