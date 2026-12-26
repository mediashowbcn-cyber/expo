<?php
/**
 * FOCO 28.3 · Entradas, fase 3: pantalla de puerta.
 * - WooCommerce › «FOCO · Puerta»: cada evento tiene un enlace privado para quien controla la entrada, sin cuenta de WordPress.
 *   Al cambiar el enlace, el anterior deja de funcionar.
 * - /revista/app/puerta/{evento}-{clave}/ abre la cámara y lee los QR.
 * - POST /wp-json/foco/v28/puerta marca la entrada como usada. Cada entrada solo puede pasar una vez, aunque la lean dos móviles a la vez.
 */
if (!defined('ABSPATH')) exit;

const FOCO28D_DESHACER = 600; // segundos en los que se puede corregir un pase por error

/* ---------- clave y enlace de cada evento ---------- */
function foco28d_clave($pid, $nueva = false) {
  $k = (string) get_post_meta($pid, '_foco_puerta', true);
  if ($nueva || !preg_match('/^[a-f0-9]{32}$/', $k)) { $k = bin2hex(random_bytes(16)); update_post_meta($pid, '_foco_puerta', $k); }
  return $k;
}
function foco28d_vale($pid, $k) {
  $b = (string) get_post_meta($pid, '_foco_puerta', true);
  return $pid && strlen($b) === 32 && is_string($k) && hash_equals($b, $k) && foco28e_es_entrada($pid);
}
function foco28d_url($pid) { return home_url('/revista/app/puerta/' . (int) $pid . '-' . foco28d_clave($pid) . '/'); }

function foco28d_cuenta($pid) {
  global $wpdb;
  $r = $wpdb->get_row($wpdb->prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN estado = \'usada\' THEN 1 ELSE 0 END) AS dentro FROM ' . foco28e_tabla() . " WHERE product_id = %d AND estado <> 'anulada'", $pid), ARRAY_A); // phpcs:ignore WordPress.DB
  return ['total' => (int) ($r['total'] ?? 0), 'dentro' => (int) ($r['dentro'] ?? 0)];
}

/* ---------- API ---------- */
add_action('rest_api_init', function () {
  register_rest_route('foco/v28', '/puerta', ['methods' => 'POST', 'permission_callback' => '__return_true', 'callback' => 'foco28d_api']); // la clave del evento se comprueba dentro
});

/* Lee lo escaneado o escrito. De un QR se exige la firma; un código escrito a mano por la puerta va sin ella. */
function foco28d_code($q) {
  $q = is_string($q) ? trim($q) : '';
  if (preg_match('#/entrada/([A-Z0-9]{12})-([a-f0-9]{10})/?$#', $q, $m)) return hash_equals(foco28e_firma($m[1]), $m[2]) ? $m[1] : '';
  $c = strtoupper(preg_replace('/[\s-]+/', '', $q));
  return preg_match('/^[A-Z0-9]{12}$/', $c) ? $c : '';
}

