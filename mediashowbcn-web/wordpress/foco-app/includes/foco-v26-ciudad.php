<?php
/**
 * FOCO v26.2 · Agenda de la ciudad (Open Data BCN, CC BY 4.0).
 * Cada noche, a las 04:40, la web descarga la agenda del Ayuntamiento y guarda solo lo que encaja en FOCO:
 * música, humor, danza y fiestas que empiezan entre las 19:00 y las 05:59, de hoy a 62 días.
 * Si la descarga falla, se queda la última agenda buena. Sin ninguna, la app usa data/agenda-bcn.json.
 * En «Herramientas › FOCO · Agenda BCN» se ve el estado, se puede actualizar a mano o subir el CSV.
 * Ruta pública: GET /wp-json/foco/v26/agenda-bcn. Compatible con PHP 7.4.
 */
if (!defined('ABSPATH')) exit;

const FOCO26C_OPT = 'foco26_agenda_bcn';
const FOCO26C_EST = 'foco26_agenda_bcn_estado';
const FOCO26C_HOOK = 'foco26_agenda_bcn';
const FOCO26C_MIN = 20; // menos eventos que esto se toma por descarga rota y no se guarda
const FOCO26C_URLS = [
  'ampliada' => 'https://opendata-ajuntament.barcelona.cat/data/dataset/a25e60cd-3083-4252-9fce-81f733871cb1/resource/ffa6d773-7998-4e0f-8e98-c80abce7126f/download',
  'diaria'   => 'https://opendata-ajuntament.barcelona.cat/data/dataset/a25e60cd-3083-4252-9fce-81f733871cb1/resource/877ccf66-9106-4ae2-be51-95a9f6469e4c/download',
];
const FOCO26C_FUENTE = 'Open Data BCN · Agenda de Barcelona · Ajuntament de Barcelona · CC BY 4.0';

/* ---------- lectura del CSV (UTF-16 con BOM, como lo publica el Ayuntamiento, o UTF-8) ----------
   El filtro convierte el UTF-16 por trozos, así un archivo de 300 MB no ocupa memoria. No depende de iconv. */
if (!class_exists('Foco26cU16')) {
  class Foco26cU16 extends php_user_filter {
    private $resto = ''; private $be = false; private $ini = true;
    #[\ReturnTypeWillChange]
    public function filter($in, $out, &$consumed, $closing) {
      while ($b = stream_bucket_make_writeable($in)) {
        $d = $this->resto . $b->data; $consumed += $b->datalen;
        if ($this->ini && strlen($d) >= 2) { $bom = substr($d, 0, 2); if ($bom === "\xFE\xFF") $this->be = true; if ($bom === "\xFF\xFE" || $bom === "\xFE\xFF") $d = substr($d, 2); $this->ini = false; }
        $n = strlen($d) - (strlen($d) % 2);
        $u = substr($d, 0, $n);
        $lo = ord(substr($u, $this->be ? -2 : -1, 1)); // no partir un par sustituto (emoji)
        if ($n >= 2 && $lo >= 0xD8 && $lo <= 0xDB) { $n -= 2; $u = substr($u, 0, $n); }
        $this->resto = substr($d, $n);
        $b->data = mb_convert_encoding($u, 'UTF-8', $this->be ? 'UTF-16BE' : 'UTF-16LE');
        stream_bucket_append($out, $b);
      }
      return PSFS_PASS_ON;
    }
  }
}
function foco26c_abrir($path) {
  $h = @fopen($path, 'rb'); if (!$h) return null;
  $bom = fread($h, 2); rewind($h);
  if ($bom !== "\xFF\xFE" && $bom !== "\xFE\xFF") return $h;
  if (!function_exists('mb_convert_encoding')) { fclose($h); return null; }
  if (!in_array('foco26c.u16', stream_get_filters(), true)) stream_filter_register('foco26c.u16', 'Foco26cU16');
  stream_filter_append($h, 'foco26c.u16', STREAM_FILTER_READ);
  return $h;
}

