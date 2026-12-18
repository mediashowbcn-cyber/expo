<?php
/**
 * FOCO v25 · conector de WordPress para las 100 mejoras.
 * Rutas nuevas bajo /wp-json/foco/v25/. Usa las funciones de foco-api.php y foco-v12.php
 * (msb_foco_app_dir, msb_foco_freno, msb_foco_eventos_ok, msb_email_avisos) y no cambia sus rutas.
 * Opciones propias con prefijo foco_v25_ y transients foco25_. Sin cookies ni IP guardadas: los contadores son agregados.
 * Los eventos aprobados van a la opción foco_eventos_ok, la misma que sirve /foco/v1/eventos.
 * Las ediciones de contenidos se guardan en opciones (foco_v25_datos_*), no en archivos del plugin,
 * para que no se pierdan al actualizarlo. Compatible con PHP 7.4.
 * Se carga desde el plugin «FOCO · App» (foco-app.php).
 */
if (!defined('ABSPATH')) exit;

const FOCO25_VER = '25.0.0';
function foco25_dir() { return msb_foco_app_dir(); }                          // app/ del plugin «FOCO · App»
function foco25_get($k, $d = []) { $v = get_option('foco_v25_' . $k, $d); return is_array($d) && !is_array($v) ? $d : $v; }
function foco25_set($k, $v) { update_option('foco_v25_' . $k, $v, false); }
function foco25_s($v, $n = 200) { return mb_substr(sanitize_text_field((string) $v), 0, $n); }
function foco25_key($id) { return substr(hash_hmac('sha256', 'foco25|' . $id, wp_salt('auth')), 0, 16); }
function foco25_ok($k, $id) { return is_string($k) && strlen($k) === 16 && hash_equals(foco25_key($id), $k); }
function foco25_admin_mail() { $m = foco25_get('ajustes', [])['email'] ?? ''; return is_email($m) ? $m : msb_email_avisos(); }
function foco25_rate($k, $max, $win = 3600) { // freno por visitante sin guardar la IP
  if ($win === 3600) return msb_foco_freno('v25_' . substr(sanitize_key($k), 0, 20), $max);
  $t = 'foco25_rl_' . md5($k . ($_SERVER['REMOTE_ADDR'] ?? '') . wp_salt() . floor(time() / $win)); $n = (int) get_transient($t); if ($n >= $max) return false; set_transient($t, $n + 1, $win); return true; }
const FOCO25_EDITABLES = ['locales', 'planes', 'articulos', 'noticias', 'anuncios'];
function foco25_json($name) { // la edición guardada en el panel manda sobre el archivo del plugin
  $name = basename(sanitize_key($name));
  if (in_array($name, FOCO25_EDITABLES, true)) { $o = get_option('foco_v25_datos_' . $name, null); if (is_array($o)) return $o; }
  $f = foco25_dir() . 'data/' . $name . '.json'; return is_readable($f) ? json_decode(file_get_contents($f), true) : null; }
/* Eventos publicados: los del archivo y los aprobados (opción foco_eventos_ok, la misma que usa /foco/v1/eventos). */
function foco25_eventos() { return array_merge((array) foco25_json('eventos'), array_values(msb_foco_eventos_ok())); }
/* Las rutas de datos de /foco/v1/ también devuelven la versión editada en el panel. */
add_filter('rest_request_after_callbacks', function ($res, $handler, $req) {
  if (!preg_match('#^/foco/v1/(' . implode('|', FOCO25_EDITABLES) . ')$#', $req->get_route(), $m) || is_wp_error($res)) return $res;
  $o = get_option('foco_v25_datos_' . $m[1], null); if (!is_array($o)) return $res;
  $r = rest_ensure_response($o); $r->header('Cache-Control', 'public, max-age=300'); return $r;
}, 10, 3);
function foco25_locales() { static $L = null; if ($L === null) { $L = []; foreach ((array) foco25_json('locales') as $l) if (!empty($l['id'])) $L[$l['id']] = $l; } return $L; }
function foco25_count($ev, $k = '', $extra = []) { // contador agregado por semana, evento, clave, barrio y hora
  $w = gmdate('o-W'); $c = foco25_get('cont', []); $c[$w][$ev][$k] = ($c[$w][$ev][$k] ?? 0) + 1;
  if (!empty($extra['b'])) { $h = (int) current_time('G'); $c[$w]['_barrio_hora'][$extra['b'] . '|' . $h] = ($c[$w]['_barrio_hora'][$extra['b'] . '|' . $h] ?? 0) + 1; }
  if (count($c) > 60) $c = array_slice($c, -60, null, true); foco25_set('cont', $c);
}

add_action('rest_api_init', function () {
  $ns = 'foco/v25';
  $pub = ['permission_callback' => '__return_true'];
  register_rest_route($ns, '/config', $pub + ['methods' => 'GET', 'callback' => 'foco25_config']);
  register_rest_route($ns, '/datos/(?P<n>[a-z0-9-]+)', $pub + ['methods' => 'GET', 'callback' => function ($r) { $d = foco25_json($r['n']); return $d === null ? new WP_Error('no', 'No encontrado', ['status' => 404]) : $d; }]);
  register_rest_route($ns, '/evento', $pub + ['methods' => 'POST', 'callback' => 'foco25_evento']);
  register_rest_route($ns, '/agenda\.(?P<f>ics|json)', $pub + ['methods' => 'GET', 'callback' => 'foco25_feed']);
  register_rest_route($ns, '/grupo/(?P<id>[A-Za-z0-9_-]{4,40})', $pub + ['methods' => 'GET,POST', 'callback' => 'foco25_grupo']);
  register_rest_route($ns, '/grupo/(?P<id>[A-Za-z0-9_-]{4,40})/pos', $pub + ['methods' => 'GET,POST', 'callback' => 'foco25_pos']);
  foreach (['plan', 'propuesta', 'foto', 'lista', 'anunciate', 'error', 'guardado', 'hit', 'encuesta'] as $p) register_rest_route($ns, '/' . $p, $pub + ['methods' => 'POST', 'callback' => function ($r) use ($p) { return call_user_func('foco25_post_' . $p, $r->get_json_params() ?: []); }]);
  register_rest_route($ns, '/perfil', $pub + ['methods' => 'POST', 'callback' => 'foco25_perfil_post']);
  register_rest_route($ns, '/perfil/(?P<c>[A-Z0-9-]{14})', $pub + ['methods' => 'GET', 'callback' => 'foco25_perfil_get']);
  register_rest_route($ns, '/local/(?P<id>[a-z0-9-]+)', $pub + ['methods' => 'GET,POST', 'callback' => 'foco25_local']);
  register_rest_route($ns, '/aprobar', $pub + ['methods' => 'GET', 'callback' => 'foco25_aprobar_link']);
  register_rest_route($ns, '/anunciante/(?P<a>[a-z0-9-]+)', $pub + ['methods' => 'GET', 'callback' => 'foco25_anunciante']);
  register_rest_route($ns, '/datos-abiertos', $pub + ['methods' => 'GET', 'callback' => 'foco25_abiertos']);
});

