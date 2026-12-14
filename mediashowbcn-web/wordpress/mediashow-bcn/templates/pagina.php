<?php
/**
 * Plantilla de Contacto, Quiénes somos, Cómo trabajamos y Galería, con la cabecera y el pie de la portada.
 */

defined( 'ABSPATH' ) || exit;

$GLOBALS['msb_landing'] = true;
$msb_k      = (string) $GLOBALS['msb_pagina'];
$msb_presu  = msb_presupuesto_url();
$msb_links  = msb_legal_links();
$msb_wa     = 'https://wa.me/' . msb_opt( 'whatsapp' );
$msb_hours  = (int) msb_opt( 'included_hours' );
$msb_img    = function ( $id, $size, $attr ) {
	return wp_get_attachment_image( $id, $size, false, $attr );
};
$msb_faq    = array();
if ( 'como' === $msb_k ) {
	$msb_faq = array(
		array( '¿Qué incluye el precio de un pack?', 'El equipo del pack, ' . $msb_hours . ' horas de servicio, el transporte, el montaje y el desmontaje en Barcelona ciudad, y un técnico en sala durante todo el evento.' ),
		array( '¿Los precios llevan IVA?', 'No. Los precios de la web no incluyen el IVA (' . (float) msb_opt( 'iva' ) . ' %). En el presupuesto cerrado verás el total con IVA.' ),
		array( '¿Cómo reservo mi fecha?', 'Con el ' . (float) msb_opt( 'deposit' ) . ' % del total. El resto se paga antes del evento. Hasta que no hay reserva, la fecha no queda bloqueada.' ),
		array( '¿Qué pasa si el evento dura más de lo previsto?', 'Cada hora extra cuesta ' . number_format( (float) msb_opt( 'extra_hour' ), 0, ',', '.' ) . ' € + IVA. Si ya sabes que vas a alargar, dínoslo en el presupuesto y lo dejamos incluido.' ),
		array( '¿Trabajáis fuera de Barcelona ciudad?', 'Sí. Trabajamos en Barcelona y en toda el área metropolitana. Fuera de la ciudad sumamos el desplazamiento al presupuesto.' ),
		array( '¿Puedo cambiar el contenido de un pack?', 'Sí. Los packs son un punto de partida. En el formulario de presupuesto puedes añadir equipo, quitar lo que no necesitas o pedirnos que te recomendemos.' ),
		array( '¿Qué es el render 3D?', 'Una imagen de tu evento montado, hecha sobre la foto o el plano de tu espacio. Ves dónde va cada altavoz, cada luz y cada pantalla antes de reservar.' ),
		array( '¿Con cuánta antelación tengo que pedirlo?', 'Cuanto antes, mejor: así aseguras la fecha y el equipo. Respondemos a cada solicitud en menos de 24 horas, también si el evento es pronto.' ),
	);
}
$msb_titulos = array(
	'contacto' => 'Contacto',
	'quienes'  => 'Quiénes somos',
	'como'     => 'Cómo trabajamos',
	'galeria'  => 'Galería',
);
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
	<meta name="theme-color" content="#0A0A0A" />
	<?php if ( $msb_faq ) : ?>
		<script type="application/ld+json">
		<?php
		echo wp_json_encode(
			array(
				'@context'   => 'https://schema.org',
				'@type'      => 'FAQPage',
				'mainEntity' => array_map(
					function ( $q ) {
						return array(
							'@type'          => 'Question',
							'name'           => $q[0],
							'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $q[1] ),
						);
					},
					$msb_faq
				),
			)
		);
		?>
		</script>
	<?php endif; ?>
	<?php wp_head(); ?>
