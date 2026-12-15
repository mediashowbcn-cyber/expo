<?php
/**
 * Página «Pedir presupuesto»: briefing completo del evento por pasos.
 * Cada envío crea o actualiza la ficha en «Clientes y solicitudes» y avisa por correo.
 */

defined( 'ABSPATH' ) || exit;

function msb_landing() {
	return ! empty( $GLOBALS['msb_landing'] );
}

/* La página se crea una vez, con la URL /presupuesto/. */
add_action(
	'init',
	function () {
		$pages = (array) get_option( 'msb_pages', array() );
		if ( ! empty( $pages['presupuesto'] ) && 'page' === get_post_type( $pages['presupuesto'] ) && 'trash' !== get_post_status( $pages['presupuesto'] ) ) {
			return;
		}
		$existing = get_page_by_path( 'presupuesto' );
		$id       = $existing ? $existing->ID : wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => 'Pedir presupuesto',
				'post_name'    => 'presupuesto',
				'post_content' => '',
			)
		);
		if ( $id && ! is_wp_error( $id ) ) {
			$pages['presupuesto'] = (int) $id;
			update_option( 'msb_pages', $pages, false );
		}
	},
	20
);

function msb_presupuesto_page_id() {
	$pages = (array) get_option( 'msb_pages', array() );
	return ! empty( $pages['presupuesto'] ) ? (int) $pages['presupuesto'] : 0;
}

add_filter(
	'template_include',
	function ( $template ) {
		$id = msb_presupuesto_page_id();
		return $id && is_page( $id ) ? MSB_DIR . 'templates/presupuesto.php' : $template;
	},
	100
);

