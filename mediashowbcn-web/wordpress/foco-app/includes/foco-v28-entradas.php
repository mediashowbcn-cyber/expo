<?php
/**
 * FOCO 28 · Entradas, fase 1: venta de entradas con WooCommerce.
 * - En el producto, pestaña General: «Es una entrada FOCO» + fecha, hora, lugar y dirección. El aforo es el stock
 *   de WooCommerce y los tipos de entrada (general, lista…) son variaciones.
 * - Al pagar (pedido en «Procesando» o «Completado») se crea una entrada por unidad, con un código único firmado.
 * - Cada entrada tiene su página /revista/app/entrada/{código}-{firma}/ con el QR, y su imagen .png para el email.
 * - El email del pedido, la página del pedido y «Mi cuenta» muestran las entradas. Si el pedido se cancela o se
 *   reembolsa, se anulan.
 * Código propio. El QR usa lib/foco-qr.php (qrcode-generator de Kazuhiko Arase, licencia MIT).
 */
if (!defined('ABSPATH')) exit;

const FOCO28E_DB = '1';

function foco28e_tabla() { global $wpdb; return $wpdb->prefix . 'foco_entradas'; }

add_action('init', function () {
  if (get_option('foco28e_db') === FOCO28E_DB) return;
  global $wpdb;
  require_once ABSPATH . 'wp-admin/includes/upgrade.php';
  dbDelta('CREATE TABLE ' . foco28e_tabla() . " (
    id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
    code varchar(16) NOT NULL,
    order_id bigint(20) unsigned NOT NULL,
    item_id bigint(20) unsigned NOT NULL,
    product_id bigint(20) unsigned NOT NULL,
    tipo varchar(160) NOT NULL DEFAULT '',
    nombre varchar(190) NOT NULL DEFAULT '',
    estado varchar(12) NOT NULL DEFAULT 'valida',
    usada_at datetime NULL,
    creada datetime NOT NULL,
    PRIMARY KEY  (id),
    UNIQUE KEY code (code),
    KEY order_id (order_id),
    KEY product_id (product_id)
  ) " . $wpdb->get_charset_collate() . ';');
  if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', foco28e_tabla())) === foco28e_tabla()) update_option('foco28e_db', FOCO28E_DB, false);
}, -2);

/* ---------- producto: campos de la entrada ---------- */
const FOCO28E_CAMPOS = ['_foco_fecha' => 'Fecha (AAAA-MM-DD)', '_foco_hora' => 'Hora de puertas (HH:MM)', '_foco_lugar' => 'Lugar', '_foco_direccion' => 'Dirección'];

add_action('woocommerce_product_options_general_product_data', function () {
  if (!function_exists('woocommerce_wp_checkbox')) return;
  echo '<div class="options_group foco-entrada">';
  woocommerce_wp_checkbox(['id' => '_foco_entrada', 'label' => 'Entrada FOCO', 'description' => 'Al pagar se crea una entrada con QR por unidad. El aforo es el stock; los tipos de entrada, las variaciones.']);
  foreach (FOCO28E_CAMPOS as $k => $l) woocommerce_wp_text_input(['id' => $k, 'label' => $l, 'type' => $k === '_foco_fecha' ? 'date' : ($k === '_foco_hora' ? 'time' : 'text')]);
  echo '</div>';
});
add_action('woocommerce_process_product_meta', function ($id) {
  if (!current_user_can('edit_product', $id)) return;
  update_post_meta($id, '_foco_entrada', isset($_POST['_foco_entrada']) ? 'yes' : 'no'); // phpcs:ignore WordPress.Security.NonceVerification -- WooCommerce ya comprueba el nonce del producto
  foreach (array_keys(FOCO28E_CAMPOS) as $k) {
    $v = isset($_POST[$k]) ? sanitize_text_field(wp_unslash($_POST[$k])) : ''; // phpcs:ignore WordPress.Security.NonceVerification
    if ($k === '_foco_fecha' && $v && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) $v = '';
    if ($k === '_foco_hora' && $v && !preg_match('/^\d{2}:\d{2}$/', $v)) $v = '';
    update_post_meta($id, $k, $v);
  }
});

