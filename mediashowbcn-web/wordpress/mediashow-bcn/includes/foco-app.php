<?php
/**
 * App FOCO Barcelona en /revista/app/, servida desde assets/foco-app/ con sus rutas relativas intactas.
 * Apache la sirve directamente gracias a las reglas añadidas al bloque de WordPress en .htaccess;
 * si esas reglas no están, PHP entrega los mismos archivos.
 */

defined( 'ABSPATH' ) || exit;

function msb_foco_app_dir() {
	return MSB_DIR . 'assets/foco-app/';
}

/* Ruta del archivo de la app pedida, relativa a assets/foco-app/; null si la URL no es de la app. */
function msb_foco_app_ruta() {
	$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	$home = trailingslashit( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ) );
	if ( 0 !== strpos( $path, $home ) ) {
		return null;
	}
	$rel = rawurldecode( substr( $path, strlen( $home ) ) );
	if ( 'revista/app' === $rel ) {
		return '';
	}
	if ( 0 !== strpos( $rel, 'revista/app/' ) ) {
		return null;
	}
	$rel = substr( $rel, strlen( 'revista/app/' ) );
	return '' === $rel ? 'index.html' : $rel;
}

add_action(
	'init',
	function () {
		$rel = msb_foco_app_ruta();
		if ( null === $rel ) {
			return;
		}
		if ( '' === $rel ) {
			wp_safe_redirect( home_url( '/revista/app/' ), 301 );
			exit;
		}
		$file = msb_foco_app_dir() . $rel;
		if ( false !== strpos( $rel, '..' ) || ! preg_match( '#^[A-Za-z0-9@._/-]+$#', $rel ) || ! is_file( $file ) ) {
			status_header( 404 );
			header( 'Content-Type: text/plain; charset=utf-8' );
			echo 'No encontrado';
			exit;
		}
		$tipos = array(
			'html'        => 'text/html; charset=utf-8',
			'css'         => 'text/css; charset=utf-8',
			'js'          => 'text/javascript; charset=utf-8',
			'json'        => 'application/json; charset=utf-8',
			'webmanifest' => 'application/manifest+json',
			'txt'         => 'text/plain; charset=utf-8',
			'png'         => 'image/png',
			'webp'        => 'image/webp',
			'woff2'       => 'font/woff2',
		);
		$ext = strtolower( pathinfo( $file, PATHINFO_EXTENSION ) );
		status_header( 200 );
		header( 'Content-Type: ' . ( $tipos[ $ext ] ?? 'application/octet-stream' ) );
		header( 'Content-Length: ' . filesize( $file ) );
		header( 'X-Content-Type-Options: nosniff' );
		header( in_array( $ext, array( 'html', 'js', 'json', 'webmanifest' ), true ) ? 'Cache-Control: no-cache' : 'Cache-Control: public, max-age=604800' );
		readfile( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		exit;
	},
	0
);

/* Reglas para que Apache entregue la app sin pasar por WordPress. Van antes de la regla general de WordPress. */
add_filter(
	'mod_rewrite_rules',
	function ( $rules ) {
		$base  = ltrim( wp_make_link_relative( MSB_URL ), '/' ) . 'assets/foco-app/';
		$extra = "RewriteRule ^revista/app$ revista/app/ [R=301,L]\n"
			. "RewriteRule ^revista/app/$ {$base}index.html [L]\n"
			. "RewriteRule ^revista/app/(.+)$ {$base}\$1 [L]\n";
		return preg_replace_callback(
			'/^RewriteBase [^\n]*\n/m',
			function ( $m ) use ( $extra ) {
				return $m[0] . $extra;
			},
			$rules,
			1
		);
	}
);

add_action(
	'init',
	function () {
		if ( get_option( 'msb_foco_app_rw' ) === MSB_VERSION ) {
			return;
		}
		update_option( 'msb_foco_app_rw', MSB_VERSION, false );
		flush_rewrite_rules( true );
	},
	99
);