/* ---------- configuración pública (lo que la redacción y los locales publican) ---------- */
function foco25_config() {
  $c = foco25_get('cfg', []); $loc = foco25_get('loc', []); $hoy = current_time('Y-m-d');
  $out = ['ofertas' => [], 'horarios' => [], 'hueco' => [], 'locales' => [], 'erratas' => $c['erratas'] ?? [], 'reparto' => $c['reparto'] ?? []];
  foreach ($loc as $id => $x) {
    if (!empty($x['oferta']['t']) && (empty($x['oferta']['hasta']) || $x['oferta']['hasta'] >= $hoy)) $out['ofertas'][] = ['l' => $id, 'id' => $id . '-of', 't' => $x['oferta']['t'], 'hasta' => $x['oferta']['hasta'] ?? '', 'cod' => $x['oferta']['cod'] ?? ''];
    if (!empty($x['hor_ok'])) $out['horarios'][$id] = $x['hor_ok'];
    if (($x['hueco'] ?? '') === $hoy) $out['hueco'][$id] = $hoy;
    $pubx = array_filter(['acc' => $x['acc_ok'] ?? '', 'hor' => $x['hor_txt_ok'] ?? '', 'res' => $x['res'] ?? '', 'rec' => $x['rec'] ?? '', 'fotos' => $x['fotos'] ?? []]);
    if ($pubx) $out['locales'][$id] = $pubx;
    if (!empty($x['agotado'])) foreach ($out['reparto'] as &$r) if (($r['l'] ?? '') === $id) $r['agotado'] = 1;
  }
  foreach (['packs', 'destacados', 'patrocinio', 'avisos', 'lila', 'recompensa', 'entradas', 'club', 'donar', 'afiliado'] as $k) if (isset($c[$k])) $out[$k] = $c[$k];
  $w = gmdate('o-W'); $g = foco25_get('cont', [])[$w]['guardar'] ?? []; arsort($g); $out['top'] = array_slice(array_keys($g), 0, 8);
  $r = new WP_REST_Response($out); $r->header('Cache-Control', 'public, max-age=120'); return $r;
}