function foco26c_hora($tt) {
  $t = str_replace("\xC2\xA0", ' ', html_entity_decode(wp_strip_all_tags(str_replace('<', ' <', (string) $tt)), ENT_QUOTES, 'UTF-8'));
  return preg_match('/(?:a les|de)\s+(\d{1,2})[.:](\d{2})\s*h/u', $t, $m) ? [(int) $m[1], (int) $m[2], $t] : [null, null, $t];
}
function foco26c_precio($t) {
  if (preg_match('/gratu|gratis/iu', $t)) return 'Gratis';
  if (!preg_match_all('/(\d+(?:[.,]\d+)?)\s*€/u', $t, $m)) return '';
  $n = min(array_map(function ($x) { return (float) str_replace(',', '.', $x); }, $m[1]));
  return 'Desde ' . str_replace('.', ',', (string) round($n, 2)) . "\u{00A0}€"; // sin corte entre la cifra y el euro
}
function foco26c_cat($paths, $nombre) {
  $C = [['Electrònica', 'Electrónica'], ['Discjoquei', 'DJ'], ['Jazz', 'Jazz y blues'], ['Pop i rock', 'Pop y rock'], ['Flamenc', 'Flamenco'], ['llatina', 'Latina'], ['món', 'Músicas del mundo'], ['Cantautors', 'Cantautores'], ['Gospel', 'Gospel'], ['Òpera', 'Ópera'], ['Clàssica', 'Clásica'], ['Contemporània', 'Experimental'], ['Popular catalana', 'Música catalana'], ['Humor', 'Humor'], ['Dansa', 'Danza'], ['correfocs', 'Correfoc'], ['Balls populars', 'Baile']];
  foreach ($C as $c) foreach ($paths as $p) if (mb_strpos($p, $c[0]) !== false) return $c[1];
  if ($paths) return 'Música';
  // CSV sin categorías (agenda diaria): por el nombre
  if (preg_match('/^(Monòleg|Mon[oò]leg|Humor)/iu', $nombre)) return 'Humor';
  if (preg_match('/^(Festa|Revetlla|Sessió|DJ|Dj)/u', $nombre)) return 'Fiesta';
  if (preg_match('/^(Espectacle|Dansa)/u', $nombre)) return 'Espectáculo';
  return 'Música';
}

