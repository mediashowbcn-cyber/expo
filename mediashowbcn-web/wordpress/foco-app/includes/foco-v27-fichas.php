<?php
/**
 * FOCO 27.5 · fichas que Google puede leer y su sitemap.
 * /revista/app/ficha/{l|p|n|a}/{id}/ → página con el nombre, el texto, la foto y los datos del local, plan, noticia o
 * artículo, y un botón para abrirlo en la app. No redirige, así que Google la indexa (las de /compartir/ son noindex).
 * /revista/app/foco-sitemap.xml → la app y todas las fichas. Se añade al sitemap_index.xml de Yoast.
 * Solo usa datos guardados en la web; si el id no existe, 404.
 */
if (!defined('ABSPATH')) exit;

const FOCO27F_TIPOS = ['l' => 'locales', 'p' => 'planes', 'n' => 'noticias', 'a' => 'articulos'];
const FOCO27F_HASH = ['l' => 'local-', 'p' => 'plan-', 'n' => 'noticia-', 'a' => 'art-'];
const FOCO27F_NOMBRE = ['l' => 'Locales', 'p' => 'Planes', 'n' => 'Noticias', 'a' => 'De la revista'];

function foco27f_lista($k) {
  if (!function_exists('foco26_leer') || empty(FOCO27F_TIPOS[$k])) return [];
  return array_values(array_filter(foco26_leer(FOCO27F_TIPOS[$k]), function ($o) {
    return is_array($o) && isset($o['id']) && preg_match('/^[A-Za-z0-9._-]{1,80}$/', (string) $o['id']);
  }));
}
function foco27f_url($k, $id) { return home_url('/revista/app/ficha/' . $k . '/' . rawurlencode((string) $id) . '/'); }
function foco27f_titulo($k, $o) { return (string) (($k === 'l' ? ($o['n'] ?? '') : ($o['t'] ?? '')) ?: 'FOCO Barcelona'); }
function foco27f_img($o) {
  $app = home_url('/revista/app/'); $img = (string) ($o['img'] ?? '');
  if ($img && !preg_match('#^https://#', $img)) $img = preg_match('#^(img|p)/#', $img) ? $app . $img : (preg_match('#^[a-z0-9-]+$#', $img) ? $app . 'img/' . $img . '-720.webp' : '');
  return $img ?: home_url('/wp-content/plugins/mediashow-bcn/assets/foco/img/og.jpg');
}

add_action('init', function () {
  $path = (string) wp_parse_url(isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '', PHP_URL_PATH); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
  $base = trailingslashit((string) wp_parse_url(home_url('/'), PHP_URL_PATH)) . 'revista/app/';
  if ($path === $base . 'foco-sitemap.xml') { foco27f_sitemap(); exit; }
  if (!preg_match('#^' . preg_quote($base, '#') . 'ficha/([lpna])/([A-Za-z0-9._-]{1,80})/?$#', $path, $m)) return;
  foco27f_ficha($m[1], $m[2]);
  exit;
}, -1);

function foco27f_sitemap() {
  status_header(200);
  header('Content-Type: application/xml; charset=utf-8');
  header('Cache-Control: public, max-age=3600');
  header('X-Robots-Tag: noindex');
  echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
  echo '<url><loc>' . esc_url(home_url('/revista/app/')) . '</loc><changefreq>daily</changefreq><priority>1.0</priority></url>' . "\n";
  foreach (array_keys(FOCO27F_TIPOS) as $k) {
    foreach (foco27f_lista($k) as $o) {
      echo '<url><loc>' . esc_url(foco27f_url($k, $o['id'])) . '</loc>';
      if (!empty($o['f']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $o['f'])) echo '<lastmod>' . esc_html($o['f']) . '</lastmod>';
      echo '</url>' . "\n";
    }
  }
  echo '</urlset>';
}

// Yoast: añade foco-sitemap.xml a sitemap_index.xml
add_filter('wpseo_sitemap_index', function ($xml) {
  return $xml . '<sitemap><loc>' . esc_url(home_url('/revista/app/foco-sitemap.xml')) . '</loc><lastmod>' . esc_html(gmdate('c')) . '</lastmod></sitemap>' . "\n";
});