</head>
<body <?php body_class( 'msb-app msb-pag msb-pag-' . $msb_k ); ?>>
<?php wp_body_open(); ?>
	<a class="skip-link" href="#main">Saltar al contenido</a>
	<?php msb_p_header( false ); ?>

	<main id="main">
	<?php if ( 'contacto' === $msb_k ) : ?>

		<section class="p-band g-hero">
			<div class="p-wrap">
				<p class="b-eyebrow">Contacto</p>
				<h1 class="p-disp p-h1">Hablemos de tu evento.</h1>
				<p class="p-lead">Escríbenos, llámanos o mándanos un WhatsApp. Te responde una persona, no un formulario automático, y en menos de 24 horas.</p>
			</div>
		</section>

		<section class="p-band g-tight">
			<div class="p-wrap c-grid">
				<form class="c-form" id="c-form" novalidate>
					<h2 class="p-disp p-h3">Envíanos un mensaje</h2>
					<div class="c-row">
						<label>Nombre<input type="text" name="nombre" autocomplete="name" required maxlength="120" /></label>
						<label><span>Teléfono <small>(opcional)</small></span><input type="tel" name="telefono" autocomplete="tel" maxlength="30" /></label>
					</div>
					<label>Correo electrónico<input type="email" name="email" autocomplete="email" required maxlength="160" /></label>
					<div class="c-row">
						<label><span>Tipo de evento <small>(opcional)</small></span>
							<select name="tipo"><option value="">Elige…</option>
								<?php foreach ( msb_briefing_opciones()['tipo'] as $k => $v ) : ?>
									<option value="<?php echo esc_attr( $k ); ?>"><?php echo esc_html( $v ); ?></option>
								<?php endforeach; ?>
							</select>
						</label>
						<label><span>Fecha <small>(opcional)</small></span><input type="date" name="fecha" /></label>
					</div>
					<label>Mensaje<textarea name="mensaje" rows="5" required maxlength="3000" placeholder="Cuéntanos qué necesitas: tipo de evento, lugar, número de personas…"></textarea></label>
					<label class="c-check"><input type="checkbox" name="privacidad" value="1" required /> <span>He leído y acepto la <a href="<?php echo esc_url( $msb_links['privacidad'] ); ?>" target="_blank" rel="noopener">política de privacidad</a>.</span></label>
					<div class="c-hp" aria-hidden="true"><label>Web<input type="text" name="web" tabindex="-1" autocomplete="off" /></label></div>
					<input type="hidden" name="t0" id="c-t0" value="" />
					<p class="c-msg" id="c-msg" role="status" aria-live="polite"></p>
					<button type="submit" class="p-pill" id="c-send">Enviar mensaje</button>
				</form>

				<aside class="c-side" aria-label="Otras formas de contacto">
					<a class="c-card" href="<?php echo esc_url( $msb_wa ); ?>" target="_blank" rel="noopener"><span>WhatsApp</span><strong><?php echo esc_html( msb_opt( 'whatsapp_label' ) ); ?></strong><small>La forma más rápida.</small></a>
					<a class="c-card" href="<?php echo esc_url( 'tel:' . msb_opt( 'phone' ) ); ?>"><span>Teléfono 24/7</span><strong><?php echo esc_html( msb_opt( 'phone_label' ) ); ?></strong><small>Te atiende nuestro asistente de voz a cualquier hora.</small></a>
					<a class="c-card" href="<?php echo esc_url( 'mailto:' . msb_opt( 'email' ) ); ?>"><span>Correo</span><strong class="c-mail"><?php echo esc_html( msb_opt( 'email' ) ); ?></strong></a>
					<a class="c-card" href="<?php echo esc_url( 'https://www.instagram.com/' . msb_opt( 'instagram' ) . '/' ); ?>" target="_blank" rel="noopener"><span>Instagram</span><strong>@<?php echo esc_html( msb_opt( 'instagram' ) ); ?></strong></a>
					<div class="c-card c-zone"><span>Dónde trabajamos</span><strong>Barcelona y área metropolitana</strong><small>Base en <?php echo esc_html( msb_opt( 'base' ) ); ?>.</small></div>
				</aside>
			</div>
		</section>

	<?php elseif ( 'quienes' === $msb_k ) : ?>

		<section class="p-band g-hero">
			<div class="p-wrap">
				<p class="b-eyebrow">Quiénes somos</p>
				<h1 class="p-disp p-h1">Detrás de cada montaje, una persona que responde.</h1>
				<p class="p-lead">Media Show BCN es producción técnica para eventos en Barcelona: sonido, iluminación, pantallas LED y DJ, con un solo interlocutor de principio a fin.</p>
			</div>
		</section>

		<section class="p-band g-tight">
			<div class="p-wrap">
				<div class="p-facts q-facts">
					<div><b>+15</b><span>años de experiencia en eventos</span></div>
					<div><b>+15</b><span>eventos producidos en España</span></div>
					<div><b>2</b><span>países: Venezuela y España</span></div>
					<div><b>1</b><span>interlocutor para todo tu evento</span></div>
				</div>
			</div>
		</section>

		<section class="p-band p-light">
			<div class="p-wrap p-split">
				<?php echo $msb_img( 238, 'large', array( 'alt' => 'Sistema de sonido y truss de Media Show BCN montados en una sala', 'sizes' => '(max-width: 760px) 100vw, 50vw' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				<div>
					<h2 class="p-disp p-h2">Una idea, una persona y más de 15 años de oficio.</h2>
					<p class="p-lead">Media Show BCN nace hace casi dos años de la mano de <strong>Félix Orlando Castillo Switzer</strong>. Félix tuvo la idea, diseña cada propuesta y está en sala el día del evento: monta, prueba y opera el equipo.</p>
					<p class="p-lead">Félix lleva más de 15 años trabajando en eventos, en Venezuela y en España. En España ya hemos producido más de 15 eventos, y trabajamos de forma habitual con <strong>Afterlife</strong>.</p>
				</div>
			</div>
		</section>

		<section class="p-band">
			<div class="p-wrap">
				<h2 class="p-disp p-h2">Cómo lo hacemos.</h2>
				<div class="q-values">
					<div><h3>Un solo interlocutor</h3><p>Hablas con la misma persona desde el presupuesto hasta el desmontaje. Sin intermediarios.</p></div>
					<div><h3>Técnico en sala</h3><p>Llegamos antes, probamos todo y nos quedamos hasta el final. Si algo cambia, lo resolvemos en el momento.</p></div>
					<div><h3>Presupuesto en 24 horas</h3><p>Precio cerrado y claro, sin sorpresas el día del evento.</p></div>
					<div><h3>Tu evento en 3D</h3><p>Antes de reservar puedes ver tu montaje en un render 3D hecho sobre tu espacio.</p></div>
				</div>
				<div class="p-ctas p-left">
					<a class="p-pill" href="<?php echo esc_url( $msb_presu ); ?>">Pedir presupuesto</a>
					<?php if ( msb_pagina_url( 'como' ) ) : ?><a class="p-more" href="<?php echo esc_url( msb_pagina_url( 'como' ) ); ?>">Ver cómo trabajamos ›</a><?php endif; ?>
				</div>
			</div>
		</section>

	<?php elseif ( 'como' === $msb_k ) : ?>

		<section class="p-band g-hero">
			<div class="p-wrap">
				<p class="b-eyebrow">Cómo trabajamos</p>
				<h1 class="p-disp p-h1">Así trabajamos contigo.</h1>
				<p class="p-lead">De tu primer mensaje al último cable recogido. Estos son los pasos, lo que conviene tener a mano y las preguntas que más nos hacen.</p>
			</div>
		</section>

		<section class="p-band g-tight">
			<div class="p-wrap">
				<ol class="w-steps">
					<li><b>1</b><h3>Nos cuentas tu evento</h3><p>Con el <a href="<?php echo esc_url( $msb_presu ); ?>">formulario de presupuesto</a>, por WhatsApp o por teléfono: fecha, lugar, personas y qué te imaginas.</p></li>
					<li><b>2</b><h3>Presupuesto en 24 horas</h3><p>Te enviamos un precio cerrado con el equipo, las horas y el personal. Si tienes dudas, lo ajustamos contigo.</p></li>
					<li><b>3</b><h3>Render 3D, si lo quieres</h3><p>Hacemos una imagen de tu montaje sobre la foto o el plano de tu espacio para que lo veas antes de decidir.</p></li>
					<li><b>4</b><h3>Reservas la fecha</h3><p>Con el <?php echo esc_html( (float) msb_opt( 'deposit' ) ); ?> % la fecha es tuya. El resto se paga antes del evento.</p></li>
					<li><b>5</b><h3>Montamos y probamos</h3><p>Llegamos con tiempo, montamos y hacemos la prueba de sonido y luces antes de que entre nadie.</p></li>
					<li><b>6</b><h3>Técnico en sala y recogida</h3><p>Un técnico opera todo durante el evento. Al terminar, desmontamos y dejamos el espacio como estaba.</p></li>
				</ol>
			</div>
		</section>

		<section class="p-band p-light">
			<div class="p-wrap">
				<h2 class="p-disp p-h2">Consejos antes de contratar.</h2>
				<p class="p-lead">Con estos datos te damos un presupuesto exacto a la primera.</p>
				<div class="q-values w-tips">
					<div><h3>Horario de montaje</h3><p>Pregunta al espacio a qué hora se puede montar y a qué hora hay que dejarlo libre.</p></div>
					<div><h3>Corriente disponible</h3><p>Averigua si hay enchufes cerca del escenario o un cuadro eléctrico. Si no lo sabes, lo revisamos nosotros.</p></div>
					<div><h3>Acceso para la carga</h3><p>Planta baja, ascensor de carga o escaleras: cambia el tiempo de montaje.</p></div>
					<div><h3>Altura del techo</h3><p>Decide qué luces y qué estructuras caben. Con una foto del espacio nos basta.</p></div>
					<div><h3>Personas y formato</h3><p>No es lo mismo 80 personas sentadas que 200 de pie. El equipo se calcula con eso.</p></div>
					<div><h3>Reserva con tiempo</h3><p>Las fechas de bodas, verano y diciembre se llenan antes. Bloquear la fecha te asegura el equipo.</p></div>
				</div>
			</div>
		</section>

		<section class="p-band">
			<div class="p-wrap w-faq-wrap">
				<h2 class="p-disp p-h2">Preguntas frecuentes.</h2>
				<div class="w-faq">
					<?php foreach ( $msb_faq as $i => $q ) : ?>
						<details<?php echo 0 === $i ? ' open' : ''; ?>><summary><?php echo esc_html( $q[0] ); ?></summary><p><?php echo esc_html( $q[1] ); ?></p></details>
					<?php endforeach; ?>
				</div>
				<p class="p-note">Lee también nuestras <a href="<?php echo esc_url( $msb_links['condiciones'] ); ?>">condiciones de reserva</a>.</p>
			</div>
		</section>

		<section class="p-band p-light">
			<div class="p-wrap p-split">
				<?php echo $msb_img( 104, 'large', array( 'alt' => 'Render 3D de un evento sobre la foto del espacio del cliente', 'sizes' => '(max-width: 760px) 100vw, 50vw' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
				<div>
					<h2 class="p-disp p-h2">Ve tu evento en 3D antes de reservarlo.</h2>
					<p class="p-lead">Mándanos una foto o el plano de tu espacio y te preparamos un render con el montaje propuesto: altavoces, luces, pantallas y escenario en su sitio.</p>
					<div class="p-ctas p-left">
						<a class="p-pill" href="<?php echo esc_url( add_query_arg( 'render', '1', $msb_presu ) ); ?>">Quiero mi render 3D</a>
						<a class="p-more" href="<?php echo esc_url( $msb_wa ); ?>" target="_blank" rel="noopener">Preguntar por WhatsApp ›</a>
					</div>
				</div>
			</div>
		</section>

	<?php else : ?>
		<?php
		$msb_g     = msb_galeria();
		$msb_fotos = msb_galeria_fotos();
		?>
		<section class="p-band g-hero">
			<div class="p-wrap">
				<p class="b-eyebrow">Galería</p>
				<h1 class="p-disp p-h1">Así montamos.</h1>
				<p class="p-lead">Equipo real, montado y probado por nosotros. Desliza para ver más.</p>
			</div>
		</section>

		<section class="p-band g-tight">
			<div class="p-wrap">
				<?php if ( $msb_g['embed'] ) : ?>
					<div class="g-video"><iframe src="<?php echo esc_url( $msb_g['embed'] ); ?>" title="Vídeo de Media Show BCN" allowfullscreen loading="lazy"></iframe></div>
				<?php elseif ( $msb_g['mp4'] ) : ?>
					<div class="g-video"><video controls preload="metadata" src="<?php echo esc_url( $msb_g['video'] ); ?>"></video></div>
				<?php endif; ?>
				<?php if ( $msb_fotos ) : ?>
					<div class="g-car" aria-roledescription="carrusel" aria-label="Fotos de nuestros montajes">
						<div class="g-track" id="g-track" tabindex="0">
							<?php foreach ( $msb_fotos as $i => $f ) : ?>
								<figure class="g-slide" aria-label="<?php echo esc_attr( ( $i + 1 ) . ' de ' . count( $msb_fotos ) ); ?>">
									<img src="<?php echo esc_url( $f['src'] ); ?>"<?php echo $f['srcset'] ? ' srcset="' . esc_attr( $f['srcset'] ) . '" sizes="(max-width: 760px) 92vw, 1100px"' : ''; ?> alt="<?php echo esc_attr( $f['alt'] ); ?>" <?php echo 0 === $i ? 'fetchpriority="high"' : 'loading="lazy"'; ?> />
								</figure>
							<?php endforeach; ?>
						</div>
						<div class="g-ctrl">
							<button type="button" class="g-btn" id="g-prev" aria-label="Foto anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
							<span class="g-count" id="g-count" aria-live="polite">1 / <?php echo count( $msb_fotos ); ?></span>
							<button type="button" class="g-btn" id="g-next" aria-label="Foto siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
						</div>
					</div>
					<div class="g-thumbs" aria-label="Elegir foto">
						<?php foreach ( $msb_fotos as $i => $f ) : ?>
							<button type="button" data-i="<?php echo (int) $i; ?>" aria-label="<?php echo esc_attr( 'Ver foto ' . ( $i + 1 ) ); ?>"><img src="<?php echo esc_url( $f['src'] ); ?>"<?php echo $f['srcset'] ? ' srcset="' . esc_attr( $f['srcset'] ) . '" sizes="160px"' : ''; ?> alt="" loading="lazy" /></button>
						<?php endforeach; ?>
					</div>
				<?php endif; ?>
				<div class="p-ctas">
					<a class="p-pill" href="<?php echo esc_url( $msb_presu ); ?>">Pedir presupuesto</a>
					<a class="p-more" href="<?php echo esc_url( 'https://www.instagram.com/' . msb_opt( 'instagram' ) . '/' ); ?>" target="_blank" rel="noopener">Más en Instagram ›</a>
				</div>
			</div>
		</section>

	<?php endif; ?>

	<?php if ( 'como' !== $msb_k ) : ?>
		<section class="p-band p-light g-cta">
			<div class="p-wrap p-center">
				<h2 class="p-disp p-h2">¿Tienes un evento en mente?</h2>
				<p class="p-lead">Cuéntanoslo en dos minutos y te enviamos el presupuesto cerrado en menos de 24 horas.</p>
				<div class="p-ctas">
					<a class="p-pill" href="<?php echo esc_url( $msb_presu ); ?>">Pedir presupuesto</a>
					<a class="p-more" href="<?php echo esc_url( $msb_wa ); ?>" target="_blank" rel="noopener">Escribir por WhatsApp ›</a>
				</div>
			</div>
		</section>
	<?php endif; ?>
	</main>

	<?php msb_p_footer(); ?>
	<?php wp_footer(); ?>
</body>
</html>
