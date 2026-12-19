<?php
/**
 * Plugin Name:       FOCO · Recursos de la app
 * Description:       Archivos pesados de la app FOCO Barcelona: mapa de Barcelona, páginas de la revista, fotos, vídeo y librerías del mapa. Cambian muy poco: se actualiza una vez por número de la revista. Lo usa el plugin «FOCO · App».
 * Version:           1.0.0
 * Author:            Media Show BCN
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Text Domain:       foco-recursos
 */

defined( 'ABSPATH' ) || exit;

define( 'FOCO_RECURSOS_VER', '1.0.0' );
define( 'FOCO_RECURSOS_DIR', plugin_dir_path( __FILE__ ) . 'assets/' );
define( 'FOCO_RECURSOS_URL', plugin_dir_url( __FILE__ ) . 'assets/' );
