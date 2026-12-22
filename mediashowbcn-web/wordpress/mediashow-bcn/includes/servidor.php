<?php
/**
 * Ajustes de servidor: compresión de archivos estáticos en .htaccess y https en toda la web.
 */

defined( 'ABSPATH' ) || exit;

/*
 * Bloque propio en .htaccess. Cada directiva va dentro de <IfModule> de su módulo y de mod_filter:
 * si IONOS no tiene uno de ellos, Apache ignora el bloque en lugar de dar un error 500.
 * No incluye text/plain: map/bcn.pmtiles.txt se pide por trozos (Range) y la compresión los rompería.
 */
function msb_servidor_htaccess_lineas() {
	$tipos = 'text/html text/css text/javascript application/javascript application/json application/manifest+json image/svg+xml application/xml text/xml';
	return array(
		'<IfModule mod_filter.c>',
		'<IfModule mod_brotli.c>',
		'AddOutputFilterByType BROTLI_COMPRESS ' . $tipos,
		'</IfModule>',
		'<IfModule mod_deflate.c>',
		'AddOutputFilterByType DEFLATE ' . $tipos,
		'</IfModule>',
		'</IfModule>',
	);
}

add_action(
	'init',
	function () {
		if ( get_option( 'msb_servidor_ht' ) === MSB_VERSION ) {
			return;
		}
		update_option( 'msb_servidor_ht', MSB_VERSION, false );
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/misc.php';
		$f = get_home_path() . '.htaccess';
		if ( file_exists( $f ) && wp_is_writable( $f ) ) {
			insert_with_markers( $f, 'MediaShow Compresion', msb_servidor_htaccess_lineas() );
		}
	},
	100
);

/*
 * https en toda la web: las páginas que pide alguien por http (las que pasan por WordPress) van a https con un 301.
 * Solo en el dominio real, para no afectar a copias locales. /.well-known/ queda libre para renovar el certificado.
 */
function msb_servidor_a_https() {
	if ( is_ssl() || 'cli' === PHP_SAPI || ( defined( 'DOING_CRON' ) && DOING_CRON ) ) {
		return;
	}
	$host = strtolower( isset( $_SERVER['HTTP_HOST'] ) ? (string) $_SERVER['HTTP_HOST'] : '' ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	if ( ! in_array( $host, array( 'mediashowbcn.com', 'www.mediashowbcn.com' ), true ) ) {
		return;
	}
	$uri = isset( $_SERVER['REQUEST_URI'] ) ? (string) $_SERVER['REQUEST_URI'] : '/'; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	if ( 0 === strpos( $uri, '/.well-known/' ) || '/' !== substr( $uri, 0, 1 ) ) {
		return;
	}
	$metodo = isset( $_SERVER['REQUEST_METHOD'] ) ? strtoupper( (string) $_SERVER['REQUEST_METHOD'] ) : 'GET'; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	header( 'Location: https://mediashowbcn.com' . $uri, true, in_array( $metodo, array( 'GET', 'HEAD' ), true ) ? 301 : 308 );
	exit;
}
msb_servidor_a_https();

/*
 * «Dirección de WordPress (URL)» en https, igual que la de la web.
 * En IONOS la fija wp-config.php (WP_SITEURL) con http; este filtro va después del de WordPress y solo cambia el esquema.
 */
add_filter(
	'option_siteurl',
	function ( $url ) {
		return 0 === strpos( (string) $url, 'http://mediashowbcn.com' ) ? 'https://' . substr( $url, 7 ) : $url;
	},
	99
);

/* Una vez por versión: vacía la caché de sitemaps de Yoast para que se regeneren con https. */
add_action(
	'init',
	function () {
		if ( get_option( 'msb_servidor_yoast' ) === MSB_VERSION ) {
			return;
		}
		update_option( 'msb_servidor_yoast', MSB_VERSION, false );
		if ( class_exists( 'WPSEO_Sitemaps_Cache' ) && method_exists( 'WPSEO_Sitemaps_Cache', 'clear' ) ) {
			WPSEO_Sitemaps_Cache::clear();
		}
	},
	100
);

/* El índice de sitemaps de Yoast sale con http aunque cada sitemap ya va en https: se corrige el enlace. */
add_filter(
	'wpseo_sitemap_index_links',
	function ( $links ) {
		foreach ( (array) $links as $i => $l ) {
			if ( isset( $l['loc'] ) && 0 === strpos( (string) $l['loc'], 'http://mediashowbcn.com' ) ) {
				$links[ $i ]['loc'] = 'https://' . substr( $l['loc'], 7 );
			}
		}
		return $links;
	}
);

/* Descripción para buscadores en las páginas que no la tienen en Yoast. */
function msb_desc_por_defecto() {
	if ( function_exists( 'is_shop' ) && is_shop() ) {
		return 'Packs y equipos de sonido, iluminación, pantallas LED y DJ para eventos en Barcelona. Elige tu pack, añade extras y resérvalo en línea.';
	}
	if ( is_page( 'presupuesto' ) ) {
		return 'Pide presupuesto para tu evento en Barcelona. Cuéntanos la fecha, el lugar y lo que necesitas en sonido, luz, pantallas LED o streaming, y te enviamos una propuesta.';
	}
	return '';
}
foreach ( array( 'wpseo_metadesc', 'wpseo_opengraph_desc', 'wpseo_twitter_description' ) as $msb_f ) {
	add_filter(
		$msb_f,
		function ( $desc ) {
			return '' === trim( (string) $desc ) ? msb_desc_por_defecto() : $desc;
		}
	);
}