/* Devuelve [items, error]. Aplica las mismas reglas a la agenda ampliada (con categorías) y a la diaria (sin ellas). */
function foco26c_parse($path, $hoy = null) {
  $h = foco26c_abrir($path); if (!$h) return [[], 'No se puede leer el archivo (formato o tamaño).'];
  $cab = fgetcsv($h, 0, ',', '"', '\\'); if (!$cab) { fclose($h); return [[], 'El archivo está vacío.']; }
  $cab = array_map(function ($c) { return trim(preg_replace('/^\xEF\xBB\xBF/', '', (string) $c)); }, $cab);
  $ix = array_flip($cab);
  foreach (['register_id', 'name', 'start_date', 'end_date', 'timetable'] as $k) if (!isset($ix[$k])) { fclose($h); return [[], 'No es la agenda de Open Data BCN: falta la columna ' . $k . '.']; }
  $g = function ($r, $k) use ($ix) { return isset($ix[$k], $r[$ix[$k]]) ? (string) $r[$ix[$k]] : ''; };
  $ev = []; $t0 = time();
  while (($r = fgetcsv($h, 0, ',', '"', '\\')) !== false) {
    if (time() - $t0 > 420) { fclose($h); return [[], 'La lectura tardaba demasiado y se ha parado.']; }
    $id = preg_replace('/\D/', '', $g($r, 'register_id')); if ($id === '') continue;
    if (!isset($ev[$id])) $ev[$id] = ['n' => $g($r, 'name'), 'lugar' => $g($r, 'addresses_place') ?: $g($r, 'institution_name'), 'b' => $g($r, 'addresses_neighborhood_name'), 'a' => trim($g($r, 'addresses_road_name') . ' ' . $g($r, 'addresses_start_street_number')), 'lat' => $g($r, 'geo_epgs_4326_lat'), 'lon' => $g($r, 'geo_epgs_4326_lon'), 's' => substr($g($r, 'start_date'), 0, 10), 'e' => substr($g($r, 'end_date'), 0, 10), 'tt' => $g($r, 'timetable'), 'p' => [], 'u' => [], 'no' => false];
    $p = $g($r, 'secondary_filters_fullpath');
    if ($p !== '' && strpos($p, 'Agenda >>') === 0) $ev[$id]['p'][$p] = 1;
    $an = $g($r, 'values_attribute_name'); $vv = trim($g($r, 'values_value'));
    if ($an !== '' && preg_match('#^https?://#i', $vv) && !isset($ev[$id]['u'][$an])) $ev[$id]['u'][$an] = $vv;
  }
  fclose($h);
  $ampliada = false; // la agenda diaria trae la columna de categorías, pero vacía
  foreach ($ev as $e) if ($e['p']) { $ampliada = true; break; }
  $hoy = $hoy ?: current_time('Y-m-d');
  $fin = gmdate('Y-m-d', strtotime($hoy . ' +62 days'));
  $NO = '/Nens|família|Cursos|Cant coral|Sardanes|gegants|tradicionals|havaneres|Música antiga/iu';
  $NONAME = '/gent gran|casal d.avis|infantil|familiar|taller|per a nens/iu';
  $PREF = '/^(Concert|Festa|Espectacle|Monòleg|Festival|Minifest|Jam|Sessió|DJ|Dj|Revetlla|Dansa)\b/u';
  $out = []; $vist = [];
  foreach ($ev as $id => $e) {
    $paths = array_keys($e['p']);
    if ($ampliada) {
      $ok = false; $musica = false;
      foreach ($paths as $p) {
        if (strpos($p, 'Agenda >> Música') === 0 || strpos($p, 'Humor') !== false || strpos($p, 'Dansa') !== false || strpos($p, 'Balls populars') !== false || strpos($p, 'correfocs') !== false) $ok = true;
        if (strpos($p, 'Agenda >> Música >>') === 0 && !preg_match($NO, $p)) $musica = true;
      }
      if (!$ok) continue;
      if (preg_match($NO, implode(' ¦ ', $paths)) && !$musica) continue;
    } elseif (!preg_match($PREF, $e['n'])) continue;
    if (preg_match($NONAME, $e['n']) || preg_match($NONAME, $e['lugar'])) continue;
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $e['s']) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $e['e'])) continue;
    $dias = (int) round((strtotime($e['e']) - strtotime($e['s'])) / DAY_IN_SECONDS);
    if ($e['e'] < $hoy || $e['s'] > $fin || $dias > 3) continue;
    list($hh, $mm, $tt) = foco26c_hora($e['tt']);
    if ($hh === null || !($hh >= 19 || $hh < 6)) continue;
    $u = $e['u']["Web venda d'entrades"] ?? ($e['u']['Web'] ?? ($e['u']["Venda d'entrades"] ?? ''));
    $base = ['t' => mb_substr(trim(preg_replace('/\s+/u', ' ', $e['n'])), 0, 140), 'h' => sprintf('%02d:%02d', $hh, $mm), 'lugar' => mb_substr(trim($e['lugar']), 0, 80), 'b' => $e['b'], 'a' => mb_substr($e['a'], 0, 80), 'cat' => foco26c_cat($paths, $e['n'])];
    $pr = foco26c_precio($tt); if ($pr !== '') $base['p'] = $pr;
    if ($u !== '') $base['u'] = esc_url_raw(mb_substr($u, 0, 300));
    if (is_numeric($e['lat']) && is_numeric($e['lon'])) { $base['lat'] = round((float) $e['lat'], 6); $base['lon'] = round((float) $e['lon'], 6); }
    for ($d = $e['s']; $d <= $e['e']; $d = gmdate('Y-m-d', strtotime($d . ' +1 day'))) {
      if ($d < $hoy || $d > $fin) continue;
      $k = mb_substr(preg_replace('/\W/u', '', mb_strtolower($e['n'])), 0, 30) . '|' . $d;
      if (isset($vist[$k])) continue; $vist[$k] = 1;
      $out[] = ['id' => 'bcn-' . $id . '-' . substr(str_replace('-', '', $d), 4), 'f' => $d] + $base;
    }
  }
  usort($out, function ($x, $y) { return strcmp($x['f'] . $x['h'] . $x['t'], $y['f'] . $y['h'] . $y['t']); });
  return [$out, ''];
}

