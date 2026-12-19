<?php
/**
 * Plantilla de la página «Pedir presupuesto»: briefing del evento por pasos con resumen en vivo.
 */

defined( 'ABSPATH' ) || exit;

$GLOBALS['msb_landing'] = true;
$msb_cat    = msb_catalog();
$msb_op     = msb_briefing_opciones();
$msb_links  = msb_legal_links();
$msb_hours  = (int) msb_opt( 'included_hours' );
$msb_xhour  = (float) msb_opt( 'extra_hour' );
$msb_rprice = msb_render_precio();
$msb_pack   = isset( $_GET['pack'] ) ? (int) $_GET['pack'] : 0; // phpcs:ignore WordPress.Security.NonceVerification
$msb_render = ! empty( $_GET['render'] ); // phpcs:ignore WordPress.Security.NonceVerification
$msb_eur    = function ( $v ) {
	return number_format( (float) $v, 0, ',', '.' ) . ' €';
};
$msb_radios = function ( $name, $opts, $required = false, $checked = '' ) {
	foreach ( $opts as $k => $label ) {
		printf(
			'<label class="b-chip"><input type="radio" name="%1$s" value="%2$s"%3$s%4$s /><span>%5$s</span></label>',
			esc_attr( $name ),
			esc_attr( $k ),
			$required ? ' required' : '',
			$checked === $k ? ' checked' : '',
			esc_html( $label )
		);
	}
};
$msb_checks = function ( $name, $opts ) {
	foreach ( $opts as $k => $label ) {
		printf( '<label class="b-chip"><input type="checkbox" name="%1$s[]" value="%2$s" /><span>%3$s</span></label>', esc_attr( $name ), esc_attr( $k ), esc_html( $label ) );
	}
};
$msb_select = function ( $name, $opts, $id ) {
	printf( '<select name="%1$s" id="%2$s"><option value="">Elige…</option>', esc_attr( $name ), esc_attr( $id ) );
	foreach ( $opts as $k => $label ) {
		printf( '<option value="%1$s">%2$s</option>', esc_attr( $k ), esc_html( $label ) );
	}
	echo '</select>';
};
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
	<meta name="theme-color" content="#0A0A0A" />
	<?php wp_head(); ?>
