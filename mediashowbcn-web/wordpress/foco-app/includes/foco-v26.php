<?php
/**
 * FOCO v26 · Panel de la redacción (menú «FOCO» del escritorio de WordPress).
 * Formularios para añadir, editar y borrar locales, noticias, chollos, planes, anuncios,
 * destacados y eventos, sin tocar JSON. Lo pueden usar los usuarios con rol Editor o Administrador.
 * Guarda en las mismas opciones que la v25 (foco_v25_datos_*, foco_v25_cfg, foco_eventos_ok),
 * así que la app no cambia de rutas. Los chollos nuevos van en la opción foco_v26_chollos y salen en /foco/v25/config.
 * Cada guardado deja una copia de la versión anterior (opción *_ant). Compatible con PHP 7.4.
 */
if (!defined('ABSPATH')) exit;

const FOCO26_VER = '26.1.0';
const FOCO26_CAP = 'edit_pages';
const FOCO26_COLS = ['locales', 'noticias', 'cinta', 'redes', 'chollos', 'planes', 'anuncios', 'destacados', 'eventos'];

/* ---------- qué campos tiene cada cosa y cómo se limpian ---------- */
function foco26_schema($c) {
  $S = [
    'locales'    => ['id' => 'id', 'n' => 's', 'c' => 's', 'b' => 's', 'a' => 's', 't' => 's', 'w' => 'url', 'ig' => 's', 'lat' => 'num', 'lon' => 'num', 'foco' => 'bool', 'img' => 'url', 'f' => 's'],
    'noticias'   => ['id' => 'id', 'f' => 'date', 't' => 's', 'd' => 't', 'img' => 'url', 'cta' => 's', 'accion' => 's'],
    'cinta'      => ['id' => 'id', 't' => 's', 'accion' => 's', 'desde' => 'date', 'hasta' => 'date', 'dias' => 'dias'],
    'redes'      => ['id' => 'id', 'red' => 'sel:instagram,tiktok,facebook,x,youtube,threads,telegram,whatsapp,spotify', 'u' => 'url', 't' => 's'],
    'chollos'    => ['id' => 'id', 't' => 's', 'd' => 't', 'tipo' => 'sel:cena,copas,musica,experiencia,privada', 'precio' => 's', 'antes' => 's', 'l' => 'id', 'de' => 's', 'img' => 'url', 'desde' => 'date', 'hasta' => 'date', 'dias' => 'dias', 'u' => 'url', 'wa' => 's', 'cod' => 's', 'inc' => 's', 'para' => 's', 'dest' => 'bool'],
    'planes'     => ['id' => 'id', 't' => 's', 'd' => 't', 'para' => 's', 'precio' => 's', 'dur' => 's', 'img' => 's', 'paradas' => 'paradas'],
    'anuncios'   => ['id' => 'id', 'marca' => 's', 'tipo' => 'sel:nativo,banner,video,lista,pin,contraportada', 't' => 's', 'd' => 't', 'img' => 'url', 'video' => 'url', 'url' => 'url', 'cta' => 's', 'donde' => 'lista', 'lista' => 's', 'desde' => 'date', 'hasta' => 'date', 'lat' => 'num', 'lon' => 'num', 'titulo' => 's', 'texto' => 't'],
    'destacados' => ['l' => 'id', 'hasta' => 'date'],
    'eventos'    => ['id' => 'id', 'f' => 'date', 'h' => 'time', 't' => 's', 'l' => 'id', 'd' => 't', 'p' => 's', 'u' => 'url', 'rep' => 'bool', 'hasta' => 'date'],
  ];
  return $S[$c] ?? [];
}
function foco26_limpiar($c, $x) {
  if (!is_array($x)) return null;
  $out = [];
  foreach (foco26_schema($c) as $k => $t) {
    if (!array_key_exists($k, $x)) continue; $v = $x[$k];
    switch (true) {
      case $t === 'id': $v = substr(sanitize_title((string) $v), 0, 60); break;
      case $t === 's': $v = mb_substr(sanitize_text_field((string) $v), 0, 240); break;
      case $t === 't': $v = mb_substr(sanitize_textarea_field((string) $v), 0, 3000); break;
      case $t === 'url': $v = trim((string) $v); $v = $v === '' ? '' : (preg_match('#^(img|p)/[a-z0-9._/-]+$#i', $v) ? $v : esc_url_raw($v)); break;
      case $t === 'num': $v = is_numeric($v) ? round((float) $v, 6) : ''; break;
      case $t === 'bool': $v = !empty($v) && $v !== 'false'; break;
      case $t === 'date': $v = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $v) ? (string) $v : ''; break;
      case $t === 'time': $v = preg_match('/^\d{1,2}:\d{2}$/', (string) $v) ? (string) $v : ''; break;
      case strpos($t, 'sel:') === 0: $v = in_array((string) $v, explode(',', substr($t, 4)), true) ? (string) $v : ''; break;
      case $t === 'lista': $v = array_values(array_filter(array_map('sanitize_key', (array) $v))); break;
      case $t === 'dias': $v = array_values(array_unique(array_filter(array_map('intval', (array) $v), function ($d) { return $d >= 0 && $d <= 6; }))); break;
      case $t === 'paradas':
        $v = array_values(array_filter(array_map(function ($p) { return is_array($p) ? ['l' => substr(sanitize_title((string) ($p['l'] ?? '')), 0, 60), 'h' => mb_substr(sanitize_text_field((string) ($p['h'] ?? '')), 0, 20), 'q' => mb_substr(sanitize_text_field((string) ($p['q'] ?? '')), 0, 240)] : null; }, (array) $v), function ($p) { return $p && $p['l'] !== ''; }));
        break;
    }
    if ($v === '' || $v === null || $v === []) continue;
    $out[$k] = $v;
  }
  if ($c === 'locales' && $out) $out['foco'] = !empty($out['foco']);
  return $out;
}
/* lo que había antes en el archivo del plugin y no conoce el formulario se conserva tal cual */
function foco26_conservar($antes, $nuevo, $c) {
  if (!is_array($antes)) return $nuevo;
  foreach ($antes as $k => $v) if (!array_key_exists($k, foco26_schema($c)) && !isset($nuevo[$k])) $nuevo[$k] = $v;
  return $nuevo;
}