function foco28d_api(WP_REST_Request $req) {
  global $wpdb;
  $pid = absint($req->get_param('ev'));
  $sale = function ($d) use ($pid) { $r = rest_ensure_response($d + ['cuenta' => foco28d_cuenta($pid)]); $r->header('Cache-Control', 'no-store'); return $r; };
  if (!foco28d_vale($pid, $req->get_param('k'))) return new WP_Error('foco28d', 'Este enlace de puerta ya no vale. Pide el nuevo a quien organiza.', ['status' => 403]);
  $a = (string) $req->get_param('a');
  if ($a === 'estado') return $sale(['r' => 'estado']);

  $code = foco28d_code($req->get_param('q'));
  $e = $code ? foco28e_por_code($code) : null;
  if (!$e) return $sale(['r' => 'no', 't' => 'NO VALE', 'd' => 'No es una entrada FOCO.']);
  $quien = ['code' => $e['code'], 'nombre' => $e['nombre'], 'tipo' => $e['tipo']];
  if ((int) $e['product_id'] !== $pid) {
    $o = foco28e_evento($e['product_id']);
    return $sale(['r' => 'no', 't' => 'OTRO EVENTO', 'd' => trim($o['t'] . ' · ' . foco28e_cuando($o), ' ·')] + $quien);
  }
  $ahora = current_time('mysql', true);
  if ($a === 'deshacer') {
    $n = $wpdb->query($wpdb->prepare('UPDATE ' . foco28e_tabla() . " SET estado = 'valida', usada_at = NULL WHERE id = %d AND estado = 'usada' AND usada_at >= %s", $e['id'], gmdate('Y-m-d H:i:s', time() - FOCO28D_DESHACER))); // phpcs:ignore WordPress.DB
    delete_transient('foco28d_' . $e['code']);
    return $sale($n ? ['r' => 'deshecho', 't' => 'DESHECHO', 'd' => 'La entrada vuelve a valer.'] + $quien : ['r' => 'no', 't' => 'NO SE PUEDE', 'd' => 'Solo se puede deshacer durante 10 minutos.'] + $quien);
  }
  // Un solo UPDATE condicionado: si dos móviles leen la misma entrada a la vez, solo uno la cambia
  $rid = substr(preg_replace('/[^a-z0-9]/', '', (string) $req->get_param('rid')), 0, 24);
  $n = $wpdb->query($wpdb->prepare('UPDATE ' . foco28e_tabla() . " SET estado = 'usada', usada_at = %s WHERE id = %d AND estado = 'valida'", $ahora, $e['id'])); // phpcs:ignore WordPress.DB
  if ($n === 1) {
    if ($rid) set_transient('foco28d_' . $e['code'], $rid, 2 * MINUTE_IN_SECONDS);
    return $sale(['r' => 'ok', 't' => 'ADELANTE', 'd' => ''] + $quien);
  }
  if ($n === false) return new WP_Error('foco28d', 'No se ha podido comprobar. Vuelve a leer el QR.', ['status' => 500]);
  // El móvil repite la petición si se corta la conexión: es el mismo pase, no un segundo uso
  if ($rid && get_transient('foco28d_' . $e['code']) === $rid) return $sale(['r' => 'ok', 't' => 'ADELANTE', 'd' => ''] + $quien);
  $e = foco28e_por_code($code);
  if ($e['estado'] === 'usada') {
    $s = max(0, time() - (int) strtotime($e['usada_at'] . ' UTC'));
    $hace = $s < 60 ? 'hace ' . $s . ' s' : ($s < 3600 ? 'hace ' . floor($s / 60) . ' min' : 'el ' . get_date_from_gmt($e['usada_at'], 'j/n'));
    return $sale(['r' => 'usada', 't' => 'YA HA ENTRADO', 'd' => 'A las ' . get_date_from_gmt($e['usada_at'], 'H:i') . ' (' . $hace . ')'] + $quien);
  }
  return $sale(['r' => 'no', 't' => 'ANULADA', 'd' => 'El pedido se canceló o se devolvió.'] + $quien);
}

/* ---------- página de puerta ---------- */
add_action('init', function () {
  $path = (string) wp_parse_url(isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '', PHP_URL_PATH); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
  $base = trailingslashit((string) wp_parse_url(home_url('/'), PHP_URL_PATH)) . 'revista/app/puerta/';
  if (!preg_match('#^' . preg_quote($base, '#') . '(\d+)-([a-f0-9]{32})/?$#', $path, $m)) return;
  if (!defined('DONOTCACHEPAGE')) define('DONOTCACHEPAGE', true);
  header('X-Robots-Tag: noindex, nofollow'); header('Referrer-Policy: no-referrer'); header('Cache-Control: private, no-store'); header('Content-Type: text/html; charset=utf-8');
  if (!foco28d_vale((int) $m[1], $m[2])) { status_header(404); exit('<!DOCTYPE html><html lang="es"><meta name="viewport" content="width=device-width"><body style="background:#050507;color:#F6F2EA;font:18px/1.5 system-ui;padding:32px">Este enlace de puerta ya no vale. Pide el nuevo a quien organiza.'); }
  status_header(200);
  foco28d_pagina((int) $m[1], $m[2]); exit;
}, -1);

