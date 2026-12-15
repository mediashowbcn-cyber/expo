<?php
/**
 * Cabecera, pie y barra móvil compartidos por todas las páginas de la web.
 * En las páginas del tema (tienda, servicios, legales) sustituyen a la cabecera y al pie de Kadence.
 */

defined( 'ABSPATH' ) || exit;

function msb_presupuesto_url( $pack = '' ) {
	$pages = (array) get_option( 'msb_pages', array() );
	$url   = ! empty( $pages['presupuesto'] ) ? get_permalink( $pages['presupuesto'] ) : home_url( '/presupuesto/' );
	return $pack ? add_query_arg( 'pack', rawurlencode( $pack ), $url ) : $url;
}

/** URL de una página publicada por su ruta, o '' si no existe. */
function msb_url_slug( $slug ) {
	$p = get_page_by_path( $slug );
	return $p && 'publish' === $p->post_status ? get_permalink( $p ) : '';
}

/** Menú principal: etiqueta => URL, o etiqueta => lista de [etiqueta, URL] para los desplegables. */
function msb_menu() {
	$base = home_url( '/' );
	$sub  = function ( $rows ) {
		$out = array();
		foreach ( $rows as $r ) {
			$u = msb_url_slug( $r[1] );
			if ( $u ) {
				$out[] = array( $r[0], $u );
			}
		}
		return $out;
	};
	$servicios = array_merge(
		array( array( 'Todos los servicios', $base . '#servicios' ) ),
		$sub(
			array(
				array( 'Pantallas LED', 'alquiler-pantalla-led-barcelona' ),
				array( 'Sonido e iluminación', 'alquiler-sonido-iluminacion-barcelona' ),
				array( 'DJ para eventos', 'dj-para-eventos-barcelona' ),
				array( 'Tótems LED', 'alquiler-totem-led-barcelona' ),
				array( 'Streaming', 'streaming-eventos-barcelona' ),
			)
		)
	);
	$eventos   = $sub(
		array(
			array( 'Eventos de empresa', 'produccion-tecnica-eventos-corporativos-barcelona' ),
			array( 'Bodas', 'sonido-iluminacion-bodas-barcelona' ),
			array( 'Fiestas privadas', 'sonido-fiestas-privadas-barcelona' ),
		)
	);
	$nosotros  = array_filter(
		array(
			array( 'Quiénes somos', msb_pagina_url( 'quienes' ) ),
			array( 'Cómo trabajamos', msb_pagina_url( 'como' ) ),
			array( 'Galería', msb_url_slug( 'galeria' ) ),
			array( 'Revista FOCO', msb_url_slug( 'revista' ) ),
		),
		function ( $r ) {
			return '' !== $r[1];
		}
	);
	$menu = array(
		'Servicios' => $servicios,
		'Eventos'   => $eventos,
		'Packs'     => $base . '#packs',
	);
	if ( function_exists( 'wc_get_page_permalink' ) ) {
		$menu['Tienda'] = wc_get_page_permalink( 'shop' );
	}
	$menu['Nosotros'] = array_values( $nosotros );
	$menu['Contacto'] = msb_pagina_url( 'contacto' );
	return array_filter( $menu );
}

