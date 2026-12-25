<?php
/**
 * Tienda: escaparate de packs con «para quién», qué incluye y aforo, filtros por invitados y tipo de evento,
 * y accesos por categoría con su número de productos.
 * Los datos salen del producto: los campos de aforo y «Qué incluye» si están rellenos y, si no, la descripción corta
 * («Para bodas y fiestas grandes: altavoces, 2 subgraves, … Hasta 200 personas.»).
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'woocommerce_product_options_general_product_data',
	function () {
		echo '<div class="options_group"><p style="padding:0 12px;margin-bottom:0;"><strong>Escaparate de la tienda</strong></p>';
		woocommerce_wp_text_input(
			array(
				'id'          => '_msb_para',
				'label'       => 'Para quién (packs)',
				'placeholder' => 'Bodas y fiestas grandes',
				'desc_tip'    => true,
				'description' => 'Vacío: se toma de la descripción corta, lo que va antes de los dos puntos.',
			)
		);
		woocommerce_wp_text_input(
			array(
				'id'          => '_msb_incluye',
				'label'       => 'Qué incluye (etiquetas, separadas por comas)',
				'placeholder' => 'Sonido, Luces, DJ, Técnico',
				'desc_tip'    => true,
				'description' => 'Vacío: se toma de la descripción corta, la lista que va después de los dos puntos.',
			)
		);
		echo '</div>';
	}
);

add_action(
	'woocommerce_admin_process_product_object',
	function ( $product ) {
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- WooCommerce verifica el nonce del formulario de producto.
		foreach ( array( '_msb_para', '_msb_incluye' ) as $key ) {
			$product->update_meta_data( $key, isset( $_POST[ $key ] ) ? mb_substr( sanitize_text_field( wp_unslash( $_POST[ $key ] ) ), 0, 240 ) : '' );
		}
		// phpcs:enable
	}
);

/* Para quién, qué incluye y aforo de un producto. */
function msb_ficha( $product ) {
	$sd = trim( wp_strip_all_tags( html_entity_decode( (string) $product->get_short_description(), ENT_QUOTES, 'UTF-8' ) ) );
	$para = '';
	$lista = '';
	if ( preg_match( '/^(.+?):\s*(.+)$/su', $sd, $m ) ) {
		$para  = $m[1];
		$lista = $m[2];
		if ( preg_match( '/\bpara\s+(.+)$/iu', $para, $p ) ) {
			$para = $p[1];
		}
	}
	$min = $product->get_meta( '_msb_aforo_min' );
	$max = $product->get_meta( '_msb_aforo_max' );
	if ( '' === (string) $max && preg_match( '/hasta\s+(\d+)\s+personas/iu', $sd, $a ) ) {
		$max = (int) $a[1];
	}
	$mas_de = '';
	if ( '' === (string) $min && preg_match( '/más\s+de\s+(\d+)\s+personas/iu', $sd, $a ) ) {
		$mas_de = (int) $a[1];
		$min    = $mas_de + 1;
	}
	$lista = preg_replace( '/\.?\s*Hasta\s+\d+\s+personas\.?$/iu', '', rtrim( $lista, '. ' ) );
	$own   = trim( (string) $product->get_meta( '_msb_incluye' ) );
	$items = '' !== $own ? explode( ',', $own ) : preg_split( '/,\s*|\s+y\s+/u', (string) $lista );
	$items = array_values( array_filter( array_map( function ( $x ) { return mb_strtoupper( mb_substr( trim( $x ), 0, 1 ) ) . mb_substr( trim( $x ), 1 ); }, (array) $items ) ) );
	$own_para = trim( (string) $product->get_meta( '_msb_para' ) );
	$para     = '' !== $own_para ? $own_para : ( '' !== $para ? mb_strtoupper( mb_substr( $para, 0, 1 ) ) . mb_substr( $para, 1 ) : '' );
	if ( '' !== (string) $max ) {
		$aforo = sprintf( 'Hasta %d personas', (int) $max );
	} elseif ( '' !== (string) $min ) {
		$aforo = '' !== $mas_de ? sprintf( 'Más de %d personas', $mas_de ) : sprintf( 'Desde %d personas', (int) $min );
	} else {
		$aforo = '';
	}
	return array(
		'para'  => $para,
		'items' => $items,
		'min'   => '' === (string) $min ? 0 : (int) $min,
		'max'   => '' === (string) $max ? 0 : (int) $max,
		'aforo' => $aforo,
	);
}