function foco28d_pagina($pid, $k) {
  $ev = foco28e_evento($pid); $c = foco28d_cuenta($pid);
  $cfg = ['ev' => $pid, 'k' => $k, 'api' => rest_url('foco/v28/puerta')];
  $otro = $ev['fecha'] && $ev['fecha'] !== foco28e_hoy() && $ev['fecha'] !== wp_date('Y-m-d', time() - DAY_IN_SECONDS); // pasada la medianoche sigue siendo la misma noche
  ?><!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Puerta · <?php echo esc_html($ev['t']); ?></title><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#050507">
<style>
*{box-sizing:border-box}html,body{height:100%}body{margin:0;background:#050507;color:#F6F2EA;font:17px/1.4 "Work Sans",system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;flex-direction:column;height:100dvh;overflow:hidden}
@font-face{font-family:"Bebas Neue";src:url("<?php echo esc_url(home_url('/revista/app/fonts/bebas-neue.woff2')); ?>") format("woff2");font-display:swap}
@font-face{font-family:"Work Sans";src:url("<?php echo esc_url(home_url('/revista/app/fonts/work-sans.woff2')); ?>") format("woff2");font-weight:100 900;font-display:swap}
header{display:flex;justify-content:space-between;gap:16px;align-items:center;padding:calc(14px + env(safe-area-inset-top)) 18px 12px}
h1{font:400 26px/1 "Bebas Neue",sans-serif;margin:0 0 4px}header small{color:#A9A29A;font-size:14px}
.n{text-align:right;white-space:nowrap}.n b{font:400 34px/1 "Bebas Neue",sans-serif;font-variant-numeric:tabular-nums}.n small{display:block}
.av{margin:0 18px 10px;padding:10px 14px;border-radius:12px;background:#3A2A08;color:#FFD98A;font-size:15px}
#cam{position:relative;flex:1;min-height:0;background:#121117;overflow:hidden;display:grid;place-items:center}
video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mira{position:absolute;width:min(68vw,46vh,340px);aspect-ratio:1;border:4px solid #F6F2EA;border-radius:28px;box-shadow:0 0 0 200vmax rgba(5,5,7,.45);pointer-events:none}
#ini{position:relative;text-align:center;padding:24px;max-width:420px}#ini p{margin:0 0 18px}
button,input{font:600 17px "Work Sans",system-ui,sans-serif}
.p{background:#E65837;color:#0A0A0A;border:0;border-radius:999px;padding:16px 28px;min-height:54px;cursor:pointer}
.s{background:#1C1A22;color:#F6F2EA;border:0;border-radius:14px;padding:0 18px;min-height:52px;cursor:pointer}
form{display:flex;gap:10px;padding:12px 18px calc(12px + env(safe-area-inset-bottom))}
input{flex:1;min-width:0;min-height:52px;border-radius:14px;border:1px solid #4a4753;background:#121117;color:#F6F2EA;padding:0 16px;text-transform:uppercase;letter-spacing:.06em}input::placeholder{text-transform:none;letter-spacing:0;color:#A9A29A}
:focus-visible{outline:3px solid #7FB2FF;outline-offset:2px}
#res{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:28px;color:#04140B;background:#3DDC97}
#res[hidden],[hidden]{display:none!important}
#res.usada,#res.no{background:#C8102E;color:#fff}#res.red{background:#FFC24B;color:#1b1200}#res.deshecho{background:#2C2A33;color:#F6F2EA}
#res svg{width:min(34vw,170px);height:auto;stroke:currentColor;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
#res h2{font:400 clamp(60px,19vw,120px)/.95 "Bebas Neue",sans-serif;margin:14px 0 10px;text-wrap:balance}
#res .q{font-size:26px;font-weight:700;margin:0;overflow-wrap:anywhere}#res .d{font-size:20px;margin:8px 0 0}
#res .b{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:34px}#res .b button{border:2px solid currentColor;background:transparent;color:inherit;border-radius:999px;min-height:56px;padding:0 26px;cursor:pointer}
@media (orientation:landscape) and (max-height:500px){header{padding-top:8px;padding-bottom:6px}#res svg{width:70px}#res h2{font-size:60px;margin:6px 0}#res .b{margin-top:14px}}
</style></head><body>
<header><div><h1><?php echo esc_html($ev['t']); ?></h1><small><?php echo esc_html(foco28e_cuando($ev)); ?></small></div>
<div class="n"><b><span id="den"><?php echo (int) $c['dentro']; ?></span> / <span id="tot"><?php echo (int) $c['total']; ?></span></b><small>han entrado</small></div></header>
<?php if ($otro) : ?><p class="av">Este evento no es hoy. Si lees una entrada ahora, quedará usada; puedes deshacerlo durante 10 minutos.</p><?php endif; ?>
<main id="cam"><video id="v" playsinline muted hidden></video><div class="mira" id="mira" hidden></div>
<div id="ini"><p id="msg">Apunta al QR de cada entrada. Verde, pasa. Rojo, no pasa.</p><button class="p" id="go" type="button">Abrir la cámara</button></div></main>
<form id="f"><input id="c" aria-label="Código de la entrada" placeholder="O escribe el código" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="s" type="submit">Comprobar</button><button class="s" type="button" id="luz" aria-pressed="false" hidden>Luz</button></form>
<div id="res" role="alertdialog" aria-labelledby="rt" aria-describedby="rq rd" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path id="ri"/></svg><h2 id="rt"></h2><p class="q" id="rq"></p><p class="d" id="rd"></p><div class="b"><button type="button" id="ok">Siguiente</button><button type="button" id="un" hidden>Deshacer</button></div></div>
<script src="<?php echo esc_url(home_url('/revista/app/lib/jsqr.js')); ?>" defer></script>
<script>
(() => {
  const C = <?php echo wp_json_encode($cfg, JSON_HEX_TAG | JSON_HEX_AMP); // phpcs:ignore WordPress.Security.EscapeOutput ?>, $ = i => document.getElementById(i);
  const ICO = { ok: 'M4 12.5l5.5 5.5L20 6.5', no: 'M5 5l14 14M19 5L5 19', red: 'M12 5v9M12 19v.01', deshecho: 'M8 5L3 10l5 5M3 10h11a5 5 0 0 1 0 10h-3' };
  let vid = $('v'), track = null, det = null, ocupado = false, ultimo = '', visto = 0, tm = 0, actual = null, pend = null, ac = null, lock = null;
  const espera = ms => new Promise(r => setTimeout(r, ms));

  async function api(d) {
    for (let i = 0; ; i++) {
      const ab = new AbortController(), t = setTimeout(() => ab.abort(), 8000);
      try {
        const r = await fetch(C.api, { method: 'POST', credentials: 'omit', cache: 'no-store', signal: ab.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ev: C.ev, k: C.k, ...d }) });
        const j = await r.json(); if (!r.ok) return { r: r.status === 403 ? 'no' : 'red', t: r.status === 403 ? 'ENLACE CADUCADO' : 'SIN COMPROBAR', d: j.message || 'Vuelve a leer el QR.' };
        if (j.cuenta) { $('den').textContent = j.cuenta.dentro; $('tot').textContent = j.cuenta.total }
        return j;
      } catch { if (i) return { r: 'red', t: 'SIN CONEXIÓN', d: 'La entrada no se ha comprobado. Mira el wifi o los datos.' }; await espera(600) } finally { clearTimeout(t) }
    }
  }
  function suena(ok) {
    navigator.vibrate?.(ok ? 120 : [250, 100, 250]);
    if (!ac) return; const t = ac.currentTime;
    (ok ? [[880, 0], [1320, .11]] : [[200, 0], [200, .28]]).forEach(([f, s]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = ok ? 'sine' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(ok ? .4 : .25, t + s); g.gain.exponentialRampToValueAtTime(.001, t + s + (ok ? .16 : .24)); o.connect(g).connect(ac.destination); o.start(t + s); o.stop(t + s + .26) });
  }
  function muestra(j) {
    const ok = j.r === 'ok'; actual = j; clearTimeout(tm);
    $('res').className = j.r; $('ri').setAttribute('d', ICO[j.r] || ICO.no); $('rt').textContent = j.t; $('rd').textContent = j.d || '';
    $('rq').textContent = [j.nombre, j.tipo].filter(Boolean).join(' · '); $('un').hidden = !ok; $('ok').textContent = j.r === 'red' && pend ? 'Reintentar' : 'Siguiente';
    $('res').hidden = false; $('ok').focus({ preventScroll: true }); if (j.r !== 'deshecho') suena(ok);
    if (ok || j.r === 'deshecho') tm = setTimeout(cierra, 2500); // el rojo se queda hasta que la puerta lo cierra
  }
  function cierra() { clearTimeout(tm); $('res').hidden = true; $('ok').blur(); ocupado = false }
  async function comprueba(q, rid) {
    ocupado = true; pend = { q, rid: rid || Math.random().toString(36).slice(2, 14) + Date.now().toString(36) };
    const j = await api({ a: 'entrar', ...pend }); if (j.r !== 'red') pend = null; muestra(j);
  }
  $('ok').onclick = () => { if (pend) { const p = pend; $('res').hidden = true; comprueba(p.q, p.rid) } else cierra() };
  $('un').onclick = async () => { clearTimeout(tm); const c = actual.code; $('un').hidden = true; muestra(await api({ a: 'deshacer', q: c })) };
  $('f').onsubmit = e => { e.preventDefault(); const q = $('c').value.trim(); if (!q || ocupado) return; $('c').value = ''; $('c').blur(); comprueba(q) };

  const lienzo = document.createElement('canvas'), cx = lienzo.getContext('2d', { willReadFrequently: true });
  async function lee() {
    if (det) { try { return (await det.detect(vid))[0]?.rawValue || '' } catch { det = null } }
    if (!window.jsQR) return '';
    const s = Math.min(vid.videoWidth, vid.videoHeight), l = Math.min(640, s); if (!s) return '';
    lienzo.width = lienzo.height = l; cx.drawImage(vid, (vid.videoWidth - s) / 2, (vid.videoHeight - s) / 2, s, s, 0, 0, l, l);
    return jsQR(cx.getImageData(0, 0, l, l).data, l, l, { inversionAttempts: 'dontInvert' })?.data || '';
  }
  async function bucle() {
    while (track && track.readyState === 'live') {
      if (vid.readyState >= 2 && !document.hidden) {
        const q = await lee(), t = Date.now();
        // el mismo QR no se vuelve a leer mientras siga delante de la cámara
        if (q) { const mismo = q === ultimo && t - visto < 1500; if (mismo || !ocupado) { ultimo = q; visto = t } if (!mismo && !ocupado) comprueba(q) }
      }
      await espera(120);
    }
    para('La cámara se ha cerrado.');
  }
  function para(m) { track?.stop(); track = null; vid.hidden = $('mira').hidden = $('luz').hidden = true; $('msg').textContent = m; $('ini').hidden = false }
  const despierta = async () => { try { lock = await navigator.wakeLock?.request('screen') } catch {} };
  $('go').onclick = async () => {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume() } catch {}
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw { name: 'NoCam' };
      const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      vid.srcObject = st; track = st.getVideoTracks()[0]; await vid.play();
      if ('BarcodeDetector' in window) try { if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }) } catch {}
      $('ini').hidden = true; vid.hidden = $('mira').hidden = false; $('luz').hidden = !track.getCapabilities?.().torch; despierta(); bucle();
    } catch (e) {
      para(e.name === 'NotAllowedError' ? 'No hay permiso para usar la cámara. Actívalo en los ajustes del navegador para esta web, o escribe el código abajo.' : 'No se ha podido abrir la cámara. Abre este enlace en Chrome o Safari, o escribe el código abajo.');
    }
  };
  $('luz').onclick = async () => { const on = $('luz').getAttribute('aria-pressed') !== 'true'; try { await track.applyConstraints({ advanced: [{ torch: on }] }); $('luz').setAttribute('aria-pressed', on) } catch {} };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && track) despierta() });
  setInterval(() => { if (!document.hidden && !ocupado) api({ a: 'estado' }) }, 30000);
})();
</script></body></html><?php
}