</head>
<body <?php body_class( 'msb-app msb-presu' ); ?>>
<?php wp_body_open(); ?>
	<a class="skip-link" href="#briefing">Saltar al formulario</a>
	<?php msb_p_header( false ); ?>

	<main id="main">
		<section class="p-band b-hero">
			<div class="p-wrap">
				<p class="b-eyebrow">Presupuesto a medida</p>
				<h1 class="p-disp p-h1 b-h1">Cuéntanos tu evento.<br />Nosotros nos encargamos del resto.</h1>
				<p class="p-lead">Rellena el briefing en unos minutos. Te enviamos un presupuesto cerrado en menos de 24 horas y, si lo pides, el render 3D de tu montaje.</p>
				<ul class="b-promise">
					<li><b>24 h</b><span>Presupuesto cerrado</span></li>
					<li><b>1</b><span>Interlocutor para todo lo técnico</span></li>
					<li><b>3D</b><span>Render de tu evento, si lo quieres</span></li>
				</ul>
			</div>
		</section>

		<section class="b-main" id="briefing" aria-label="Briefing del evento">
			<div class="p-wrap b-grid">
				<form class="b-form" id="b-form" novalidate>
					<ol class="b-steps" aria-label="Pasos del briefing">
						<li class="is-on"><button type="button" data-go="0"><b>1</b><span>Evento</span></button></li>
						<li><button type="button" data-go="1"><b>2</b><span>Espacio</span></button></li>
						<li><button type="button" data-go="2"><b>3</b><span>Servicios</span></button></li>
						<li><button type="button" data-go="3"><b>4</b><span>Pack y extras</span></button></li>
						<li><button type="button" data-go="4"><b>5</b><span>Render 3D</span></button></li>
						<li><button type="button" data-go="5"><b>6</b><span>Tus datos</span></button></li>
					</ol>
					<div class="b-bar" aria-hidden="true"><span id="b-bar"></span></div>

					<fieldset class="b-step is-on" data-step="0">
						<legend class="p-disp">¿Qué celebras?</legend>
						<p class="b-help">Elige el tipo de evento. Así sabemos por dónde empezar.</p>
						<div class="b-chips b-chips-lg" role="radiogroup" aria-label="Tipo de evento"><?php $msb_radios( 'tipo', $msb_op['tipo'], true ); ?></div>
						<div class="b-row">
							<label class="b-f">Nombre del evento <i>opcional</i><input name="evento" type="text" maxlength="120" placeholder="Ej.: Cena anual de empresa" /></label>
						</div>
						<div class="b-row b-3">
							<label class="b-f">Fecha *<input name="fecha" type="date" required /></label>
							<label class="b-f">Hora de inicio<input name="hora_inicio" type="time" /></label>
							<label class="b-f">Hora de fin<input name="hora_fin" type="time" /></label>
						</div>
						<label class="b-check"><input type="checkbox" name="flexible" value="1" /> La fecha es flexible</label>
						<div class="b-row">
							<label class="b-f" for="b-personas">Personas: <output id="b-personas-v">100</output></label>
							<div class="b-range"><input id="b-personas" name="personas" type="range" min="10" max="1000" step="10" value="100" /><input type="number" min="1" max="100000" value="100" aria-label="Número de personas" id="b-personas-n" /></div>
						</div>
						<p class="b-label">Formato</p>
						<div class="b-chips" role="radiogroup" aria-label="Formato"><?php $msb_radios( 'formato', $msb_op['formato'] ); ?></div>
					</fieldset>

					<fieldset class="b-step" data-step="1">
						<legend class="p-disp">¿Dónde será?</legend>
						<p class="b-help">Si aún no tenéis espacio, no pasa nada: te ayudamos a valorar opciones.</p>
						<div class="b-row b-2">
							<label class="b-f">Nombre del espacio<input name="lugar" type="text" maxlength="160" placeholder="Hotel, masía, sala…" /></label>
							<label class="b-f">Dirección o municipio *<input name="ciudad" type="text" maxlength="160" required autocomplete="address-level2" placeholder="Barcelona" /></label>
						</div>
						<p class="b-label">Interior o exterior</p>
						<div class="b-chips" role="radiogroup" aria-label="Interior o exterior"><?php $msb_radios( 'ubicacion', $msb_op['ubicacion'] ); ?></div>
						<div class="b-row b-2">
							<label class="b-f">Tipo de espacio<?php $msb_select( 'espacio', $msb_op['espacio'], 'b-espacio' ); ?></label>
							<label class="b-f">Superficie aproximada (m²)<input name="m2" type="number" min="0" max="100000" inputmode="numeric" placeholder="Ej.: 300" /></label>
						</div>
						<div class="b-row b-3">
							<label class="b-f">Altura del techo<?php $msb_select( 'techo', $msb_op['techo'], 'b-techo' ); ?></label>
							<label class="b-f">Acceso para la carga<?php $msb_select( 'carga', $msb_op['carga'], 'b-carga' ); ?></label>
							<label class="b-f">Corriente eléctrica<?php $msb_select( 'corriente', $msb_op['corriente'], 'b-corriente' ); ?></label>
						</div>
						<label class="b-f">¿Cuándo podemos montar?<input name="montaje" type="text" maxlength="160" placeholder="Ej.: desde las 10:00 del mismo día" /></label>
					</fieldset>

					<fieldset class="b-step" data-step="2">
						<legend class="p-disp">¿Qué necesitas?</legend>
						<p class="b-help">Marca todo lo que te encaje. Siempre va un técnico en sala de principio a fin.</p>
						<div class="b-chips b-chips-lg" aria-label="Servicios"><?php $msb_checks( 'servicios', $msb_op['servicios'] ); ?></div>
						<div class="b-sub" data-when="sonido">
							<p class="b-label">Sonido para</p>
							<div class="b-chips"><?php $msb_checks( 'sonido_uso', $msb_op['sonido_uso'] ); ?></div>
						</div>
						<div class="b-sub" data-when="microfonia">
							<label class="b-f b-short">¿Cuántos micros inalámbricos?<input name="micros" type="number" min="1" max="20" value="2" /></label>
						</div>
						<div class="b-sub" data-when="luz">
							<p class="b-label">Iluminación para</p>
							<div class="b-chips"><?php $msb_checks( 'luz_uso', $msb_op['luz_uso'] ); ?></div>
						</div>
						<div class="b-sub" data-when="led proyeccion">
							<p class="b-label">En pantalla quieres mostrar</p>
							<div class="b-chips"><?php $msb_checks( 'led_uso', $msb_op['led_uso'] ); ?></div>
						</div>
						<div class="b-sub" data-when="efectos">
							<p class="b-label">Efectos</p>
							<div class="b-chips"><?php $msb_checks( 'efectos', $msb_op['efectos'] ); ?></div>
						</div>
					</fieldset>

					<fieldset class="b-step" data-step="3">
						<legend class="p-disp">Tu punto de partida</legend>
						<p class="b-help">Elige un pack para tener precio de referencia, o deja que te recomendemos. <?php echo esc_html( $msb_hours ); ?> horas de servicio, montaje y desmontaje incluidos.</p>
						<div class="b-packs" role="radiogroup" aria-label="Pack">
							<label class="b-pack"><input type="radio" name="pack" value="0"<?php checked( 0 === $msb_pack || ! in_array( $msb_pack, wp_list_pluck( $msb_cat['packs'], 'id' ), true ) ); ?> data-price="0" data-name="Que nos recomendéis" /><span><strong>Recomendadme</strong><small>Os cuento el evento y me proponéis lo mejor.</small></span></label>
							<?php foreach ( $msb_cat['packs'] as $p ) : ?>
								<label class="b-pack">
									<input type="radio" name="pack" value="<?php echo esc_attr( $p['id'] ); ?>"<?php checked( $msb_pack, $p['id'] ); ?> data-price="<?php echo esc_attr( $p['price'] ); ?>" data-name="<?php echo esc_attr( $p['name'] ); ?>" />
									<span>
										<?php if ( $p['img'] ) : ?><img src="<?php echo esc_url( $p['img'] ); ?>" alt="" width="160" height="160" loading="lazy" /><?php endif; ?>
										<strong><?php echo esc_html( $p['name'] ); ?></strong>
										<small><?php echo esc_html( null === $p['max'] ? 'Más de 200 personas' : $p['min'] . '–' . $p['max'] . ' personas' ); ?></small>
										<em><?php echo $p['from'] ? 'desde ' : ''; ?><?php echo esc_html( $msb_eur( $p['price'] ) ); ?></em>
									</span>
								</label>
							<?php endforeach; ?>
						</div>
						<?php if ( $msb_cat['extras'] ) : ?>
							<details class="b-more">
							<summary>Añadir extras y servicios a la carta <i>opcional · <?php echo esc_html( count( $msb_cat['extras'] ) ); ?> opciones</i></summary>
							<div class="b-extras">
								<?php foreach ( $msb_cat['extras'] as $x ) : ?>
									<div class="b-extra">
										<?php if ( $x['img'] ) : ?><img src="<?php echo esc_url( $x['img'] ); ?>" alt="" width="56" height="56" loading="lazy" /><?php else : ?><span class="b-noimg" aria-hidden="true"></span><?php endif; ?>
										<div><strong><?php echo esc_html( $x['name'] ); ?></strong><small><?php echo null !== $x['price'] ? esc_html( $msb_eur( $x['price'] ) . ' / ud.' ) : 'Precio a consultar'; ?></small></div>
										<div class="b-qty"><button type="button" data-q="-1" aria-label="<?php echo esc_attr( 'Quitar ' . $x['name'] ); ?>">−</button><input type="number" name="extras[<?php echo esc_attr( $x['id'] ); ?>]" value="0" min="0" max="<?php echo esc_attr( $x['max'] ); ?>" data-price="<?php echo esc_attr( null === $x['price'] ? 0 : $x['price'] ); ?>" data-name="<?php echo esc_attr( $x['name'] ); ?>" aria-label="<?php echo esc_attr( 'Unidades de ' . $x['name'] ); ?>" /><button type="button" data-q="1" aria-label="<?php echo esc_attr( 'Añadir ' . $x['name'] ); ?>">+</button></div>
									</div>
								<?php endforeach; ?>
							</div>
							</details>
						<?php endif; ?>
						<label class="b-f b-short">Horas extra de servicio (<?php echo esc_html( $msb_eur( $msb_xhour ) ); ?>/h)<input name="horas_extra" type="number" min="0" max="12" value="0" /></label>
					</fieldset>

					<fieldset class="b-step" data-step="4">
						<legend class="p-disp">Tu evento en 3D</legend>
						<p class="b-help">Montamos tu evento en 3D sobre tu espacio: escenario, luces, sonido y pantallas en su sitio. Lo ves antes de reservar y lo ajustamos contigo.</p>
						<label class="b-render">
							<input type="checkbox" name="render" value="1"<?php checked( $msb_render ); ?> data-price="<?php echo esc_attr( $msb_rprice ); ?>" />
							<span>
								<strong>Quiero la propuesta con render 3D</strong>
								<small>Plano, render y presupuesto en PDF.<?php if ( $msb_rprice > 0 ) : ?> <?php echo esc_html( $msb_eur( $msb_rprice ) ); ?>, que se descuentan de la reserva si contratas en los 30 días siguientes.<?php endif; ?></small>
							</span>
						</label>
						<label class="b-f">Enlace a fotos o plano del espacio <i>opcional</i><input name="enlace" type="url" maxlength="400" placeholder="Google Drive, WeTransfer, Dropbox…" /></label>
						<p class="b-help b-small">¿Las tienes en el móvil? Mándalas por WhatsApp después de enviar el briefing.</p>
						<label class="b-f">Estilo, colores de marca o ideas <i>opcional</i><textarea name="ideas" rows="4" maxlength="1500" placeholder="Ej.: luz cálida, logo en pantalla, look elegante en negro y dorado…"></textarea></label>
					</fieldset>

					<fieldset class="b-step" data-step="5">
						<legend class="p-disp">¿A quién enviamos el presupuesto?</legend>
						<div class="b-row b-2">
							<label class="b-f">Nombre *<input name="nombre" type="text" required autocomplete="name" maxlength="120" /></label>
							<label class="b-f">Empresa <i>opcional</i><input name="empresa" type="text" autocomplete="organization" maxlength="160" /></label>
						</div>
						<div class="b-row b-2">
							<label class="b-f">Correo electrónico *<input name="email" type="email" required autocomplete="email" maxlength="160" /></label>
							<label class="b-f">Teléfono *<input name="telefono" type="tel" required autocomplete="tel" maxlength="30" /></label>
						</div>
						<p class="b-label">¿Cómo prefieres que te contactemos?</p>
						<div class="b-chips" role="radiogroup" aria-label="Forma de contacto"><?php $msb_radios( 'contacto', $msb_op['contacto'], false, 'whatsapp' ); ?></div>
						<div class="b-row b-3">
							<label class="b-f">Mejor horario<input name="horario" type="text" maxlength="80" placeholder="Ej.: mañanas" /></label>
							<label class="b-f">Presupuesto previsto<?php $msb_select( 'rango', $msb_op['rango'], 'b-rango' ); ?></label>
							<label class="b-f">¿Cómo nos conociste?<?php $msb_select( 'origen', $msb_op['origen'], 'b-origen' ); ?></label>
						</div>
						<label class="b-f">¿Algo más que debamos saber?<textarea name="comentarios" rows="4" maxlength="2000"></textarea></label>
						<label class="b-check"><input type="checkbox" name="privacidad" value="1" required /> He leído la <a href="<?php echo esc_url( $msb_links['privacidad'] ); ?>" target="_blank" rel="noopener">política de privacidad</a> y acepto que guardéis mis datos para preparar el presupuesto. *</label>
						<label class="b-hp" aria-hidden="true">Web<input name="web" type="text" tabindex="-1" autocomplete="off" /></label>
						<input type="hidden" name="t0" id="b-t0" value="0" />
					</fieldset>

					<p class="b-msg" id="b-msg" role="alert"></p>
					<div class="b-nav">
						<button type="button" class="p-pill p-ghost" id="b-prev" hidden>‹ Atrás</button>
						<button type="button" class="p-pill" id="b-next">Siguiente ›</button>
						<button type="submit" class="p-pill" id="b-send" hidden>Enviar y recibir mi presupuesto</button>
					</div>
				</form>

				<aside class="b-side" aria-label="Resumen de tu evento">
					<div class="b-card">
						<p class="b-label">Tu evento</p>
						<dl class="b-sum" id="b-sum"><div><dt>Tipo</dt><dd>—</dd></div></dl>
						<div class="b-est">
							<span>Estimación orientativa</span>
							<strong id="b-est">A medida</strong>
							<small id="b-est-note">Elige un pack para ver un precio de referencia. Precios sin IVA.</small>
						</div>
						<p class="b-small">Respuesta en menos de 24 horas. Sin compromiso.</p>
					</div>
					<div class="b-alt">
						<p>¿Prefieres hablarlo?</p>
						<a class="p-pill p-ghost p-md" href="<?php echo esc_url( 'https://wa.me/' . msb_opt( 'whatsapp' ) . '?text=' . rawurlencode( 'Hola Media Show BCN, quiero un presupuesto para mi evento.' ) ); ?>" target="_blank" rel="noopener">WhatsApp</a>
						<a class="p-pill p-ghost p-md" href="<?php echo esc_url( 'tel:' . msb_opt( 'phone' ) ); ?>">Llamar</a>
					</div>
				</aside>

				<div class="b-done" id="b-done" hidden tabindex="-1">
					<p class="b-eyebrow">Solicitud recibida · <span id="b-ref"></span></p>
					<h2 class="p-disp p-h2">Gracias. Ya estamos con tu evento.</h2>
					<p class="p-lead" id="b-done-msg"></p>
					<p class="p-lead">Te hemos enviado una copia por correo. Si quieres adelantar fotos del espacio o alguna idea, escríbenos.</p>
					<div class="p-ctas p-left">
						<a class="p-pill" id="b-wa" href="#" target="_blank" rel="noopener">Seguir por WhatsApp</a>
						<a class="p-more" href="<?php echo esc_url( home_url( '/' ) ); ?>">Volver al inicio ›</a>
					</div>
				</div>
			</div>
		</section>
	</main>

	<?php msb_p_footer(); ?>
<?php wp_footer(); ?>
</body>
</html>
