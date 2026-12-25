<?php
/**
 * FOCO 26.5 · enlaces para compartir con su propia vista previa.
 * /revista/app/compartir/{n|a|l|p|e}/{id} → página mínima con el título, el texto y la foto de esa noticia, artículo,
 * local o plan (WhatsApp, Facebook, X y Telegram leen las etiquetas og:) y redirige a la app: /revista/app/#noticia-{id}…
 * Solo usa datos guardados en la web: si el id no existe, manda a la portada de la app.
 */
if (!defined('ABSPATH')) exit;

function foco26_compartir_datos($k, $id) {
  $col = ['n' => 'noticias', 'a' => 'articulos', 'l' => 'locales', 'p' => 'planes', 'e' => 'eventos'][$k] ?? null;
  if (!$col || !function_exists('foco26_leer')) return null;
  $lista = foco26_leer($col);
  if ($k === 'e') {
    $ag = defined('FOCO26C_OPT') ? get_option(FOCO26C_OPT, []) : [];
    $lista = array_merge($lista, is_array($ag) && isset($ag['items']) && is_array($ag['items']) ? $ag['items'] : []);
  }
  foreach ($lista as $o) {
    if (is_array($o) && isset($o['id']) && (string) $o['id'] === $id) return $o;
  }
  return null;
}

add_action('init', function () {
  $path = (string) wp_parse_url(isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '', PHP_URL_PATH); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
  $home = trailingslashit((string) wp_parse_url(home_url('/'), PHP_URL_PATH));
  if (!preg_match('#^' . preg_quote($home, '#') . 'revista/app/compartir/([nalpe])/([A-Za-z0-9._-]{1,80})/?$#', $path, $m)) return;
  $k = $m[1]; $id = $m[2];
  $app = home_url('/revista/app/');
  $o = foco26_compartir_datos($k, $id);
  $hash = ['n' => 'noticia-', 'a' => 'art-', 'l' => 'local-', 'p' => 'plan-', 'e' => 'evento-'][$k] . $id;
  $dest = $o ? $app . '#' . $hash : $app;
  $t = $o ? (string) (($k === 'l' ? ($o['n'] ?? '') : ($o['t'] ?? '')) ?: 'FOCO Barcelona') : 'FOCO · La noche de Barcelona en tu móvil';
  $d = $o ? (string) ($o['d'] ?? $o['x'] ?? '') : '';
  if ($o && $k === 'e') {
    $dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    $ts = !empty($o['f']) ? strtotime((string) $o['f']) : false;
    $cuando = $ts ? ucfirst($dias[(int) gmdate('w', $ts)]) . ' ' . gmdate('j/n', $ts) : '';
    $d = implode(' · ', array_filter([$cuando, (string) ($o['h'] ?? ''), (string) ($o['lugar'] ?? ''), (string) ($o['p'] ?? '')]));
  }
  if ($o && $k === 'l' && !$d) $d = implode(' en ', array_filter([(string) ($o['c'] ?? ''), (string) ($o['b'] ?? '')]));
  $d = wp_trim_words(wp_strip_all_tags($d ?: 'La noche de Barcelona: agenda, mapa, planes y cómo volver a casa.'), 30, '…');
  $img = $o ? (string) ($o['img'] ?? '') : '';
  if ($img && !preg_match('#^https://#', $img)) $img = preg_match('#^(img|p)/#', $img) ? $app . $img : (preg_match('#^[a-z0-9-]+$#', $img) ? $app . 'img/' . $img . '-720.webp' : '');
  if (!$img) $img = home_url('/wp-content/plugins/mediashow-bcn/assets/foco/img/og.jpg');
  $self = home_url($path);
  status_header(200);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: public, max-age=600');
  header('X-Robots-Tag: noindex');
  ?><!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<title><?php echo esc_html($t); ?> · FOCO Barcelona</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="<?php echo esc_attr($d); ?>">
<link rel="canonical" href="<?php echo esc_url($o && $k !== 'e' && function_exists('foco27f_url') ? foco27f_url($k, $id) : $dest); ?>">
<meta property="og:type" content="article"><meta property="og:site_name" content="FOCO Barcelona"><meta property="og:locale" content="es_ES">
<meta property="og:title" content="<?php echo esc_attr($t); ?>">
<meta property="og:description" content="<?php echo esc_attr($d); ?>">
<meta property="og:url" content="<?php echo esc_url($self); ?>">
<meta property="og:image" content="<?php echo esc_url($img); ?>">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=<?php echo esc_url($dest); ?>">
<script>location.replace(<?php echo wp_json_encode($dest); ?>)</script>
</head><body style="background:#1B1A1F;color:#F6F2EA;font-family:sans-serif;padding:24px">
<p><a style="color:#E65837" href="<?php echo esc_url($dest); ?>"><?php echo esc_html($t); ?> · abrir en FOCO</a></p>
</body></html><?php
  exit;
}, -1);
