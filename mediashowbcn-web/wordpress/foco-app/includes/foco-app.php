<?php
/**
 * App FOCO Barcelona en /revista/app/. Cada archivo se busca primero en el plugin «FOCO · App» (app/)
 * y, si no está, en «FOCO · Recursos de la app» (assets/): mapa, revista, fotos, vídeo y librerías.
 * Apache la sirve directamente gracias a las reglas añadidas al bloque de WordPress en .htaccess;
 * si esas reglas no están, PHP entrega los mismos archivos.
 */

defined( 'ABSPATH' ) || exit;

function msb_foco_app_dir() {
	return FOCO_APP_DIR . 'app/';
}

/* Archivo real de una ruta de la app: primero en «FOCO · App», luego en «FOCO · Recursos de la app». */
function msb_foco_archivo( $rel ) {
	$a = msb_foco_app_dir() . $rel;
	if ( file_exists( $a ) || ! defined( 'FOCO_RECURSOS_DIR' ) ) {
		return $a;
	}
	return FOCO_RECURSOS_DIR . $rel;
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
	if ( '' === $rel || '/' === substr( $rel, -1 ) ) {
		return $rel . 'index.html';
	}
	/* Carpeta pedida sin barra final: '/' delante para que init redirija a la URL con barra. */
	if ( false === strpos( $rel, '..' ) && is_dir( msb_foco_archivo( $rel ) ) ) {
		return '/' . $rel;
	}
	return $rel;
}