/* ---------- 1–4, 8–9 · eventos: cola propia, enlace privado del local, semanales, duplicados, aprobar en un toque ---------- */
function foco25_norm($s) { return substr(preg_replace('/[^a-z0-9]/', '', strtolower(remove_accents((string) $s))), 0, 14); }
function foco25_evento($r) {
  $d = $r->get_json_params() ?: [];
  if (!empty($d['hp'])) return ['ok' => true];
  if (!foco25_rate('ev', 5)) return new WP_Error('rate', 'Demasiados envíos', ['status' => 429]);
  $L = foco25_locales(); $l = foco25_s($d['l'] ?? '', 60);
  if ($l !== 'otro' && !isset($L[$l])) return new WP_Error('local', 'Local desconocido', ['status' => 400]);
  $f = foco25_s($d['f'] ?? '', 10); $h = foco25_s($d['h'] ?? '', 5);
  if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $f) || !preg_match('/^\d{2}:\d{2}$/', $h)) return new WP_Error('fecha', 'Fecha u hora no válidas', ['status' => 400]);
  $de_local = foco25_ok($d['k'] ?? '', $l);
  if (!$de_local && empty($d['c'])) return new WP_Error('contacto', 'Falta el contacto', ['status' => 400]);
  $ev = ['id' => 'v25-' . wp_generate_password(8, false, false), 'l' => $l, 't' => foco25_s($d['t'] ?? '', 90), 'f' => $f, 'h' => $h, 'p' => foco25_s($d['p'] ?? '', 30), 's' => foco25_s($d['s'] ?? '', 30), 'u' => esc_url_raw($d['u'] ?? ''), 'd' => foco25_s($d['d'] ?? '', 280), 'c' => foco25_s($d['c'] ?? '', 80), 'rep' => ($d['rep'] ?? '') === 'w' ? 'w' : '', 'de_local' => $de_local, 'at' => time(), 'tok' => wp_generate_password(20, false, false)];
  if ($ev['rep']) $ev['hasta'] = gmdate('Y-m-d', strtotime($f . ' +3 months'));
  $q = foco25_get('eventos_q', []);
  foreach (array_merge($q, foco25_eventos()) as $o) // 9 · duplicados: mismo local, fecha y título parecido
    if (($o['l'] ?? '') === $l && ($o['f'] ?? '') === $f && foco25_norm($o['t'] ?? '') === foco25_norm($ev['t'])) return ['ok' => true, 'dup' => true];
  $q[] = $ev; foco25_set('eventos_q', array_slice($q, -300));
  $link = rest_url('foco/v25/aprobar') . '?id=' . $ev['id'] . '&t=' . $ev['tok'];
  wp_mail(foco25_admin_mail(), 'FOCO · Evento para aprobar: ' . $ev['t'], "{$ev['t']}\n" . ($L[$l]['n'] ?? $l) . "\n{$ev['f']} {$ev['h']}" . ($ev['rep'] ? ' (cada semana)' : '') . "\n{$ev['d']}\nContacto: {$ev['c']}\n\nAPROBAR Y PUBLICAR (un toque):\n$link&a=1\n\nRechazar:\n$link&a=0");
  return ['ok' => true];
}
function foco25_publicar($ev) { // lo añade a foco_eventos_ok, con el mismo formato que los aprobados en «FOCO · Eventos»
  $ok = get_option('foco_eventos_ok', []); $ok = is_array($ok) ? $ok : [];
  $pub = array_intersect_key($ev, array_flip(['l', 't', 'f', 'h', 'p', 's', 'u', 'd', 'rep', 'hasta', 'pub', 'pag', 'c']));
  $pub['l'] = $pub['l'] === 'otro' ? '' : $pub['l']; $pub['id'] = 'pub-' . strtolower(substr($ev['id'], 4)); $pub['r'] = current_time('mysql');
  $ok[$pub['id']] = array_filter($pub, function ($v) { return $v !== '' && $v !== null; });
  return update_option('foco_eventos_ok', $ok, false) || isset(get_option('foco_eventos_ok', [])[$pub['id']]);
}
/* Eventos semanales: cada hora se pasa la fecha a la próxima semana cuando ya ha pasado, hasta su fecha final. */
function foco25_rodar_semanales() {
  $ok = get_option('foco_eventos_ok', []); if (!is_array($ok)) return; $hoy = current_time('Y-m-d'); $cambio = false;
  foreach ($ok as $id => $e) { if (($e['rep'] ?? '') !== 'w' || ($e['f'] ?? '') >= $hoy) continue;
    $f = $e['f']; while ($f < $hoy) $f = gmdate('Y-m-d', strtotime($f . ' +7 days'));
    if (!empty($e['hasta']) && $f > $e['hasta']) unset($ok[$id]); else $ok[$id]['f'] = $f; $cambio = true; }
  if ($cambio) update_option('foco_eventos_ok', $ok, false);
}
function foco25_decidir($id, $si) {
  $q = foco25_get('eventos_q', []); $ok = false;
  foreach ($q as $i => $e) if ($e['id'] === $id) { if ($si) $ok = foco25_publicar($e); else $ok = true; unset($q[$i]); if ($si && $ok && is_email($e['c'] ?? '')) wp_mail($e['c'], 'FOCO · Tu evento ya está publicado', "«{$e['t']}» ya sale en la agenda de FOCO.\nhttps://mediashowbcn.com/revista/app/#agenda"); }
  foco25_set('eventos_q', array_values($q)); return $ok;
}
function foco25_aprobar_link($r) {
  $id = foco25_s($r['id'] ?? '', 20); $t = (string) ($r['t'] ?? ''); $found = null;
  foreach (foco25_get('eventos_q', []) as $e) if ($e['id'] === $id) $found = $e;
  header('Content-Type: text/html; charset=utf-8');
  if (!$found || !hash_equals($found['tok'], $t)) { echo '<p style="font:18px system-ui;padding:24px">Este enlace ya se usó o no es válido.</p>'; exit; }
  $ok = foco25_decidir($id, ($r['a'] ?? '') === '1');
  echo '<meta name="viewport" content="width=device-width"><p style="font:20px system-ui;padding:24px">' . (($r['a'] ?? '') === '1' ? ($ok ? '✔ Publicado en la agenda de FOCO.' : 'No se ha podido guardar. Inténtalo desde Herramientas › FOCO · Estadísticas y avanzado.') : '✕ Rechazado.') . '</p>'; exit;
}
/* 10 · feed abierto de la agenda (iCal y JSON) */
function foco25_feed($r) {
  $ev = foco25_eventos(); $L = foco25_locales(); $out = [];
  foreach ($ev as $e) { $dates = [$e['f']]; if (($e['rep'] ?? '') === 'w') { $d = strtotime($e['f']); $end = strtotime($e['hasta'] ?? '+3 months'); while (($d = strtotime('+7 days', $d)) <= $end) $dates[] = gmdate('Y-m-d', $d); }
    foreach ($dates as $f) $out[] = ['id' => $e['id'] . '-' . $f, 'titulo' => $e['t'], 'fecha' => $f, 'hora' => $e['h'], 'lugar' => $L[$e['l']]['n'] ?? '', 'direccion' => $L[$e['l']]['a'] ?? '', 'lat' => $L[$e['l']]['lat'] ?? null, 'lon' => $L[$e['l']]['lon'] ?? null, 'precio' => $e['p'] ?? '', 'url' => $e['u'] ?? '', 'publicidad' => !empty($e['pub'])]; }
  if ($r['f'] === 'json') return ['fuente' => 'Agenda FOCO Barcelona · Media Show BCN · CC BY 4.0 (cita «FOCO Barcelona»)', 'eventos' => $out];
  $esc = function ($s) { return preg_replace('/([,;\\\\])/', '\\\\$1', str_replace("\n", '\\n', (string) $s)); };
  $ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//FOCO Barcelona//Agenda//ES\r\nX-WR-CALNAME:FOCO · Agenda de la noche\r\nX-WR-TIMEZONE:Europe/Madrid\r\n";
  foreach ($out as $e) { $s = str_replace(['-', ':'], '', $e['fecha'] . 'T' . (preg_match('/^\d\d:\d\d$/', $e['hora']) ? $e['hora'] : '20:00') . '00');
    $ics .= "BEGIN:VEVENT\r\nUID:{$e['id']}@foco\r\nDTSTAMP:" . gmdate('Ymd\THis\Z') . "\r\nDTSTART;TZID=Europe/Madrid:$s\r\nSUMMARY:" . $esc($e['titulo']) . "\r\nLOCATION:" . $esc(trim($e['lugar'] . ', ' . $e['direccion'], ', ')) . "\r\n" . ($e['url'] ? 'URL:' . $e['url'] . "\r\n" : '') . "END:VEVENT\r\n"; }
  header('Content-Type: text/calendar; charset=utf-8'); header('Content-Disposition: inline; filename="foco-agenda.ics"'); echo $ics . "END:VCALENDAR\r\n"; exit;
}

/* ---------- 32, 36, 39 · grupos: hora de cierre, presupuesto y posición en directo (opt-in, 6 h) ---------- */
function foco25_grupo($r) {
  $id = $r['id']; $g = get_transient('foco25_g_' . $id) ?: [];
  if ($r->get_method() === 'POST') { $d = $r->get_json_params() ?: []; if (!foco25_rate('g' . $id, 60)) return new WP_Error('rate', 'Demasiadas peticiones. Prueba dentro de un rato.', ['status' => 429]);
    if (!empty($d['cierre']) && preg_match('/^\d{2}:\d{2}$/', $d['cierre'])) $g['cierre'] = $d['cierre'];
    if (isset($d['presu']) && !empty($d['u'])) $g['presu'][substr(md5($d['u']), 0, 10)] = max(0, min(3, (int) $d['presu']));
    set_transient('foco25_g_' . $id, $g, 7 * DAY_IN_SECONDS); }
  return ['cierre' => $g['cierre'] ?? '', 'presu' => array_filter($g['presu'] ?? [])];
}
function foco25_pos($r) {
  $k = 'foco25_p_' . $r['id']; $p = get_transient($k) ?: [];
  if ($r->get_method() === 'POST') { $d = $r->get_json_params() ?: []; $u = substr(md5((string) ($d['u'] ?? '')), 0, 10);
    if (!empty($d['off'])) unset($p[$u]); elseif (isset($d['lat'], $d['lon'])) $p[$u] = ['lat' => round((float) $d['lat'], 4), 'lon' => round((float) $d['lon'], 4), 'alias' => foco25_s($d['alias'] ?? '', 24), 't' => time()];
    set_transient($k, $p, 6 * HOUR_IN_SECONDS); }
  return ['pos' => array_values(array_filter($p, function ($x) { return time() - $x['t'] < 6 * 3600; }))];
}