function foco28e_es_entrada($product_id) { return get_post_meta($product_id, '_foco_entrada', true) === 'yes'; }
function foco28e_evento($product_id) {
  $o = ['id' => (int) $product_id, 't' => get_the_title($product_id)];
  foreach (array_keys(FOCO28E_CAMPOS) as $k) $o[substr($k, 6)] = (string) get_post_meta($product_id, $k, true);
  return $o; // id, t, fecha, hora, lugar, direccion
}

/* ---------- código, firma y URLs ---------- */
function foco28e_firma($code) { return substr(hash_hmac('sha256', $code, wp_salt('auth') . 'foco-entrada'), 0, 10); }
function foco28e_url($code, $png = false) { return home_url('/revista/app/entrada/' . $code . '-' . foco28e_firma($code) . ($png ? '.png' : '/')); }
function foco28e_nuevo_code() {
  $abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $c = '';
  for ($i = 0; $i < 12; $i++) $c .= $abc[random_int(0, strlen($abc) - 1)];
  return $c;
}

/* ---------- emitir y anular ---------- */
function foco28e_emitir($order) {
  global $wpdb;
  $order = is_object($order) ? $order : (function_exists('wc_get_order') ? wc_get_order($order) : null);
  if (!$order || !in_array($order->get_status(), ['processing', 'completed'], true)) return;
  // add_option es atómico: dos peticiones a la vez con el mismo pedido no emiten dos veces
  $lock = 'foco28e_lock_' . $order->get_id();
  if (!add_option($lock, time(), '', 'no')) {
    if (time() - (int) get_option($lock) < 60) return;
    update_option($lock, time(), false);
  }
  $nombre = trim($order->get_billing_first_name() . ' ' . mb_substr((string) $order->get_billing_last_name(), 0, 1) . ($order->get_billing_last_name() ? '.' : ''));
  foreach ($order->get_items() as $item_id => $item) {
    if (!is_a($item, 'WC_Order_Item_Product')) continue;
    $pid = (int) $item->get_product_id();
    if (!$pid || !foco28e_es_entrada($pid)) continue;
    $tipo = '';
    if ($item->get_variation_id()) { $v = wc_get_product($item->get_variation_id()); $tipo = $v ? wc_get_formatted_variation($v, true, false, false) : ''; }
    $hay = (int) $wpdb->get_var($wpdb->prepare('SELECT COUNT(*) FROM ' . foco28e_tabla() . ' WHERE item_id = %d', $item_id)); // phpcs:ignore WordPress.DB
    for ($n = $hay; $n < (int) $item->get_quantity(); $n++) {
      for ($try = 0; $try < 5; $try++) {
        $ok = $wpdb->insert(foco28e_tabla(), ['code' => foco28e_nuevo_code(), 'order_id' => $order->get_id(), 'item_id' => $item_id, 'product_id' => $pid,
          'tipo' => mb_substr($tipo ?: 'General', 0, 160), 'nombre' => mb_substr($nombre, 0, 190), 'estado' => 'valida', 'creada' => current_time('mysql', true)]); // phpcs:ignore WordPress.DB
        if ($ok) break;
      }
    }
  }
  // si un pedido anulado se reactiva, las entradas vuelven a valer
  $wpdb->query($wpdb->prepare('UPDATE ' . foco28e_tabla() . " SET estado = 'valida' WHERE order_id = %d AND estado = 'anulada'", $order->get_id())); // phpcs:ignore WordPress.DB
  delete_option($lock);
}
add_action('woocommerce_order_status_processing', 'foco28e_emitir', 5);
add_action('woocommerce_order_status_completed', 'foco28e_emitir', 5);
foreach (['cancelled', 'refunded', 'failed'] as $st) add_action('woocommerce_order_status_' . $st, function ($oid) {
  global $wpdb;
  $wpdb->query($wpdb->prepare('UPDATE ' . foco28e_tabla() . " SET estado = 'anulada' WHERE order_id = %d AND estado = 'valida'", $oid)); // phpcs:ignore WordPress.DB
});