add_action(
	'init',
	function () {
		$rel = msb_foco_app_ruta();
		if ( null === $rel ) {
			msb_foco_ads_txt();
			msb_foco_assetlinks();
			return;
		}
		if ( '' === $rel || '/' === $rel[0] ) {
			wp_safe_redirect( home_url( '/revista/app' . $rel . '/' ), 301 );
			exit;
		}
		$file = 'map/bcn.pmtiles' === $rel ? msb_foco_pmtiles() : msb_foco_archivo( $rel );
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
			'jpg'         => 'image/jpeg',
			'mp4'         => 'video/mp4',
			'webp'        => 'image/webp',
			'woff2'       => 'font/woff2',
			'apk'         => 'application/vnd.android.package-archive',
		);
		$ext   = strtolower( pathinfo( $file, PATHINFO_EXTENSION ) );
		$size  = filesize( $file );
		$ini   = 0;
		$fin   = $size - 1;
		$rango = isset( $_SERVER['HTTP_RANGE'] ) ? (string) wp_unslash( $_SERVER['HTTP_RANGE'] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		header( 'Content-Type: ' . ( $tipos[ $ext ] ?? 'application/octet-stream' ) );
		header( 'Accept-Ranges: bytes' );
		header( 'X-Content-Type-Options: nosniff' );
		header( in_array( $ext, array( 'html', 'css', 'js', 'json', 'webmanifest' ), true ) ? 'Cache-Control: no-cache' : 'Cache-Control: public, max-age=604800' );
		/* Safari en iPhone solo reproduce vídeo si el servidor responde a peticiones por rangos. */
		if ( preg_match( '/^bytes=(\d*)-(\d*)$/', $rango, $m ) && ( '' !== $m[1] || '' !== $m[2] ) ) {
			if ( '' === $m[1] ) {
				$ini = max( 0, $size - (int) $m[2] );
			} else {
				$ini = (int) $m[1];
				$fin = '' === $m[2] ? $fin : min( $fin, (int) $m[2] );
			}
			if ( $ini > $fin || $ini >= $size ) {
				status_header( 416 );
				header( 'Content-Range: bytes */' . $size );
				exit;
			}
			status_header( 206 );
			header( 'Content-Range: bytes ' . $ini . '-' . $fin . '/' . $size );
		} else {
			status_header( 200 );
		}
		header( 'Content-Length: ' . ( $fin - $ini + 1 ) );
		$fh = fopen( $file, 'rb' ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		fseek( $fh, $ini );
		$quedan = $fin - $ini + 1;
		while ( $quedan > 0 && ! feof( $fh ) ) {
			$trozo   = fread( $fh, min( 65536, $quedan ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions
			$quedan -= strlen( $trozo );
			echo $trozo; // phpcs:ignore WordPress.Security.EscapeOutput
		}
		fclose( $fh ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		exit;
	},
	0
);

/* Reglas para que Apache entregue la app sin pasar por WordPress. Van antes de la regla general de WordPress. */
add_filter(
	'mod_rewrite_rules',
	function ( $rules ) {
		/* Apache entrega el archivo del plugin que lo tenga; si ninguno lo tiene, responde WordPress (PHP). */
		$app   = ltrim( wp_make_link_relative( FOCO_APP_URL ), '/' ) . 'app/';
		/* Apache sirve la app sin pasar por WordPress, así que aquí también hay que mandar http a https. Solo en el dominio real y solo por el puerto 80, para no crear un bucle si el https llega por un proxy. */
		$extra = "RewriteCond %{HTTPS} !=on\n"
			. "RewriteCond %{HTTP:X-Forwarded-Proto} !=https\n"
			. "RewriteCond %{SERVER_PORT} =80\n"
			. "RewriteCond %{HTTP_HOST} ^(www\\.)?mediashowbcn\\.com$ [NC]\n"
			. "RewriteRule ^revista/app(/.*)?$ https://mediashowbcn.com/revista/app\$1 [R=301,L]\n"
			. "RewriteRule ^revista/app$ revista/app/ [R=301,L]\n"
			. "RewriteRule ^revista/app/$ {$app}index.html [L]\n"
			. "RewriteCond %{DOCUMENT_ROOT}/{$app}\$1 -f\n"
			. "RewriteRule ^revista/app/(.+)$ {$app}\$1 [L]\n";
		if ( defined( 'FOCO_RECURSOS_URL' ) ) {
			$rec    = ltrim( wp_make_link_relative( FOCO_RECURSOS_URL ), '/' );
			$extra .= "RewriteCond %{DOCUMENT_ROOT}/{$rec}\$1 -f\n"
				. "RewriteRule ^revista/app/(.+)$ {$rec}\$1 [L]\n";
		}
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
		$v = FOCO_APP_VER . '|' . ( defined( 'FOCO_RECURSOS_VER' ) ? FOCO_RECURSOS_VER : '-' );
		if ( get_option( 'msb_foco_app_rw' ) === $v ) {
			return;
		}
		update_option( 'msb_foco_app_rw', $v, false );
		flush_rewrite_rules( true );
	},
	99
);

/* ads.txt para Google AdSense, solo cuando hay un código ca-pub en los ajustes y no existe un ads.txt real. */
function msb_foco_ads_txt() {
	$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	if ( '/ads.txt' !== $path ) {
		return;
	}
	$pub = function_exists( 'msb_opt' ) ? substr( (string) msb_opt( 'adsense_client' ), 3 ) : '';
	if ( 0 !== strpos( $pub, 'pub-' ) ) {
		return;
	}
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=utf-8' );
	echo 'google.com, ' . esc_html( $pub ) . ", DIRECT, f08c47fec0942fa0\n";
	exit;
}

/* Etiqueta con la que Google AdSense verifica que la web es tuya. No carga ningún script. */
function msb_adsense_meta() {
	$c = function_exists( 'msb_opt' ) ? (string) msb_opt( 'adsense_client' ) : '';
	if ( $c ) {
		echo '<meta name="google-adsense-account" content="' . esc_attr( $c ) . '">' . "\n";
	}
}
add_action( 'wp_head', 'msb_adsense_meta', 1 );

/* Digital Asset Links: deja que la app Android de FOCO abra mediashowbcn.com sin barra de navegador. */
function msb_foco_assetlinks() {
	$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	$file = FOCO_APP_DIR . 'includes/assetlinks.json';
	if ( '/.well-known/assetlinks.json' !== $path || ! is_file( $file ) ) {
		return;
	}
	status_header( 200 );
	header( 'Content-Type: application/json' );
	header( 'Cache-Control: public, max-age=3600' );
	readfile( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions
	exit;
}

/*
 * El mapa binario (8,5 MB) no cabe en el ZIP del plugin junto al .txt en base64, que la app sigue usando de reserva.
 * Se crea una vez a partir del .txt; si la carpeta del plugin no deja escribir, va a uploads.
 */
function msb_foco_pmtiles() {
	$txt  = msb_foco_archivo( 'map/bcn.pmtiles.txt' );
	$up   = wp_upload_dir( null, false );
	$dsts = array( dirname( $txt ) . '/bcn.pmtiles', trailingslashit( $up['basedir'] ) . 'foco/bcn.pmtiles' );
	foreach ( $dsts as $dst ) {
		if ( is_file( $dst ) && filemtime( $dst ) >= filemtime( $txt ) ) {
			return $dst;
		}
	}
	$bin = is_file( $txt ) ? base64_decode( (string) file_get_contents( $txt ) ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions
	if ( ! $bin ) {
		return '';
	}
	foreach ( $dsts as $dst ) {
		if ( ! wp_mkdir_p( dirname( $dst ) ) ) {
			continue;
		}
		$tmp = $dst . '.' . wp_generate_password( 8, false ) . '.tmp';
		if ( false !== file_put_contents( $tmp, $bin ) && rename( $tmp, $dst ) ) { // phpcs:ignore WordPress.WP.AlternativeFunctions
			return $dst;
		}
		if ( is_file( $tmp ) ) {
			unlink( $tmp ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		}
	}
	return '';
}