/* ---------- 38, 79, 76, 64/68/80, 62, 92, 26, 58 · envíos de la comunidad (todo queda pendiente de la redacción) ---------- */
function foco25_queue($k, $item, $max = 200) { $q = foco25_get('q_' . $k, []); $item['at'] = time(); $item['id'] = wp_generate_password(8, false, false); $q[] = $item; foco25_set('q_' . $k, array_slice($q, -$max)); return ['ok' => true]; }
function foco25_post_plan($d) { if (!foco25_rate('plan', 5)) return ['ok' => false]; $L = foco25_locales(); $p = array_values(array_filter(array_map('sanitize_key', (array) ($d['p'] ?? [])), function ($x) use ($L) { return isset($L[$x]); })); if (count($p) < 2) return ['ok' => false]; return foco25_queue('planes', ['t' => foco25_s($d['t'] ?? '', 70), 'p' => $p, 'd' => foco25_s($d['d'] ?? '', 240), 'a' => foco25_s($d['a'] ?? '', 30)]); }
function foco25_post_propuesta($d) { if (!foco25_rate('prop', 5)) return ['ok' => false]; return foco25_queue('propuestas', ['n' => foco25_s($d['n'] ?? '', 70), 'b' => foco25_s($d['b'] ?? '', 40), 'd' => foco25_s($d['d'] ?? '', 240), 'a' => foco25_s($d['a'] ?? '', 30)]); }
function foco25_post_foto($d) {
  if (!foco25_rate('foto', 4)) return ['ok' => false]; $l = sanitize_key($d['l'] ?? ''); if (!isset(foco25_locales()[$l])) return ['ok' => false];
  if (!preg_match('#^data:image/jpeg;base64,([A-Za-z0-9+/=]+)$#', (string) ($d['img'] ?? ''), $m)) return ['ok' => false];
  $bin = base64_decode($m[1]); if (strlen($bin) > 900000 || @imagecreatefromstring($bin) === false) return ['ok' => false];
  $up = wp_upload_dir(); $dir = $up['basedir'] . '/foco25-fotos/pendientes'; wp_mkdir_p($dir); @file_put_contents(dirname($dir) . '/index.html', '');
  $name = $l . '-' . wp_generate_password(10, false, false) . '.jpg'; file_put_contents("$dir/$name", $bin);
  return foco25_queue('fotos', ['l' => $l, 'f' => $name, 'a' => foco25_s($d['a'] ?? '', 24)]);
}
function foco25_post_lista($d) { if (!foco25_rate('lista', 3)) return ['ok' => false]; $c = sanitize_email($d['c'] ?? ''); $l = sanitize_key($d['l'] ?? ''); if (!is_email($c) || !in_array($l, ['session', 'club', 'encuentros'], true)) return ['ok' => false]; $q = foco25_get('listas', []); $q[$l][strtolower($c)] = current_time('Y-m-d'); foco25_set('listas', $q); return ['ok' => true]; }
function foco25_post_anunciate($d) { if (!foco25_rate('anun', 3)) return ['ok' => false]; return foco25_queue('anunciate', array_map(function ($v) { return foco25_s($v, 200); }, array_slice((array) $d, 0, 10, true))); }
function foco25_post_error($d) {
  if (!foco25_rate('err', 10)) return ['ok' => false]; $k = md5(($d['m'] ?? '') . ($d['s'] ?? '')); $e = foco25_get('errores', []); $hoy = current_time('Y-m-d');
  $e[$k] = ['m' => foco25_s($d['m'] ?? '', 200), 's' => foco25_s($d['s'] ?? '', 120), 'v' => foco25_s($d['v'] ?? '', 12), 'ua' => foco25_s($d['ua'] ?? '', 12), 'n' => ($e[$k]['n'] ?? 0) + 1, 'ult' => $hoy, 'avisado' => $e[$k]['avisado'] ?? ''];
  if ($e[$k]['n'] >= 10 && $e[$k]['avisado'] !== $hoy) { $e[$k]['avisado'] = $hoy; wp_mail(foco25_admin_mail(), 'FOCO · Error repetido en la app', "Se ha repetido {$e[$k]['n']} veces:\n{$e[$k]['m']}\n{$e[$k]['s']}\nVersión {$e[$k]['v']}"); }
  uasort($e, function ($a, $b) { return $b['n'] <=> $a['n']; }); foco25_set('errores', array_slice($e, 0, 100, true)); return ['ok' => true];
}
function foco25_post_guardado($d) { $l = sanitize_key($d['l'] ?? ''); if (isset(foco25_locales()[$l]) && foco25_rate('gu' . $l, 3)) foco25_count('guardar', $l); return ['ok' => true]; }
function foco25_post_hit($d) { // contadores por local para el panel y el resumen semanal (vista, llegar, llamar, qr, anuncio…)
  $e = sanitize_key($d['e'] ?? ''); $k = foco25_s($d['k'] ?? '', 60); if (!in_array($e, ['local', 'llegar', 'llamar', 'web', 'instagram', 'qr', 'anuncio', 'chollo', 'reserva', 'hotel', 'codigo', 'velocidad', 'cerca', 'volver25', 'entradas'], true) || !foco25_rate('hit', 300)) return ['ok' => true];
  $L = foco25_locales(); foco25_count($e, $k, ['b' => $L[$k]['b'] ?? '']); return ['ok' => true];
}
function foco25_post_encuesta($d) { $l = sanitize_key($d['l'] ?? ''); if (!isset(foco25_locales()[$l]) || !foco25_rate('enc' . $l, 2, 86400)) return ['ok' => false]; $r = array_map(function ($x) { return max(1, min(5, (int) $x)); }, array_slice((array) ($d['r'] ?? []), 0, 3)); if (count($r) !== 3) return ['ok' => false]; $e = foco25_get('encuestas', []); $m = current_time('Y-m'); foreach ($r as $i => $v) { $e[$l][$m][$i][0] = ($e[$l][$m][$i][0] ?? 0) + $v; $e[$l][$m][$i][1] = ($e[$l][$m][$i][1] ?? 0) + 1; } foco25_set('encuestas', $e); return ['ok' => true]; }