/* ---------- WooCommerce › FOCO · Puerta ---------- */
add_action('admin_menu', function () {
  add_submenu_page('woocommerce', 'FOCO · Puerta', 'FOCO · Puerta', 'manage_woocommerce', 'foco-puerta', 'foco28d_admin');
}, 60);

function foco28d_admin() {
  if (!current_user_can('manage_woocommerce') || !function_exists('wc_get_products')) return;
  $desde = wp_date('Y-m-d', time() - 2 * DAY_IN_SECONDS); $ps = [];
  foreach (wc_get_products(['status' => ['publish', 'private'], 'limit' => 100, 'meta_key' => '_foco_entrada', 'meta_value' => 'yes', 'return' => 'objects']) as $p) {
    $ev = foco28e_evento($p->get_id()); if (!$ev['fecha'] || $ev['fecha'] >= $desde) $ps[] = $ev;
  }
  usort($ps, function ($a, $b) { return strcmp($a['fecha'] ?: '9999', $b['fecha'] ?: '9999'); });
  echo '<div class="wrap"><h1>FOCO · Puerta</h1><p>Lee el QR con el móvil o la tablet de la puerta, o envía el enlace a quien controla la entrada. No necesita cuenta. Quien tenga el enlace puede validar entradas de ese evento: compártelo solo con tu equipo.</p>';
  if (isset($_GET['nuevo'])) echo '<div class="notice notice-success"><p>Enlace cambiado. El anterior ya no funciona.</p></div>'; // phpcs:ignore WordPress.Security.NonceVerification
  if (!$ps) echo '<p>No hay eventos próximos con «Entrada FOCO».</p>';
  foreach ($ps as $ev) {
    $u = foco28d_url($ev['id']); $c = foco28d_cuenta($ev['id']);
    echo '<div class="card" style="max-width:760px;display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="width:150px">' . foco28e_qr_svg($u) . '</div><div style="flex:1;min-width:260px"><h2 style="margin-top:0">' . esc_html($ev['t']) . '</h2><p>' . esc_html(foco28e_cuando($ev)) . '<br><strong>' . (int) $c['dentro'] . ' de ' . (int) $c['total'] . '</strong> han entrado</p>' // phpcs:ignore WordPress.Security.EscapeOutput
      . '<p><input type="text" readonly class="large-text code" aria-label="Enlace de puerta" onclick="this.select()" value="' . esc_attr($u) . '"></p>'
      . '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '" onsubmit="return confirm(\'El enlace actual dejará de funcionar en todos los móviles. ¿Cambiarlo?\')"><input type="hidden" name="action" value="foco28d_enlace"><input type="hidden" name="id" value="' . (int) $ev['id'] . '">' . wp_nonce_field('foco28d_enlace_' . $ev['id'], '_wpnonce', true, false)
      . '<a class="button button-primary" target="_blank" rel="noopener noreferrer" href="' . esc_url($u) . '">Abrir la puerta</a> <button class="button">Cambiar el enlace</button></form></div></div>';
  }
  echo '</div>';
}
add_action('admin_post_foco28d_enlace', function () {
  $id = absint($_POST['id'] ?? 0);
  check_admin_referer('foco28d_enlace_' . $id);
  if (!current_user_can('manage_woocommerce') || !foco28e_es_entrada($id)) wp_die('No tienes permiso.', '', ['response' => 403]);
  foco28d_clave($id, true);
  wp_safe_redirect(admin_url('admin.php?page=foco-puerta&nuevo=1')); exit;
});
