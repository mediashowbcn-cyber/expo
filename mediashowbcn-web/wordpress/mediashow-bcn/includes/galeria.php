<?php
/**
 * Página de galería (/galeria/): vídeo e imágenes que se gestionan en Ajustes → Media Show BCN.
 */

defined( 'ABSPATH' ) || exit;

const MSB_GALERIA_PLANTILLA = 'msb-galeria';

add_action(
	'init',
	function () {
		if ( ! get_page_by_path( 'galeria' ) ) {
			$id = wp_insert_post(
				array(
					'post_type'   => 'page',
					'post_title'  => 'Galería',
					'post_name'   => 'galeria',
					'post_status' => 'publish',
					'post_content' => '',
				)
			);
			if ( $id && ! is_wp_error( $id ) ) {
				update_post_meta( $id, '_wp_page_template', MSB_GALERIA_PLANTILLA );
			}
		}
	}
);

add_filter(
	'theme_page_templates',
	function ( $t ) {
		$t[ MSB_GALERIA_PLANTILLA ] = 'Media Show BCN · Galería';
		return $t;
	}
);

/* La página se pinta con templates/pagina.php (ver includes/paginas.php). */