/* ---------- 77 · perfil sin datos personales: alias + código ---------- */
function foco25_perfil_post($r) {
  $d = $r->get_json_params() ?: []; if (!foco25_rate('perfil', 10)) return new WP_Error('rate', 'Demasiadas peticiones. Prueba dentro de un rato.', ['status' => 429]);
  $P = foco25_get('perfiles', []); $c = strtoupper(foco25_s($d['cod'] ?? '', 14));
  if (!$c || !isset($P[$c])) { do { $c = implode('-', str_split(strtoupper(wp_generate_password(12, false, false)), 4)); } while (isset($P[$c])); }
  $data = ['favs' => array_slice(array_map('sanitize_key', (array) ($d['d']['favs'] ?? [])), 0, 300), 'sellos' => array_slice(array_map(function ($v) { return foco25_s($v, 10); }, (array) ($d['d']['sellos'] ?? [])), 0, 300, true), 'ins' => array_slice((array) ($d['d']['ins'] ?? []), 0, 30, true)];
  $P[$c] = ['a' => foco25_s($d['a'] ?? '', 24), 'd' => $data, 't' => time()]; foco25_set('perfiles', array_slice($P, -5000, null, true)); return ['cod' => $c];
}
function foco25_perfil_get($r) { if (!foco25_rate('perfilg', 20)) return new WP_Error('rate', 'Demasiadas peticiones. Prueba dentro de un rato.', ['status' => 429]); $P = foco25_get('perfiles', []); $c = $r['c']; return isset($P[$c]) ? ['a' => $P[$c]['a'], 'd' => $P[$c]['d']] : new WP_Error('no', 'No encontrado', ['status' => 404]); }

/* ---------- 51–60 · panel del local (enlace privado con clave): horario, foto, oferta, hueco, accesibilidad, reservas, recompensa, agotado, encargados ---------- */
function foco25_local($r) {
  $id = $r['id']; $L = foco25_locales(); if (!isset($L[$id])) return new WP_Error('no', 'No encontrado', ['status' => 404]);
  $k = (string) ($r['k'] ?? ''); $loc = foco25_get('loc', []); $x = $loc[$id] ?? [];
  $ok = foco25_ok($k, $id) || in_array($k, array_column($x['usuarios'] ?? [], 'k'), true); // 57 · varios usuarios con su propia clave
  if (!$ok) return new WP_Error('clave', 'Clave no válida', ['status' => 403]);
  if ($r->get_method() === 'POST') {
    $d = $r->get_json_params() ?: [];
    if (isset($d['hor'])) { $h = []; foreach ((array) $d['hor'] as $wd => $v) if (preg_match('/^\d{2}:\d{2}-\d{2}:\d{2}$/', (string) $v)) $h[(int) $wd] = $v; $x['hor_pend'] = $h; $x['hor_txt_pend'] = foco25_s($d['hor_txt'] ?? '', 80); }
    if (isset($d['acc'])) $x['acc_pend'] = foco25_s($d['acc'], 160);
    if (isset($d['res'])) $x['res'] = esc_url_raw($d['res']);
    if (isset($d['rec'])) $x['rec'] = foco25_s($d['rec'], 120);
    if (isset($d['oferta'])) $x['oferta'] = ['t' => foco25_s($d['oferta']['t'] ?? '', 90), 'hasta' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $d['oferta']['hasta'] ?? '') ? $d['oferta']['hasta'] : '', 'cod' => foco25_s($d['oferta']['cod'] ?? '', 20)];
    if (isset($d['hueco'])) $x['hueco'] = $d['hueco'] ? current_time('Y-m-d') : '';
    if (isset($d['agotado'])) $x['agotado'] = (int) !!$d['agotado'];
    if (isset($d['email']) && is_email($d['email'])) $x['email'] = sanitize_email($d['email']);
    if (!empty($d['nuevo_usuario']) && count($x['usuarios'] ?? []) < 5) $x['usuarios'][] = ['n' => foco25_s($d['nuevo_usuario'], 30), 'k' => substr(wp_generate_password(24, false, false), 0, 16)];
    if (isset($d['quitar_usuario'])) $x['usuarios'] = array_values(array_filter($x['usuarios'] ?? [], function ($u) use ($d) { return $u['k'] !== $d['quitar_usuario']; }));
    $loc[$id] = $x; foco25_set('loc', $loc);
    if (!empty($d['hor']) || !empty($d['acc'])) wp_mail(foco25_admin_mail(), 'FOCO · Cambio de ficha para revisar: ' . $L[$id]['n'], 'Revisa en Herramientas › FOCO · Estadísticas y avanzado › Locales.');
  }
  $c = foco25_get('cont', []); $sem = [];
  foreach (array_slice($c, -8, null, true) as $w => $e) { $row = ['semana' => $w]; foreach (['local', 'guardar', 'llegar', 'llamar', 'qr', 'chollo', 'reserva'] as $ev) $row[$ev] = $e[$ev][$id] ?? 0; $sem[] = $row; }
  $b = $L[$id]['b'] ?? ''; $vb = []; $w = gmdate('o-W'); foreach ($L as $lid => $l) if (($l['b'] ?? '') === $b) $vb[] = $c[$w]['local'][$lid] ?? 0; // 54 · comparar con su barrio (solo la media)
  $media = $vb ? array_sum($vb) / count($vb) : 0; $mio = $c[$w]['local'][$id] ?? 0;
  $enc = foco25_get('encuestas', [])[$id] ?? [];
  return ['local' => $L[$id], 'ficha' => array_diff_key($x, ['usuarios' => 1]) + ['usuarios' => array_map(function ($u) { return ['n' => $u['n'], 'k' => $u['k']]; }, $x['usuarios'] ?? [])], 'semanas' => $sem, 'barrio' => ['b' => $b, 'media' => round($media, 1), 'tu' => $mio, 'pct' => $media ? round(($mio - $media) / $media * 100) : null], 'encuesta' => $enc, 'evento_link' => home_url('/revista/app/#subir-' . $id . '-' . foco25_key($id))];
}
/* 66 · informe privado para anunciantes */
function foco25_anunciante($r) { $a = $r['a']; if (!foco25_ok((string) ($r['k'] ?? ''), 'anun-' . $a)) return new WP_Error('clave', 'Clave no válida', ['status' => 403]); $c = foco25_get('cont', []); $o = []; foreach ($c as $w => $e) { $clics = 0; foreach (($e['anuncio'] ?? []) as $k => $n) if (strpos($k, $a) !== false) $clics += $n; $o[] = ['semana' => $w, 'clics' => $clics, 'chollos' => array_sum(array_intersect_key($e['chollo'] ?? [], array_flip(preg_grep('/' . preg_quote($a, '/') . '/', array_keys($e['chollo'] ?? []))))), 'codigos' => $e['codigo'][$a] ?? 0]; } return ['anunciante' => $a, 'semanas' => $o]; }
/* 100 · datos abiertos de la noche: actividad agregada por barrio y hora (sin datos personales) */
function foco25_abiertos() { $c = foco25_get('cont', []); $o = []; foreach ($c as $w => $e) foreach (($e['_barrio_hora'] ?? []) as $k => $n) { [$b, $h] = explode('|', $k); if ($n >= 5) $o[] = ['semana' => $w, 'barrio' => $b, 'hora' => (int) $h, 'interacciones' => $n]; } return ['fuente' => 'FOCO Barcelona · Media Show BCN · CC BY 4.0', 'nota' => 'Interacciones anónimas con fichas de locales en la app FOCO, agregadas por semana, barrio y hora. Solo se publican celdas con 5 o más.', 'datos' => $o]; }