function foco28e_de_pedido($order_id) {
  global $wpdb;
  return (array) $wpdb->get_results($wpdb->prepare('SELECT * FROM ' . foco28e_tabla() . ' WHERE order_id = %d ORDER BY id', $order_id), ARRAY_A); // phpcs:ignore WordPress.DB
}
function foco28e_por_code($code) {
  global $wpdb;
  return $wpdb->get_row($wpdb->prepare('SELECT * FROM ' . foco28e_tabla() . ' WHERE code = %s', $code), ARRAY_A); // phpcs:ignore WordPress.DB
}

/* ---------- QR ---------- */
function foco28e_qr($texto) {
  if (!class_exists('FocoQRCode')) require_once FOCO_APP_DIR . 'lib/foco-qr.php';
  return FocoQRCode::getMinimumQRCode($texto, FOCOQR_ERROR_CORRECT_LEVEL_M);
}
function foco28e_qr_svg($texto) {
  $q = foco28e_qr($texto); $n = $q->getModuleCount(); $m = 4; $r = '';
  for ($y = 0; $y < $n; $y++) for ($x = 0; $x < $n; $x++) if ($q->isDark($y, $x)) $r .= 'M' . ($x + $m) . ' ' . ($y + $m) . 'h1v1h-1z';
  $s = $n + 2 * $m;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $s . ' ' . $s . '" shape-rendering="crispEdges" role="img" aria-label="Código QR de la entrada"><rect width="100%" height="100%" fill="#fff"/><path d="' . $r . '" fill="#000"/></svg>';
}

/* ---------- página de la entrada y su PNG ---------- */
add_action('init', function () {
  $path = (string) wp_parse_url(isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '', PHP_URL_PATH); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
  $base = trailingslashit((string) wp_parse_url(home_url('/'), PHP_URL_PATH)) . 'revista/app/entrada/';
  if (!preg_match('#^' . preg_quote($base, '#') . '([A-Z0-9]{12})-([a-f0-9]{10})(\.png|/?)$#', $path, $m)) return;
  if (!hash_equals(foco28e_firma($m[1]), $m[2])) { status_header(404); header('X-Robots-Tag: noindex'); exit('Entrada no encontrada'); }
  $e = foco28e_por_code($m[1]);
  if (!$e) { status_header(404); header('X-Robots-Tag: noindex'); exit('Entrada no encontrada'); }
  if ($m[3] === '.png') {
    $im = foco28e_qr(foco28e_url($e['code']))->createImage(8, 4);
    status_header(200); header('Content-Type: image/png'); header('Cache-Control: private, max-age=86400'); header('X-Robots-Tag: noindex');
    imagepng($im); imagedestroy($im); exit;
  }
  foco28e_pagina($e); exit;
}, -1);

function foco28e_cuando($ev) {
  $dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  $ts = $ev['fecha'] ? strtotime($ev['fecha'] . ' 12:00:00') : false;
  return trim(($ts ? ucfirst($dias[(int) gmdate('w', $ts)]) . ' ' . gmdate('j/n/Y', $ts) : '') . ($ev['hora'] ? ' · puertas ' . $ev['hora'] : ''));
}

