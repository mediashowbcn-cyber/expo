/* Media Show BCN — formulario de contacto y carrusel de la galería. */
(function () {
  const $ = id => document.getElementById(id);

  const form = $('c-form');
  if (form) {
    $('c-t0').value = Math.floor(Date.now() / 1000);
    const msg = $('c-msg'), send = $('c-send');
    const say = (t, ok) => { msg.textContent = t; msg.classList.toggle('ok', !!ok); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = form.elements;
      if (f.nombre.value.trim().length < 2) { say('Indica tu nombre.'); f.nombre.focus(); return; }
      if (!f.email.checkValidity() || !f.email.value) { say('Revisa el correo electrónico.'); f.email.focus(); return; }
      if (f.mensaje.value.trim().length < 5) { say('Cuéntanos en qué podemos ayudarte.'); f.mensaje.focus(); return; }
      if (!f.privacidad.checked) { say('Necesitamos que aceptes la política de privacidad para responderte.'); f.privacidad.focus(); return; }
      const fd = new FormData(form);
      fd.append('action', 'msb_contacto');
      send.disabled = true; send.textContent = 'Enviando…'; say('');
      try {
        const r = await fetch((window.MSB_PAG || {}).ajax, { method: 'POST', body: fd, credentials: 'same-origin' });
        const j = await r.json();
        if (j && j.success) {
          form.reset();
          form.querySelectorAll('label, .c-row, h2').forEach(el => { el.hidden = true; });
          send.hidden = true;
          say(j.data.message, true);
          return;
        }
        say((j && j.data && j.data.message) || 'No hemos podido enviar tu mensaje. Escríbenos por WhatsApp.');
      } catch (err) {
        say('No hemos podido enviar tu mensaje. Revisa tu conexión o escríbenos por WhatsApp.');
      }
      send.disabled = false; send.textContent = 'Enviar mensaje';
    });
  }

  const track = $('g-track');
  if (track) {
    const slides = [...track.children];
    const thumbs = [...document.querySelectorAll('.g-thumbs button')];
    const count = $('g-count');
    let cur = 0;
    const go = i => {
      i = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    const mark = i => {
      cur = i;
      count.textContent = (i + 1) + ' / ' + slides.length;
      thumbs.forEach((t, k) => t.setAttribute('aria-current', k === i ? 'true' : 'false'));
    };
    const io = new IntersectionObserver(es => {
      es.forEach(en => { if (en.isIntersecting && en.intersectionRatio > .6) mark(slides.indexOf(en.target)); });
    }, { root: track, threshold: [.6] });
    slides.forEach(s => io.observe(s));
    $('g-prev').addEventListener('click', () => go(cur - 1));
    $('g-next').addEventListener('click', () => go(cur + 1));
    thumbs.forEach((t, k) => t.addEventListener('click', () => go(k)));
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
    mark(0);
  }
})();
