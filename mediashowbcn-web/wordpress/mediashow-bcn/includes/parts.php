<?php
/**
 * Cabecera, pie y barra móvil compartidos por la portada y la página de presupuesto.
 */

defined( 'ABSPATH' ) || exit;

function msb_presupuesto_url( $pack = '' ) {
	$pages = (array) get_option( 'msb_pages', array() );
	$url   = ! empty( $pages['presupuesto'] ) ? get_permalink( $pages['presupuesto'] ) : home_url( '/presupuesto/' );
	return $pack ? add_query_arg( 'pack', rawurlencode( $pack ), $url ) : $url;
}

/** $home: true en la portada (los enlaces se mueven por la página); false en el resto. */
function msb_p_header( $home ) {
	$shop  = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : '';
	$base  = home_url( '/' );
	$cat   = msb_catalog();
	$items = array(
		'servicios' => 'Servicios',
		'packs'     => 'Packs',
		'render-3d' => 'Render 3D',
	);
	$link  = function ( $id, $label ) use ( $home, $base ) {
		if ( $home ) {
			return '<a href="#' . esc_attr( $id ) . '" onclick="return goHome(\'' . esc_js( $id ) . '\')">' . esc_html( $label ) . '</a>';
		}
		return '<a href="' . esc_url( $base . '#' . $id ) . '">' . esc_html( $label ) . '</a>';
	};
	?>
	<header class="site p-nav">
		<div class="p-wrap p-nav-in">
			<?php if ( $home ) : ?>
				<button type="button" class="p-logo" onclick="goHome()" aria-label="Media Show BCN, inicio"><img src="<?php echo esc_url( MSB_URL . 'assets/logo.png' ); ?>" alt="Media Show Barcelona" width="64" height="46" /></button>
			<?php else : ?>
				<a class="p-logo" href="<?php echo esc_url( $base ); ?>" aria-label="Media Show BCN, inicio"><img src="<?php echo esc_url( MSB_URL . 'assets/logo.png' ); ?>" alt="Media Show Barcelona" width="64" height="46" /></a>
			<?php endif; ?>
			<nav class="p-links" id="p-menu" aria-label="Navegación principal">
				<?php if ( $home ) : ?>
					<button type="button" class="active" id="nav-home" onclick="goHome()">Inicio</button>
				<?php else : ?>
					<a href="<?php echo esc_url( $base ); ?>">Inicio</a>
				<?php endif; ?>
				<?php
				foreach ( $items as $id => $label ) {
					echo $link( $id, $label ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				}
				?>
				<?php if ( $shop ) : ?><a href="<?php echo esc_url( $shop ); ?>">Tienda</a><?php endif; ?>
				<?php
				if ( $cat['equipos'] ) {
					echo $link( 'equipo', 'Equipo' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				}
				echo $link( 'contacto', 'Contacto' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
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
					<button type="button" class="p-pill p-ghost p-sm" id="header-cuenta" onclick="abrirCuenta()">Entrar / Registrarse</button>
				<?php else : ?>
					<a class="p-pill p-ghost p-sm" id="header-cuenta" href="<?php echo esc_url( $base . '#cuenta' ); ?>">Entrar / Registrarse</a>
				<?php endif; ?>
				<a class="p-pill p-sm p-nav-presu" href="<?php echo esc_url( msb_presupuesto_url() ); ?>">Pedir presupuesto</a>
				<button type="button" class="p-burger" aria-expanded="false" aria-controls="p-menu" aria-label="Abrir el menú"><span></span><span></span><span></span></button>
			</div>
		</div>
	</header>
	<script>
	document.addEventListener('click', function (e) {
		var h = document.querySelector('header.p-nav'); if (!h) return;
		var b = e.target.closest('.p-burger');
		if (b) { var o = h.classList.toggle('p-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.setAttribute('aria-label', o ? 'Cerrar el menú' : 'Abrir el menú'); return; }
		if (e.target.closest('.p-links a, .p-links button') || !e.target.closest('header.p-nav')) {
			h.classList.remove('p-open');
			var bb = h.querySelector('.p-burger'); if (bb) { bb.setAttribute('aria-expanded', 'false'); bb.setAttribute('aria-label', 'Abrir el menú'); }
		}
	});
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var h = document.querySelector('header.p-nav.p-open'); if (h) { h.classList.remove('p-open'); h.querySelector('.p-burger').focus(); } } });
	</script>
	<?php
}

function msb_p_footer() {
	$links = msb_legal_links();
	?>
	<footer class="site p-foot">
		<div class="p-wrap p-foot-in">
			<img src="<?php echo esc_url( MSB_URL . 'assets/logo.png' ); ?>" alt="Media Show Barcelona" width="83" height="60" loading="lazy" />
			<nav class="foot-legal" aria-label="Información legal">
				<a href="<?php echo esc_url( $links['aviso'] ); ?>">Aviso legal</a>
				<a href="<?php echo esc_url( $links['privacidad'] ); ?>">Política de privacidad</a>
				<a href="<?php echo esc_url( $links['condiciones'] ); ?>">Condiciones de reserva</a>
			</nav>
			<span>© <?php echo esc_html( gmdate( 'Y' ) ); ?> Media Show BCN · <?php echo esc_html( msb_opt( 'email' ) ); ?></span>
		</div>
	</footer>
	<div class="mobile-bar">
		<a class="btn btn-pri" href="<?php echo esc_url( msb_presupuesto_url() ); ?>">Presupuesto</a>
		<a class="btn" href="<?php echo esc_url( 'https://wa.me/' . msb_opt( 'whatsapp' ) ); ?>" target="_blank" rel="noopener">WhatsApp</a>
		<a class="btn mb-call" href="<?php echo esc_url( 'tel:' . msb_opt( 'phone' ) ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" fill="currentColor"/></svg> Llamar</a>
	</div>
	<?php
}
