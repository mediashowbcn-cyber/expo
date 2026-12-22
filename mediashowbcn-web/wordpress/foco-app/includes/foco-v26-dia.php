<?php
/**
 * FOCO 26.4 · «Barcelona ahora»: estado del tráfico de la ciudad (Open Data BCN, «Estat del trànsit per trams»).
 * GET /wp-json/foco/v26/trafico → resumen de toda la ciudad, ahora y previsto (unos 15 min), con caché de 5 min.
 * Fuente: Ajuntament de Barcelona, CC BY 4.0. Formato del archivo: Tram#Data#EstatActual#EstatPrevist
 * Estados: 0 sin datos · 1 muy fluido · 2 fluido · 3 denso · 4 muy denso · 5 congestión · 6 cortado.
 */
if (!defined('ABSPATH')) exit;

const FOCO26_TRAMS_URL = 'https://opendata-ajuntament.barcelona.cat/data/dataset/8319c2b1-4c21-4962-9acd-6db4c5ff1148/resource/2d456eb5-4ea6-4f68-9794-2f3f1a58a933/download';

function foco26_trafico_nivel($c) {
  $con = 0; foreach ([1, 2, 3, 4, 5] as $k) $con += $c[$k];
  if (!$con) return ['n' => null, 'p' => null];
  $p = round(100 * ($c[3] + $c[4] + $c[5]) / $con);
  $n = $p < 10 ? 'fluido' : ($p < 20 ? 'moderado' : ($p < 35 ? 'denso' : 'muy denso'));
  return ['n' => $n, 'p' => $p];
}

function foco26_trafico_leer() {
  $r = wp_remote_get(FOCO26_TRAMS_URL, ['timeout' => 15, 'user-agent' => 'FOCO-Barcelona/26.4 (+' . home_url('/revista/app/') . ')']);
  if (is_wp_error($r) || (int) wp_remote_retrieve_response_code($r) !== 200) return null;
  $ahora = $luego = array_fill(0, 7, 0); $fecha = '';
  foreach (preg_split('/\r?\n/', (string) wp_remote_retrieve_body($r)) as $l) {
    $c = explode('#', trim($l));
    if (count($c) < 4 || !ctype_digit($c[0])) continue;
    $a = (int) $c[2]; $b = (int) $c[3];
    if ($a >= 0 && $a <= 6) $ahora[$a]++;
    if ($b >= 0 && $b <= 6) $luego[$b]++;
    if (!$fecha && preg_match('/^\d{14}$/', $c[1])) $fecha = $c[1];
  }
  if (array_sum($ahora) < 50) return null; // archivo vacío o con otro formato
  $at = $fecha ? DateTime::createFromFormat('YmdHis', $fecha, new DateTimeZone('Europe/Madrid')) : null;
  $na = foco26_trafico_nivel($ahora); $nl = foco26_trafico_nivel($luego);
  return [
    'ok' => true, 'at' => $at ? $at->format('c') : null, 'tramos' => array_sum($ahora),
    'ahora' => $na['n'], 'ahora_pct' => $na['p'], 'cortados' => $ahora[6],
    'luego' => $nl['n'], 'luego_pct' => $nl['p'],
    'fuente' => 'Ajuntament de Barcelona · Open Data BCN (CC BY 4.0)',
  ];
}

function foco26_trafico() {
  $d = get_transient('foco26_trafico');
  if ($d === false) {
    $d = foco26_trafico_leer();
    if ($d) { set_transient('foco26_trafico', $d, 5 * MINUTE_IN_SECONDS); update_option('foco26_trafico_ultimo', $d, false); }
    else {
      $u = get_option('foco26_trafico_ultimo');
      $d = $u ? array_merge($u, ['viejo' => true]) : ['ok' => false];
      set_transient('foco26_trafico', $d, 2 * MINUTE_IN_SECONDS);
    }
  }
  $res = rest_ensure_response($d);
  $res->header('Cache-Control', 'public, max-age=300');
  return $res;
}

add_action('rest_api_init', function () {
  register_rest_route('foco/v26', '/trafico', ['methods' => 'GET', 'callback' => 'foco26_trafico', 'permission_callback' => '__return_true']);
});
