<?php
/**
 * Entradas FOCO · eventos de prueba (28.2.0).
 * Crea una sola vez 5 productos de entrada marcados como PRUEBA y ocultos en la tienda, para ver la sección Entradas de la app con contenido.
 * No son eventos reales. Se borran con el botón «Borrar eventos de prueba» del aviso del escritorio (o a mano en Productos).
 */
defined('ABSPATH') || exit;

const FOCO28P_OPT = 'foco28p_creados';

add_action('init', function () {
  if (get_option(FOCO28P_OPT) || !class_exists('WC_Product_Simple') || !function_exists('foco28e_es_entrada')) return;
  if (!add_option(FOCO28P_OPT, 'creando', '', 'no')) return; // otra petición ya los está creando
  $lugar = 'Lugar de prueba (no es un evento real)';
  $ev = [
    ['PRUEBA · Noche de prueba 1', '2027-01-15', '22:00', 0, null],
    ['PRUEBA · Noche de prueba 2', '2027-01-22', '23:00', 0, null],
    ['PRUEBA · Concierto de prueba 3', '2027-01-30', '20:30', 12, null],
    ['PRUEBA · Sesión de prueba 4', '2027-02-12', '23:30', 0, null],
    ['PRUEBA · Festival de prueba 5', '2027-02-26', '19:00', 0, ['General' => 15, 'Anticipada' => 10]],
  ];
  $ids = [];
  try {
  foreach ($ev as [$t, $f, $h, $precio, $tipos]) {
    $p = $tipos ? new WC_Product_Variable() : new WC_Product_Simple();
    $p->set_name($t);
    $p->set_status('publish');
    $p->set_catalog_visibility('hidden');
    $p->set_short_description('Evento de prueba para revisar la sección Entradas de la app FOCO. No es real.');
    if ($tipos) {
      $a = new WC_Product_Attribute();
      $a->set_name('Tipo'); $a->set_options(array_keys($tipos)); $a->set_visible(true); $a->set_variation(true);
      $p->set_attributes([$a]);
    } else {
      $p->set_regular_price((string) $precio); $p->set_virtual(true); $p->set_manage_stock(true); $p->set_stock_quantity(50);
    }
    $id = $p->save();
    if (!$id) continue;
    foreach (['_foco_entrada' => 'yes', '_foco_fecha' => $f, '_foco_hora' => $h, '_foco_lugar' => $lugar, '_foco_direccion' => '', '_foco_prueba' => '1'] as $k => $v) update_post_meta($id, $k, $v);
    if ($tipos) {
      foreach ($tipos as $nom => $pr) {
        $v = new WC_Product_Variation();
        $v->set_parent_id($id); $v->set_attributes(['tipo' => $nom]); $v->set_regular_price((string) $pr);
        $v->set_virtual(true); $v->set_manage_stock(true); $v->set_stock_quantity(50); $v->set_status('publish');
        $v->save();
      }
      WC_Product_Variable::sync($id);
    }
    $ids[] = $id;
  }
  } catch (Throwable $e) {
    update_option(FOCO28P_OPT, 'error: ' . mb_substr($e->getMessage(), 0, 200), false);
    return;
  }
  update_option(FOCO28P_OPT, $ids ?: 'vacio', false);
}, 30);

function foco28p_ids() {
  $q = new WP_Query(['post_type' => 'product', 'post_status' => 'any', 'posts_per_page' => 20, 'fields' => 'ids', 'meta_key' => '_foco_prueba', 'meta_value' => '1', 'no_found_rows' => true]);
  return array_map('intval', $q->posts);
}

add_action('admin_notices', function () {
  if (!current_user_can('manage_woocommerce') || !foco28p_ids()) return;
  $url = wp_nonce_url(admin_url('admin-post.php?action=foco28p_borrar'), 'foco28p_borrar');
  echo '<div class="notice notice-info"><p><strong>FOCO · Entradas:</strong> hay ' . count(foco28p_ids()) . ' eventos de prueba visibles en la app (/revista/app/#entradas). Bórralos cuando termines de revisarla. '
    . '<a class="button" href="' . esc_url($url) . '">Borrar eventos de prueba</a></p></div>';
});

add_action('admin_post_foco28p_borrar', function () {
  if (!current_user_can('manage_woocommerce')) wp_die('No tienes permiso para borrar estos productos.', 403);
  check_admin_referer('foco28p_borrar');
  foreach (foco28p_ids() as $id) { $p = wc_get_product($id); if ($p) $p->delete(true); }
  update_option(FOCO28P_OPT, 'borrados', false);
  wp_safe_redirect(admin_url('edit.php?post_type=product')); exit;
});