/* ---------- leer y guardar cada colección ---------- */
function foco26_leer($c) {
  switch ($c) {
    case 'chollos': return array_values((array) get_option('foco_v26_chollos', []));
    case 'cinta': return array_values((array) get_option('foco_v26_cinta', []));
    case 'redes': return array_values((array) get_option('foco_v26_redes', []));
    case 'destacados': return array_values((array) (foco25_get('cfg', [])['destacados'] ?? []));
    case 'eventos': $ok = get_option('foco_eventos_ok', []); return array_values(is_array($ok) ? $ok : []);
    default: return array_values((array) foco25_json($c));
  }
}
function foco26_guardar($c, $items) {
  $prev = foco26_leer($c); $byId = [];
  foreach ($prev as $p) if (!empty($p['id'])) $byId[$p['id']] = $p;
  $clean = []; $ids = [];
  foreach ((array) $items as $x) {
    $y = foco26_limpiar($c, $x); if (!$y) continue;
    if (isset(foco26_schema($c)['id'])) {
      if (empty($y['id'])) $y['id'] = substr(sanitize_title(remove_accents($y['t'] ?? $y['n'] ?? $y['marca'] ?? $y['red'] ?? 'item') . '-' . wp_generate_password(4, false, false)), 0, 60);
      if (isset($ids[$y['id']])) return new WP_Error('foco26_dup', 'Hay dos elementos con el mismo identificador: ' . $y['id'], ['status' => 400]);
      $ids[$y['id']] = 1; $y = foco26_conservar($byId[$y['id']] ?? null, $y, $c);
    }
    if ($c === 'locales' && empty($y['n'])) return new WP_Error('foco26_campos', 'Cada local necesita un nombre (' . $y['id'] . ').', ['status' => 400]);
    if (in_array($c, ['noticias', 'cinta', 'chollos', 'planes', 'eventos'], true) && empty($y['t'])) return new WP_Error('foco26_campos', 'Falta el título en uno de los elementos.', ['status' => 400]);
    if ($c === 'redes' && (empty($y['red']) || empty($y['u']) || strpos($y['u'], 'https://') !== 0)) return new WP_Error('foco26_campos', 'Cada red necesita el tipo y el enlace completo del perfil (https://…).', ['status' => 400]);
    if ($c === 'eventos' && (empty($y['f']) || empty($y['h']))) return new WP_Error('foco26_campos', 'Cada evento necesita fecha y hora.', ['status' => 400]);
    $clean[] = $y;
  }
  switch ($c) {
    case 'redes': update_option('foco_v26_redes_ant', get_option('foco_v26_redes', []), false); update_option('foco_v26_redes', $clean, false); break;
    case 'cinta': update_option('foco_v26_cinta_ant', get_option('foco_v26_cinta', []), false); update_option('foco_v26_cinta', $clean, false); break;
    case 'chollos': update_option('foco_v26_chollos_ant', get_option('foco_v26_chollos', []), false); update_option('foco_v26_chollos', $clean, false); break;
    case 'destacados': $cfg = foco25_get('cfg', []); update_option('foco_v25_cfg_ant', $cfg, false); $cfg['destacados'] = $clean; foco25_set('cfg', $cfg); break;
    case 'eventos': $old = get_option('foco_eventos_ok', []); update_option('foco_eventos_ok_ant', $old, false); $m = [];
      foreach ($clean as $e) { if (strpos($e['id'], 'red-') !== 0 && strpos($e['id'], 'pub-') !== 0 && !isset($byId[$e['id']])) $e['id'] = 'red-' . $e['id']; $m[$e['id']] = $e; }
      update_option('foco_eventos_ok', $m, false); break;
    default: $prevOpt = get_option('foco_v25_datos_' . $c, null); update_option('foco_v25_datos_' . $c . '_ant', is_array($prevOpt) ? $prevOpt : foco26_leer($c), false); update_option('foco_v25_datos_' . $c, $clean, false);
  }
  foco26_log($c, count($clean));
  return foco26_leer($c);
}
function foco26_log($c, $n) {
  $u = wp_get_current_user(); $l = (array) get_option('foco_v26_log', []);
  array_unshift($l, ['c' => $c, 'n' => $n, 'u' => $u ? $u->display_name : '', 'f' => current_time('mysql')]);
  update_option('foco_v26_log', array_slice($l, 0, 40), false);
}