/* ---------- guardar solo si la agenda parece buena ---------- */
function foco26c_guardar($items, $origen, $err = '') {
  $est = ['cuando' => current_time('Y-m-d H:i'), 'origen' => $origen, 'n' => count($items), 'error' => $err];
  if (!$err && count($items) < FOCO26C_MIN) $est['error'] = 'Solo han salido ' . count($items) . ' eventos: no se cambia la agenda.';
  if (!$est['error']) update_option(FOCO26C_OPT, ['fuente' => FOCO26C_FUENTE, 'actualizado' => current_time('Y-m-d'), 'origen' => $origen, 'items' => $items], false);
  update_option(FOCO26C_EST, $est, false);
  return $est;
}

function foco26c_descargar($url) {
  if (!function_exists('wp_tempnam')) require_once ABSPATH . 'wp-admin/includes/file.php';
  $tmp = wp_tempnam('foco-agenda');
  $r = wp_remote_get($url, ['timeout' => 300, 'stream' => true, 'filename' => $tmp, 'user-agent' => 'FOCO-Barcelona/26.2 (+' . home_url('/revista/app/') . ')']);
  $code = is_wp_error($r) ? $r->get_error_message() : (int) wp_remote_retrieve_response_code($r);
  if ($code !== 200 || filesize($tmp) < 10000) { @unlink($tmp); return [null, 'Descarga fallida (' . $code . ').']; }
  return [$tmp, ''];
}

/* Las direcciones se buscan en el catálogo cada vez, por si el Ayuntamiento cambia el archivo; si no, las guardadas. */
function foco26c_urls() {
  $u = FOCO26C_URLS;
  $r = wp_remote_get('https://opendata-ajuntament.barcelona.cat/data/api/3/action/package_show?id=agenda-diaria', ['timeout' => 20]);
  $d = is_wp_error($r) ? null : json_decode((string) wp_remote_retrieve_body($r), true);
  foreach ((array) ($d['result']['resources'] ?? []) as $res) {
    $n = (string) ($res['name'] ?? ''); $url = (string) ($res['url'] ?? '');
    if (strpos($url, 'https://opendata-ajuntament.barcelona.cat/') !== 0) continue;
    if (strpos($n, 'agenda-ampliada-csv') !== false) $u['ampliada'] = $url;
    elseif (strpos($n, 'agenda-csv') !== false) $u['diaria'] = $url;
  }
  return $u;
}

function foco26c_actualizar() {
  @set_time_limit(900);
  $errs = [];
  foreach (foco26c_urls() as $origen => $url) { // primero la ampliada (con categorías), si no la diaria
    list($tmp, $e) = foco26c_descargar($url);
    if (!$tmp) { $errs[] = $origen . ': ' . $e; continue; }
    list($items, $e) = foco26c_parse($tmp); @unlink($tmp);
    if (!$e && count($items) >= FOCO26C_MIN) return foco26c_guardar($items, $origen);
    $errs[] = $origen . ': ' . ($e ?: count($items) . ' eventos');
  }
  return foco26c_guardar([], 'automática', implode(' · ', $errs));
}

add_action(FOCO26C_HOOK, 'foco26c_actualizar');
add_action('init', function () {
  if (wp_next_scheduled(FOCO26C_HOOK)) return;
  $tz = wp_timezone(); $t = new DateTime('tomorrow 04:40', $tz);
  wp_schedule_event($t->getTimestamp(), 'daily', FOCO26C_HOOK);
});

