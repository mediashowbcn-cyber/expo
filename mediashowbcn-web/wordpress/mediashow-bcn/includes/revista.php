<?php
/**
 * FOCO, la revista de Media Show BCN, en /revista/.
 * La página se crea una vez y se pinta con templates/revista.php; las solicitudes de anunciantes entran como leads.
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'init',
	function () {
		$id = (int) get_option( 'msb_revista_page', 0 );
		if ( $id && 'page' === get_post_type( $id ) && 'trash' !== get_post_status( $id ) ) {
			return;
		}
		$existing = get_page_by_path( 'revista' );
		$id       = $existing ? $existing->ID : wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => 'FOCO, la revista',
				'post_name'    => 'revista',
				'post_content' => '',
			)
		);
		if ( $id && ! is_wp_error( $id ) ) {
			update_option( 'msb_revista_page', (int) $id, false );
		}
	},
	22
);

function msb_es_revista() {
	$id = (int) get_option( 'msb_revista_page', 0 );
	return $id && is_page( $id );
}

add_filter(
	'template_include',
	function ( $template ) {
		if ( ! msb_es_revista() ) {
			return $template;
		}
		if ( isset( $_GET['privacidad'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return MSB_DIR . 'templates/revista-privacidad.php';
		}
		$GLOBALS['msb_rv'] = array( 'vista' => 'inicio' );
		return MSB_DIR . 'templates/revista-lector.php';
	},
	102
);

/*
 * Web de la revista para el lector (7.46): /revista/ es la portada; /revista/articulos/{id}/, /revista/numeros/,
 * /revista/donde/ y /revista/anunciate/ (la página para anunciantes de antes) se pintan aquí sin páginas de WordPress.
 * /revista/app/ es de «FOCO · App» y no se toca.
 */
add_action(
	'template_redirect',
	function () {
		$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		$base = trailingslashit( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ) ) . 'revista/';
		if ( 0 !== strpos( $path, $base ) ) {
			return;
		}
		$rest = trim( substr( $path, strlen( $base ) ), '/' );
		$v    = null;
		if ( 'anunciate' === $rest ) {
			status_header( 200 );
			include MSB_DIR . 'templates/revista.php';
			exit;
		} elseif ( 'numeros' === $rest || 'donde' === $rest ) {
			$v = array( 'vista' => $rest );
		} elseif ( 'sitemap.xml' === $rest ) {
			msb_rv_sitemap();
			exit;
		} elseif ( preg_match( '#^articulos/([a-z0-9-]{1,80})$#', $rest, $m ) ) {
			$a = msb_rv_articulo( $m[1] );
			if ( ! $a ) {
				wp_safe_redirect( home_url( '/revista/#articulos' ), 302 );
				exit;
			}
			$v = array( 'vista' => 'articulo', 'a' => $a );
		}
		if ( ! $v ) {
			return;
		}
		$GLOBALS['msb_rv'] = $v;
		status_header( 200 );
		include MSB_DIR . 'templates/revista-lector.php';
		exit;
	},
	0
);

/* Datos de la revista: salen de «FOCO · App» (lo que se edita en FOCO › Redacción). Sin ese plugin, listas vacías. */
function msb_rv_datos( $nombre ) {
	return function_exists( 'foco25_json' ) ? array_values( array_filter( (array) foco25_json( $nombre ), 'is_array' ) ) : array();
}
function msb_rv_articulo( $id ) {
	foreach ( msb_rv_datos( 'articulos' ) as $a ) {
		if ( isset( $a['id'] ) && (string) $a['id'] === $id ) {
			return $a;
		}
	}
	return null;
}
function msb_rv_img( $img, $w = 1280 ) {
	$img = (string) $img;
	if ( preg_match( '#^https://#', $img ) ) {
		return $img;
	}
	if ( preg_match( '#^img/([a-z0-9-]+)-\d+\.webp$#', $img, $m ) ) {
		$img = $m[1];
	}
	return preg_match( '#^[a-z0-9-]+$#', $img ) ? MSB_URL . 'assets/foco/img/' . $img . '-' . ( 720 === $w ? 720 : 1280 ) . '.webp' : MSB_URL . 'assets/foco/img/og.jpg';
}
function msb_rv_agenda( $dias = 7, $max = 6 ) {
	if ( ! defined( 'FOCO26C_OPT' ) ) {
		return array();
	}
	$a   = get_option( FOCO26C_OPT, array() );
	$hoy = current_time( 'Y-m-d' );
	$fin = gmdate( 'Y-m-d', strtotime( $hoy . ' +' . (int) $dias . ' days' ) );
	$it  = array_values(
		array_filter(
			(array) ( $a['items'] ?? array() ),
			function ( $i ) use ( $hoy, $fin ) {
				return is_array( $i ) && ! empty( $i['t'] ) && ( $i['f'] ?? '' ) >= $hoy && ( $i['f'] ?? '' ) <= $fin;
			}
		)
	);
	usort(
		$it,
		function ( $x, $y ) {
			return strcmp( ( $x['f'] ?? '' ) . ( $x['h'] ?? '' ), ( $y['f'] ?? '' ) . ( $y['h'] ?? '' ) );
		}
	);
	return array_slice( $it, 0, $max );
}
function msb_rv_sitemap() {
	status_header( 200 );
	header( 'Content-Type: application/xml; charset=utf-8' );
	header( 'X-Robots-Tag: noindex' );
	$u = array( '/revista/', '/revista/numeros/', '/revista/donde/', '/revista/anunciate/' );
	foreach ( msb_rv_datos( 'articulos' ) as $a ) {
		if ( ! empty( $a['id'] ) && preg_match( '/^[a-z0-9-]{1,80}$/', (string) $a['id'] ) ) {
			$u[] = '/revista/articulos/' . $a['id'] . '/';
		}
	}
	echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
	foreach ( $u as $x ) {
		echo '<url><loc>' . esc_url( home_url( $x ) ) . '</loc></url>' . "\n";
	}
	echo '</urlset>';
}
add_filter(
	'wpseo_sitemap_index',
	function ( $xml ) {
		return $xml . '<sitemap><loc>' . esc_url( home_url( '/revista/sitemap.xml' ) ) . '</loc><lastmod>' . esc_html( gmdate( 'c' ) ) . '</lastmod></sitemap>' . "\n";
	}
);