function foco27f_ficha($k, $id) {
  $lista = foco27f_lista($k); $o = null;
  foreach ($lista as $x) if ((string) $x['id'] === $id) { $o = $x; break; }
  $app = home_url('/revista/app/');
  if (!$o) { wp_safe_redirect($app, 302); exit; }
  $t = foco27f_titulo($k, $o);
  $datos = [];
  if ($k === 'l') {
    $sub = implode(' en ', array_filter([(string) ($o['c'] ?? ''), (string) ($o['b'] ?? '')]));
    $txt = (string) ($o['d'] ?? '') ?: ($sub ? $sub . ', Barcelona.' : '');
    if (!empty($o['a'])) $datos['Dirección'] = (string) $o['a'];
    if (!empty($o['b'])) $datos['Barrio'] = (string) $o['b'];
    if (!empty($o['h'])) $datos['Horario'] = (string) $o['h'];
    if (!empty($o['foco'])) $datos['FOCO Nº 01'] = 'Sale en la revista';
  } elseif ($k === 'p') {
    $sub = implode(' · ', array_filter([(string) ($o['para'] ?? ''), (string) ($o['dur'] ?? ''), (string) ($o['precio'] ?? '')]));
    $txt = (string) ($o['d'] ?? '');
    $locs = [];
    foreach (foco27f_lista('l') as $l) $locs[(string) $l['id']] = $l;
    $paradas = [];
    foreach ((array) ($o['paradas'] ?? []) as $pa) {
      if (!is_array($pa)) continue;
      $l = $locs[(string) ($pa['l'] ?? '')] ?? null;
      $paradas[] = ['h' => (string) ($pa['h'] ?? ''), 'n' => $l ? (string) $l['n'] : '', 'id' => $l ? (string) $l['id'] : '', 'q' => (string) ($pa['q'] ?? '')];
    }
  } else {
    $sub = $k === 'a' ? (string) ($o['tipo'] ?? '') : '';
    $txt = (string) ($o['d'] ?? '');
  }
  $desc = wp_trim_words(wp_strip_all_tags($txt ?: 'La noche de Barcelona en FOCO: agenda, mapa, planes y cómo volver a casa.'), 30, '…');
  $img = foco27f_img($o);
  $self = foco27f_url($k, $id);
  $abrir = $app . '#' . FOCO27F_HASH[$k] . $id;
  $ld = ['@context' => 'https://schema.org', 'name' => $t, 'description' => $desc, 'image' => $img, 'url' => $self];
  if ($k === 'l') {
    $ld['@type'] = 'LocalBusiness';
    if (!empty($o['a'])) $ld['address'] = ['@type' => 'PostalAddress', 'streetAddress' => (string) $o['a'], 'addressLocality' => 'Barcelona', 'addressCountry' => 'ES'];
    if (isset($o['lat'], $o['lon'])) $ld['geo'] = ['@type' => 'GeoCoordinates', 'latitude' => (float) $o['lat'], 'longitude' => (float) $o['lon']];
    if (!empty($o['w']) && preg_match('#^https?://#', (string) $o['w'])) $ld['sameAs'] = (string) $o['w'];
  } elseif ($k === 'p') {
    $ld['@type'] = 'TouristTrip';
  } else {
    $ld['@type'] = $k === 'n' ? 'NewsArticle' : 'Article'; $ld['headline'] = $t; unset($ld['name']);
    $ld['publisher'] = ['@type' => 'Organization', 'name' => 'FOCO Barcelona'];
    if (!empty($o['f'])) $ld['datePublished'] = (string) $o['f'];
  }
  // otras fichas del mismo tipo, para que Google siga enlazando
  $otras = array_slice(array_values(array_filter($lista, function ($x) use ($id) { return (string) $x['id'] !== $id; })), (int) (crc32($id) % max(1, count($lista) - 8)), 8);
  status_header(200);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: public, max-age=3600');
  ?><!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<title><?php echo esc_html($t); ?> · FOCO Barcelona</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="<?php echo esc_attr($desc); ?>">
<link rel="canonical" href="<?php echo esc_url($self); ?>">
<meta property="og:type" content="article"><meta property="og:site_name" content="FOCO Barcelona"><meta property="og:locale" content="es_ES">
<meta property="og:title" content="<?php echo esc_attr($t); ?>"><meta property="og:description" content="<?php echo esc_attr($desc); ?>">
<meta property="og:url" content="<?php echo esc_url($self); ?>"><meta property="og:image" content="<?php echo esc_url($img); ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="<?php echo esc_url($app . 'icon-192.png'); ?>">
<script type="application/ld+json"><?php echo wp_json_encode($ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?></script>
<style>
body{margin:0;background:#050507;color:#F6F2EA;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:720px;margin:0 auto;padding:20px 18px 60px}
a{color:#FF5A36}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}
.logo{font:800 22px/1 system-ui;letter-spacing:.02em;color:#F6F2EA;text-decoration:none}.logo span{color:#FF5A36}
.k{color:#FF3D8B;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin:0}
h1{font-size:40px;line-height:1.02;margin:6px 0 10px}
.ph{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:22px;border:1px solid rgba(255,61,139,.3);background:#15131A}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:18px 0}dt{color:#9A948C}dd{margin:0}
.btn{display:inline-block;margin:10px 0 24px;padding:14px 22px;border-radius:999px;background:#FF5A36;color:#120C0A;font-weight:700;text-decoration:none;box-shadow:0 0 24px rgba(255,90,54,.45)}
ol{padding-left:20px}li{margin:8px 0}h2{font-size:18px;margin:28px 0 8px}.mas a{display:inline-block;margin:4px 8px 4px 0}
footer{margin-top:40px;color:#9A948C;font-size:13px}
</style></head><body><main>
<div class="top"><a class="logo" href="<?php echo esc_url($app); ?>">F<span>●</span>C<span>●</span> Barcelona</a><a href="<?php echo esc_url($abrir); ?>">Abrir en la app</a></div>
<p class="k"><?php echo esc_html(FOCO27F_NOMBRE[$k] . ($sub ? ' · ' . $sub : '')); ?></p>
<h1><?php echo esc_html($t); ?></h1>
<img class="ph" src="<?php echo esc_url($img); ?>" alt="<?php echo esc_attr($t); ?>" loading="eager">
<?php if ($txt) : ?><p><?php echo esc_html(wp_strip_all_tags($txt)); ?></p><?php endif; ?>
<?php if ($datos) : ?><dl><?php foreach ($datos as $dk => $dv) : ?><dt><?php echo esc_html($dk); ?></dt><dd><?php echo esc_html($dv); ?></dd><?php endforeach; ?></dl><?php endif; ?>
<?php if ($k === 'l' && isset($o['lat'], $o['lon'])) : ?><p><a href="<?php echo esc_url('https://www.google.com/maps/search/?api=1&query=' . rawurlencode($o['lat'] . ',' . $o['lon'])); ?>" rel="nofollow noopener">Cómo llegar</a><?php if (!empty($o['w']) && preg_match('#^https?://#', (string) $o['w'])) : ?> · <a href="<?php echo esc_url($o['w']); ?>" rel="nofollow noopener">Web</a><?php endif; ?></p><?php endif; ?>
<?php if ($k === 'p' && !empty($paradas)) : ?><h2>Paradas</h2><ol><?php foreach ($paradas as $pa) : ?><li><b><?php echo esc_html($pa['h']); ?></b> · <?php echo $pa['id'] ? '<a href="' . esc_url(foco27f_url('l', $pa['id'])) . '">' . esc_html($pa['n']) . '</a>' : esc_html($pa['n']); ?><?php echo $pa['q'] ? ' — ' . esc_html($pa['q']) : ''; ?></li><?php endforeach; ?></ol><?php endif; ?>
<a class="btn" href="<?php echo esc_url($abrir); ?>">Ver en FOCO: mapa, cómo llegar y cómo volver</a>
<?php if ($otras) : ?><h2>Más <?php echo esc_html(mb_strtolower(FOCO27F_NOMBRE[$k])); ?> en FOCO</h2><p class="mas"><?php foreach ($otras as $x) : ?><a href="<?php echo esc_url(foco27f_url($k, $x['id'])); ?>"><?php echo esc_html(foco27f_titulo($k, $x)); ?></a><?php endforeach; ?></p><?php endif; ?>
<footer>FOCO Barcelona · la revista gratuita de la noche de Barcelona · <a href="<?php echo esc_url(home_url('/revista/')); ?>">La revista</a> · <a href="<?php echo esc_url($app); ?>">La app</a></footer>
</main></body></html><?php
}