/* ---------- ruta pública: solo lo que aún no ha pasado ---------- */
add_action('rest_api_init', function () {
  register_rest_route('foco/v26', '/agenda-bcn', ['methods' => 'GET', 'permission_callback' => '__return_true', 'callback' => function () {
    $a = get_option(FOCO26C_OPT, []); $hoy = current_time('Y-m-d');
    $items = array_values(array_filter((array) ($a['items'] ?? []), function ($i) use ($hoy) { return ($i['f'] ?? '') >= $hoy; }));
    $res = rest_ensure_response(['fuente' => FOCO26C_FUENTE, 'actualizado' => $a['actualizado'] ?? '', 'items' => $items]);
    $res->header('Cache-Control', 'public, max-age=1800');
    return $res;
  }]);
});

/* ---------- Herramientas › FOCO · Agenda BCN ---------- */
add_action('admin_menu', function () {
  add_management_page('FOCO · Agenda BCN', 'FOCO · Agenda BCN', 'manage_options', 'foco-agenda-bcn', 'foco26c_pagina');
});
add_action('admin_post_foco26c', function () {
  if (!current_user_can('manage_options')) wp_die('No tienes permiso para actualizar la agenda.');
  check_admin_referer('foco26c');
  if (!empty($_FILES['csv']['tmp_name']) && is_uploaded_file($_FILES['csv']['tmp_name'])) {
    list($items, $e) = foco26c_parse($_FILES['csv']['tmp_name']);
    foco26c_guardar($items, 'subida a mano', $e);
  } else {
    foco26c_actualizar();
  }
  wp_safe_redirect(admin_url('tools.php?page=foco-agenda-bcn')); exit;
});
function foco26c_pagina() {
  if (!current_user_can('manage_options')) return;
  $a = get_option(FOCO26C_OPT, []); $s = get_option(FOCO26C_EST, []); $n = wp_next_scheduled(FOCO26C_HOOK);
  echo '<div class="wrap"><h1>FOCO · Agenda de la ciudad</h1>';
  echo '<p>La app enseña los conciertos, el humor, la danza y las fiestas de la agenda del Ayuntamiento que empiezan entre las 19:00 y las 6:00. Se actualiza sola cada noche. Fuente: Open Data BCN, CC BY 4.0.</p>';
  echo '<table class="widefat striped" style="max-width:760px"><tbody>';
  echo '<tr><th>Agenda en la app</th><td>' . (isset($a['items']) ? esc_html(count($a['items']) . ' eventos · ' . ($a['actualizado'] ?? '') . ' · ' . ($a['origen'] ?? '')) : 'Todavía ninguna: la app usa la agenda que viene con el plugin.') . '</td></tr>';
  echo '<tr><th>Último intento</th><td>' . ($s ? esc_html(($s['cuando'] ?? '') . ' · ' . ($s['origen'] ?? '') . ' · ' . ($s['error'] ? 'Error: ' . $s['error'] : ($s['n'] ?? 0) . ' eventos guardados')) : 'Ninguno') . '</td></tr>';
  echo '<tr><th>Próxima actualización</th><td>' . ($n ? esc_html(wp_date('d/m/Y H:i', $n)) : 'Sin programar') . '</td></tr></tbody></table>';
  echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '" style="margin:1.5em 0">';
  wp_nonce_field('foco26c'); echo '<input type="hidden" name="action" value="foco26c">';
  submit_button('Actualizar ahora', 'primary', 'submit', false); echo '</form>';
  echo '<h2>Subir el CSV a mano</h2><p>Si la descarga automática falla, descarga «opendatabcn_agenda-csv.csv» o la agenda ampliada desde opendata-ajuntament.barcelona.cat (conjunto «Agenda diària») y súbelo aquí. Si el archivo no sirve, la agenda de la app no cambia.</p>';
  echo '<form method="post" enctype="multipart/form-data" action="' . esc_url(admin_url('admin-post.php')) . '">';
  wp_nonce_field('foco26c'); echo '<input type="hidden" name="action" value="foco26c"><input type="file" name="csv" accept=".csv,text/csv" required> ';
  submit_button('Subir y actualizar', 'secondary', 'submit', false); echo '</form></div>';
}