/** $home: true en la portada (los anclas se mueven por la página sin recargar). */
function msb_p_header( $home ) {
	$base = home_url( '/' );
	$logo = MSB_URL . 'assets/logo.png';
	$a    = function ( $label, $url, $cls = '' ) use ( $home, $base ) {
		$c = $cls ? ' class="' . esc_attr( $cls ) . '"' : '';
		if ( $home && 0 === strpos( $url, $base . '#' ) ) {
			$id = substr( $url, strlen( $base ) + 1 );
			return '<a' . $c . ' href="#' . esc_attr( $id ) . '" onclick="return goHome(\'' . esc_js( $id ) . '\')">' . esc_html( $label ) . '</a>';
		}
		return '<a' . $c . ' href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
	};
	$n = 0;
	?>
	<header class="site p-nav msb-chrome">
		<div class="p-wrap p-nav-in">
			<?php if ( $home ) : ?>
				<button type="button" class="p-logo" onclick="goHome()" aria-label="Media Show BCN, inicio"><img src="<?php echo esc_url( $logo ); ?>" alt="Media Show Barcelona" width="64" height="46" /></button>
			<?php else : ?>
				<a class="p-logo" href="<?php echo esc_url( $base ); ?>" aria-label="Media Show BCN, inicio"><img src="<?php echo esc_url( $logo ); ?>" alt="Media Show Barcelona" width="64" height="46" /></a>
			<?php endif; ?>
			<nav class="p-links" id="p-menu" aria-label="Navegación principal">
				<?php if ( $home ) : ?>
					<button type="button" class="active" id="nav-home" onclick="goHome()">Inicio</button>
				<?php else : ?>
					<a href="<?php echo esc_url( $base ); ?>">Inicio</a>
				<?php endif; ?>
				<?php
				foreach ( msb_menu() as $label => $item ) {
					if ( is_array( $item ) ) {
						++$n;
						echo '<div class="p-dd"><button type="button" class="p-dd-btn" aria-expanded="false" aria-controls="p-dd-' . (int) $n . '">' . esc_html( $label ) . '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button><div class="p-dd-menu" id="p-dd-' . (int) $n . '">';
						foreach ( $item as $sub ) {
							echo $a( $sub[0], $sub[1] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
						}
						echo '</div></div>';
					} else {
						echo $a( $label, $item ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
					}
				}
				?>
				<span class="p-menu-ctas">
					<?php if ( $home ) : ?>
						<button type="button" class="p-pill p-ghost" onclick="abrirCuenta()">Entrar / Registrarse</button>
					<?php else : ?>
						<a class="p-pill p-ghost" href="<?php echo esc_url( $base . '#cuenta' ); ?>">Entrar / Registrarse</a>
					<?php endif; ?>
					<a class="p-pill" href="<?php echo esc_url( msb_presupuesto_url() ); ?>">Pedir presupuesto</a>
				</span>
			</nav>
			<div class="p-nav-ctas">
				<?php if ( $home ) : ?>
					<button type="button" class="p-pill p-ghost p-sm" id="header-cuenta" onclick="abrirCuenta()">Entrar</button>
				<?php else : ?>
					<a class="p-pill p-ghost p-sm" id="header-cuenta" href="<?php echo esc_url( $base . '#cuenta' ); ?>">Entrar</a>
				<?php endif; ?>
				<a class="p-pill p-sm p-nav-presu" href="<?php echo esc_url( msb_presupuesto_url() ); ?>">Pedir presupuesto</a>
				<button type="button" class="p-burger" aria-expanded="false" aria-controls="p-menu" aria-label="Abrir el menú"><span></span><span></span><span></span></button>
			</div>
		</div>
	</header>
	<script>
	(function () {
		function closeDd(except) { document.querySelectorAll('header.p-nav .p-dd.open').forEach(function (d) { if (d !== except) { d.classList.remove('open'); d.querySelector('.p-dd-btn').setAttribute('aria-expanded', 'false'); } }); }
		function closeMenu(h) { h.classList.remove('p-open'); var bb = h.querySelector('.p-burger'); if (bb) { bb.setAttribute('aria-expanded', 'false'); bb.setAttribute('aria-label', 'Abrir el menú'); } }
		document.addEventListener('click', function (e) {
			var h = document.querySelector('header.p-nav'); if (!h) return;
			var b = e.target.closest('.p-burger');
			if (b) { var o = h.classList.toggle('p-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.setAttribute('aria-label', o ? 'Cerrar el menú' : 'Abrir el menú'); return; }
			var dd = e.target.closest('.p-dd-btn');
			if (dd) { var d = dd.parentNode, op = d.classList.toggle('open'); dd.setAttribute('aria-expanded', op ? 'true' : 'false'); closeDd(d); return; }
			if (e.target.closest('.p-links a, .p-links button') || !e.target.closest('header.p-nav')) { closeMenu(h); closeDd(null); }
		});
		document.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape') return;
			var d = document.querySelector('header.p-nav .p-dd.open');
			if (d) { closeDd(null); d.querySelector('.p-dd-btn').focus(); return; }
			var h = document.querySelector('header.p-nav.p-open'); if (h) { closeMenu(h); h.querySelector('.p-burger').focus(); }
		});
	})();
	</script>
	<?php
}

function msb_p_footer() {
	$links = msb_legal_links();
	$menu  = msb_menu();
	$col   = function ( $title, $rows ) {
		if ( ! $rows ) {
			return;
		}
		echo '<div><h2>' . esc_html( $title ) . '</h2><ul>';
		foreach ( $rows as $r ) {
			echo '<li><a href="' . esc_url( $r[1] ) . '"' . ( ! empty( $r[2] ) ? ' target="_blank" rel="noopener"' : '' ) . '>' . esc_html( $r[0] ) . '</a></li>';
		}
		echo '</ul></div>';
	};
	$empresa = array_merge(
		isset( $menu['Nosotros'] ) ? $menu['Nosotros'] : array(),
		array_filter(
			array(
				isset( $menu['Tienda'] ) ? array( 'Tienda', $menu['Tienda'] ) : null,
				array( 'Pedir presupuesto', msb_presupuesto_url() ),
				isset( $menu['Contacto'] ) ? array( 'Contacto', $menu['Contacto'] ) : null,
			)
		)
	);
	?>
	<footer class="site p-foot msb-chrome">
		<div class="p-wrap">
			<div class="p-foot-grid">
				<div class="p-foot-brand">
					<img src="<?php echo esc_url( MSB_URL . 'assets/logo.png' ); ?>" alt="Media Show Barcelona" width="83" height="60" loading="lazy" />
					<p>Sonido, iluminación, pantallas LED y DJ para eventos en Barcelona y su área metropolitana.</p>
				</div>
				<?php
				$col( 'Servicios', array_slice( isset( $menu['Servicios'] ) ? $menu['Servicios'] : array(), 1 ) );
				$col( 'Eventos', isset( $menu['Eventos'] ) ? $menu['Eventos'] : array() );
				$col( 'Media Show', $empresa );
				$col(
					'Contacto',
					array(
						array( 'WhatsApp ' . msb_opt( 'whatsapp_label' ), 'https://wa.me/' . msb_opt( 'whatsapp' ), true ),
						array( 'Teléfono ' . msb_opt( 'phone_label' ), 'tel:' . msb_opt( 'phone' ) ),
						array( msb_opt( 'email' ), 'mailto:' . msb_opt( 'email' ) ),
						array( 'Instagram @' . msb_opt( 'instagram' ), 'https://www.instagram.com/' . msb_opt( 'instagram' ) . '/', true ),
					)
				);
				?>
			</div>
			<div class="p-foot-bottom">
				<span>© <?php echo esc_html( wp_date( 'Y' ) ); ?> Media Show BCN. Todos los derechos reservados.</span>
				<nav class="foot-legal" aria-label="Información legal">
					<a href="<?php echo esc_url( $links['aviso'] ); ?>">Aviso legal</a>
					<a href="<?php echo esc_url( $links['privacidad'] ); ?>">Política de privacidad</a>
					<a href="<?php echo esc_url( $links['condiciones'] ); ?>">Condiciones de reserva</a>
				</nav>
			</div>
		</div>
	</footer>
	<div class="mobile-bar msb-chrome">
		<a class="btn btn-pri" href="<?php echo esc_url( msb_presupuesto_url() ); ?>">Presupuesto</a>
		<a class="btn" href="<?php echo esc_url( 'https://wa.me/' . msb_opt( 'whatsapp' ) ); ?>" target="_blank" rel="noopener">WhatsApp</a>
		<a class="btn mb-call" href="<?php echo esc_url( 'tel:' . msb_opt( 'phone' ) ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" fill="currentColor"/></svg> Llamar</a>
	</div>
	<?php
}

/* Páginas del tema (tienda, servicios, legales): nuestra cabecera y nuestro pie en lugar de los de Kadence. */
function msb_chrome_activo() {
	return msb_opt( 'brand_style' ) && ! msb_rendering() && ! msb_landing() && ! is_admin();
}

add_action(
	'wp_body_open',
	function () {
		if ( msb_chrome_activo() ) {
			msb_p_header( false );
		}
	},
	5
);

add_action(
	'wp_footer',
	function () {
		if ( msb_chrome_activo() ) {
			msb_p_footer();
		}
	},
	5
);