add_action( 'wp_ajax_nopriv_msb_foco', 'msb_ajax_foco' );
add_action( 'wp_ajax_msb_foco', 'msb_ajax_foco' );
function msb_ajax_foco() {
	$p     = wp_unslash( $_POST ); // phpcs:ignore WordPress.Security.NonceVerification
	$fallo = function ( $msg, $code = 400 ) {
		wp_send_json_error( array( 'message' => $msg ), $code );
	};
	if ( ! empty( $p['web'] ) || ( time() - (int) ( $p['t0'] ?? 0 ) ) < 3 ) {
		$fallo( 'No hemos podido enviar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.' );
	}
	$s       = function ( $k, $max = 200 ) use ( $p ) {
		return isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? mb_substr( sanitize_text_field( $p[ $k ] ), 0, $max ) : '';
	};
	$nombre  = $s( 'nombre', 120 );
	$empresa = $s( 'empresa', 160 );
	$interes = $s( 'interes', 80 );
	$email   = sanitize_email( is_string( $p['email'] ?? null ) ? $p['email'] : '' );
	$tel     = preg_replace( '/[^\d+ ]/', '', is_string( $p['telefono'] ?? null ) ? $p['telefono'] : '' );
	$mensaje = isset( $p['mensaje'] ) && is_string( $p['mensaje'] ) ? mb_substr( sanitize_textarea_field( $p['mensaje'] ), 0, 3000 ) : '';
	if ( mb_strlen( $nombre ) < 2 ) {
		$fallo( 'Indica tu nombre.' );
	}
	if ( mb_strlen( $empresa ) < 2 ) {
		$fallo( 'Indica tu empresa o local.' );
	}
	if ( ! is_email( $email ) ) {
		$fallo( 'Revisa el correo electrónico.' );
	}
	if ( empty( $p['privacidad'] ) ) {
		$fallo( 'Acepta la información sobre privacidad para poder responderte.' );
	}
	if ( ! msb_acceso_limite( 'foco' ) ) {
		$fallo( 'Hemos recibido varias solicitudes desde tu conexión. Escríbenos por WhatsApp y te respondemos al momento.', 429 );
	}

	$texto = "Nombre: {$nombre}\nEmpresa o local: {$empresa}\nCorreo: {$email}" . ( $tel ? "\nTeléfono: {$tel}" : '' ) . ( $interes ? "\nLe interesa: {$interes}" : '' ) . ( $mensaje ? "\n\nMensaje:\n{$mensaje}" : '' );

	$GLOBALS['msb_sin_aviso'] = true;
	$id = msb_lead_guardar(
		array(
			'nombre'   => $nombre,
			'email'    => $email,
			'telefono' => $tel,
			'empresa'  => $empresa,
			'mensaje'  => mb_substr( trim( $interes . ( $mensaje ? ' · ' . $mensaje : '' ) ), 0, 140 ),
		),
		'Revista FOCO'
	);
	unset( $GLOBALS['msb_sin_aviso'] );
	if ( ! $id ) {
		$fallo( 'No hemos podido guardar tu solicitud. Escríbenos por WhatsApp y te atendemos al momento.', 500 );
	}

	wp_mail(
		msb_email_avisos(),
		'Solicitud FOCO MSB-' . $id . ': ' . $empresa,
		$texto . "\n\nFicha: " . admin_url( 'post.php?post=' . $id . '&action=edit' ),
		array( 'Reply-To: ' . $nombre . ' <' . $email . '>' )
	);

	wp_send_json_success( array( 'message' => 'Gracias, ' . $nombre . '. Te respondemos en menos de 24 horas con disponibilidad y propuesta.' ) );
}