/* ---------- 7, 51, 93, 4 · tareas programadas ---------- */
add_action('init', function () {
  if (!wp_next_scheduled('foco25_lunes')) wp_schedule_event(strtotime('next monday 09:00'), 'weekly', 'foco25_lunes');
  if (!wp_next_scheduled('foco25_hora')) wp_schedule_event(time() + 300, 'hourly', 'foco25_hora');
});
add_action('foco25_lunes', function () {
  $L = foco25_locales(); $loc = foco25_get('loc', []); $ev = foco25_eventos(); $c = foco25_get('cont', []); $w = gmdate('o-W', strtotime('-7 days'));
  $hoy = current_time('Y-m-d'); $fin = gmdate('Y-m-d', strtotime($hoy . ' +7 days'));
  foreach ($loc as $id => $x) { if (empty($x['email']) || !isset($L[$id])) continue;
    $n = fn($e) => $c[$w][$e][$id] ?? 0; $tiene = false; foreach ($ev as $e) if (($e['l'] ?? '') === $id && $e['f'] >= $hoy && $e['f'] <= $fin) $tiene = true;
    $txt = "Hola, {$L[$id]['n']}:\n\nTu semana en FOCO\n· Visitas a tu ficha: {$n('local')}\n· Guardados: {$n('guardar')}\n· «Cómo llegar»: {$n('llegar')}\n· Llamadas: {$n('llamar')}\n· Escaneos de QR: {$n('qr')}\n\n";
    if (!$tiene) $txt .= "Esta semana no tienes eventos en la agenda. Súbelos en 30 segundos con tu enlace:\n" . home_url('/revista/app/#subir-' . $id . '-' . foco25_key($id)) . "\n\n";
    $txt .= "Tu panel: " . home_url('/revista/app/panel25/?l=' . $id . '&k=' . foco25_key($id)) . "\n\nFOCO Barcelona · Media Show BCN\nSi no quieres recibir este resumen, responde «baja».";
    wp_mail($x['email'], 'FOCO · Tu semana: ' . $n('local') . ' visitas', $txt); }
  // 93 · copia de seguridad semanal fuera de WordPress: JSON en uploads + aviso
  $up = wp_upload_dir(); $dir = $up['basedir'] . '/foco25-copias'; wp_mkdir_p($dir); @file_put_contents("$dir/index.html", ''); @file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n");
  $all = []; foreach (['cfg', 'loc', 'eventos_q', 'cont', 'perfiles', 'encuestas', 'q_planes', 'q_propuestas', 'q_fotos', 'q_anunciate', 'listas', 'ajustes'] as $k) $all[$k] = foco25_get($k, []);
  $all['eventos_publicados'] = get_option('foco_eventos_ok', []); foreach (FOCO25_EDITABLES as $n) $all['datos_' . $n] = get_option('foco_v25_datos_' . $n, null); $f = "$dir/foco-" . gmdate('Y-\sW') . '-' . wp_generate_password(6, false, false) . '.json';
  file_put_contents($f, wp_json_encode($all, JSON_UNESCAPED_UNICODE));
  wp_mail(foco25_admin_mail(), 'FOCO · Copia de seguridad semanal', "Copia guardada en el servidor:\n$f\n\nTambién se adjunta.", '', [$f]);
});
add_action('foco25_hora', 'foco25_rodar_semanales');
add_action('foco25_hora', function () { // 4 · importar la hoja de cálculo de la redacción (CSV publicado: fecha,hora,local_id,titulo,precio,enlace,descripcion)
  $u = foco25_get('ajustes', [])['sheet'] ?? ''; if (!$u || !wp_http_validate_url($u)) return;
  $r = wp_remote_get($u, ['timeout' => 15]); if (is_wp_error($r)) return; $rows = array_map('str_getcsv', preg_split('/\r?\n/', wp_remote_retrieve_body($r)));
  $seen = foco25_get('sheet_seen', []); $q = foco25_get('eventos_q', []); $L = foco25_locales();
  foreach (array_slice($rows, 1) as $c) { if (count($c) < 4) continue; $h = md5(implode('|', $c)); if (isset($seen[$h])) continue; $seen[$h] = 1;
    [$f, $hh, $l, $t] = $c; if (!isset($L[$l]) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $f)) continue;
    $q[] = ['id' => 'v25-' . wp_generate_password(8, false, false), 'l' => $l, 't' => foco25_s($t, 90), 'f' => $f, 'h' => foco25_s($hh, 5), 'p' => foco25_s($c[4] ?? '', 30), 'u' => esc_url_raw($c[5] ?? ''), 'd' => foco25_s($c[6] ?? '', 280), 'c' => 'redacción (hoja)', 'de_local' => false, 'at' => time(), 'tok' => wp_generate_password(20, false, false)]; }
  foco25_set('sheet_seen', array_slice($seen, -2000, null, true)); foco25_set('eventos_q', array_slice($q, -300));
});

