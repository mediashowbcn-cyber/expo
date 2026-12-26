<?php
/**
 * Soporte de autenticación Basic para la API REST en servidores CGI/FastCGI (IONOS)
 * donde Apache elimina la cabecera Authorization antes de llegar a PHP.
 *
 * Solo actúa en peticiones HTTPS hacia /wp-json/ (o ?rest_route=) cuando PHP no ha
 * recibido PHP_AUTH_USER/PHP_AUTH_PW. Permite pasar las mismas credenciales de
 * Contraseña de aplicación por HTTP_AUTHORIZATION, REDIRECT_HTTP_AUTHORIZATION o
 * la cabecera alternativa X-WP-Authorization.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Rellena PHP_AUTH_USER y PHP_AUTH_PW desde cabeceras Basic en peticiones REST sobre HTTPS.
 */
function msb_rest_auth_from_headers() {
	if ( isset( $_SERVER['PHP_AUTH_USER'], $_SERVER['PHP_AUTH_PW'] ) && '' !== $_SERVER['PHP_AUTH_USER'] ) {
		return;
	}

	if ( ! function_exists( 'is_ssl' ) || ! is_ssl() ) {
		return;
	}

	$uri     = isset( $_SERVER['REQUEST_URI'] ) ? (string) $_SERVER['REQUEST_URI'] : '';
	$is_rest = (
		false !== strpos( $uri, '/wp-json/' )
		|| '/wp-json' === substr( $uri, -8 )
		|| isset( $_GET['rest_route'] )
	);
	if ( ! $is_rest ) {
		return;
	}

	$raw = '';
	foreach ( array( 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_AUTHORIZATION' ) as $key ) {
		if ( ! empty( $_SERVER[ $key ] ) && is_string( $_SERVER[ $key ] ) ) {
			$raw = trim( $_SERVER[ $key ] );
			break;
		}
	}

	if ( '' === $raw || 0 !== stripos( $raw, 'Basic ' ) ) {
		return;
	}

	$encoded = trim( substr( $raw, 6 ) );
	$decoded = base64_decode( $encoded, true );
	if ( false === $decoded || false === strpos( $decoded, ':' ) ) {
		return;
	}

	list( $user, $pass ) = explode( ':', $decoded, 2 );
	if ( '' === $user || '' === $pass ) {
		return;
	}

	$_SERVER['PHP_AUTH_USER'] = $user;
	$_SERVER['PHP_AUTH_PW']   = $pass;
}

msb_rest_auth_from_headers();