add_action(
	'wp_enqueue_scripts',
	function () {
		if ( ! msb_landing() ) {
			return;
		}
		wp_enqueue_style( 'msb-fonts', 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Work+Sans:wght@400;500;600;700&display=swap', array(), null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion
		wp_enqueue_style( 'msb-app', MSB_URL . 'assets/msb.css', array(), MSB_VERSION );
		wp_enqueue_script( 'msb-presu', MSB_URL . 'assets/presupuesto.js', array(), MSB_VERSION, true );
		wp_add_inline_script(
			'msb-presu',
			'window.MSB_PRESU = ' . wp_json_encode(
				array(
					'ajax'      => admin_url( 'admin-ajax.php' ),
					'whatsapp'  => msb_opt( 'whatsapp' ),
					'hours'     => (int) msb_opt( 'included_hours' ),
					'extraHour' => (float) msb_opt( 'extra_hour' ),
					'iva'       => (float) msb_opt( 'iva' ),
				)
			) . ';',
			'before'
		);
	},
	30
);

/* Como la portada, la página trae su propio diseño: fuera los estilos del tema. */
add_action(
	'wp_print_styles',
	function () {
		if ( ! msb_landing() ) {
			return;
		}
		$keep = apply_filters( 'msb_keep_styles', array( 'msb-app', 'msb-fonts', 'admin-bar', 'dashicons' ) );
		foreach ( wp_styles()->queue as $handle ) {
			if ( ! in_array( $handle, $keep, true ) ) {
				wp_dequeue_style( $handle );
			}
		}
	},
	100
);

/** Opciones del briefing: clave => etiqueta. Se usan para pintar el formulario y para validar el envío. */
function msb_briefing_opciones() {
	return array(
		'tipo'       => array(
			'boda'         => 'Boda',
			'empresa'      => 'Evento de empresa',
			'fiesta'       => 'Fiesta privada',
			'concierto'    => 'Concierto o festival',
			'conferencia'  => 'Conferencia o congreso',
			'lanzamiento'  => 'Presentación o lanzamiento',
			'feria'        => 'Feria o stand',
			'otro'         => 'Otro',
		),
		'formato'    => array(
			'pie'      => 'De pie',
			'sentados' => 'Sentados',
			'mixto'    => 'Mixto',
		),
		'ubicacion'  => array(
			'interior' => 'Interior',
			'exterior' => 'Exterior',
			'ambos'    => 'Interior y exterior',
		),
		'espacio'    => array(
			'hotel'       => 'Hotel',
			'masia'       => 'Masía o finca',
			'restaurante' => 'Restaurante o sala',
			'nave'        => 'Nave o espacio industrial',
			'auditorio'   => 'Oficina o auditorio',
			'aire'        => 'Al aire libre',
			'sin'         => 'Todavía no tenemos espacio',
		),
		'techo'      => array(
			'bajo'  => 'Menos de 3 m',
			'medio' => 'De 3 a 5 m',
			'alto'  => 'Más de 5 m',
			'nose'  => 'No lo sé',
		),
		'carga'      => array(
			'baja'     => 'Planta baja',
			'ascensor' => 'Ascensor de carga',
			'escalera' => 'Solo escaleras',
			'nose'     => 'No lo sé',
		),
		'corriente'  => array(
			'si'        => 'Sí, hay potencia suficiente',
			'generador' => 'Hay que llevar generador',
			'nose'      => 'No lo sé',
		),
		'servicios'  => array(
			'sonido'     => 'Sonido',
			'microfonia' => 'Micros para discursos',
			'luz'        => 'Iluminación',
			'led'        => 'Pantallas LED',
			'proyeccion' => 'Proyección',
			'dj'         => 'DJ',
			'directo'    => 'Música en directo',
			'escenario'  => 'Escenario o tarima',
			'streaming'  => 'Streaming y grabación',
			'efectos'    => 'Efectos especiales',
		),
		'sonido_uso' => array(
			'ambiente'  => 'Música ambiente',
			'discursos' => 'Discursos y presentaciones',
			'baile'     => 'Pista de baile',
			'banda'     => 'Banda en directo',
		),
		'luz_uso'    => array(
			'ambiente'  => 'Ambiente y decoración',
			'escenario' => 'Escenario',
			'pista'     => 'Pista de baile',
			'fachada'   => 'Paredes o fachada',
		),
		'led_uso'    => array(
			'logo'          => 'Logo y marca',
			'videos'        => 'Vídeos',
			'presentaciones' => 'Presentaciones',
			'directo'       => 'Imagen en directo',
		),
		'efectos'    => array(
			'humo'     => 'Humo bajo',
			'chispas'  => 'Chispas frías',
			'confeti'  => 'Confeti',
			'co2'      => 'CO2',
		),
		'contacto'   => array(
			'whatsapp' => 'WhatsApp',
			'llamada'  => 'Llamada',
			'correo'   => 'Correo',
		),
		'rango'      => array(
			'500'    => 'Menos de 500 €',
			'1000'   => 'De 500 a 1.000 €',
			'2500'   => 'De 1.000 a 2.500 €',
			'5000'   => 'De 2.500 a 5.000 €',
			'mas'    => 'Más de 5.000 €',
			'nose'   => 'Prefiero que me orientéis',
		),
		'origen'     => array(
			'recomendacion' => 'Me lo recomendaron',
			'redes'         => 'Redes sociales',
			'buscador'      => 'Buscador',
			'evento'        => 'Estuve en un evento vuestro',
			'otro'          => 'Otro',
		),
	);
}

/** Precio de la propuesta técnica con render 3D (producto de WooCommerce), o 0 si no existe. */
function msb_render_precio() {
	$id = function_exists( 'msb_propuesta_product_id' ) ? msb_propuesta_product_id() : 0;
	$p  = $id && function_exists( 'wc_get_product' ) ? wc_get_product( $id ) : null;
	return $p ? (float) $p->get_regular_price() : 0.0;
}

add_action( 'wp_ajax_nopriv_msb_briefing', 'msb_ajax_briefing' );
add_action( 'wp_ajax_msb_briefing', 'msb_ajax_briefing' );
function msb_ajax_briefing() {
	// Formulario público: la página puede servirse desde caché, así que no usa nonce. Lo protegen la trampa, el tiempo mínimo y el límite por conexión.
	$p = wp_unslash( $_POST ); // phpcs:ignore WordPress.Security.NonceVerification
	$fallo = function ( $msg, $code = 400 ) {
		wp_send_json_error( array( 'message' => $msg ), $code );
	};
	if ( ! empty( $p['web'] ) || ( time() - (int) ( $p['t0'] ?? 0 ) ) < 4 ) {
		$fallo( 'No hemos podido enviar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.' );
	}
	$txt   = function ( $k, $max = 200 ) use ( $p ) {
		return isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? mb_substr( sanitize_text_field( $p[ $k ] ), 0, $max ) : '';
	};
	$area  = function ( $k, $max = 2000 ) use ( $p ) {
		return isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? mb_substr( sanitize_textarea_field( $p[ $k ] ), 0, $max ) : '';
	};
	$op    = msb_briefing_opciones();
	$uno   = function ( $k ) use ( $p, $op ) {
		$v = isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? $p[ $k ] : '';
		return isset( $op[ $k ][ $v ] ) ? $op[ $k ][ $v ] : '';
	};
	$varios = function ( $k, $grupo = null ) use ( $p, $op ) {
		$grupo = $grupo ? $grupo : $k;
		$v     = isset( $p[ $k ] ) && is_array( $p[ $k ] ) ? $p[ $k ] : array();
		$out   = array();
		foreach ( $v as $x ) {
			if ( is_string( $x ) && isset( $op[ $grupo ][ $x ] ) ) {
				$out[] = $op[ $grupo ][ $x ];
			}
		}
		return $out;
	};

	$nombre = $txt( 'nombre', 120 );
	$email  = sanitize_email( $p['email'] ?? '' );
	$tel    = preg_replace( '/[^\d+ ]/', '', (string) ( $p['telefono'] ?? '' ) );
	$fecha  = preg_match( '/^\d{4}-\d{2}-\d{2}$/', (string) ( $p['fecha'] ?? '' ) ) ? $p['fecha'] : '';
	if ( mb_strlen( $nombre ) < 2 ) {
		$fallo( 'Indica tu nombre.' );
	}
	if ( ! is_email( $email ) ) {
		$fallo( 'Revisa el correo electrónico.' );
	}
	if ( strlen( preg_replace( '/\D/', '', $tel ) ) < 9 ) {
		$fallo( 'Revisa el teléfono: necesitamos al menos 9 cifras.' );
	}
	if ( empty( $p['privacidad'] ) ) {
		$fallo( 'Necesitamos que aceptes la política de privacidad para preparar tu presupuesto.' );
	}
	if ( ! msb_acceso_limite( 'briefing' ) ) {
		$fallo( 'Hemos recibido varias solicitudes desde tu conexión. Escríbenos por WhatsApp y lo vemos al momento.', 429 );
	}

	// Estimación con los precios del catálogo (no con los que mande el navegador).
	$cat     = msb_catalog();
	$importe = 0.0;
	$pack    = '';
	$pid     = (int) ( $p['pack'] ?? 0 );
	foreach ( $cat['packs'] as $pk ) {
		if ( $pk['id'] === $pid ) {
			$pack     = $pk['name'] . ' (' . ( $pk['from'] ? 'desde ' : '' ) . number_format( $pk['price'], 0, ',', '.' ) . ' €)';
			$importe += $pk['price'];
		}
	}
	$extras = array();
	$sel    = isset( $p['extras'] ) && is_array( $p['extras'] ) ? $p['extras'] : array();
	foreach ( $cat['extras'] as $ex ) {
		$q = isset( $sel[ $ex['id'] ] ) ? min( (int) $ex['max'], max( 0, (int) $sel[ $ex['id'] ] ) ) : 0;
		if ( $q > 0 ) {
			$extras[] = $q . ' × ' . $ex['name'] . ( null !== $ex['price'] ? ' (' . number_format( $ex['price'] * $q, 0, ',', '.' ) . ' €)' : '' );
			$importe += null !== $ex['price'] ? $ex['price'] * $q : 0;
		}
	}
	$horas_extra = min( 12, max( 0, (int) ( $p['horas_extra'] ?? 0 ) ) );
	$importe    += $horas_extra * (float) msb_opt( 'extra_hour' );
	$render      = ! empty( $p['render'] );
	if ( $render ) {
		$importe += msb_render_precio();
	}

	$personas = min( 100000, max( 0, (int) ( $p['personas'] ?? 0 ) ) );
	$filas    = array(
		'EVENTO'               => '',
		'Tipo'                 => $uno( 'tipo' ),
		'Nombre del evento'    => $txt( 'evento' ),
		'Fecha'                => $fecha ? $fecha . ( ! empty( $p['flexible'] ) ? ' (flexible)' : '' ) : '',
		'Horario'              => trim( $txt( 'hora_inicio', 5 ) . ( $txt( 'hora_fin', 5 ) ? ' a ' . $txt( 'hora_fin', 5 ) : '' ) ),
		'Personas'             => $personas ? (string) $personas : '',
		'Formato'              => $uno( 'formato' ),
		'ESPACIO'              => '',
		'Lugar'                => $txt( 'lugar' ),
		'Dirección o municipio' => $txt( 'ciudad' ),
		'Interior o exterior'  => $uno( 'ubicacion' ),
		'Tipo de espacio'      => $uno( 'espacio' ),
		'Superficie (m²)'      => (string) ( (int) ( $p['m2'] ?? 0 ) ?: '' ),
		'Altura del techo'     => $uno( 'techo' ),
		'Acceso para carga'    => $uno( 'carga' ),
		'Corriente'            => $uno( 'corriente' ),
		'Montaje posible'      => $txt( 'montaje' ),
		'QUÉ NECESITA'         => '',
		'Servicios'            => implode( ', ', $varios( 'servicios' ) ),
		'Sonido para'          => implode( ', ', $varios( 'sonido_uso' ) ),
		'Micros inalámbricos'  => (string) ( min( 20, (int) ( $p['micros'] ?? 0 ) ) ?: '' ),
		'Iluminación para'     => implode( ', ', $varios( 'luz_uso' ) ),
		'Pantallas para'       => implode( ', ', $varios( 'led_uso' ) ),
		'Efectos'              => implode( ', ', $varios( 'efectos' ) ),
		'Pack'                 => $pack ? $pack : 'Que le recomendemos',
		'Extras'               => implode( '; ', $extras ),
		'Horas extra'          => $horas_extra ? $horas_extra . ' h' : '',
		'Render 3D'            => $render ? 'Sí, quiere la propuesta con render 3D' : 'No',
		'Fotos o plano'        => esc_url_raw( (string) ( $p['enlace'] ?? '' ) ),
		'Estilo e ideas'       => $area( 'ideas', 1500 ),
		'CONTACTO'             => '',
		'Nombre'               => $nombre,
		'Empresa'              => $txt( 'empresa' ),
		'Correo'               => $email,
		'Teléfono'             => $tel,
		'Prefiere'             => $uno( 'contacto' ),
		'Mejor horario'        => $txt( 'horario' ),
		'Presupuesto previsto' => $uno( 'rango' ),
		'Nos conoció por'      => $uno( 'origen' ),
		'Comentarios'          => $area( 'comentarios', 2000 ),
		'Estimación web'       => $importe > 0 ? number_format( $importe, 0, ',', '.' ) . ' € + IVA (orientativa)' : '',
	);
	$texto = '';
	foreach ( $filas as $k => $v ) {
		if ( '' === $v && strtoupper( $k ) === $k ) {
			$texto .= "\n" . $k . "\n";
		} elseif ( '' !== $v ) {
			$texto .= $k . ': ' . $v . "\n";
		}
	}
	$texto = trim( $texto );

	$GLOBALS['msb_sin_aviso'] = true; // este envío manda su propio correo con el briefing completo
	$id = msb_lead_guardar(
		array(
			'nombre'       => $nombre,
			'email'        => $email,
			'telefono'     => $tel,
			'empresa'      => $txt( 'empresa' ),
			'tipo_evento'  => msb_briefing_tipo_ficha( (string) ( $p['tipo'] ?? '' ) ),
			'fecha_evento' => $fecha,
			'personas'     => $personas ? $personas : '',
			'ciudad'       => $txt( 'ciudad' ),
			'origen'       => isset( $op['origen'][ $p['origen'] ?? '' ] ) ? $p['origen'] : '',
			'importe'      => $importe,
			'config'       => $texto,
			'mensaje'      => 'Briefing desde la web' . ( $render ? ' · pide render 3D' : '' ),
		),
		'Briefing de presupuesto'
	);
	unset( $GLOBALS['msb_sin_aviso'] );
	if ( ! $id ) {
		$fallo( 'No hemos podido guardar tu solicitud. Escríbenos por WhatsApp y te atendemos al momento.', 500 );
	}
	update_post_meta( $id, '_msb_briefing', $texto );

	$ref     = 'MSB-' . $id;
	$empresa = msb_opt( 'email' );
	wp_mail(
		msb_email_avisos(),
		'Nuevo briefing ' . $ref . ': ' . ( $uno( 'tipo' ) ? $uno( 'tipo' ) : 'evento' ) . ( $fecha ? ' · ' . $fecha : '' ) . ' · ' . $nombre,
		$texto . "\n\nFicha: " . admin_url( 'post.php?post=' . $id . '&action=edit' ),
		array( 'Reply-To: ' . $nombre . ' <' . $email . '>' )
	);
	wp_mail(
		$email,
		'Hemos recibido tu solicitud (' . $ref . ') · Media Show BCN',
		"Hola {$nombre}:\n\nGracias por contarnos tu evento. Lo revisamos y te enviamos el presupuesto cerrado en menos de 24 horas" . ( $render ? ', junto con la propuesta para tu render 3D' : '' ) . ".\n\nSi quieres adelantar algo, escríbenos por WhatsApp: https://wa.me/" . msb_opt( 'whatsapp' ) . "\n\nResumen de lo que nos has enviado:\n\n{$texto}\n\nMedia Show BCN\n" . msb_opt( 'phone_label' ) . ' · ' . $empresa,
		array( 'Reply-To: Media Show BCN <' . $empresa . '>' )
	);

	wp_send_json_success(
		array(
			'ref'     => $ref,
			'message' => 'Gracias, ' . $nombre . '. Te enviamos el presupuesto en menos de 24 horas.',
		)
	);
}

/* La ficha usa los tipos de evento del registro (MSB_TIPOS_EVENTO). */
function msb_briefing_tipo_ficha( $tipo ) {
	$map = array( 'fiesta' => 'concierto', 'lanzamiento' => 'empresa', 'feria' => 'empresa' );
	$t   = isset( $map[ $tipo ] ) ? $map[ $tipo ] : $tipo;
	return isset( MSB_TIPOS_EVENTO[ $t ] ) ? $t : 'otro';
}