/* ---------- rutas del panel (solo usuarios con permiso, con nonce de WordPress) ---------- */
add_action('rest_api_init', function () {
  $ns = 'foco/v26'; $priv = ['permission_callback' => function () { return current_user_can(FOCO26_CAP); }];
  $col = '(?P<c>' . implode('|', FOCO26_COLS) . ')';
  register_rest_route($ns, '/admin/estado', $priv + ['methods' => 'GET', 'callback' => 'foco26_estado']);
  register_rest_route($ns, '/admin/' . $col, $priv + ['methods' => 'GET', 'callback' => function ($r) { return ['items' => foco26_leer($r['c']), 'editado' => foco26_editado($r['c'])]; }]);
  register_rest_route($ns, '/admin/' . $col, $priv + ['methods' => 'POST', 'callback' => function ($r) { $p = $r->get_json_params(); $res = foco26_guardar($r['c'], $p['items'] ?? []); return is_wp_error($res) ? $res : ['ok' => true, 'items' => $res, 'editado' => foco26_editado($r['c'])]; }]);
  register_rest_route($ns, '/admin/' . $col . '/deshacer', $priv + ['methods' => 'POST', 'callback' => 'foco26_deshacer']);
  register_rest_route($ns, '/admin/cinta-modo', $priv + ['methods' => 'GET', 'callback' => function () { return ['eventos' => foco26_cinta_eventos()]; }]);
  register_rest_route($ns, '/admin/cinta-modo', $priv + ['methods' => 'POST', 'callback' => function ($r) { $p = $r->get_json_params(); update_option('foco_v26_cinta_eventos', !empty($p['eventos']) ? '1' : '0', false); foco26_log('cinta (agenda ' . (!empty($p['eventos']) ? 'sí' : 'no') . ')', 0); return ['ok' => true, 'eventos' => foco26_cinta_eventos()]; }]);
  register_rest_route($ns, '/admin/pendientes', $priv + ['methods' => 'GET', 'callback' => function () { return array_values(array_map(function ($e) { unset($e['tok']); return $e; }, foco25_get('eventos_q', []))); }]);
  register_rest_route($ns, '/admin/pendientes', $priv + ['methods' => 'POST', 'callback' => function ($r) { $p = $r->get_json_params(); return ['ok' => foco25_decidir(foco25_s($p['id'] ?? '', 20), !empty($p['si']))]; }]);
});
function foco26_cinta_eventos() { return get_option('foco_v26_cinta_eventos', '1') !== '0'; }
function foco26_editado($c) { return in_array($c, FOCO25_EDITABLES, true) ? is_array(get_option('foco_v25_datos_' . $c, null)) : true; }
function foco26_deshacer($r) {
  $c = $r['c'];
  $opt = $c === 'chollos' ? 'foco_v26_chollos' : ($c === 'cinta' ? 'foco_v26_cinta' : ($c === 'redes' ? 'foco_v26_redes' : ($c === 'destacados' ? 'foco_v25_cfg' : ($c === 'eventos' ? 'foco_eventos_ok' : 'foco_v25_datos_' . $c))));
  $ant = get_option($opt . '_ant', null); if (!is_array($ant)) return new WP_Error('foco26_sin_copia', 'No hay una versión anterior guardada.', ['status' => 404]);
  update_option($opt . '_ant', get_option($opt, []), false); update_option($opt, $ant, false); foco26_log($c . ' (deshacer)', 0);
  return ['ok' => true, 'items' => foco26_leer($c)];
}
function foco26_estado() {
  $L = array_values(array_map(function ($l) { return ['id' => $l['id'], 'n' => $l['n'] ?? $l['id'], 'b' => $l['b'] ?? '', 'c' => $l['c'] ?? '', 'lat' => $l['lat'] ?? null, 'lon' => $l['lon'] ?? null]; }, foco25_locales()));
  $n = []; foreach (FOCO26_COLS as $c) $n[$c] = count(foco26_leer($c));
  $img = []; $d = foco25_dir() . 'img'; if (!is_dir($d) && defined('FOCO_RECURSOS_DIR')) $d = FOCO_RECURSOS_DIR . 'assets/img';
  foreach ((array) glob($d . '/*-720.webp') as $f) $img[] = basename($f, '-720.webp');
  return ['locales' => $L, 'n' => $n, 'pend' => count(foco25_get('eventos_q', [])), 'img' => $img, 'app' => home_url('/revista/app/'), 'log' => array_slice((array) get_option('foco_v26_log', []), 0, 10), 'ver' => FOCO26_VER];
}