/* ---------- 91, 96 · panel interno y gestor de contenidos (Herramientas › FOCO · Estadísticas y avanzado) ---------- */
add_action('admin_menu', function () { add_management_page('FOCO · Estadísticas y avanzado', 'FOCO · Estadísticas y avanzado', 'manage_options', 'foco-v25', 'foco25_admin'); });
function foco25_admin() {
  if (!current_user_can('manage_options')) return;
  $tab = sanitize_key($_GET['tab'] ?? 'hoy'); $msg = '';
  if ($_SERVER['REQUEST_METHOD'] === 'POST' && check_admin_referer('foco25')) {
    if (isset($_POST['ev'])) { foco25_decidir(sanitize_text_field($_POST['ev']), $_POST['a'] === '1'); $msg = 'Hecho.'; }
    if (isset($_POST['cfg'])) { $j = json_decode(wp_unslash($_POST['cfg']), true); if (is_array($j)) { foco25_set('cfg', $j); $msg = 'Configuración guardada.'; } else $msg = 'JSON no válido: no se ha guardado.'; }
    if (isset($_POST['ajustes'])) { foco25_set('ajustes', ['email' => sanitize_email($_POST['email'] ?? ''), 'sheet' => esc_url_raw($_POST['sheet'] ?? '')]); $msg = 'Ajustes guardados.'; }
    if (isset($_POST['aprobar_local'])) { $id = sanitize_key($_POST['aprobar_local']); $loc = foco25_get('loc', []); if (isset($loc[$id])) { foreach (['hor', 'hor_txt', 'acc'] as $k) if (isset($loc[$id][$k . '_pend'])) { $loc[$id][$k . '_ok'] = $loc[$id][$k . '_pend']; unset($loc[$id][$k . '_pend']); } foco25_set('loc', $loc); $msg = 'Ficha aprobada.'; } }
    if (isset($_POST['q'], $_POST['qid'])) { $k = sanitize_key($_POST['q']); $q = foco25_get('q_' . $k, []); foreach ($q as $i => $it) if ($it['id'] === $_POST['qid']) { if ($k === 'fotos' && $_POST['a'] === '1') { $up = wp_upload_dir(); $src = $up['basedir'] . '/foco25-fotos/pendientes/' . basename($it['f']); $dst = $up['basedir'] . '/foco25-fotos/' . basename($it['f']); @rename($src, $dst); $loc = foco25_get('loc', []); $loc[$it['l']]['fotos'][] = $up['baseurl'] . '/foco25-fotos/' . basename($it['f']); foco25_set('loc', $loc); } unset($q[$i]); } foco25_set('q_' . $k, array_values($q)); $msg = 'Hecho.'; }
    if (isset($_POST['datos'], $_POST['json'])) { $n = basename(sanitize_key($_POST['datos'])); $j = json_decode(wp_unslash($_POST['json']), true);
      if (isset($_POST['volver'])) { delete_option('foco_v25_datos_' . $n); $msg = "Vuelve a usarse el $n.json del plugin."; }
      elseif (in_array($n, FOCO25_EDITABLES, true) && is_array($j)) { $prev = get_option('foco_v25_datos_' . $n, null); if (is_array($prev)) update_option('foco_v25_datos_' . $n . '_ant', $prev, false); update_option('foco_v25_datos_' . $n, $j, false); $msg = "Guardado $n (la versión anterior queda de copia)."; } else $msg = 'JSON no válido: no se ha guardado.'; }
  }
  $L = foco25_locales(); $q = foco25_get('eventos_q', []); $c = foco25_get('cont', []); $w = gmdate('o-W');
  $tabs = ['hoy' => 'Hoy', 'eventos' => 'Eventos (' . count($q) . ')', 'comunidad' => 'Comunidad', 'locales' => 'Locales', 'config' => 'Chollos y config', 'contenido' => 'Contenidos', 'errores' => 'Errores', 'ajustes' => 'Ajustes'];
  echo '<div class="wrap"><h1>FOCO · Estadísticas y avanzado</h1>' . ($msg ? '<div class="notice notice-success"><p>' . esc_html($msg) . '</p></div>' : '') . '<nav class="nav-tab-wrapper">';
  foreach ($tabs as $k => $t) echo '<a class="nav-tab' . ($tab === $k ? ' nav-tab-active' : '') . '" href="?page=foco-v25&tab=' . $k . '">' . esc_html($t) . '</a>';
  echo '</nav><div style="max-width:1100px;margin-top:16px">';
  $nonce = wp_nonce_field('foco25', '_wpnonce', true, false);
  $sum = function ($e) use ($c, $w) { return array_sum($c[$w][$e] ?? []); };
  if ($tab === 'hoy') {
    echo '<h2>Esta semana (' . esc_html($w) . ')</h2><table class="widefat striped" style="max-width:600px"><tbody>';
    foreach (['local' => 'Fichas vistas', 'guardar' => 'Guardados', 'llegar' => '«Cómo llegar»', 'qr' => 'QR escaneados', 'cerca' => '«¿Qué me pilla cerca?»', 'volver25' => '«¿Cómo vuelvo?»', 'chollo' => 'Clics en chollos'] as $k => $t) echo '<tr><td>' . esc_html($t) . '</td><td><b>' . (int) $sum($k) . '</b></td></tr>';
    echo '<tr><td>Eventos pendientes</td><td><b>' . count($q) . '</b></td></tr><tr><td>Locales con panel activo</td><td><b>' . count(array_filter(foco25_get('loc', []), function ($x) { return !empty($x['email']) || !empty($x['oferta']); })) . '</b></td></tr></tbody></table>';
    $qr = $c[$w]['qr'] ?? []; arsort($qr); echo '<h3>QR por página de la revista</h3><p>' . ($qr ? implode(' · ', array_map(function ($k, $n) { return esc_html($k) . ': ' . (int) $n; }, array_keys($qr), $qr)) : 'Sin escaneos esta semana.') . '</p>';
    echo '<p><a href="' . esc_url(rest_url('foco/v25/datos-abiertos')) . '" target="_blank">Datos abiertos de la noche (JSON)</a> · <a href="' . esc_url(rest_url('foco/v25/agenda.ics')) . '" target="_blank">Agenda iCal</a></p>';
  } elseif ($tab === 'eventos') {
    echo '<p>Cada evento nuevo llega también por email con el botón «Aprobar y publicar» de un toque.</p>';
    foreach ($q as $e) echo '<div class="card" style="max-width:none"><b>' . esc_html($e['t']) . '</b> · ' . esc_html($L[$e['l']]['n'] ?? $e['l']) . ' · ' . esc_html($e['f'] . ' ' . $e['h']) . ($e['rep'] ? ' · cada semana' : '') . ($e['de_local'] ? ' · <em>enviado por el local</em>' : '') . '<br>' . esc_html($e['d']) . '<br><small>' . esc_html($e['c']) . '</small><form method="post" style="margin-top:8px">' . $nonce . '<input type="hidden" name="ev" value="' . esc_attr($e['id']) . '"><button class="button button-primary" name="a" value="1">Aprobar y publicar</button> <button class="button" name="a" value="0">Rechazar</button></form></div>';
    if (!$q) echo '<p>No hay eventos pendientes.</p>';
  } elseif ($tab === 'comunidad') {
    foreach (['fotos' => 'Fotos de usuarios', 'planes' => 'Planes propuestos', 'propuestas' => 'Locales propuestos', 'anunciate' => 'Solicitudes «Anúnciate»'] as $k => $t) { $it = foco25_get('q_' . $k, []); echo '<h2>' . esc_html($t) . ' (' . count($it) . ')</h2>';
      foreach (array_reverse($it) as $x) { $up = wp_upload_dir(); echo '<div class="card" style="max-width:none">' . ($k === 'fotos' ? '<img src="' . esc_url($up['baseurl'] . '/foco25-fotos/pendientes/' . $x['f']) . '" style="max-height:160px"><br>' : '') . '<code>' . esc_html(wp_json_encode(array_diff_key($x, ['id' => 1, 'f' => 1]), JSON_UNESCAPED_UNICODE)) . '</code><form method="post">' . $nonce . '<input type="hidden" name="q" value="' . $k . '"><input type="hidden" name="qid" value="' . esc_attr($x['id']) . '">' . ($k === 'fotos' ? '<button class="button button-primary" name="a" value="1">Publicar</button> ' : '') . '<button class="button" name="a" value="0">' . ($k === 'fotos' ? 'Descartar' : 'Archivar') . '</button></form></div>'; } }
    $li = foco25_get('listas', []); echo '<h2>Listas de espera</h2>'; foreach ($li as $k => $m) echo '<p><b>' . esc_html($k) . '</b> (' . count($m) . '): ' . esc_html(implode(', ', array_keys($m))) . '</p>';
  } elseif ($tab === 'locales') {
    echo '<p>Enlace privado de cada local (panel, horario, oferta, «hoy hay hueco», accesibilidad, kit) y enlace directo para subir eventos. Envíaselo por WhatsApp o email.</p><table class="widefat striped"><thead><tr><th>Local</th><th>Panel</th><th>Subir evento</th><th>Pendiente</th></tr></thead><tbody>';
    $loc = foco25_get('loc', []);
    foreach ($L as $id => $l) { $x = $loc[$id] ?? []; $pend = isset($x['hor_pend']) || isset($x['acc_pend']);
      echo '<tr><td>' . esc_html($l['n']) . '</td><td><input readonly style="width:100%" value="' . esc_attr(home_url('/revista/app/panel25/?l=' . $id . '&k=' . foco25_key($id))) . '"></td><td><input readonly style="width:100%" value="' . esc_attr(home_url('/revista/app/#subir-' . $id . '-' . foco25_key($id))) . '"></td><td>' . ($pend ? '<form method="post">' . $nonce . '<code>' . esc_html(wp_json_encode(['horario' => $x['hor_pend'] ?? null, 'texto' => $x['hor_txt_pend'] ?? null, 'acc' => $x['acc_pend'] ?? null], JSON_UNESCAPED_UNICODE)) . '</code> <button class="button" name="aprobar_local" value="' . esc_attr($id) . '">Aprobar</button></form>' : '—') . '</td></tr>'; }
    echo '</tbody></table>';
  } elseif ($tab === 'config') {
    $cfg = foco25_get('cfg', []) ?: ['packs' => [], 'destacados' => [], 'patrocinio' => new stdClass, 'avisos' => [], 'lila' => [], 'erratas' => new stdClass, 'reparto' => [], 'recompensa' => '', 'entradas' => '', 'club' => '', 'donar' => '', 'afiliado' => null];
    echo '<p>Todo lo que la app lee de la redacción. Ejemplos de formato:<br><code>packs: [{"id":"cata-gracia","t":"Cata y concierto en Gràcia","d":"…","precio":"25 €","de":"Nombre del local","u":"https://…","hasta":"2027-03-31"}]</code><br><code>destacados: [{"l":"razzmatazz","hasta":"2027-03-01"}]</code> · <code>patrocinio: {"volver":{"marca":"…","u":"https://…"}}</code> · <code>avisos: [{"t":"Huelga de metro el …","u":"https://www.tmb.cat/…","hasta":"2027-02-10"}]</code> · <code>lila: [{"n":"Punto lila Festa Major de Gràcia","f":"15–21 ago","hasta":"2027-08-21"}]</code> · <code>reparto: [{"l":"razzmatazz"}]</code> · <code>erratas: {"sala-apolo":"El horario del viernes es…"}</code></p><form method="post">' . $nonce . '<textarea name="cfg" rows="24" style="width:100%;font-family:monospace">' . esc_textarea(wp_json_encode($cfg, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) . '</textarea><p><button class="button button-primary">Guardar</button></p></form>';
    echo '<h3>Informes privados de anunciantes</h3><p>Formato: ' . esc_html(rest_url('foco/v25/anunciante/ID')) . '?k=CLAVE. Clave para un ID: escribe el ID en la URL de esta página como &amp;anun=ID.</p>';
    if (!empty($_GET['anun'])) { $a = sanitize_key($_GET['anun']); echo '<p><input readonly style="width:100%" value="' . esc_attr(rest_url('foco/v25/anunciante/' . $a) . '?k=' . foco25_key('anun-' . $a)) . '"></p>'; }
  } elseif ($tab === 'contenido') {
    $n = sanitize_key($_GET['d'] ?? 'locales'); echo '<p>';
    foreach (FOCO25_EDITABLES as $d) echo '<a class="button' . ($d === $n ? ' button-primary' : '') . '" href="?page=foco-v25&tab=contenido&d=' . $d . '">' . $d . '.json</a> ';
    $ed = is_array(get_option('foco_v25_datos_' . $n, null)); echo '</p><p>Se valida antes de guardar. Se guarda en la base de datos, así que no se pierde al actualizar el plugin. ' . ($ed ? '<b>Ahora se usa la versión editada aquí.</b>' : 'Ahora se usa el archivo del plugin.') . ' Los eventos se aprueban en la pestaña Eventos.</p><form method="post">' . $nonce . '<input type="hidden" name="datos" value="' . esc_attr($n) . '"><textarea name="json" rows="30" style="width:100%;font-family:monospace">' . esc_textarea(wp_json_encode(foco25_json($n), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) . '</textarea><p><button class="button button-primary">Guardar ' . esc_html($n) . '</button>' . ($ed ? ' <button class="button" name="volver" value="1">Volver al archivo del plugin</button>' : '') . '</p></form>';
  } elseif ($tab === 'errores') {
    $e = foco25_get('errores', []); echo '<table class="widefat striped"><thead><tr><th>Veces</th><th>Error</th><th>Dónde</th><th>Versión</th><th>Último</th></tr></thead><tbody>';
    foreach ($e as $x) echo '<tr><td>' . (int) $x['n'] . '</td><td>' . esc_html($x['m']) . '</td><td>' . esc_html($x['s']) . '</td><td>' . esc_html($x['v']) . '</td><td>' . esc_html($x['ult']) . '</td></tr>';
    echo '</tbody></table>' . (!$e ? '<p>Sin errores registrados.</p>' : '');
  } else {
    $a = foco25_get('ajustes', []); echo '<form method="post">' . $nonce . '<input type="hidden" name="ajustes" value="1"><p><label>Email para avisos (eventos, errores, copias)<br><input type="email" name="email" value="' . esc_attr($a['email'] ?? '') . '" style="width:420px"></label></p><p><label>Hoja de cálculo de la redacción (CSV publicado de Google Sheets: fecha,hora,local_id,titulo,precio,enlace,descripcion)<br><input type="url" name="sheet" value="' . esc_attr($a['sheet'] ?? '') . '" style="width:100%"></label></p><p><button class="button button-primary">Guardar</button></p></form>';
  }
  echo '</div></div>';
}