function foco28e_pagina($e) {
  $ev = foco28e_evento($e['product_id']);
  $est = ['valida' => ['Válida', '#0B7348'], 'usada' => ['Ya usada', '#8A5200'], 'anulada' => ['Anulada', '#B3142B']][$e['estado']] ?? ['—', '#5F5878'];
  $app = home_url('/revista/app/');
  status_header(200);
  header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: private, no-store'); header('X-Robots-Tag: noindex, nofollow');
  ?><!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Entrada · <?php echo esc_html($ev['t']); ?> · FOCO</title><meta name="robots" content="noindex,nofollow">
<link rel="icon" href="<?php echo esc_url($app . 'icon-192.png'); ?>">
<style>
@font-face{font-family:"Bebas Neue";src:url(<?php echo esc_url($app . 'fonts/bebas-neue.woff2'); ?>) format("woff2");font-display:swap}
body{margin:0;background:#FF5A2B;color:#1A1238;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:400px;margin:0 auto;padding:20px 16px 40px}
.logo{display:block;margin:0 0 14px;font:34px/1 "Bebas Neue",Impact,sans-serif;color:#1A1238;text-decoration:none}.logo i{display:inline-block;width:.6em;height:.6em;margin:0 .04em;border-radius:50%;background:#fff}
.tk{border-radius:24px;background:#fff;overflow:hidden}
.top{padding:22px 22px 6px}.k{margin:0;font-weight:700;color:#CF3D10}
h1{font:400 42px/.95 "Bebas Neue",Impact,sans-serif;margin:4px 0 8px;overflow-wrap:break-word}
.qr{width:min(270px,76%);margin:14px auto 6px}.qr svg{display:block;width:100%;height:auto}
.est{width:max-content;margin:0 auto;padding:5px 16px;border-radius:999px;font-weight:700;color:#fff}.code{text-align:center;font-weight:600;letter-spacing:.1em;color:#5F5878;margin-top:8px}
.cut{position:relative;border-top:2px dashed #CFC9DF;margin:20px 22px}.cut::before,.cut::after{content:"";position:absolute;top:-13px;width:24px;height:24px;border-radius:50%;background:#FF5A2B}.cut::before{left:-34px}.cut::after{right:-34px}
dl{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;padding:0 22px 22px;margin:0;font-size:15px}dt{color:#5F5878}dd{margin:0;font-weight:600}
.nota{font-size:14.5px;text-align:center}
.bt{display:flex;gap:10px}.bt a,.bt button{flex:1;text-align:center;padding:15px;border-radius:14px;border:0;font:700 16px system-ui;cursor:pointer;text-decoration:none}
.p{background:#1A1238;color:#fff}.s{background:#fff;color:#1A1238}
@media print{body{background:#fff}.tk{border:1px solid #000}.bt,.cut::before,.cut::after{display:none}}
</style></head><body><main>
<a class="logo" href="<?php echo esc_url($app); ?>" aria-label="FOCO">F<i></i>C<i></i></a>
<div class="tk"><div class="top"><p class="k"><?php echo esc_html($e['tipo']); ?></p><h1><?php echo esc_html($ev['t']); ?></h1><div><?php echo esc_html(foco28e_cuando($ev)); ?></div></div>
<div class="qr"><?php echo foco28e_qr_svg(foco28e_url($e['code'])); // phpcs:ignore WordPress.Security.EscapeOutput -- SVG generado aquí, sin datos del usuario ?></div>
<div class="est" style="background:<?php echo esc_attr($est[1]); ?>"><?php echo esc_html($est[0]); ?></div>
<div class="code"><?php echo esc_html(implode(' ', str_split($e['code'], 4))); ?></div>
<div class="cut"></div>
<dl><dt>Nombre</dt><dd><?php echo esc_html($e['nombre'] ?: '—'); ?></dd>
<?php if ($ev['lugar']) : ?><dt>Lugar</dt><dd><?php echo esc_html($ev['lugar']); ?></dd><?php endif; ?>
<?php if ($ev['direccion']) : ?><dt>Dirección</dt><dd><?php echo esc_html($ev['direccion']); ?></dd><?php endif; ?>
<dt>Pedido</dt><dd>#<?php echo esc_html($e['order_id']); ?></dd></dl></div>
<p class="nota">Enséñala en la puerta desde el móvil o impresa. Cada QR solo vale una vez.</p>
<div class="bt"><button class="s" type="button" onclick="print()">Imprimir</button><a class="p" href="<?php echo esc_url($app); ?>">Abrir FOCO</a></div>
</main></body></html><?php
}

/* ---------- mostrar las entradas: email, pedido, mi cuenta, admin ---------- */
function foco28e_lista_html($order_id, $email = false) {
  $es = foco28e_de_pedido($order_id);
  if (!$es) return '';
  $h = '<h2 style="margin:24px 0 8px">Tus entradas</h2>';
  foreach ($es as $e) {
    $ev = foco28e_evento($e['product_id']); $u = foco28e_url($e['code']);
    $img = $email ? '<img src="' . esc_url(foco28e_url($e['code'], true)) . '" width="180" height="180" alt="QR de la entrada" style="display:block;margin:8px 0;border:0">' : '';
    $h .= '<div style="border:1px solid #ddd;border-radius:12px;padding:12px 14px;margin:0 0 12px">'
      . '<strong>' . esc_html($ev['t']) . '</strong> · ' . esc_html($e['tipo']) . '<br><span style="color:#666">' . esc_html(foco28e_cuando($ev)) . ($ev['lugar'] ? ' · ' . esc_html($ev['lugar']) : '') . '</span>'
      . $img . '<br><a href="' . esc_url($u) . '">Ver entrada ' . esc_html(implode(' ', str_split($e['code'], 4))) . '</a>'
      . ($e['estado'] !== 'valida' ? ' <em>(' . esc_html($e['estado']) . ')</em>' : '') . '</div>';
  }
  return $h;
}
add_action('woocommerce_email_after_order_table', function ($order, $sent_to_admin, $plain_text) {
  if ($sent_to_admin || !$order) return;
  foco28e_emitir($order);
  $es = foco28e_de_pedido($order->get_id());
  if (!$es) return;
  if ($plain_text) { echo "\n\nTUS ENTRADAS\n"; foreach ($es as $e) echo esc_html(foco28e_evento($e['product_id'])['t'] . ' · ' . $e['tipo']) . ': ' . esc_url_raw(foco28e_url($e['code'])) . "\n"; return; }
  echo foco28e_lista_html($order->get_id(), true); // phpcs:ignore WordPress.Security.EscapeOutput -- escapado dentro
}, 10, 3);
add_action('woocommerce_order_details_after_order_table', function ($order) {
  if ($order) echo foco28e_lista_html($order->get_id()); // phpcs:ignore WordPress.Security.EscapeOutput
});
add_action('woocommerce_account_dashboard', function () {
  if (!function_exists('wc_get_orders') || !get_current_user_id()) return;
  $h = '';
  foreach (wc_get_orders(['customer_id' => get_current_user_id(), 'status' => ['processing', 'completed'], 'limit' => 20]) as $o) $h .= foco28e_lista_html($o->get_id());
  if ($h) echo '<div class="foco-entradas">' . $h . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput
});
add_action('woocommerce_admin_order_data_after_shipping_address', function ($order) {
  $es = $order ? foco28e_de_pedido($order->get_id()) : [];
  if (!$es) return;
  echo '<div style="clear:both;padding-top:10px"><h3>Entradas FOCO</h3><ul>';
  foreach ($es as $e) echo '<li><a href="' . esc_url(foco28e_url($e['code'])) . '" target="_blank" rel="noopener">' . esc_html($e['code']) . '</a> · ' . esc_html($e['tipo']) . ' · ' . esc_html($e['estado']) . '</li>';
  echo '</ul></div>';
});

/* =====================================================================
   FOCO 28.1 · Entradas, fase 2: la venta pasa dentro de la app FOCO.
   GET  /wp-json/foco/v28/entradas → entradas a la venta (productos con «Entrada FOCO», publicados y sin fecha pasada).
   POST /wp-json/foco/v28/comprar  → crea el pedido sin carrito ni cuenta. Gratis: emite las entradas al momento.
        De pago: devuelve el enlace de pago de WooCommerce, que se abre sin pedir la cuenta de Media Show.
   ===================================================================== */
function foco28e_hoy() { return current_time('Y-m-d'); }
function foco28e_euros($v) { $v = (float) $v; return (floor($v) == $v ? number_format($v, 0, ',', '.') : number_format($v, 2, ',', '.')) . ' €'; }
function foco28e_quedan($p) { return $p->managing_stock() ? max(0, (int) $p->get_stock_quantity()) : null; }

// Los eventos de prueba (meta _foco_prueba) solo salen con ?pruebas=1: el público no los ve
function foco28e_publicas($pruebas = false) {
  if (!function_exists('wc_get_products')) return [];
  $out = [];
  foreach (wc_get_products(['status' => 'publish', 'limit' => 60, 'meta_key' => '_foco_entrada', 'meta_value' => 'yes', 'return' => 'objects']) as $p) {
    if (!$pruebas && get_post_meta($p->get_id(), '_foco_prueba', true)) continue;
    $ev = foco28e_evento($p->get_id());
    if ($ev['fecha'] && $ev['fecha'] < foco28e_hoy()) continue;
    $tipos = [];
    $hijos = $p->is_type('variable') ? array_filter(array_map('wc_get_product', $p->get_children())) : [$p];
    foreach ($hijos as $h) {
      if ($h->get_status() !== 'publish' && $h !== $p) continue;
      $q = foco28e_quedan($h);
      $tipos[] = ['id' => $h->get_id(), 'n' => $h === $p ? 'General' : wc_get_formatted_variation($h, true, false, false), 'precio' => (float) $h->get_price(), 'txt' => (float) $h->get_price() > 0 ? foco28e_euros($h->get_price()) : 'Gratis', 'quedan' => $q, 'ok' => $h->is_purchasable() && $h->is_in_stock() && $q !== 0];
    }
    if (!$tipos) continue;
    $min = min(array_column($tipos, 'precio'));
    $img = $p->get_image_id() ? wp_get_attachment_image_url($p->get_image_id(), 'medium_large') : '';
    $out[] = $ev + ['d' => wp_strip_all_tags($p->get_short_description()), 'img' => $img ?: '', 'desde' => $min, 'desde_txt' => $min > 0 ? foco28e_euros($min) : 'Gratis', 'tipos' => $tipos,
      'agotado' => !array_filter(array_column($tipos, 'ok'))];
  }
  usort($out, function ($a, $b) { return strcmp(($a['fecha'] ?: '9999') . $a['hora'], ($b['fecha'] ?: '9999') . $b['hora']); });
  return $out;
}

add_action('rest_api_init', function () {
  register_rest_route('foco/v28', '/entradas', ['methods' => 'GET', 'permission_callback' => '__return_true', 'callback' => function (WP_REST_Request $req) {
    $r = rest_ensure_response(foco28e_publicas($req->get_param('pruebas') === '1')); $r->header('Cache-Control', 'no-store'); return $r;
  }]);
  register_rest_route('foco/v28', '/comprar', ['methods' => 'POST', 'permission_callback' => '__return_true', 'callback' => 'foco28e_comprar']);
});

function foco28e_comprar(WP_REST_Request $req) {
  $err = function ($m, $s = 400) { return new WP_Error('foco28e', $m, ['status' => $s]); };
  if (!function_exists('wc_create_order')) return $err('La venta de entradas no está disponible ahora mismo.', 503);
  if ((string) $req->get_param('web') !== '') return $err('No se ha podido completar la compra.'); // campo trampa para bots
  $lk = 'foco28e_c_' . md5(foco28e_ip()); $n = (int) get_transient($lk);
  if ($n >= 8) return $err('Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.', 429);
  set_transient($lk, $n + 1, 15 * MINUTE_IN_SECONDS);

  $pid = absint($req->get_param('p')); $tid = absint($req->get_param('tipo')) ?: $pid; $qty = absint($req->get_param('n'));
  $nombre = trim(sanitize_text_field((string) $req->get_param('nombre'))); $email = strtolower(sanitize_email((string) $req->get_param('email')));
  if (!$pid || !foco28e_es_entrada($pid) || get_post_status($pid) !== 'publish') return $err('Esta entrada ya no está a la venta.', 404);
  if ($qty < 1 || $qty > 10) return $err('Elige entre 1 y 10 entradas.');
  if (mb_strlen($nombre) < 2) return $err('Escribe tu nombre, para que salga en la entrada.');
  if (!is_email($email)) return $err('Revisa el correo: te enviamos ahí las entradas.');
  if (!$req->get_param('acepto')) return $err('Acepta la información sobre privacidad para comprar.');
  $ev = foco28e_evento($pid);
  if ($ev['fecha'] && $ev['fecha'] < foco28e_hoy()) return $err('Este evento ya ha pasado.', 410);
  $prod = wc_get_product($tid);
  if (!$prod || ($tid !== $pid && (int) $prod->get_parent_id() !== $pid)) return $err('Elige un tipo de entrada.');
  if (!$prod->is_purchasable() || !$prod->is_in_stock()) return $err('Este tipo de entrada está agotado.', 409);
  $q = foco28e_quedan($prod);
  if ($q !== null && $q < $qty) return $err(sprintf('Solo quedan %d entradas de este tipo.', $q), 409);
  if ((float) $prod->get_price() <= 0 && foco28e_gratis_de($email, $pid) >= FOCO28E_GRATIS_MAX) return $err(sprintf('Con este correo ya has pedido entradas gratis para este evento %d veces, que es el máximo. Si necesitas más, escríbenos por WhatsApp al 615 78 20 87.', FOCO28E_GRATIS_MAX), 409);

  $partes = preg_split('/\s+/', $nombre, 2);
  $order = wc_create_order(['created_via' => 'foco']);
  if (is_wp_error($order)) return $err('No se ha podido crear el pedido. Prueba de nuevo.', 500);
  $order->add_product($prod, $qty);
  $order->set_billing_first_name($partes[0]); $order->set_billing_last_name($partes[1] ?? '');
  $order->set_billing_email($email); $order->set_billing_country('ES');
  $order->update_meta_data('_foco_compra', '1');
  $order->calculate_totals();
  $order->save();

  if ((float) $order->get_total() <= 0) {
    $order->payment_complete(); // pasa a Procesando/Completado: emite las entradas, baja el stock y envía el email
    $es = array_map(function ($e) use ($ev) { return ['code' => $e['code'], 'url' => foco28e_url($e['code']), 'tipo' => $e['tipo'], 't' => $ev['t'], 'fecha' => $ev['fecha'], 'hora' => $ev['hora'], 'lugar' => $ev['lugar']]; }, foco28e_de_pedido($order->get_id()));
    return rest_ensure_response(['ok' => true, 'pedido' => $order->get_id(), 'entradas' => $es]);
  }
  $order->update_status('pending', 'Compra desde la app FOCO, pendiente de pago.');
  return rest_ensure_response(['ok' => true, 'pedido' => $order->get_id(), 'pago' => $order->get_checkout_payment_url()]);
}

/* Las páginas de pago y de «pedido recibido» de una compra FOCO no piden la cuenta de Media Show (ver msb_tienda_publica en mediashow-bcn). */
add_filter('msb_tienda_publica', function ($abierta) {
  if ($abierta || !function_exists('is_checkout_pay_page')) return $abierta;
  global $wp;
  $oid = is_checkout_pay_page() ? absint($wp->query_vars['order-pay'] ?? 0) : (is_order_received_page() ? absint($wp->query_vars['order-received'] ?? 0) : 0);
  if (!$oid) return $abierta;
  $o = wc_get_order($oid);
  $key = isset($_GET['key']) ? wc_clean(wp_unslash($_GET['key'])) : ''; // phpcs:ignore WordPress.Security.NonceVerification
  return $o && $o->get_meta('_foco_compra') === '1' && $key && hash_equals($o->get_order_key(), $key);
});

/* IP del comprador. Solo se mira X-Forwarded-For si REMOTE_ADDR es una IP interna (un proxy del propio alojamiento); si no, se podría falsear. */
function foco28e_ip() {
  $ip = isset($_SERVER['REMOTE_ADDR']) ? trim(sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR']))) : '';
  if ($ip && !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
    $xff = array_map('trim', explode(',', sanitize_text_field(wp_unslash($_SERVER['HTTP_X_FORWARDED_FOR']))));
    $ult = end($xff);
    if (filter_var($ult, FILTER_VALIDATE_IP)) return $ult;
  }
  return $ip;
}

/* Pedidos gratis de la app con este correo para este evento que siguen en pie. */
const FOCO28E_GRATIS_MAX = 3;
function foco28e_gratis_de($email, $pid) {
  $n = 0;
  foreach ((array) wc_get_orders(['billing_email' => $email, 'status' => ['processing', 'completed', 'on-hold'], 'limit' => 50]) as $o) {
    if ($o->get_meta('_foco_compra') !== '1' || (float) $o->get_total() > 0) continue;
    foreach ($o->get_items() as $it) {
      if (is_a($it, 'WC_Order_Item_Product') && (int) $it->get_product_id() === (int) $pid) { $n++; break; }
    }
  }
  return $n;
}
