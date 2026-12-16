<?php
/**
 * App FOCO v12 en /wp-json/foco/v1/: eventos enviados por el público (con revisión), planes de grupo,
 * panel privado de cada local e informe público agregado.
 * Sin cookies ni IP guardadas: el freno por visitante usa msb_foco_freno().
 */

defined( 'ABSPATH' ) || exit;

const MSB_FOCO_EV_MAX = 300;

function msb_foco_locales_ids() {
	$f = msb_foco_app_dir() . 'data/locales.json';
	$d = is_readable( $f ) ? json_decode( (string) file_get_contents( $f ), true ) : array(); // phpcs:ignore WordPress.WP.AlternativeFunctions
	$o = array();
	foreach ( is_array( $d ) ? $d : array() as $l ) {
		if ( ! empty( $l['id'] ) ) {
			$o[ (string) $l['id'] ] = (string) ( $l['n'] ?? $l['id'] );
		}
	}
	return $o;
}

function msb_foco_panel_key( $local ) {
	return substr( hash_hmac( 'sha256', 'panel|' . $local, wp_salt( 'auth' ) ), 0, 16 );
}

/* Eventos aprobados que aún no han pasado, con el formato de data/eventos.json. */
function msb_foco_eventos_ok() {
	$ok  = get_option( 'foco_eventos_ok', array() );
	$hoy = current_time( 'Y-m-d' );
	$out = array();
	foreach ( is_array( $ok ) ? $ok : array() as $e ) {
		if ( ( $e['f'] ?? '' ) >= $hoy ) {
			unset( $e['c'], $e['r'] );
			$out[] = $e;
		}
	}
	return $out;
}

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'foco/v1',
			'/evento',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => function ( WP_REST_Request $r ) {
					$b = json_decode( (string) $r->get_body(), true );
					$b = is_array( $b ) ? $b : array();
					if ( ! empty( $b['hp'] ) ) {
						return new WP_REST_Response( array( 'ok' => true ), 201 );
					}
					if ( ! msb_foco_freno( 'ev', 5 ) ) {
						return new WP_REST_Response( array( 'error' => 'Has enviado muchos eventos seguidos. Prueba dentro de una hora.' ), 429 );
					}
					$s   = function ( $k, $n ) use ( $b ) {
						return mb_substr( sanitize_text_field( (string) ( $b[ $k ] ?? '' ) ), 0, $n );
					};
					$l   = $s( 'l', 80 );
					$f   = $s( 'f', 10 );
					$h   = $s( 'h', 5 );
					$t   = $s( 't', 90 );
					$c   = $s( 'c', 80 );
					$hoy = current_time( 'Y-m-d' );
					$ids = msb_foco_locales_ids();
					if ( ! $t || ! $c || ( 'otro' !== $l && ! isset( $ids[ $l ] ) )
						|| ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $f ) || $f < $hoy || $f > gmdate( 'Y-m-d', strtotime( '+1 year' ) )
						|| ! preg_match( '/^([01]\d|2[0-3]):[0-5]\d$/', $h ) ) {
						return new WP_REST_Response( array( 'error' => 'Faltan datos: local, nombre, fecha, hora y contacto.' ), 400 );
					}
					$u = esc_url_raw( (string) ( $b['u'] ?? '' ), array( 'http', 'https' ) );
					$p = get_option( 'foco_eventos_env', array() );
					$p = is_array( $p ) ? $p : array();
					if ( count( $p ) >= MSB_FOCO_EV_MAX ) {
						return new WP_REST_Response( array( 'error' => 'La bandeja de eventos está llena. Escríbenos por WhatsApp.' ), 503 );
					}
					$id       = 'pub-' . strtolower( wp_generate_password( 10, false, false ) );
					$p[ $id ] = array(
						'id' => $id,
						't'  => $t,
						'f'  => $f,
						'h'  => $h,
						'l'  => 'otro' === $l ? '' : $l,
						'd'  => $s( 'd', 280 ),
						'p'  => $s( 'p', 30 ),
						's'  => $s( 's', 30 ),
						'u'  => mb_substr( $u, 0, 300 ),
						'c'  => $c,
						'r'  => current_time( 'mysql' ),
					);
					update_option( 'foco_eventos_env', $p, false );
					wp_mail(
						msb_email_avisos(),
						'FOCO · Evento nuevo para revisar: ' . $t,
						"Local: " . ( $ids[ $l ] ?? 'Otro' ) . "\nFecha: $f $h\nContacto: $c\n\nApruébalo o descártalo en " . admin_url( 'tools.php?page=foco-eventos' )
					);
					return new WP_REST_Response( array( 'ok' => true ), 201 );
				},
			)
		);

		register_rest_route(
			'foco/v1',
			'/grupo',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => function ( WP_REST_Request $r ) {
					if ( ! msb_foco_freno( 'gr', 20 ) ) {
						return new WP_REST_Response( array( 'error' => 'Demasiados planes seguidos. Prueba dentro de una hora.' ), 429 );
					}
					$b   = json_decode( (string) $r->get_body(), true );
					$b   = is_array( $b ) ? $b : array();
					$ids = msb_foco_locales_ids();
					$c   = array();
					foreach ( (array) ( $b['c'] ?? array() ) as $x ) {
						$x = (string) $x;
						if ( isset( $ids[ $x ] ) && ! in_array( $x, $c, true ) ) {
							$c[] = $x;
						}
					}
					$c = array_slice( $c, 0, 8 );
					if ( count( $c ) < 2 ) {
						return new WP_REST_Response( array( 'error' => 'Elige al menos dos sitios.' ), 400 );
					}
					$id = strtolower( wp_generate_password( 8, false, false ) );
					set_transient(
						'foco12_g_' . $id,
						array(
							't'     => mb_substr( sanitize_text_field( (string) ( $b['t'] ?? 'Nuestra noche' ) ), 0, 80 ),
							'c'     => $c,
							'p'     => sanitize_title( (string) ( $b['p'] ?? '' ) ),
							'votos' => array(),
						),
						14 * DAY_IN_SECONDS
					);
					return new WP_REST_Response( array( 'id' => $id ), 201 );
				},
			)
		);

		register_rest_route(
			'foco/v1',
			'/grupo/(?P<id>[a-z0-9]{8})',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => function ( WP_REST_Request $r ) {
					$g = get_transient( 'foco12_g_' . $r['id'] );
					if ( ! $g ) {
						return new WP_REST_Response( array( 'error' => 'Este plan ya no existe: duran 14 días.' ), 404 );
					}
					$v = array();
					foreach ( $g['c'] as $c ) {
						$v[ $c ] = array( 0, 0 );
					}
					foreach ( $g['votos'] as $vs ) {
						foreach ( $vs as $c => $x ) {
							if ( isset( $v[ $c ] ) ) {
								$v[ $c ][ $x > 0 ? 0 : 1 ]++;
							}
						}
					}
					$u = substr( sanitize_key( (string) $r->get_param( 'u' ) ), 0, 20 );
					return array(
						't'   => $g['t'],
						'c'   => $g['c'],
						'p'   => $g['p'],
						'v'   => $v,
						'n'   => count( $g['votos'] ),
						'mio' => (object) ( $u && isset( $g['votos'][ $u ] ) ? $g['votos'][ $u ] : array() ),
					);
				},
			)
		);

		register_rest_route(
			'foco/v1',
			'/grupo/(?P<id>[a-z0-9]{8})/voto',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => function ( WP_REST_Request $r ) {
					if ( ! msb_foco_freno( 'vo', 60 ) ) {
						return new WP_REST_Response( array( 'error' => 'Demasiados votos seguidos.' ), 429 );
					}
					$k = 'foco12_g_' . $r['id'];
					$g = get_transient( $k );
					if ( ! $g ) {
						return new WP_REST_Response( array( 'error' => 'Este plan ya no existe: duran 14 días.' ), 404 );
					}
					$b = json_decode( (string) $r->get_body(), true );
					$b = is_array( $b ) ? $b : array();
					$u = substr( sanitize_key( (string) ( $b['u'] ?? '' ) ), 0, 20 );
					if ( ! $u ) {
						return new WP_REST_Response( array( 'error' => 'Falta el código del móvil.' ), 400 );
					}
					if ( ! isset( $g['votos'][ $u ] ) && count( $g['votos'] ) >= 40 ) {
						return new WP_REST_Response( array( 'error' => 'El grupo ya tiene 40 personas.' ), 400 );
					}
					$vs = array();
					foreach ( (array) ( $b['v'] ?? array() ) as $c => $x ) {
						if ( in_array( (string) $c, $g['c'], true ) && in_array( (int) $x, array( 1, -1 ), true ) ) {
							$vs[ (string) $c ] = (int) $x;
						}
					}
					$g['votos'][ $u ] = $vs;
					set_transient( $k, $g, 14 * DAY_IN_SECONDS );
					return new WP_REST_Response( array( 'ok' => true ), 200 );
				},
			)
		);

		register_rest_route(
			'foco/v1',
			'/panel',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => function ( WP_REST_Request $r ) {
					$l = (string) $r->get_param( 'l' );
					$k = (string) $r->get_param( 'k' );
					if ( ! isset( msb_foco_locales_ids()[ $l ] ) || ! hash_equals( msb_foco_panel_key( $l ), $k ) ) {
						return new WP_REST_Response( array( 'error' => 'Este enlace no es válido. Pide el tuyo a FOCO.' ), 403 );
					}
					$from = gmdate( 'Y-m-d', strtotime( '-90 days' ) );
					$tot  = array();
					$dias = array();
					foreach ( (array) get_option( 'foco_stats', array() ) as $d => $row ) {
						if ( $d < $from ) {
							continue;
						}
						foreach ( array( 'local', 'llegar', 'llamar', 'guardar', 'web', 'instagram', 'sello' ) as $e ) {
							$n = (int) ( $row[ $e . '|' . $l ] ?? 0 );
							if ( $n ) {
								$tot[ $e ]       = ( $tot[ $e ] ?? 0 ) + $n;
								$dias[ $d ][ $e ] = $n;
							}
						}
						$n = (int) ( $row[ 'compartir|l:' . $l ] ?? 0 );
						if ( $n ) {
							$tot['compartir'] = ( $tot['compartir'] ?? 0 ) + $n;
						}
					}
					ksort( $dias );
					$res = rest_ensure_response(
						array(
							'local' => $l,
							'desde' => $from,
							'total' => (object) $tot,
							'dias'  => (object) $dias,
						)
					);
					$res->header( 'Cache-Control', 'private, no-store' );
					return $res;
				},
			)
		);

		register_rest_route(
			'foco/v1',
			'/informe',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => function () {
					$c = get_transient( 'foco12_informe' );
					if ( $c ) {
						return $c;
					}
					$from = gmdate( 'Y-m-d', strtotime( '-90 days' ) );
					$tot  = array();
					$loc  = array();
					$sem  = array_fill( 0, 7, 0 );
					foreach ( (array) get_option( 'foco_stats', array() ) as $d => $row ) {
						if ( $d < $from ) {
							continue;
						}
						$wd = (int) gmdate( 'w', strtotime( $d ) );
						foreach ( $row as $ek => $n ) {
							list( $e, $k ) = explode( '|', $ek, 2 ) + array( '', '' );
							if ( 'origen' === $e ) {
								continue;
							}
							$tot[ $e ] = ( $tot[ $e ] ?? 0 ) + $n;
							if ( 'local' === $e && $k ) {
								$loc[ $k ] = ( $loc[ $k ] ?? 0 ) + $n;
							}
							if ( 'vista' === $e ) {
								$sem[ $wd ] += $n;
							}
						}
					}
					arsort( $loc );
					$out = array(
						'desde'   => $from,
						'hasta'   => gmdate( 'Y-m-d' ),
						'total'   => (object) $tot,
						'locales' => (object) array_slice( $loc, 0, 15, true ),
						'semana'  => $sem,
					);
					set_transient( 'foco12_informe', $out, HOUR_IN_SECONDS );
					return $out;
				},
			)
		);
	}
);