/* ---------- los chollos de la redacción salen en la configuración pública de la app ---------- */
add_filter('rest_request_after_callbacks', function ($res, $handler, $req) {
  if ($req->get_route() !== '/foco/v25/config' || is_wp_error($res)) return $res;
  $r = rest_ensure_response($res); $d = $r->get_data(); $hoy = current_time('Y-m-d');
  $d['chollos'] = array_values(array_filter((array) get_option('foco_v26_chollos', []), function ($c) use ($hoy) { return empty($c['hasta']) || $c['hasta'] >= $hoy; }));
  $d['chollos'] = array_merge($d['chollos'], foco27_chollos_casa(array_column($d['chollos'], 'id')));
  $act = function ($x) use ($hoy) { return (empty($x['desde']) || $x['desde'] <= $hoy) && (empty($x['hasta']) || $x['hasta'] >= $hoy); };
  $d['cinta'] = array_values(array_filter((array) get_option('foco_v26_cinta', []), $act));
  $d['cinta_eventos'] = foco26_cinta_eventos();
  $d['redes'] = array_values((array) get_option('foco_v26_redes', []));
  $r->set_data($d); return $r;
}, 20, 3);

/* ---------- menú «FOCO» en el escritorio ---------- */
add_action('admin_menu', function () {
  add_menu_page('FOCO · Redacción', 'FOCO', FOCO26_CAP, 'foco-redaccion', 'foco26_pagina', 'dashicons-location-alt', 3);
  add_submenu_page('foco-redaccion', 'FOCO · Redacción', 'Redacción', FOCO26_CAP, 'foco-redaccion', 'foco26_pagina');
  add_submenu_page('foco-redaccion', 'FOCO · Estadísticas y avanzado', 'Estadísticas y avanzado', 'manage_options', 'tools.php?page=foco-v25');
});
add_action('admin_enqueue_scripts', function ($hook) {
  if ($hook !== 'toplevel_page_foco-redaccion') return;
  wp_enqueue_media();
  $app = home_url('/revista/app/');
  wp_enqueue_style('maplibre', $app . 'lib/maplibre-gl.css', [], FOCO26_VER);
  wp_enqueue_script('maplibre', $app . 'lib/maplibre-gl.js', [], FOCO26_VER, true);
  wp_enqueue_script('pmtiles', $app . 'lib/pmtiles.js', [], FOCO26_VER, true);
  wp_enqueue_script('basemaps', $app . 'lib/basemaps.js', [], FOCO26_VER, true);
  wp_enqueue_style('foco26-admin', FOCO_APP_URL . 'admin/redaccion.css', [], FOCO26_VER);
  wp_enqueue_script('foco26-admin', FOCO_APP_URL . 'admin/redaccion.js', ['wp-api-fetch', 'maplibre', 'pmtiles', 'basemaps'], FOCO26_VER, true);
  wp_localize_script('foco26-admin', 'FOCO26', ['api' => 'foco/v26/admin/', 'app' => $app, 'admin' => current_user_can('manage_options')]);
});
function foco26_pagina() {
  if (!current_user_can(FOCO26_CAP)) return;
  echo '<div class="wrap foco26"><h1>FOCO · Redacción</h1><div id="foco26"><p>Cargando el panel…</p></div><noscript>El panel necesita JavaScript.</noscript></div>';
}
/* acceso directo desde la barra superior */
add_action('admin_bar_menu', function ($bar) {
  if (!current_user_can(FOCO26_CAP)) return;
  $bar->add_node(['id' => 'foco26', 'title' => 'FOCO · Redacción', 'href' => admin_url('admin.php?page=foco-redaccion')]);
}, 80);

