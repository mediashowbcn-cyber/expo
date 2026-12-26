<?php
/**
 * Privacidad del formulario de anunciantes de FOCO (/revista/?privacidad=1).
 */
defined( 'ABSPATH' ) || exit;
$b = MSB_URL . 'assets/foco/';
$u = get_permalink();
?><!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacidad · FOCO</title><meta name="robots" content="noindex">
<style>@font-face{font-family:"Bebas Neue";src:url(<?php echo esc_url( $b ); ?>fonts/bebas-neue.woff2) format("woff2");font-display:swap}@font-face{font-family:"Work Sans";src:url(<?php echo esc_url( $b ); ?>fonts/work-sans.woff2) format("woff2");font-weight:300 800;font-display:swap}
body{margin:0;font-family:"Work Sans",sans-serif;background:#0A0A0A;color:#F4F0E8;line-height:1.6}main{width:min(720px,100% - 40px);margin:0 auto;padding:80px 0}h1{font-family:"Bebas Neue";font-weight:400;font-size:64px;line-height:.9;margin:0 0 20px}a{color:#E65837}</style></head>
<body><main><h1>Información sobre <span style="color:#E65837">privacidad</span></h1>
<p><b>Responsable:</b> Media Show BCN · Carrer de Còrsega 284, Barcelona · info@mediashowbcn.com.</p>
<p><b>Finalidad:</b> responder a tu solicitud de información sobre publicidad, patrocinio o distribución de la revista FOCO y, si nos lo pides, enviarte propuestas comerciales.</p>
<p><b>Legitimación:</b> tu consentimiento al enviar el formulario.</p>
<p><b>Conservación:</b> mientras dure la relación comercial o hasta que pidas su supresión.</p>
<p><b>Destinatarios:</b> no cedemos tus datos a terceros. Se guardan en la web de Media Show BCN; nuestro proveedor de alojamiento actúa como encargado del tratamiento.</p>
<p><b>Derechos:</b> puedes acceder, rectificar, suprimir u oponerte escribiendo a info@mediashowbcn.com. También puedes reclamar ante la Agencia Española de Protección de Datos.</p>
<p><a href="<?php echo esc_url( $u ); ?>">← Volver a FOCO</a></p></main></body></html>