function msb_es_tienda_inicio() {
	return function_exists( 'is_shop' ) && is_shop() && ! is_paged() && ! is_search() && empty( $_GET['orderby'] ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
}

/* Accesos por categoría con su número de productos, en la tienda y en cada categoría. */
add_action(
	'woocommerce_before_shop_loop',
	function () {
		if ( ! ( ( function_exists( 'is_shop' ) && is_shop() ) || is_product_category() ) ) {
			return;
		}
		$cats = get_terms( array( 'taxonomy' => 'product_cat', 'hide_empty' => true, 'exclude' => array( (int) get_option( 'default_product_cat' ) ) ) );
		if ( is_wp_error( $cats ) || ! $cats ) {
			return;
		}
		$orden = array( 'packs' => 0, 'extras-cotizador' => 1, 'equipos' => 2 );
		usort( $cats, function ( $a, $b ) use ( $orden ) { return ( $orden[ $a->slug ] ?? 9 ) <=> ( $orden[ $b->slug ] ?? 9 ); } );
		$actual = is_product_category() ? get_queried_object_id() : 0;
		$nombre = array( 'extras-cotizador' => 'Extras' );
		echo '<nav class="msb-tcats" aria-label="Categorías">';
		printf( '<a href="%s"%s>Todo</a>', esc_url( get_permalink( wc_get_page_id( 'shop' ) ) ), $actual ? '' : ' aria-current="page"' );
		foreach ( $cats as $c ) {
			printf( '<a href="%s"%s>%s <small>%d</small></a>', esc_url( get_term_link( $c ) ), $actual === $c->term_id ? ' aria-current="page"' : '', esc_html( $nombre[ $c->slug ] ?? $c->name ), (int) $c->count );
		}
		echo '</nav>';
	},
	5
);

/* Escaparate de packs, arriba de la tienda. */
add_action(
	'woocommerce_before_shop_loop',
	function () {
		if ( ! msb_es_tienda_inicio() ) {
			return;
		}
		$q = wc_get_products( array( 'status' => 'publish', 'limit' => 12, 'category' => array( 'packs' ), 'orderby' => 'price', 'order' => 'ASC' ) );
		if ( ! $q ) {
			return;
		}
		$packs = array();
		foreach ( $q as $p ) {
			$f = msb_ficha( $p );
			$packs[] = array( $p, $f );
		}
		echo '<section class="msb-packs" aria-labelledby="msb-packs-t"><div class="msb-packs-h"><h2 id="msb-packs-t">Elige tu pack</h2><p>Sonido, luz y técnico para tu evento en Barcelona. Compara qué incluye cada uno y para cuántas personas está pensado.</p></div>';
		echo '<div class="msb-pf" role="group" aria-label="Filtrar packs"><label>Invitados <select id="msb-pf-inv"><option value="0">Cualquier número</option><option value="50">Hasta 50</option><option value="100">Hasta 100</option><option value="150">Hasta 150</option><option value="200">Hasta 200</option><option value="250">Más de 200</option></select></label>';
		echo '<label>Ordenar <select id="msb-pf-ord"><option value="asc">Precio: de menor a mayor</option><option value="desc">Precio: de mayor a menor</option><option value="aforo">Más invitados</option></select></label></div>';
		echo '<p class="msb-pf-msg" id="msb-pf-msg" hidden></p><div class="msb-pg" id="msb-pg">';
		foreach ( $packs as $i => $row ) {
			list( $p, $f ) = $row;
			$img   = $p->get_image_id() ? wp_get_attachment_image( $p->get_image_id(), 'woocommerce_thumbnail', false, array( 'loading' => 'lazy', 'alt' => '' ) ) : '';
			$items = array_slice( $f['items'], 0, 5 );
			$mas   = count( $f['items'] ) - count( $items );
			printf(
				'<article class="msb-pc" data-precio="%s" data-min="%d" data-max="%d" data-i="%d"><a class="msb-pc-img" href="%s" tabindex="-1" aria-hidden="true">%s%s<h3>%s</h3></a><div class="msb-pc-b">%s%s<div class="msb-pc-p"><span class="msb-pc-pr">%s</span><a class="button" href="%s">Ver el pack</a></div></div></article>',
				esc_attr( (string) $p->get_price() ),
				(int) $f['min'],
				(int) $f['max'],
				(int) $i,
				esc_url( $p->get_permalink() ),
				$img, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- HTML de WordPress.
				$f['aforo'] ? '<span class="msb-pc-af">' . esc_html( $f['aforo'] ) . '</span>' : '',
				esc_html( $p->get_name() ),
				$f['para'] ? '<p class="msb-pc-para">' . esc_html( $f['para'] ) . '</p>' : '',
				$items ? '<ul class="msb-pc-i">' . implode( '', array_map( function ( $x ) { return '<li>' . esc_html( $x ) . '</li>'; }, $items ) ) . ( $mas > 0 ? '<li class="mas">+' . (int) $mas . ' más</li>' : '' ) . '</ul>' : '',
				$p->get_price_html(), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- HTML de WooCommerce.
				esc_url( $p->get_permalink() )
			);
		}
		echo '</div><p class="msb-pf-nota">¿No encaja ninguno? <a href="' . esc_url( function_exists( 'msb_presupuesto_url' ) ? msb_presupuesto_url( '' ) : home_url( '/presupuesto/' ) ) . '">Pide un presupuesto a medida</a>.</p></section>';
		echo '<h2 class="msb-todo-t">Todo el catálogo</h2>';
	},
	6
);

/* Etiquetas de «qué incluye» y aforo también en las tarjetas de packs del catálogo. */
add_action(
	'woocommerce_after_shop_loop_item_title',
	function () {
		global $product;
		if ( ! $product || ! has_term( 'packs', 'product_cat', $product->get_id() ) ) {
			return;
		}
		$f = msb_ficha( $product );
		$items = array_slice( $f['items'], 0, 3 );
		if ( $f['aforo'] ) {
			echo '<span class="msb-li-af">' . esc_html( $f['aforo'] ) . '</span>';
		}
		if ( $items ) {
			echo '<ul class="msb-pc-i sm">' . implode( '', array_map( function ( $x ) { return '<li>' . esc_html( $x ) . '</li>'; }, $items ) ) . '</ul>';
		}
	},
	7
);

add_action(
	'wp_enqueue_scripts',
	function () {
		if ( ! function_exists( 'is_woocommerce' ) || ! ( is_shop() || is_product_category() ) ) {
			return;
		}
		wp_register_style( 'msb-tienda', false, array(), MSB_VERSION );
		wp_enqueue_style( 'msb-tienda' );
		wp_add_inline_style(
			'msb-tienda',
			'.msb-tcats{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 0 18px;padding:2px 0}.msb-tcats::-webkit-scrollbar{display:none}'
			. '.msb-tcats a{flex:none;display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 18px;border-radius:999px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;font-weight:600;text-decoration:none}'
			. '.msb-tcats a small{opacity:.6;font-weight:500}.msb-tcats a[aria-current=page]{background:#E65837;border-color:#E65837;color:#fff}'
			. '.msb-packs{margin:0 0 34px}.msb-packs-h h2,.msb-todo-t{font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;font-size:clamp(34px,5vw,48px);line-height:1;margin:0 0 6px;letter-spacing:.01em}.msb-packs-h h2,.msb-todo-t{color:inherit}.msb-packs-h p{margin:0 0 14px;color:inherit;opacity:.8;max-width:60ch}'
			. '.msb-pf{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}.msb-pf label{display:flex;align-items:center;gap:8px;height:44px;padding:0 8px 0 16px;border-radius:999px;border:1px solid rgba(127,127,127,.4);background:transparent;font-size:14px;color:inherit}'
			. '.msb-pf select{border:0!important;background:transparent!important;font:600 15px/1 inherit;color:inherit!important;height:40px;padding:0 4px;box-shadow:none!important;width:auto;min-width:0}.msb-pf select option{color:#0A0A0A;background:#fff}'
			. '.msb-pf-msg{margin:0 0 12px;font-weight:600;color:inherit}'
			. '.msb-pg{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}'
			. '.msb-pc{display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:#fff;border:1px solid rgba(10,10,10,.1);box-shadow:0 10px 30px rgba(10,10,10,.06);transition:transform .2s,box-shadow .2s}'
			. '.msb-pc:hover{transform:translateY(-3px);box-shadow:0 16px 38px rgba(10,10,10,.1)}.msb-pc[hidden]{display:none}'
			. '.msb-pc.rec{outline:2px solid #E65837;outline-offset:-2px}'
			. '.msb-pc-img{position:relative;display:block;aspect-ratio:4/3;overflow:hidden;background:#0A0A0A}.msb-pc-img img{width:100%;height:100%;object-fit:cover;display:block;margin:0}'
			. '.msb-pc-img::after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(180deg,rgba(10,10,10,0),rgba(10,10,10,.85))}'
			. '.msb-pc-img h3{position:absolute;left:16px;right:16px;bottom:12px;z-index:1;margin:0;color:#fff;font:400 34px/1 "Bebas Neue",Impact,sans-serif;letter-spacing:.01em}'
			. '.msb-pc-af,.msb-pc-rec{position:absolute;left:12px;top:12px;z-index:1;background:#fff;color:#0A0A0A;font-size:13px;font-weight:700;padding:5px 10px;border-radius:8px}'
			. '.msb-pc-rec{left:auto;right:12px;background:#E65837;color:#fff}'
			. '.msb-pc-b{display:flex;flex-direction:column;gap:10px;padding:14px 16px 16px;flex:1}.msb-pc-para{margin:0;color:#555;font-size:15px}'
			. '.msb-pc-i{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.msb-pc-i li{margin:0;font-size:13px;padding:4px 10px;border-radius:8px;background:#F4F0E8;color:#0A0A0A}.msb-pc-i li.mas{background:transparent;border:1px dashed rgba(10,10,10,.2)}.msb-pc-i.sm{margin:6px 0}'
			. '.msb-pc-p{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.msb-pc-pr{font:400 32px/1 "Bebas Neue",Impact,sans-serif;color:#E65837}.msb-pc-pr del{font-size:.6em;color:#999}.msb-pc-p .button{border-radius:999px}'
			. '.msb-pf-nota{margin:14px 0 0;color:inherit;opacity:.85}.msb-pf-nota a{color:#E65837;font-weight:600}.msb-todo-t{margin-top:8px}'
			. '.msb-li-af{display:inline-block;font-size:12.5px;font-weight:700;background:#0A0A0A;color:#F4F0E8;padding:3px 9px;border-radius:7px;margin:4px 0}'
		);
		if ( msb_es_tienda_inicio() ) {
			wp_register_script( 'msb-tienda', false, array(), MSB_VERSION, true );
			wp_enqueue_script( 'msb-tienda' );
			wp_add_inline_script(
				'msb-tienda',
				'(function(){var g=document.getElementById("msb-pg");if(!g)return;var inv=document.getElementById("msb-pf-inv"),ord=document.getElementById("msb-pf-ord"),msg=document.getElementById("msb-pf-msg"),cs=[].slice.call(g.children);'
				. 'function cabe(c,n){var mn=+c.dataset.min,mx=+c.dataset.max;return !n||((!mx||mx>=n)&&(!mn||n>=mn||n>200))}'
				. 'function go(){var n=+inv.value,o=ord.value,v=cs.filter(function(c){return cabe(c,n)});cs.forEach(function(c){c.hidden=v.indexOf(c)<0;c.classList.remove("rec");var r=c.querySelector(".msb-pc-rec");if(r)r.remove()});'
				. 'v.sort(function(a,b){return o==="desc"?b.dataset.precio-a.dataset.precio:o==="aforo"?((+b.dataset.max||1e4)-(+a.dataset.max||1e4)):a.dataset.precio-b.dataset.precio});v.forEach(function(c){g.appendChild(c)});'
				. 'if(n&&v.length){var r=v.slice().sort(function(a,b){return a.dataset.precio-b.dataset.precio})[0];r.classList.add("rec");r.querySelector(".msb-pc-img").insertAdjacentHTML("beforeend","<span class=\"msb-pc-rec\">El que te encaja</span>")}'
				. 'msg.hidden=!n;msg.textContent=n?(v.length?v.length+(v.length===1?" pack encaja":" packs encajan")+" con tu número de invitados.":"Ningún pack está pensado para ese número. Pide un presupuesto a medida."):""}'
				. 'inv.addEventListener("change",go);ord.addEventListener("change",go);go()})();'
			);
		}
	}
);