/* ---------- chollos «De la casa»: productos reales de la tienda de Media Show BCN, con su precio y su foto en vivo ----------
   Si el producto deja de publicarse o pierde el precio, el chollo desaparece. Un chollo del panel con el mismo id lo sustituye. */
function foco27_chollos_casa($ya) {
  if (!function_exists('wc_get_product')) return [];
  $L = [
    24 => ['t' => 'Sonido para tu fiesta: pack Starter', 'tipo' => 'privada', 'inc' => '2 altavoces, Consola, 1 micrófono, Cabina DJ', 'nota' => 'Hasta 60 personas.'],
    37 => ['t' => 'DJ profesional para tu fiesta', 'tipo' => 'musica', 'inc' => 'DJ, Equipo propio, Selección musical'],
    34 => ['t' => 'Luces de pista: 4 barras LED', 'tipo' => 'privada', 'inc' => '4 barras LED'],
    43 => ['t' => 'Humo o fuego frío para tu fiesta', 'tipo' => 'privada', 'inc' => 'Máquina de humo o fuego frío'],
    59 => ['t' => 'Tu evento en 3D antes de montarlo', 'tipo' => 'experiencia', 'inc' => 'Imagen 4K, Vídeo'],
  ];
  $out = [];
  foreach ($L as $pid => $x) {
    $id = 'casa-' . $pid;
    if (in_array($id, (array) $ya, true)) continue;
    $p = wc_get_product($pid);
    if (!$p || $p->get_status() !== 'publish' || (float) $p->get_price() <= 0) continue;
    $pr = (float) $p->get_price(); $reg = (float) $p->get_regular_price();
    $fmt = function ($v) { return (floor($v) == $v ? number_format($v, 0, ',', '.') : number_format($v, 2, ',', '.')) . ' €'; };
    $c = ['id' => $id, 't' => $x['t'], 'd' => wp_strip_all_tags($p->get_short_description()), 'tipo' => $x['tipo'], 'precio' => $fmt($pr), 'de' => 'Media Show BCN', 'inc' => $x['inc'], 'u' => get_permalink($pid), 'siempre' => true];
    if ($reg > $pr) $c['antes'] = $fmt($reg);
    if (!empty($x['nota'])) $c['nota'] = $x['nota'];
    $img = $p->get_image_id() ? wp_get_attachment_image_url($p->get_image_id(), 'medium_large') : '';
    if ($img) $c['img'] = $img;
    $out[] = $c;
  }
  return $out;
}