/* Herramientas › FOCO · Eventos (bandeja de revisión) y FOCO · Paneles (enlaces privados de cada local). */
add_action(
	'admin_menu',
	function () {
		$n = count( (array) get_option( 'foco_eventos_env', array() ) );
		add_management_page( 'FOCO · Eventos enviados', 'FOCO · Eventos' . ( $n ? ' (' . $n . ')' : '' ), 'manage_options', 'foco-eventos', 'msb_foco_eventos_page' );
		add_management_page( 'FOCO · Paneles de locales', 'FOCO · Paneles', 'manage_options', 'foco-paneles', 'msb_foco_paneles_page' );
	}
);

add_action(
	'admin_post_foco_evento',
	function () {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'No tienes permiso para revisar eventos.' );
		}
		check_admin_referer( 'foco_evento' );
		$id  = sanitize_key( wp_unslash( $_POST['id'] ?? '' ) );
		$acc = sanitize_key( wp_unslash( $_POST['acc'] ?? '' ) );
		$p   = (array) get_option( 'foco_eventos_env', array() );
		if ( isset( $p[ $id ] ) ) {
			if ( 'ok' === $acc ) {
				$ok        = (array) get_option( 'foco_eventos_ok', array() );
				$ok[ $id ] = $p[ $id ];
				$hoy       = current_time( 'Y-m-d' );
				$ok        = array_filter(
					$ok,
					function ( $e ) use ( $hoy ) {
						return ( $e['f'] ?? '' ) >= $hoy;
					}
				);
				update_option( 'foco_eventos_ok', $ok, false );
			}
			unset( $p[ $id ] );
			update_option( 'foco_eventos_env', $p, false );
		}
		if ( 'quitar' === $acc ) {
			$ok = (array) get_option( 'foco_eventos_ok', array() );
			unset( $ok[ $id ] );
			update_option( 'foco_eventos_ok', $ok, false );
		}
		wp_safe_redirect( admin_url( 'tools.php?page=foco-eventos' ) );
		exit;
	}
);

