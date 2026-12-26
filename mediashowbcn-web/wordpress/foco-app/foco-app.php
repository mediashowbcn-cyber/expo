<?php
/**
 * Plugin Name:       FOCO · App
 * Description:       App FOCO Barcelona en /revista/app/ y su API (/wp-json/foco/v1/, /foco/v25/ y /foco/v26/) y el panel «FOCO › Redacción». Código y datos de la app; los archivos pesados (mapa, revista, fotos, vídeo) van en «FOCO · Recursos de la app».
 * Version:           28.3.0
 * Author:            Media Show BCN
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Requires Plugins:  mediashow-bcn, foco-recursos
 * Text Domain:       foco-app
 */

defined( 'ABSPATH' ) || exit;

define( 'FOCO_APP_VER', '28.3.0' );
define( 'FOCO_APP_FILE', __FILE__ );
define( 'FOCO_APP_DIR', plugin_dir_path( __FILE__ ) );
define( 'FOCO_APP_URL', plugin_dir_url( __FILE__ ) );

/*
 * Se carga en plugins_loaded, cuando ya están cargados todos los plugins.
 * Si «Media Show BCN» todavía trae su propia copia de la app (versión 7.41 o anterior), esta no se carga,
 * para no definir dos veces las mismas funciones, y se avisa en el escritorio.
 */
add_action(
	'plugins_loaded',
	function () {
		if ( function_exists( 'msb_foco_app_dir' ) ) {
			add_action(
				'admin_notices',
				function () {
					echo '<div class="notice notice-warning"><p><b>FOCO · App</b> está en pausa: el plugin «Media Show BCN» todavía incluye la app antigua. Actualiza «Media Show BCN» a la versión 7.42.0 o posterior.</p></div>';
				}
			);
			return;
		}
		if ( ! function_exists( 'msb_email_avisos' ) ) {
			add_action(
				'admin_notices',
				function () {
					echo '<div class="notice notice-warning"><p><b>FOCO · App</b> está en pausa: necesita el plugin «Media Show BCN» activo.</p></div>';
				}
			);
			return;
		}
		if ( ! defined( 'FOCO_RECURSOS_DIR' ) ) {
			add_action(
				'admin_notices',
				function () {
					echo '<div class="notice notice-error"><p><b>FOCO · App</b>: falta el plugin «FOCO · Recursos de la app». Sin él no se ven el mapa, la revista, las fotos ni el vídeo.</p></div>';
				}
			);
		}
		require_once FOCO_APP_DIR . 'includes/foco-app.php';
		require_once FOCO_APP_DIR . 'includes/foco-api.php';
		require_once FOCO_APP_DIR . 'includes/foco-v12.php';
		require_once FOCO_APP_DIR . 'includes/foco-v25.php';
		require_once FOCO_APP_DIR . 'includes/foco-v26.php';
		require_once FOCO_APP_DIR . 'includes/foco-v26-ciudad.php';
		require_once FOCO_APP_DIR . 'includes/foco-v26-dia.php';
		require_once FOCO_APP_DIR . 'includes/foco-v26-compartir.php';
		require_once FOCO_APP_DIR . 'includes/foco-v27-fichas.php';
		require_once FOCO_APP_DIR . 'includes/foco-v28-entradas.php';
		require_once FOCO_APP_DIR . 'includes/foco-v28-prueba.php';
		require_once FOCO_APP_DIR . 'includes/foco-v28-puerta.php';
	},
	0
);

register_deactivation_hook( __FILE__, function () { wp_clear_scheduled_hook( 'foco26_agenda_bcn' ); } );
