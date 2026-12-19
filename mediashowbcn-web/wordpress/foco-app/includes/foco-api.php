<?php
/**
 * API de la app FOCO en /wp-json/foco/v1/.
 * Los datos salen de app/data/*.json del plugin «FOCO · App», los mismos archivos que usa la app sin WordPress.
 * Estadísticas sin cookies (/hit) y buzón de reseñas pendientes (/resenas).
 */

defined( 'ABSPATH' ) || exit;

const MSB_FOCO_DATOS  = array( 'locales', 'eventos', 'planes', 'articulos', 'noticias', 'metro', 'anuncios' );
const MSB_FOCO_EVENTS = array( 'vista', 'qr', 'local', 'plan', 'articulo', 'noticia', 'volver', 'anuncio', 'anunciate', 'compartir', 'noche-en-vivo', 'descarga', 'llamar', 'llegar', 'instagram', 'web', 'guardar', 'sello', 'grupo', 'idioma', 'ocio-seguro', 'metro-aviso', 'evento-envio',
	/* v25 */ 'a11y', 'audio', 'avisos', 'cerca', 'cerca-ir', 'chollo', 'chollos', 'codigo', 'entradas', 'foto', 'guia', 'hotel', 'instalar', 'llegado', 'onboarding', 'pasaporte-compartir', 'reserva', 'revista-busca', 'sin-alcohol', 'subir-enlace', 'una-cosa', 'velocidad', 'vocab', 'volver25',
	/* v26.3 */ 'gratis', 'modo-mapa' );

/* Freno por visitante sin guardar su IP: solo un resumen con sal que caduca en una hora. */
function msb_foco_freno( $tipo, $max ) {
	$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	$k  = 'msb_foco_' . $tipo . '_' . md5( $ip . wp_salt() );
	$n  = (int) get_transient( $k );
	if ( $n >= $max ) {
		return false;
	}
	set_transient( $k, $n + 1, HOUR_IN_SECONDS );
	return true;
}

add_action(
	'rest_api_init',
	function () {
		foreach ( MSB_FOCO_DATOS as $nombre ) {
			register_rest_route(
				'foco/v1',
				'/' . $nombre,
				array(
					'methods'             => 'GET',
					'permission_callback' => '__return_true',
					'callback'            => function () use ( $nombre ) {
						$f    = msb_foco_app_dir() . 'data/' . $nombre . '.json';
						$data = is_readable( $f ) ? json_decode( (string) file_get_contents( $f ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions
						$data = is_array( $data ) ? $data : array();
						if ( 'eventos' === $nombre ) {
							$data = array_merge( $data, msb_foco_eventos_ok() );
						}
						$res  = rest_ensure_response( $data );
						$res->header( 'Cache-Control', 'public, max-age=300' );
						return $res;
					},
				)
			);
		}

		register_rest_route(
			'foco/v1',
			'/hit',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => function ( WP_REST_Request $r ) {
					$b = json_decode( (string) $r->get_body(), true );
					$b = is_array( $b ) ? $b : array();
					$e = sanitize_key( (string) ( $b['e'] ?? '' ) );
					if ( ! in_array( $e, MSB_FOCO_EVENTS, true ) || ! msb_foco_freno( 'hit', 300 ) ) {
						return new WP_REST_Response( null, 204 );
					}
					$k   = mb_substr( sanitize_text_field( (string) ( $b['k'] ?? '' ) ), 0, 60 );
					$s   = substr( sanitize_key( (string) ( $b['s'] ?? '' ) ), 0, 30 );
					$day = current_time( 'Y-m-d' );
					$st  = get_option( 'foco_stats', array() );
					$st  = is_array( $st ) ? $st : array();
					$st[ $day ][ $e . '|' . $k ] = ( $st[ $day ][ $e . '|' . $k ] ?? 0 ) + 1;
					if ( $s ) {
						$st[ $day ][ 'origen|' . $s ] = ( $st[ $day ][ 'origen|' . $s ] ?? 0 ) + 1;
					}
					ksort( $st );
					if ( count( $st ) > 400 ) {
						$st = array_slice( $st, -400, null, true );
					}
					update_option( 'foco_stats', $st, false );
					return new WP_REST_Response( null, 204 );
				},
			)
		);

		register_rest_route(
			'foco/v1',
			'/resenas',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => '__return_true',
					'callback'            => function () {
						return rest_ensure_response( array() );
					},
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => '__return_true',
					'callback'            => function ( WP_REST_Request $r ) {
						$local = sanitize_title( (string) $r->get_param( 'local' ) );
						$s     = (int) $r->get_param( 's' );
						$n     = mb_substr( sanitize_text_field( (string) $r->get_param( 'n' ) ), 0, 40 );
						$t     = mb_substr( sanitize_textarea_field( (string) $r->get_param( 't' ) ), 0, 500 );
						if ( ! $local || $s < 1 || $s > 5 || ! $n ) {
							return new WP_Error( 'foco_faltan', 'Faltan datos: elige las estrellas y escribe tu nombre.', array( 'status' => 400 ) );
						}
						if ( ! msb_foco_freno( 'rv', 5 ) ) {
							return new WP_Error( 'foco_limite', 'Has enviado varias reseñas seguidas. Prueba dentro de una hora.', array( 'status' => 429 ) );
						}
						$p = get_option( 'foco_resenas', array() );
						$p = is_array( $p ) ? $p : array();
						array_unshift( $p, array( 'local' => $local, 's' => $s, 'n' => $n, 't' => $t, 'f' => current_time( 'Y-m-d H:i' ) ) );
						update_option( 'foco_resenas', array_slice( $p, 0, 500 ), false );
						return rest_ensure_response( array( 'ok' => true, 'pendiente' => true ) );
					},
				),
			)
		);
	}
);

