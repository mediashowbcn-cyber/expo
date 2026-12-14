<?php
/**
 * Páginas de la web con el diseño de la portada: Contacto, Quiénes somos, Cómo trabajamos y Galería.
 * Se crean una vez y se pintan con templates/pagina.php.
 */

defined( 'ABSPATH' ) || exit;

/** clave => [ruta, título] */
function msb_paginas() {
	return array(
		'contacto' => array( 'contacto', 'Contacto' ),
		'quienes'  => array( 'quienes-somos', 'Quiénes somos' ),
		'como'     => array( 'como-trabajamos', 'Cómo trabajamos' ),
	);
}

add_action(
	'init',
	function () {
		$pages   = (array) get_option( 'msb_pages', array() );
		$changed = false;
		foreach ( msb_paginas() as $k => $def ) {
			if ( ! empty( $pages[ $k ] ) && 'page' === get_post_type( $pages[ $k ] ) && 'trash' !== get_post_status( $pages[ $k ] ) ) {
				continue;
			}
			$existing = get_page_by_path( $def[0] );
			$id       = $existing ? $existing->ID : wp_insert_post(
				array(
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_title'   => $def[1],
					'post_name'    => $def[0],
					'post_content' => '',
				)
			);
			if ( $id && ! is_wp_error( $id ) ) {
				$pages[ $k ] = (int) $id;
				$changed     = true;
			}
		}
		if ( $changed ) {
			update_option( 'msb_pages', $pages, false );
		}
	},
	21
);

function msb_pagina_url( $k ) {
	$pages = (array) get_option( 'msb_pages', array() );
	return ! empty( $pages[ $k ] ) && 'publish' === get_post_status( $pages[ $k ] ) ? get_permalink( $pages[ $k ] ) : '';
}

/** Clave de la página que se está viendo, o ''. */
function msb_pagina_actual() {
	if ( ! is_page() ) {
		return '';
	}
	$id    = get_queried_object_id();
	$pages = (array) get_option( 'msb_pages', array() );
	foreach ( array_keys( msb_paginas() ) as $k ) {
		if ( ! empty( $pages[ $k ] ) && (int) $pages[ $k ] === $id ) {
			return $k;
		}
	}
	return defined( 'MSB_GALERIA_PLANTILLA' ) && MSB_GALERIA_PLANTILLA === get_page_template_slug( $id ) ? 'galeria' : '';
}

add_filter(
	'template_include',
	function ( $template ) {
		$k = msb_pagina_actual();
		if ( $k ) {
			$GLOBALS['msb_pagina'] = $k;
			return MSB_DIR . 'templates/pagina.php';
		}
		return $template;
	},
	101
);

/* La antigua página de precios pasa a «Cómo trabajamos». */
add_action(
	'template_redirect',
	function () {
		if ( is_page( 'precio-alquiler-equipo-audiovisual-eventos' ) ) {
			$to = msb_pagina_url( 'como' );
			if ( $to ) {
				wp_safe_redirect( $to, 301 );
				exit;
			}
		}
	}
);

add_action(
	'wp_enqueue_scripts',
	function () {
		if ( empty( $GLOBALS['msb_pagina'] ) ) {
			return;
		}
		wp_enqueue_script( 'msb-paginas', MSB_URL . 'assets/paginas.js', array(), MSB_VERSION, true );
		wp_add_inline_script( 'msb-paginas', 'window.MSB_PAG = ' . wp_json_encode( array( 'ajax' => admin_url( 'admin-ajax.php' ) ) ) . ';', 'before' );
	},
	31
);

/** Fotos de la galería: las de Ajustes o, si no hay, las fotos reales de la biblioteca. */
function msb_galeria_fotos() {
	$out = array();
	$g   = msb_galeria();
	foreach ( (array) $g['imagenes'] as $url ) {
		$out[] = array( 'src' => $url, 'srcset' => '', 'alt' => 'Foto de un montaje de Media Show BCN' );
	}
	if ( $out ) {
		return $out;
	}
	foreach ( array( 238, 248, 250, 240, 241, 249, 245, 239, 247, 243 ) as $id ) {
		$src = wp_get_attachment_image_url( $id, 'full' );
		if ( $src ) {
			$alt   = (string) get_post_meta( $id, '_wp_attachment_image_alt', true );
			$out[] = array(
				'src'    => $src,
				'srcset' => (string) wp_get_attachment_image_srcset( $id, 'full' ),
				'alt'    => '' !== $alt ? $alt : 'Montaje de Media Show BCN',
			);
		}
	}
	return $out;
}