function msb_foco_eventos_page() {
	$ids = msb_foco_locales_ids();
	$btn = function ( $id, $acc, $txt, $cls ) {
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline">';
		wp_nonce_field( 'foco_evento' );
		echo '<input type="hidden" name="action" value="foco_evento"><input type="hidden" name="id" value="' . esc_attr( $id ) . '"><input type="hidden" name="acc" value="' . esc_attr( $acc ) . '">';
		echo '<button class="button ' . esc_attr( $cls ) . '">' . esc_html( $txt ) . '</button></form> ';
	};
	$fila = function ( $e, $acciones ) use ( $ids ) {
		echo '<tr><td><b>' . esc_html( $e['t'] ) . '</b><br><small>' . esc_html( $e['d'] ) . '</small></td>';
		echo '<td>' . esc_html( $e['f'] . ' ' . $e['h'] ) . '</td><td>' . esc_html( $ids[ $e['l'] ] ?? 'Otro (ver contacto)' ) . '</td>';
		echo '<td>' . esc_html( trim( $e['p'] . ' · ' . $e['s'], ' ·' ) ) . ( $e['u'] ? '<br><a href="' . esc_url( $e['u'] ) . '" target="_blank" rel="noopener noreferrer">Enlace</a>' : '' ) . '</td>';
		echo '<td>' . esc_html( $e['c'] ) . '</td><td>';
		$acciones( $e['id'] );
		echo '</td></tr>';
	};
	$cab = '<thead><tr><th>Evento</th><th>Fecha</th><th>Local</th><th>Precio · música</th><th>Contacto (no se publica)</th><th></th></tr></thead>';
	echo '<div class="wrap"><h1>FOCO · Eventos enviados</h1><p>Los envía el público desde la app. Comprueba que son reales antes de aprobarlos: al aprobar, salen en la agenda de la app. Cuando hay eventos aprobados, los de ejemplo dejan de mostrarse.</p>';
	echo '<h2>Pendientes</h2><table class="widefat striped">' . $cab . '<tbody>'; // phpcs:ignore WordPress.Security.EscapeOutput
	$p = (array) get_option( 'foco_eventos_env', array() );
	foreach ( $p as $e ) {
		$fila(
			$e,
			function ( $id ) use ( $btn ) {
				$btn( $id, 'ok', 'Aprobar', 'button-primary' );
				$btn( $id, 'no', 'Descartar', '' );
			}
		);
	}
	if ( ! $p ) {
		echo '<tr><td colspan="6">No hay eventos pendientes.</td></tr>';
	}
	echo '</tbody></table><h2>Publicados en la app</h2><table class="widefat striped">' . $cab . '<tbody>'; // phpcs:ignore WordPress.Security.EscapeOutput
	$ok = (array) get_option( 'foco_eventos_ok', array() );
	foreach ( $ok as $e ) {
		$fila(
			$e,
			function ( $id ) use ( $btn ) {
				$btn( $id, 'quitar', 'Quitar de la app', '' );
			}
		);
	}
	if ( ! $ok ) {
		echo '<tr><td colspan="6">Ninguno todavía.</td></tr>';
	}
	echo '</tbody></table></div>';
}

function msb_foco_paneles_page() {
	$base = home_url( '/revista/app/panel/' );
	echo '<div class="wrap"><h1>FOCO · Paneles de locales</h1><p>Envía a cada local su enlace: verá sus fichas abiertas, «cómo llegar», llamadas, guardados y su insignia «Bajo el foco». El enlace es privado: no lo publiques.</p><table class="widefat striped"><thead><tr><th>Local</th><th>Enlace del panel</th></tr></thead><tbody>';
	foreach ( msb_foco_locales_ids() as $id => $n ) {
		$u = add_query_arg(
			array(
				'l' => rawurlencode( $id ),
				'k' => msb_foco_panel_key( $id ),
			),
			$base
		);
		printf( '<tr><td>%s</td><td><input class="widefat" readonly value="%s" onclick="this.select()"></td></tr>', esc_html( $n ), esc_attr( $u ) );
	}
	echo '</tbody></table></div>';
}