add_action(
	'admin_menu',
	function () {
		add_management_page( 'FOCO · Estadísticas', 'FOCO · Estadísticas', 'edit_posts', 'foco-stats', 'msb_foco_stats_page' );
	}
);

add_action(
	'admin_post_foco_stats_csv',
	function () {
		if ( ! current_user_can( 'edit_posts' ) ) {
			wp_die( 'No tienes permiso para descargar las estadísticas.' );
		}
		check_admin_referer( 'foco_stats_csv' );
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename=foco-estadisticas.csv' );
		$o = fopen( 'php://output', 'w' ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		fputcsv( $o, array( 'fecha', 'evento', 'clave', 'total' ) );
		foreach ( (array) get_option( 'foco_stats', array() ) as $d => $row ) {
			foreach ( (array) $row as $ek => $n ) {
				list( $e, $k ) = explode( '|', $ek, 2 ) + array( '', '' );
				fputcsv( $o, array( $d, $e, $k, $n ) );
			}
		}
		exit;
	}
);

function msb_foco_stats_page() {
	$days = isset( $_GET['dias'] ) ? (int) $_GET['dias'] : 30; // phpcs:ignore WordPress.Security.NonceVerification
	$days = in_array( $days, array( 7, 30, 90, 365 ), true ) ? $days : 30;
	$from = wp_date( 'Y-m-d', time() - $days * DAY_IN_SECONDS );
	$tot  = array();
	$by   = array();
	foreach ( (array) get_option( 'foco_stats', array() ) as $d => $row ) {
		if ( $d < $from ) {
			continue;
		}
		foreach ( (array) $row as $ek => $n ) {
			list( $e, $k ) = explode( '|', $ek, 2 ) + array( '', '' );
			$tot[ $e ]     = ( $tot[ $e ] ?? 0 ) + $n;
			if ( '' !== $k ) {
				$by[ $e ][ $k ] = ( $by[ $e ][ $k ] ?? 0 ) + $n;
			}
		}
	}
	$lbl = array(
		'vista'         => 'Pantallas vistas',
		'qr'            => 'Entradas desde QR de la revista',
		'local'         => 'Fichas de local abiertas',
		'plan'          => 'Planes abiertos',
		'articulo'      => 'Artículos leídos',
		'noticia'       => 'Noticias abiertas',
		'volver'        => '«¿Cómo vuelvo?» abierto',
		'anuncio'       => 'Clics en anuncios',
		'anunciate'     => 'Clics en «Anúnciate»',
		'compartir'     => 'Veces compartido',
		'noche-en-vivo' => '«La noche en vivo» abierta',
		'descarga'      => 'Clics en descargar la app',
		'llamar'        => 'Llamadas a un local',
		'llegar'        => '«Cómo llegar» a un local',
		'instagram'     => 'Visitas a Instagram de un local',
		'web'           => 'Visitas a la web de un local',
		'guardar'       => 'Sitios guardados',
		'sello'         => 'Sellos del pasaporte',
		'grupo'         => 'Planes de grupo (nuevos y votos)',
		'idioma'        => 'Cambios de idioma',
		'ocio-seguro'   => '«Ocio seguro» abierto',
		'metro-aviso'   => 'Avisos de último metro',
		'evento-envio'  => 'Eventos enviados por el público',
		'origen'        => 'Visitas por origen (utm_source)',
	);
	echo '<div class="wrap"><h1>FOCO · Estadísticas</h1><p>Contadores anónimos de la app FOCO: sin cookies, sin IP y sin datos personales. ';
	foreach ( array( 7, 30, 90, 365 ) as $d ) {
		printf( '<a class="button%s" href="%s">%d días</a> ', $d === $days ? ' button-primary' : '', esc_url( add_query_arg( 'dias', $d ) ), (int) $d );
	}
	printf( ' <a class="button" href="%s">Descargar CSV</a></p>', esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=foco_stats_csv' ), 'foco_stats_csv' ) ) );
	echo '<table class="widefat striped" style="max-width:760px"><thead><tr><th>Qué</th><th>Total</th><th>Lo más visto</th></tr></thead><tbody>';
	foreach ( $lbl as $e => $t ) {
		$top = $by[ $e ] ?? array();
		arsort( $top );
		$top = array_slice( $top, 0, 5, true );
		$txt = array();
		foreach ( $top as $k => $n ) {
			$txt[] = $k . ' (' . $n . ')';
		}
		printf( '<tr><td>%s</td><td><b>%d</b></td><td>%s</td></tr>', esc_html( $t ), (int) ( $tot[ $e ] ?? 0 ), esc_html( implode( ' · ', $txt ) ) );
	}
	echo '</tbody></table>';
	$rv = (array) get_option( 'foco_resenas', array() );
	echo '<h2 style="margin-top:32px">Reseñas recibidas (' . count( $rv ) . ')</h2><p>Llegan desde las fichas de local de la app. Todavía no se publican en la app.</p>';
	if ( $rv ) {
		echo '<table class="widefat striped" style="max-width:960px"><thead><tr><th>Fecha</th><th>Local</th><th>Estrellas</th><th>Nombre</th><th>Texto</th></tr></thead><tbody>';
		foreach ( array_slice( $rv, 0, 100 ) as $x ) {
			printf( '<tr><td>%s</td><td>%s</td><td>%d</td><td>%s</td><td>%s</td></tr>', esc_html( $x['f'] ?? '' ), esc_html( $x['local'] ?? '' ), (int) ( $x['s'] ?? 0 ), esc_html( $x['n'] ?? '' ), esc_html( $x['t'] ?? '' ) );
		}
		echo '</tbody></table>';
	}
	echo '</div>';
}