/* Formulario de contacto. Sin nonce porque la página puede salir de caché: lo protegen la trampa, el tiempo mínimo y el límite por conexión. */
add_action( 'wp_ajax_nopriv_msb_contacto', 'msb_ajax_contacto' );
add_action( 'wp_ajax_msb_contacto', 'msb_ajax_contacto' );
function msb_ajax_contacto() {
	$p     = wp_unslash( $_POST ); // phpcs:ignore WordPress.Security.NonceVerification
	$fallo = function ( $msg, $code = 400 ) {
		wp_send_json_error( array( 'message' => $msg ), $code );
	};
	if ( ! empty( $p['web'] ) || ( time() - (int) ( $p['t0'] ?? 0 ) ) < 3 ) {
		$fallo( 'No hemos podido enviar tu mensaje. Inténtalo de nuevo o escríbenos por WhatsApp.' );
	}
	$s       = function ( $k, $max = 200 ) use ( $p ) {
		return isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? mb_substr( sanitize_text_field( $p[ $k ] ), 0, $max ) : '';
	};
	$nombre  = $s( 'nombre', 120 );
	$email   = sanitize_email( is_string( $p['email'] ?? null ) ? $p['email'] : '' );
	$tel     = preg_replace( '/[^\d+ ]/', '', is_string( $p['telefono'] ?? null ) ? $p['telefono'] : '' );
	$mensaje = isset( $p['mensaje'] ) && is_string( $p['mensaje'] ) ? mb_substr( sanitize_textarea_field( $p['mensaje'] ), 0, 3000 ) : '';
	$tipos   = msb_briefing_opciones()['tipo'];
	$tipo    = isset( $tipos[ $p['tipo'] ?? '' ] ) ? $p['tipo'] : '';
	$fecha   = preg_match( '/^\d{4}-\d{2}-\d{2}$/', (string) ( $p['fecha'] ?? '' ) ) ? $p['fecha'] : '';
	if ( mb_strlen( $nombre ) < 2 ) {
		$fallo( 'Indica tu nombre.' );
	}
	if ( ! is_email( $email ) ) {
		$fallo( 'Revisa el correo electrónico.' );
	}
	if ( mb_strlen( trim( $mensaje ) ) < 5 ) {
		$fallo( 'Cuéntanos en qué podemos ayudarte.' );
	}
	if ( empty( $p['privacidad'] ) ) {
		$fallo( 'Necesitamos que aceptes la política de privacidad para responderte.' );
	}
	if ( ! msb_acceso_limite( 'contacto' ) ) {
		$fallo( 'Hemos recibido varios mensajes desde tu conexión. Escríbenos por WhatsApp y te respondemos al momento.', 429 );
	}

	$texto = "Nombre: {$nombre}\nCorreo: {$email}" . ( $tel ? "\nTeléfono: {$tel}" : '' ) . ( $tipo ? "\nTipo de evento: " . $tipos[ $tipo ] : '' ) . ( $fecha ? "\nFecha: {$fecha}" : '' ) . "\n\nMensaje:\n{$mensaje}";

	$GLOBALS['msb_sin_aviso'] = true;
	$id = msb_lead_guardar(
		array(
			'nombre'       => $nombre,
			'email'        => $email,
			'telefono'     => $tel,
			'tipo_evento'  => $tipo ? msb_briefing_tipo_ficha( $tipo ) : '',
			'fecha_evento' => $fecha,
			'mensaje'      => mb_substr( $mensaje, 0, 140 ),
		),
		'Formulario de contacto'
	);
	unset( $GLOBALS['msb_sin_aviso'] );
	if ( ! $id ) {
		$fallo( 'No hemos podido guardar tu mensaje. Escríbenos por WhatsApp y te atendemos al momento.', 500 );
	}

	wp_mail(
		msb_opt( 'email' ),
		'Mensaje de contacto MSB-' . $id . ': ' . $nombre,
		$texto . "\n\nFicha: " . admin_url( 'post.php?post=' . $id . '&action=edit' ),
		array( 'Reply-To: ' . $nombre . ' <' . $email . '>' )
	);

	wp_send_json_success( array( 'message' => 'Gracias, ' . $nombre . '. Te respondemos en menos de 24 horas.' ) );
}

/* El producto «Propuesta técnica» sale en la tienda sin foto: se le pone el render 3D de la biblioteca, una sola vez. */
add_action(
	'init',
	function () {
		if ( get_option( 'msb_propuesta_foto_7310' ) || ! function_exists( 'msb_propuesta_product_id' ) ) {
			return;
		}
		$pid = msb_propuesta_product_id();
		if ( $pid && ! has_post_thumbnail( $pid ) && wp_attachment_is_image( 104 ) ) {
			set_post_thumbnail( $pid, 104 );
		}
		update_option( 'msb_propuesta_foto_7310', 1, false );
	},
	30
);
