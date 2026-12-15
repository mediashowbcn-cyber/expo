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
		return MSB_DIR . ( isset( $_GET['privacidad'] ) ? 'templates/revista-privacidad.php' : 'templates/revista.php' ); // phpcs:ignore WordPress.Security.NonceVerification
	},
	102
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
		msb_opt( 'email' ),
		'Solicitud FOCO MSB-' . $id . ': ' . $empresa,
		$texto . "\n\nFicha: " . admin_url( 'post.php?post=' . $id . '&action=edit' ),
		array( 'Reply-To: ' . $nombre . ' <' . $email . '>' )
	);

	wp_send_json_success( array( 'message' => 'Gracias, ' . $nombre . '. Te respondemos en menos de 24 horas con disponibilidad y propuesta.' ) );
}
