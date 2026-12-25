<?php
/**
 * FOCO, la revista de Media Show BCN, en /revista/. Diseño propio de la revista.
 */
defined( 'ABSPATH' ) || exit;
$b    = MSB_URL . 'assets/foco/';
$u    = home_url( '/revista/anunciate/' );
$priv = add_query_arg( 'privacidad', '1', home_url( '/revista/' ) );
$app  = home_url( '/revista/app/' );
$vid  = home_url( '/revista/app/vid/' ); // el vídeo está en el plugin «FOCO · Recursos de la app»
$adc  = msb_opt( 'adsense_client' );
$ads  = msb_opt( 'adsense_slot' );
$wa   = 'https://wa.me/34615782087?text=' . rawurlencode( 'Hola, quiero anunciar mi marca en la web de FOCO' );
/* Hueco publicitario: Google AdSense si hay códigos; si no, «Tu marca, aquí». */
$hueco = function ( $id ) use ( $adc, $ads, $wa ) {
	echo '<aside class="adslot" aria-label="Publicidad"><div class="wrap"><span class="adtag">Publicidad</span>';
	if ( $adc && $ads ) {
		echo '<ins class="adsbygoogle" style="display:block" data-ad-client="' . esc_attr( $adc ) . '" data-ad-slot="' . esc_attr( $ads ) . '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
	} else {
		echo '<div class="adph" id="' . esc_attr( $id ) . '"><div><strong>Tu marca, aquí</strong><p>Este espacio está libre. Lo ven quienes buscan dónde salir en Barcelona.</p></div>'
			. '<div class="adbtns"><a class="btn p" href="#contacto" data-interes="Otra cosa">Reservar este espacio</a><a class="btn" href="' . esc_url( $wa ) . '" rel="noopener">WhatsApp 615 78 20 87</a></div></div>';
	}
	echo '</div></aside>';
};
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>FOCO · La revista de la noche de Barcelona · Anúnciate</title>
<meta name="claude:search" content="Web y landing de FOCO, revista gratuita en papel sobre la noche de Barcelona. Se hojea la revista página a página con los espacios publicitarios marcados, se calcula el precio de un anuncio y se pide información para anunciarse. Diseño oscuro con naranja y tipografía condensada, al estilo de un media kit interactivo.">
<meta name="description" content="FOCO es la revista trimestral y gratuita de la noche de Barcelona: 48 páginas, 5.000 ejemplares en hoteles, salas y bares. Hojea el Nº 01 y calcula tu anuncio.">
<link rel="canonical" href="<?php echo esc_url( $u ); ?>">
<meta name="theme-color" content="#0A0A0A">
<?php msb_adsense_meta(); ?>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="FOCO">

<link rel="icon" href="<?php echo esc_url( $b ); ?>icons/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="<?php echo esc_url( $b ); ?>icons/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES">
<meta property="og:title" content="FOCO · La noche de Barcelona, bajo el foco">
<meta property="og:description" content="Revista trimestral y gratuita: 48 páginas, 5.000 ejemplares. Hojea el Nº 01 y anúnciate.">
<meta property="og:image" content="<?php echo esc_url( $b ); ?>img/og.jpg"><meta property="og:url" content="<?php echo esc_url( $u ); ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="<?php echo esc_url( $b ); ?>fonts/bebas-neue.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="<?php echo esc_url( $b ); ?>fonts/work-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="<?php echo esc_url( $b ); ?>img/portada-720.webp" as="image" media="(max-width: 720px)">
<link rel="preload" href="<?php echo esc_url( $b ); ?>img/portada-1280.webp" as="image" media="(min-width: 721px)">
<script type="application/ld+json">{"@context": "https://schema.org", "@type": "Periodical", "name": "FOCO", "description": "La revista trimestral y gratuita de la noche de Barcelona.", "inLanguage": "es", "url": "<?php echo esc_url( $u ); ?>", "image": "<?php echo esc_url( $b ); ?>img/og.jpg", "publisher": {"@type": "Organization", "name": "Media Show BCN", "email": "info@mediashowbcn.com", "telephone": "+34 615 78 20 87", "address": {"@type": "PostalAddress", "streetAddress": "Carrer de Còrsega 284", "addressLocality": "Barcelona", "addressCountry": "ES"}}}</script>
<style>
@font-face{font-family:"Bebas Neue";src:url(<?php echo esc_url( $b ); ?>fonts/bebas-neue.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Work Sans";src:url(<?php echo esc_url( $b ); ?>fonts/work-sans.woff2) format("woff2");font-weight:300 800;font-display:swap}
:root{--n:#0A0A0A;--o:#E65837;--c:#F4F0E8;--g:#A7A49B;--l:#2A2926;--s:#161513;--r:14px}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{font-family:"Work Sans",system-ui,sans-serif;background:var(--n);color:var(--c);font-size:16px;line-height:1.55;overflow-x:hidden}
img{max-width:100%;height:auto;display:block}
a{color:inherit}
.d,h1,h2,h3{font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;line-height:.92;letter-spacing:.01em}
.o{color:var(--o)} .m{color:var(--g)}
.lab{font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase}
.wrap{width:min(1120px,100% - 40px);margin-inline:auto}
section{padding:72px 0}
h2{font-size:clamp(44px,9vw,88px);margin:10px 0 18px}
.lead{font-size:clamp(17px,2.4vw,20px);max-width:640px;color:#E6E1D6}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 22px;border-radius:999px;font-weight:600;text-decoration:none;border:1.5px solid var(--c);cursor:pointer;font-size:15px;background:none;color:var(--c);transition:transform .15s,background .2s}
.btn:active{transform:scale(.97)}
.btn.p{background:var(--o);border-color:var(--o);color:var(--n)}
.btn:focus-visible,button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid var(--o);outline-offset:3px}
.logo{font-family:"Bebas Neue";font-size:34px;display:inline-flex;align-items:center;line-height:.8;letter-spacing:0}
.logo i{display:inline-block;width:.62em;height:.62em;border-radius:50%;background:var(--o);margin:0 .035em}
/* header */
header{position:fixed;inset:0 0 auto;z-index:20;background:rgba(10,10,10,.72);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,255,255,.06);padding-top:env(safe-area-inset-top)}
header .wrap{display:flex;align-items:center;justify-content:space-between;height:60px}
header nav{display:flex;gap:22px} header nav a{text-decoration:none;font-size:14px;font-weight:500;opacity:.85}
header .btn{min-height:38px;padding:0 16px;font-size:13px}
@media (max-width:820px){header nav{display:none}}
/* hero */
.hero{position:relative;min-height:100svh;display:flex;align-items:flex-end;padding:120px 0 56px;overflow:hidden}
.hero picture,.hero picture img,.hero .hv{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 60%}
.hero .hv{opacity:0;transition:opacity 1.2s}.hero .hv.on{opacity:1}
.hero .wrap>div>*{animation:up .9s cubic-bezier(.2,.7,.2,1) both}.hero .wrap>div>:nth-child(2){animation-delay:.12s}.hero .wrap>div>:nth-child(3){animation-delay:.24s}.hero .wrap>div>:nth-child(4){animation-delay:.36s}
.hero .cover{animation:cov 1.1s .3s cubic-bezier(.2,.7,.2,1) both}
@keyframes up{from{opacity:0;transform:translateY(28px)}}
@keyframes cov{from{opacity:0;transform:rotate(9deg) translateY(40px)}}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,10,.55) 0%,rgba(10,10,10,.15) 35%,rgba(10,10,10,.85) 75%,var(--n) 100%)}
.hero .wrap{position:relative;z-index:2;display:grid;gap:36px;align-items:end}
.hero h1{font-size:clamp(64px,15vw,150px);line-height:.84}
.hero .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.hero .cta .app{border-color:var(--o);color:var(--o);background:rgba(10,10,10,.72)}
@media (max-width:560px){.hero .cta .btn{flex:1 1 100%}}
.cover{width:min(260px,60vw);transform:rotate(4deg);border-radius:4px;box-shadow:0 30px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08);justify-self:center}
@media (min-width:900px){.hero .wrap{grid-template-columns:1.3fr .7fr}.cover{width:320px}}
/* datos */
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:28px 18px;margin-top:34px}
@media (min-width:800px){.stats{grid-template-columns:repeat(5,1fr)}}
.stat{border-top:1px solid var(--l);padding-top:12px} .stat .d{font-size:clamp(54px,10vw,78px);color:var(--o)}
/* visor */
#revista{background:#111}
.vbar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:16px}
.switch{display:inline-flex;align-items:center;gap:10px;font-size:14px;font-weight:600;cursor:pointer;user-select:none}
.switch input{appearance:none;width:46px;height:26px;border-radius:99px;background:var(--l);position:relative;cursor:pointer;transition:.2s}
.switch input:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:var(--c);transition:.2s}
.switch input:checked{background:var(--o)} .switch input:checked:after{left:23px}
.viewer{position:relative;max-width:min(1060px,calc((100svh - 230px) * 1.294));margin:0 auto}
.track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:6px;box-shadow:0 30px 70px rgba(0,0,0,.5)}
.track::-webkit-scrollbar{display:none}
.pg{flex:0 0 100%;scroll-snap-align:start;position:relative;background:#222;aspect-ratio:780/1205}
.pg img{width:100%;height:100%;object-fit:cover}
.ghost{display:none}
@media (min-width:720px){.pg{flex-basis:50%;scroll-snap-align:none}.track>.pg:nth-child(odd){scroll-snap-align:start}.ghost{display:block;background:transparent}
  .track{box-shadow:none} .pg:not(.ghost){box-shadow:0 20px 50px rgba(0,0,0,.45)}}
.ad{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;background:rgba(230,88,55,.82);border:2px dashed #fff;color:var(--n);opacity:0;transform:scale(.96);transition:.25s;pointer-events:none;border-radius:3px}
.ad em{font-style:normal;font-weight:700;font-size:clamp(10px,1.6vw,14px);line-height:1.25} .ad strong{font-family:"Bebas Neue";font-size:1.9em;font-weight:400}
.show-ads .ad{opacity:1;transform:none}
.nav{position:absolute;top:50%;translate:0 -50%;width:46px;height:46px;border-radius:50%;border:0;background:rgba(10,10,10,.75);color:var(--c);font-size:22px;cursor:pointer;z-index:3}
.nav.prev{left:-8px} .nav.next{right:-8px}
@media (min-width:1150px){.nav.prev{left:-64px}.nav.next{right:-64px}}
.count{text-align:center;margin-top:14px;font-size:14px;color:var(--g)}
.thumbs{display:flex;gap:8px;overflow-x:auto;padding:14px 2px 6px;scrollbar-width:thin}
.th{flex:0 0 58px;border:2px solid transparent;border-radius:4px;background:none;cursor:pointer;position:relative;padding:0;color:var(--c)}
.th img{border-radius:2px;opacity:.75} .th span{font-size:10px}
.th.on{border-color:var(--c)} .th.on img{opacity:1}
.show-ads .th.hasad:after{content:"";position:absolute;top:4px;right:4px;width:10px;height:10px;border-radius:50%;background:var(--o);box-shadow:0 0 0 2px var(--n)}
/* tarjetas */
.cards{display:grid;gap:16px;margin-top:30px}
@media (min-width:760px){.cards.c4{grid-template-columns:repeat(4,1fr)}.cards.c3{grid-template-columns:repeat(3,1fr)}.cards.c5{grid-template-columns:repeat(5,1fr)}}
.card{background:var(--s);border:1px solid var(--l);border-radius:var(--r);padding:22px}
.card h3{font-size:30px;margin-bottom:6px}
/* calculadora */
.calc{display:grid;gap:22px;margin-top:30px}
@media (min-width:900px){.calc{grid-template-columns:1.25fr .75fr;align-items:start}}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1.5px solid var(--l);background:var(--s);color:var(--c);border-radius:999px;padding:10px 14px;font:inherit;font-size:14px;cursor:pointer;min-height:44px}
.chip[aria-pressed=true]{background:var(--c);color:var(--n);border-color:var(--c);font-weight:600}
.seg{display:inline-flex;border:1.5px solid var(--l);border-radius:999px;overflow:hidden}
.seg button{background:none;border:0;color:var(--c);font:inherit;padding:10px 18px;cursor:pointer;min-height:44px}
.seg button[aria-pressed=true]{background:var(--o);color:var(--n);font-weight:700}
.field{margin-top:22px} .field>.lab{display:block;margin-bottom:10px;color:var(--g)}
.check{display:flex;gap:10px;align-items:flex-start;font-size:14px;cursor:pointer} .check input{width:22px;height:22px;accent-color:var(--o);flex:none}
.res{background:var(--c);color:var(--n);border-radius:var(--r);padding:24px;position:sticky;top:80px}
.res .mock{width:120px;aspect-ratio:140/216;background:#fff;border:1px solid #CFC9BD;position:relative;margin-bottom:16px;border-radius:2px}
.res .mock.two{width:200px;aspect-ratio:280/216;background:linear-gradient(90deg,#fff 49.6%,#CFC9BD 49.6% 50.4%,#fff 50.4%)}
.res .mock i{position:absolute;background:var(--o);border-radius:1px;transition:.3s}
.res .total{font-family:"Bebas Neue";font-size:64px;line-height:1;color:var(--o)}
.res table{width:100%;font-size:14px;border-collapse:collapse;margin:12px 0} .res td{padding:5px 0;border-bottom:1px solid #E4E0D8} .res td+td{text-align:right;font-weight:600}
.res .btn{width:100%;margin-top:10px;border-color:var(--n);color:var(--n)} .res .btn.p{color:var(--n)}
/* pasos */
.steps{counter-reset:s;display:grid;gap:14px;margin-top:30px}
@media (min-width:860px){.steps{grid-template-columns:repeat(5,1fr)}}
.step{border-top:2px solid var(--o);padding-top:14px} .step:before{counter-increment:s;content:"0" counter(s);font-family:"Bebas Neue";font-size:46px;color:var(--o);display:block;line-height:1}
.step h3{font-size:28px}
/* tabla */
.tbl{width:100%;border-collapse:collapse;margin-top:26px;font-size:15px}
.tbl th{text-align:left;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--g);font-weight:600;padding:0 10px 10px;border-bottom:1px solid var(--c)}
.tbl td{padding:14px 10px;border-bottom:1px solid var(--l)}
.scroll{overflow-x:auto}
/* form */
form{display:grid;gap:14px;margin-top:26px}
@media (min-width:760px){form{grid-template-columns:1fr 1fr} form .full{grid-column:1/-1}}
label.f{display:grid;gap:6px;font-size:13px;font-weight:600}
input,select,textarea{font:inherit;font-size:16px;color:var(--c);background:var(--s);border:1.5px solid var(--l);border-radius:10px;padding:13px 14px;width:100%}
textarea{min-height:120px;resize:vertical}
.legal{font-size:12px;color:var(--g)}
.hidden{display:none}
/* light */
.light{background:var(--c);color:var(--n)} .light b.o,.light .lab.o{color:#B9401F} .light .m{color:#5F5E5A} .light .card{background:#fff;border-color:#E4E0D8}
.light .stat{border-color:#D9D4C9} .light .tbl td{border-color:#E4E0D8} .light .tbl th{border-color:var(--n);color:#5F5E5A}
footer{padding:48px 0 120px;border-top:1px solid var(--l);font-size:14px}
footer .wrap{display:flex;flex-wrap:wrap;gap:20px;justify-content:space-between;align-items:flex-end}
.ms{mix-blend-mode:lighten;width:120px}
/* barra móvil */
.mbar{position:fixed;left:0;right:0;bottom:0;z-index:30;display:flex;gap:10px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(10,10,10,.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid var(--l)}
.mbar .btn{flex:1;min-height:46px}
@media (min-width:821px){.mbar{display:none} footer{padding-bottom:48px}}
.reveal{opacity:0;transform:translateY(28px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1);transition-delay:var(--dl,0s)} .reveal.in{opacity:1;transform:none}
/* publicidad */
.adslot{padding:28px 0;background:#0F0E0D;border-block:1px solid var(--l)}
.adtag{display:block;font-size:10px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--g);margin-bottom:8px}
.adph{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:center;justify-content:space-between;border:1.5px dashed #4A4843;border-radius:var(--r);padding:22px;background:repeating-linear-gradient(135deg,#141312 0 14px,#171615 14px 28px)}
.adph strong{font-family:"Bebas Neue";font-weight:400;font-size:clamp(34px,6vw,48px);line-height:1;color:var(--o)}
.adph p{color:#CFCAC0;font-size:14px;margin-top:4px;max-width:440px}
.adbtns{display:flex;flex-wrap:wrap;gap:10px}
@media (max-width:560px){.adbtns .btn{flex:1 1 100%}}
.consent{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:40;max-width:520px;margin-inline:auto;background:var(--c);color:var(--n);border-radius:var(--r);padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.5);font-size:14px}
.consent .adbtns{margin-top:12px}.consent .btn{min-height:42px;border-color:var(--n);color:var(--n)}.consent .btn.p{color:var(--n)}
@media (min-width:821px){.consent{bottom:20px}}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important;scroll-behavior:auto!important}.reveal{opacity:1;transform:none}.hero .hv{display:none}}
dialog{border:0;padding:0;background:#000;max-width:100vw;max-height:100svh;width:100vw;height:100svh}
dialog::backdrop{background:rgba(0,0,0,.9)}
dialog .z{overflow:auto;width:100%;height:100%;-webkit-overflow-scrolling:touch} dialog img{width:min(1400px,200vw);max-width:none;margin:auto}
dialog button{position:fixed;top:calc(12px + env(safe-area-inset-top));right:12px;z-index:2}
</style>
</head>
<body>
<header><div class="wrap"><a href="<?php echo esc_url( home_url( '/revista/' ) ); ?>" style="text-decoration:none" aria-label="FOCO, la revista"><span class="logo" role="img" aria-label="FOCO">F<i></i>C<i></i></span></a>
<nav aria-label="Secciones"><a href="#revista">La revista</a><a href="#datos">Datos</a><a href="#formatos">Formatos y precios</a><a href="#como">Cómo publicar</a><a href="#calendario">Calendario</a><a href="<?php echo esc_url( $app ); ?>">App FOCO</a><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Media Show BCN</a></nav>
<a class="btn p" href="#contacto">Anúnciate</a></div></header>

<main>
<section class="hero" id="inicio">
  <picture><source media="(max-width:720px)" srcset="<?php echo esc_url( $b ); ?>img/portada-720.webp"><img src="<?php echo esc_url( $b ); ?>img/portada-1280.webp" alt="" width="1280" height="1908" fetchpriority="high"></picture>
  <video class="hv" id="hv" muted loop playsinline preload="none" poster="<?php echo esc_url( $vid ); ?>noche.jpg" aria-hidden="true" tabindex="-1"><source src="<?php echo esc_url( $vid ); ?>noche.mp4" type="video/mp4"></video>
  <div class="wrap">
    <div><div class="lab o">Nº 01 · Invierno 2027 · Gratis</div>
      <h1>La noche de<br>Barcelona,<br><span class="o">bajo el foco.</span></h1>
      <p class="lead" style="margin-top:18px">La revista trimestral y gratuita de la gente que sale. 48 páginas en papel, 5.000 ejemplares en hoteles, salas y bares. Hecha por la productora que monta el sonido de esa noche.</p>
      <div class="cta"><a class="btn p" href="#revista">Hojear el Nº 01</a><a class="btn app" href="<?php echo esc_url( $app ); ?>">Abrir la app FOCO</a><a class="btn" href="#formatos">Quiero anunciarme</a></div></div>
    <img class="cover" src="<?php echo esc_url( $b ); ?>p/01.webp" width="780" height="1205" alt="Portada de FOCO Nº 01: La ciudad se apaga. Empieza el show.">
  </div>
</section>

<section id="revista"><div class="wrap">
  <div class="lab o">La revista</div><h2>Hojéala <span class="o">entera</span></h2>
  <p class="lead">Desliza para pasar página. Activa «Ver espacios publicitarios» para ver dónde iría tu marca y cuánto cuesta.</p>
  <div class="vbar" style="margin-top:24px"><label class="switch"><input type="checkbox" id="showads"> Ver espacios publicitarios</label>
    <a class="btn" href="https://wa.me/34615782087?text=Hola%2C%20quiero%20el%20PDF%20de%20FOCO%20N%C2%BA%2001" rel="noopener" style="min-height:40px;font-size:13px">Pedir el PDF</a></div>
  <div class="viewer" id="viewer">
    <div class="track" id="track" tabindex="0" aria-label="Páginas de la revista. Usa las flechas del teclado."><div class="pg ghost" aria-hidden="true"></div><figure class="pg" data-n="1"><img src="<?php echo esc_url( $b ); ?>p/01.webp" width="780" height="1205" alt="FOCO Nº 01, página 1" fetchpriority="high" decoding="async"></figure><figure class="pg" data-n="2"><img src="<?php echo esc_url( $b ); ?>p/02.webp" width="780" height="1205" alt="FOCO Nº 01, página 2" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Interior de portada<br><strong>950 €</strong></em></span></figure><figure class="pg" data-n="3"><img src="<?php echo esc_url( $b ); ?>p/03.webp" width="780" height="1205" alt="FOCO Nº 01, página 3" loading="lazy" decoding="async"></figure><figure class="pg" data-n="4"><img src="<?php echo esc_url( $b ); ?>p/04.webp" width="780" height="1205" alt="FOCO Nº 01, página 4" loading="lazy" decoding="async"></figure><figure class="pg" data-n="5"><img src="<?php echo esc_url( $b ); ?>p/05.webp" width="780" height="1205" alt="FOCO Nº 01, página 5" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Página completa<br><strong>750 €</strong></em></span></figure><figure class="pg" data-n="6"><img src="<?php echo esc_url( $b ); ?>p/06.webp" width="780" height="1205" alt="FOCO Nº 01, página 6" loading="lazy" decoding="async"></figure><figure class="pg" data-n="7"><img src="<?php echo esc_url( $b ); ?>p/07.webp" width="780" height="1205" alt="FOCO Nº 01, página 7" loading="lazy" decoding="async"></figure><figure class="pg" data-n="8"><img src="<?php echo esc_url( $b ); ?>p/08.webp" width="780" height="1205" alt="FOCO Nº 01, página 8" loading="lazy" decoding="async"><span class="ad" style="top:72.79%;left:6.82%;width:84.85%;height:20.83%"><em>Faldón<br><strong>240 €</strong></em></span></figure><figure class="pg" data-n="9"><img src="<?php echo esc_url( $b ); ?>p/09.webp" width="780" height="1205" alt="FOCO Nº 01, página 9" loading="lazy" decoding="async"></figure><figure class="pg" data-n="10"><img src="<?php echo esc_url( $b ); ?>p/10.webp" width="780" height="1205" alt="FOCO Nº 01, página 10" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Página completa<br><strong>750 €</strong><br><small>hoy: autopromoción</small></em></span></figure><figure class="pg" data-n="11"><img src="<?php echo esc_url( $b ); ?>p/11.webp" width="780" height="1205" alt="FOCO Nº 01, página 11" loading="lazy" decoding="async"></figure><figure class="pg" data-n="12"><img src="<?php echo esc_url( $b ); ?>p/12.webp" width="780" height="1205" alt="FOCO Nº 01, página 12" loading="lazy" decoding="async"></figure><figure class="pg" data-n="13"><img src="<?php echo esc_url( $b ); ?>p/13.webp" width="780" height="1205" alt="FOCO Nº 01, página 13" loading="lazy" decoding="async"></figure><figure class="pg" data-n="14"><img src="<?php echo esc_url( $b ); ?>p/14.webp" width="780" height="1205" alt="FOCO Nº 01, página 14" loading="lazy" decoding="async"></figure><figure class="pg" data-n="15"><img src="<?php echo esc_url( $b ); ?>p/15.webp" width="780" height="1205" alt="FOCO Nº 01, página 15" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Página completa<br><strong>750 €</strong><br><small>hoy: autopromoción</small></em></span></figure><figure class="pg" data-n="16"><img src="<?php echo esc_url( $b ); ?>p/16.webp" width="780" height="1205" alt="FOCO Nº 01, página 16" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Horóscopo<br><strong>450 €</strong></em></span></figure><figure class="pg" data-n="17"><img src="<?php echo esc_url( $b ); ?>p/17.webp" width="780" height="1205" alt="FOCO Nº 01, página 17" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Horóscopo<br><strong>450 €</strong></em></span></figure><figure class="pg" data-n="18"><img src="<?php echo esc_url( $b ); ?>p/18.webp" width="780" height="1205" alt="FOCO Nº 01, página 18" loading="lazy" decoding="async"></figure><figure class="pg" data-n="19"><img src="<?php echo esc_url( $b ); ?>p/19.webp" width="780" height="1205" alt="FOCO Nº 01, página 19" loading="lazy" decoding="async"><span class="ad" style="top:72.79%;left:8.33%;width:84.85%;height:20.83%"><em>Faldón<br><strong>240 €</strong></em></span></figure><figure class="pg" data-n="20"><img src="<?php echo esc_url( $b ); ?>p/20.webp" width="780" height="1205" alt="FOCO Nº 01, página 20" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Top 10<br><strong>450 €</strong></em></span></figure><figure class="pg" data-n="21"><img src="<?php echo esc_url( $b ); ?>p/21.webp" width="780" height="1205" alt="FOCO Nº 01, página 21" loading="lazy" decoding="async"><span class="ad" style="top:83.33%;left:8.33%;width:84.85%;height:10.29%"><em>Listón<br><strong>140 €</strong></em></span><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Top 10<br><strong>450 €</strong></em></span></figure><figure class="pg" data-n="22"><img src="<?php echo esc_url( $b ); ?>p/22.webp" width="780" height="1205" alt="FOCO Nº 01, página 22" loading="lazy" decoding="async"></figure><figure class="pg" data-n="23"><img src="<?php echo esc_url( $b ); ?>p/23.webp" width="780" height="1205" alt="FOCO Nº 01, página 23" loading="lazy" decoding="async"></figure><figure class="pg" data-n="24"><img src="<?php echo esc_url( $b ); ?>p/24.webp" width="780" height="1205" alt="FOCO Nº 01, página 24" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Mapa central<br><strong>1.500 €</strong></em></span></figure><figure class="pg" data-n="25"><img src="<?php echo esc_url( $b ); ?>p/25.webp" width="780" height="1205" alt="FOCO Nº 01, página 25" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Mapa central<br><strong>1.500 €</strong></em></span></figure><figure class="pg" data-n="26"><img src="<?php echo esc_url( $b ); ?>p/26.webp" width="780" height="1205" alt="FOCO Nº 01, página 26" loading="lazy" decoding="async"></figure><figure class="pg" data-n="27"><img src="<?php echo esc_url( $b ); ?>p/27.webp" width="780" height="1205" alt="FOCO Nº 01, página 27" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Página completa<br><strong>750 €</strong></em></span></figure><figure class="pg" data-n="28"><img src="<?php echo esc_url( $b ); ?>p/28.webp" width="780" height="1205" alt="FOCO Nº 01, página 28" loading="lazy" decoding="async"></figure><figure class="pg" data-n="29"><img src="<?php echo esc_url( $b ); ?>p/29.webp" width="780" height="1205" alt="FOCO Nº 01, página 29" loading="lazy" decoding="async"><span class="ad" style="top:72.79%;left:8.33%;width:84.85%;height:20.83%"><em>Faldón<br><strong>240 €</strong></em></span></figure><figure class="pg" data-n="30"><img src="<?php echo esc_url( $b ); ?>p/30.webp" width="780" height="1205" alt="FOCO Nº 01, página 30" loading="lazy" decoding="async"></figure><figure class="pg" data-n="31"><img src="<?php echo esc_url( $b ); ?>p/31.webp" width="780" height="1205" alt="FOCO Nº 01, página 31" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Página completa<br><strong>750 €</strong></em></span></figure><figure class="pg" data-n="32"><img src="<?php echo esc_url( $b ); ?>p/32.webp" width="780" height="1205" alt="FOCO Nº 01, página 32" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Agenda<br><strong>450 €</strong></em></span></figure><figure class="pg" data-n="33"><img src="<?php echo esc_url( $b ); ?>p/33.webp" width="780" height="1205" alt="FOCO Nº 01, página 33" loading="lazy" decoding="async"><span class="ad" style="top:2.5%;left:6%;width:88%;height:7%"><em>Patrocinio Agenda<br><strong>450 €</strong></em></span></figure><figure class="pg" data-n="34"><img src="<?php echo esc_url( $b ); ?>p/34.webp" width="780" height="1205" alt="FOCO Nº 01, página 34" loading="lazy" decoding="async"><span class="ad" style="top:20%;left:6%;width:88%;height:60%"><em>Punto destacado (×12)<br><strong>180 €</strong></em></span></figure><figure class="pg" data-n="35"><img src="<?php echo esc_url( $b ); ?>p/35.webp" width="780" height="1205" alt="FOCO Nº 01, página 35" loading="lazy" decoding="async"><span class="ad" style="top:83.33%;left:8.33%;width:84.85%;height:10.29%"><em>Listón<br><strong>140 €</strong></em></span></figure><figure class="pg" data-n="36"><img src="<?php echo esc_url( $b ); ?>p/36.webp" width="780" height="1205" alt="FOCO Nº 01, página 36" loading="lazy" decoding="async"><span class="ad" style="top:50.98%;left:6.82%;width:84.85%;height:42.65%"><em>Media página<br><strong>420 €</strong></em></span></figure><figure class="pg" data-n="37"><img src="<?php echo esc_url( $b ); ?>p/37.webp" width="780" height="1205" alt="FOCO Nº 01, página 37" loading="lazy" decoding="async"></figure><figure class="pg" data-n="38"><img src="<?php echo esc_url( $b ); ?>p/38.webp" width="780" height="1205" alt="FOCO Nº 01, página 38" loading="lazy" decoding="async"></figure><figure class="pg" data-n="39"><img src="<?php echo esc_url( $b ); ?>p/39.webp" width="780" height="1205" alt="FOCO Nº 01, página 39" loading="lazy" decoding="async"></figure><figure class="pg" data-n="40"><img src="<?php echo esc_url( $b ); ?>p/40.webp" width="780" height="1205" alt="FOCO Nº 01, página 40" loading="lazy" decoding="async"><span class="ad" style="top:72.79%;left:6.82%;width:84.85%;height:20.83%"><em>Faldón<br><strong>240 €</strong></em></span></figure><figure class="pg" data-n="41"><img src="<?php echo esc_url( $b ); ?>p/41.webp" width="780" height="1205" alt="FOCO Nº 01, página 41" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Página completa<br><strong>750 €</strong></em></span></figure><figure class="pg" data-n="42"><img src="<?php echo esc_url( $b ); ?>p/42.webp" width="780" height="1205" alt="FOCO Nº 01, página 42" loading="lazy" decoding="async"></figure><figure class="pg" data-n="43"><img src="<?php echo esc_url( $b ); ?>p/43.webp" width="780" height="1205" alt="FOCO Nº 01, página 43" loading="lazy" decoding="async"></figure><figure class="pg" data-n="44"><img src="<?php echo esc_url( $b ); ?>p/44.webp" width="780" height="1205" alt="FOCO Nº 01, página 44" loading="lazy" decoding="async"><span class="ad" style="top:50.98%;left:6.82%;width:84.85%;height:42.65%"><em>Media página<br><strong>420 €</strong></em></span></figure><figure class="pg" data-n="45"><img src="<?php echo esc_url( $b ); ?>p/45.webp" width="780" height="1205" alt="FOCO Nº 01, página 45" loading="lazy" decoding="async"></figure><figure class="pg" data-n="46"><img src="<?php echo esc_url( $b ); ?>p/46.webp" width="780" height="1205" alt="FOCO Nº 01, página 46" loading="lazy" decoding="async"></figure><figure class="pg" data-n="47"><img src="<?php echo esc_url( $b ); ?>p/47.webp" width="780" height="1205" alt="FOCO Nº 01, página 47" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Interior de contraportada<br><strong>950 €</strong></em></span></figure><figure class="pg" data-n="48"><img src="<?php echo esc_url( $b ); ?>p/48.webp" width="780" height="1205" alt="FOCO Nº 01, página 48" loading="lazy" decoding="async"><span class="ad" style="top:0%;left:0%;width:100%;height:100%"><em>Contraportada<br><strong>1.200 €</strong><br><small>hoy: autopromoción</small></em></span></figure></div>
    <button class="nav prev" id="prev" aria-label="Página anterior">‹</button><button class="nav next" id="next" aria-label="Página siguiente">›</button>
    <div class="count" id="count" aria-live="polite">Página 1 de 48</div>
    <div class="thumbs" id="thumbs"><button class="th" data-go="1" aria-label="Ir a la página 1"><img src="<?php echo esc_url( $b ); ?>p/t01.webp" width="150" height="232" alt="" loading="lazy"><span>1</span></button><button class="th hasad" data-go="2" aria-label="Ir a la página 2"><img src="<?php echo esc_url( $b ); ?>p/t02.webp" width="150" height="232" alt="" loading="lazy"><span>2</span></button><button class="th" data-go="3" aria-label="Ir a la página 3"><img src="<?php echo esc_url( $b ); ?>p/t03.webp" width="150" height="232" alt="" loading="lazy"><span>3</span></button><button class="th" data-go="4" aria-label="Ir a la página 4"><img src="<?php echo esc_url( $b ); ?>p/t04.webp" width="150" height="232" alt="" loading="lazy"><span>4</span></button><button class="th hasad" data-go="5" aria-label="Ir a la página 5"><img src="<?php echo esc_url( $b ); ?>p/t05.webp" width="150" height="232" alt="" loading="lazy"><span>5</span></button><button class="th" data-go="6" aria-label="Ir a la página 6"><img src="<?php echo esc_url( $b ); ?>p/t06.webp" width="150" height="232" alt="" loading="lazy"><span>6</span></button><button class="th" data-go="7" aria-label="Ir a la página 7"><img src="<?php echo esc_url( $b ); ?>p/t07.webp" width="150" height="232" alt="" loading="lazy"><span>7</span></button><button class="th hasad" data-go="8" aria-label="Ir a la página 8"><img src="<?php echo esc_url( $b ); ?>p/t08.webp" width="150" height="232" alt="" loading="lazy"><span>8</span></button><button class="th" data-go="9" aria-label="Ir a la página 9"><img src="<?php echo esc_url( $b ); ?>p/t09.webp" width="150" height="232" alt="" loading="lazy"><span>9</span></button><button class="th hasad" data-go="10" aria-label="Ir a la página 10"><img src="<?php echo esc_url( $b ); ?>p/t10.webp" width="150" height="232" alt="" loading="lazy"><span>10</span></button><button class="th" data-go="11" aria-label="Ir a la página 11"><img src="<?php echo esc_url( $b ); ?>p/t11.webp" width="150" height="232" alt="" loading="lazy"><span>11</span></button><button class="th" data-go="12" aria-label="Ir a la página 12"><img src="<?php echo esc_url( $b ); ?>p/t12.webp" width="150" height="232" alt="" loading="lazy"><span>12</span></button><button class="th" data-go="13" aria-label="Ir a la página 13"><img src="<?php echo esc_url( $b ); ?>p/t13.webp" width="150" height="232" alt="" loading="lazy"><span>13</span></button><button class="th" data-go="14" aria-label="Ir a la página 14"><img src="<?php echo esc_url( $b ); ?>p/t14.webp" width="150" height="232" alt="" loading="lazy"><span>14</span></button><button class="th hasad" data-go="15" aria-label="Ir a la página 15"><img src="<?php echo esc_url( $b ); ?>p/t15.webp" width="150" height="232" alt="" loading="lazy"><span>15</span></button><button class="th hasad" data-go="16" aria-label="Ir a la página 16"><img src="<?php echo esc_url( $b ); ?>p/t16.webp" width="150" height="232" alt="" loading="lazy"><span>16</span></button><button class="th hasad" data-go="17" aria-label="Ir a la página 17"><img src="<?php echo esc_url( $b ); ?>p/t17.webp" width="150" height="232" alt="" loading="lazy"><span>17</span></button><button class="th" data-go="18" aria-label="Ir a la página 18"><img src="<?php echo esc_url( $b ); ?>p/t18.webp" width="150" height="232" alt="" loading="lazy"><span>18</span></button><button class="th hasad" data-go="19" aria-label="Ir a la página 19"><img src="<?php echo esc_url( $b ); ?>p/t19.webp" width="150" height="232" alt="" loading="lazy"><span>19</span></button><button class="th hasad" data-go="20" aria-label="Ir a la página 20"><img src="<?php echo esc_url( $b ); ?>p/t20.webp" width="150" height="232" alt="" loading="lazy"><span>20</span></button><button class="th hasad" data-go="21" aria-label="Ir a la página 21"><img src="<?php echo esc_url( $b ); ?>p/t21.webp" width="150" height="232" alt="" loading="lazy"><span>21</span></button><button class="th" data-go="22" aria-label="Ir a la página 22"><img src="<?php echo esc_url( $b ); ?>p/t22.webp" width="150" height="232" alt="" loading="lazy"><span>22</span></button><button class="th" data-go="23" aria-label="Ir a la página 23"><img src="<?php echo esc_url( $b ); ?>p/t23.webp" width="150" height="232" alt="" loading="lazy"><span>23</span></button><button class="th hasad" data-go="24" aria-label="Ir a la página 24"><img src="<?php echo esc_url( $b ); ?>p/t24.webp" width="150" height="232" alt="" loading="lazy"><span>24</span></button><button class="th hasad" data-go="25" aria-label="Ir a la página 25"><img src="<?php echo esc_url( $b ); ?>p/t25.webp" width="150" height="232" alt="" loading="lazy"><span>25</span></button><button class="th" data-go="26" aria-label="Ir a la página 26"><img src="<?php echo esc_url( $b ); ?>p/t26.webp" width="150" height="232" alt="" loading="lazy"><span>26</span></button><button class="th hasad" data-go="27" aria-label="Ir a la página 27"><img src="<?php echo esc_url( $b ); ?>p/t27.webp" width="150" height="232" alt="" loading="lazy"><span>27</span></button><button class="th" data-go="28" aria-label="Ir a la página 28"><img src="<?php echo esc_url( $b ); ?>p/t28.webp" width="150" height="232" alt="" loading="lazy"><span>28</span></button><button class="th hasad" data-go="29" aria-label="Ir a la página 29"><img src="<?php echo esc_url( $b ); ?>p/t29.webp" width="150" height="232" alt="" loading="lazy"><span>29</span></button><button class="th" data-go="30" aria-label="Ir a la página 30"><img src="<?php echo esc_url( $b ); ?>p/t30.webp" width="150" height="232" alt="" loading="lazy"><span>30</span></button><button class="th hasad" data-go="31" aria-label="Ir a la página 31"><img src="<?php echo esc_url( $b ); ?>p/t31.webp" width="150" height="232" alt="" loading="lazy"><span>31</span></button><button class="th hasad" data-go="32" aria-label="Ir a la página 32"><img src="<?php echo esc_url( $b ); ?>p/t32.webp" width="150" height="232" alt="" loading="lazy"><span>32</span></button><button class="th hasad" data-go="33" aria-label="Ir a la página 33"><img src="<?php echo esc_url( $b ); ?>p/t33.webp" width="150" height="232" alt="" loading="lazy"><span>33</span></button><button class="th hasad" data-go="34" aria-label="Ir a la página 34"><img src="<?php echo esc_url( $b ); ?>p/t34.webp" width="150" height="232" alt="" loading="lazy"><span>34</span></button><button class="th hasad" data-go="35" aria-label="Ir a la página 35"><img src="<?php echo esc_url( $b ); ?>p/t35.webp" width="150" height="232" alt="" loading="lazy"><span>35</span></button><button class="th hasad" data-go="36" aria-label="Ir a la página 36"><img src="<?php echo esc_url( $b ); ?>p/t36.webp" width="150" height="232" alt="" loading="lazy"><span>36</span></button><button class="th" data-go="37" aria-label="Ir a la página 37"><img src="<?php echo esc_url( $b ); ?>p/t37.webp" width="150" height="232" alt="" loading="lazy"><span>37</span></button><button class="th" data-go="38" aria-label="Ir a la página 38"><img src="<?php echo esc_url( $b ); ?>p/t38.webp" width="150" height="232" alt="" loading="lazy"><span>38</span></button><button class="th" data-go="39" aria-label="Ir a la página 39"><img src="<?php echo esc_url( $b ); ?>p/t39.webp" width="150" height="232" alt="" loading="lazy"><span>39</span></button><button class="th hasad" data-go="40" aria-label="Ir a la página 40"><img src="<?php echo esc_url( $b ); ?>p/t40.webp" width="150" height="232" alt="" loading="lazy"><span>40</span></button><button class="th hasad" data-go="41" aria-label="Ir a la página 41"><img src="<?php echo esc_url( $b ); ?>p/t41.webp" width="150" height="232" alt="" loading="lazy"><span>41</span></button><button class="th" data-go="42" aria-label="Ir a la página 42"><img src="<?php echo esc_url( $b ); ?>p/t42.webp" width="150" height="232" alt="" loading="lazy"><span>42</span></button><button class="th" data-go="43" aria-label="Ir a la página 43"><img src="<?php echo esc_url( $b ); ?>p/t43.webp" width="150" height="232" alt="" loading="lazy"><span>43</span></button><button class="th hasad" data-go="44" aria-label="Ir a la página 44"><img src="<?php echo esc_url( $b ); ?>p/t44.webp" width="150" height="232" alt="" loading="lazy"><span>44</span></button><button class="th" data-go="45" aria-label="Ir a la página 45"><img src="<?php echo esc_url( $b ); ?>p/t45.webp" width="150" height="232" alt="" loading="lazy"><span>45</span></button><button class="th" data-go="46" aria-label="Ir a la página 46"><img src="<?php echo esc_url( $b ); ?>p/t46.webp" width="150" height="232" alt="" loading="lazy"><span>46</span></button><button class="th hasad" data-go="47" aria-label="Ir a la página 47"><img src="<?php echo esc_url( $b ); ?>p/t47.webp" width="150" height="232" alt="" loading="lazy"><span>47</span></button><button class="th hasad" data-go="48" aria-label="Ir a la página 48"><img src="<?php echo esc_url( $b ); ?>p/t48.webp" width="150" height="232" alt="" loading="lazy"><span>48</span></button></div>
  </div>
</div></section>

<?php $hueco( 'pub-1' ); ?>

<section id="datos" class="light"><div class="wrap">
  <div class="lab o" style="color:#B9401F">Los datos</div><h2>Papel que se <span class="o">lee entero</span></h2>
  <p class="lead" style="color:#2b2a27">Sin scroll infinito ni bloqueadores de anuncios. FOCO se recoge en la barra, se lee en el hotel y se guarda durante todo el trimestre.</p>
  <div class="stats">
    <div class="stat"><div class="d" data-count="48">48</div><div class="lab">páginas</div></div>
    <div class="stat"><div class="d" data-count="5000">5.000</div><div class="lab">ejemplares por número</div></div>
    <div class="stat"><div class="d" data-count="120">120</div><div class="lab">puntos de reparto (objetivo)</div></div>
    <div class="stat"><div class="d" data-count="4">4</div><div class="lab">números al año</div></div>
    <div class="stat"><div class="d">0 €</div><div class="lab">para el lector</div></div></div>
  <div class="cards c4">
    <div class="card"><h3>Hoteles</h3><p class="m">Recepción y habitaciones: el visitante la usa de guía.</p></div>
    <div class="card"><h3>Salas y clubs</h3><p class="m">Taquilla, guardarropa y barra.</p></div>
    <div class="card"><h3>Bares y restaurantes</h3><p class="m">En la barra, mientras llega la copa.</p></div>
    <div class="card"><h3>Eventos Media Show</h3><p class="m">En cada evento que producimos.</p></div></div>
  <p class="m" style="font-size:13px;margin-top:16px">Puntos de reparto: objetivo del Nº 01. Tras cada número publicamos los datos reales de tirada y distribución.</p>
</div></section>

<section id="formatos"><div class="wrap">
  <div class="lab o">Formatos y precios</div><h2>Calcula <span class="o">tu anuncio</span></h2>
  <p class="lead">Elige formato y número de ediciones. Precio orientativo al momento; te enviamos la propuesta cerrada en 24 h.</p>
  <div class="calc">
    <div>
      <div class="field"><span class="lab">1 · Formato</span><div class="chips" id="fmts" role="group" aria-label="Formato"></div></div>
      <div class="field"><span class="lab">2 · ¿En cuántos números?</span><div class="seg" id="nums" role="group" aria-label="Números">
        <button aria-pressed="true" data-v="1">1</button><button aria-pressed="false" data-v="2">2</button><button aria-pressed="false" data-v="4">4 · un año</button></div></div>
      <div class="field"><label class="check"><input type="checkbox" id="fund" checked><span><b>Socio fundador</b>: −30 % en el Nº 01 y el Nº 02 (plazas limitadas, reserva antes del 20 de enero de 2027).</span></label></div>
      <p class="m" style="font-size:13px;margin-top:14px">Con 4 números se aplica el plan anual (−20 %). Descuentos no acumulables. IVA 21 % aparte.</p>
    </div>
    <aside class="res" aria-live="polite">
      <div class="mock" id="mock"><i id="mocka"></i></div>
      <div class="lab" id="rname"></div><div style="font-size:13px;color:#5F5E5A" id="rsize"></div>
      <table><tr><td>Precio por número</td><td id="rpp"></td></tr><tr><td>Números</td><td id="rn"></td></tr><tr><td>Descuento</td><td id="rd"></td></tr><tr><td>Base</td><td id="rb"></td></tr><tr><td>IVA 21 %</td><td id="ri"></td></tr></table>
      <div class="lab">Total</div><div class="total" id="rt"></div>
      <a class="btn p" href="#contacto" id="reserve">Reservar este espacio</a>
      <a class="btn" id="seeit" href="#revista">Verlo en la revista</a>
    </aside>
  </div>
</div></section>

<section class="light" id="patrocinios"><div class="wrap">
  <div class="lab o" style="color:#B9401F">Patrocinios</div><h2>Tu marca <span class="o">presenta la noche</span></h2>
  <div class="cards c3"><div class="card"><h3>Mapa central</h3><div class="d o" style="font-size:40px">1.500 €</div><p class="m" style="margin-top:6px">El póster de doble página, el contenido que más se guarda. «El mapa de la noche, presentado por» + tu logo + tu local marcado en el mapa.</p></div><div class="card"><h3>Agenda</h3><div class="d o" style="font-size:40px">450 €</div><p class="m" style="margin-top:6px">«Agenda presentada por» + logo en las dos páginas de agenda.</p></div><div class="card"><h3>Horóscopo nocturno</h3><div class="d o" style="font-size:40px">450 €</div><p class="m" style="margin-top:6px">La sección más comentada, con tu marca en la cabecera de las dos páginas.</p></div><div class="card"><h3>Top 10</h3><div class="d o" style="font-size:40px">450 €</div><p class="m" style="margin-top:6px">Canciones y salas de la temporada, presentadas por tu marca.</p></div><div class="card"><h3>FOCO Session</h3><div class="d o" style="font-size:40px">desde 2.000 €</div><p class="m" style="margin-top:6px">Patrocinio de la noche propia de FOCO, producida por Media Show BCN: branding en el evento, reportaje en la revista y redes.</p></div><div class="card"><h3>Punto destacado en el directorio</h3><div class="d o" style="font-size:40px">180 €</div><p class="m" style="margin-top:6px">Ficha destacada en el directorio y número propio en el mapa central.</p></div></div>
  <p style="margin-top:22px"><a class="btn" style="border-color:var(--n)" href="https://wa.me/34615782087?text=Hola%2C%20quiero%20el%20dossier%20comercial%20de%20FOCO" rel="noopener">Pedir el dossier comercial (PDF)</a></p>
</div></section>

<section id="como"><div class="wrap">
  <div class="lab o">Cómo publicar</div><h2>Cinco pasos, <span class="o">cero líos</span></h2>
  <div class="steps"><div class="step"><h3>Elige</h3><p class="m">Formato y número. Usa la calculadora o pídenos una propuesta.</p></div><div class="step"><h3>Reserva</h3><p class="m">Te confirmamos disponibilidad en 24 h. Con el 50 % de anticipo, el espacio es tuyo.</p></div><div class="step"><h3>Envía</h3><p class="m">Tu anuncio en PDF (CMYK, 300 ppp, 3 mm de sangrado) o lo diseñamos por ti.</p></div><div class="step"><h3>Aprueba</h3><p class="m">Te enviamos la página maquetada para tu visto bueno.</p></div><div class="step"><h3>Sal</h3><p class="m">La revista sale, te mandamos 10 ejemplares y fotos del reparto.</p></div></div>
  <div class="cards c3" style="margin-top:36px">
    <div class="card"><h3>Tu archivo</h3><p class="m">PDF de alta resolución (PDF/X-1a o X-4), CMYK, imágenes a 300 ppp y fuentes incrustadas.</p></div>
    <div class="card"><h3>Sangrado</h3><p class="m">3 mm por lado en página completa, doble, contraportada e interiores. Textos a 5 mm del corte.</p></div>
    <div class="card"><h3>¿Sin anuncio?</h3><p class="m">Lo diseñamos por ti: 90 € la página, 50 € los formatos pequeños.</p></div></div>
</div></section>

<?php $hueco( 'pub-2' ); ?>

<section id="calendario" class="light"><div class="wrap">
  <div class="lab o" style="color:#B9401F">Calendario 2027</div><h2>Fechas de <span class="o">cierre</span></h2>
  <div class="scroll"><table class="tbl"><tr><th>Número</th><th>Reservas hasta</th><th>Materiales</th><th>Salida</th></tr><tr><td><b class="o">Nº 01</b> Invierno 2027</td><td>20 ene 2027</td><td>23 ene 2027</td><td><b>3 feb 2027</b></td></tr><tr><td><b class="o">Nº 02</b> Primavera 2027</td><td>5 mar 2027</td><td>10 mar 2027</td><td><b>1 abr 2027</b></td></tr><tr><td><b class="o">Nº 03</b> Verano 2027</td><td>4 jun 2027</td><td>9 jun 2027</td><td><b>1 jul 2027</b></td></tr><tr><td><b class="o">Nº 04</b> Otoño 2027</td><td>3 sep 2027</td><td>8 sep 2027</td><td><b>1 oct 2027</b></td></tr><tr><td><b class="o">Nº 05</b> Invierno 2028</td><td>3 dic 2027</td><td>9 dic 2027</td><td><b>8 ene 2028</b></td></tr></table></div>
</div></section>

<section id="contacto"><div class="wrap">
  <div class="lab o">Contacto</div><h2>Ponte bajo <span class="o">el foco</span></h2>
  <p class="lead">Cuéntanos qué te interesa y te respondemos en 24 h con disponibilidad y propuesta.</p>
  <form id="form" novalidate>
    <p class="hidden" aria-hidden="true"><label>No rellenar: <input name="web" tabindex="-1" autocomplete="off"></label></p><input type="hidden" name="t0" id="f-t0" value="">
    <label class="f">Nombre<input name="nombre" autocomplete="name" required></label>
    <label class="f">Empresa o local<input name="empresa" autocomplete="organization" required></label>
    <label class="f">Email<input type="email" name="email" autocomplete="email" required></label>
    <label class="f">Teléfono<input type="tel" name="telefono" autocomplete="tel"></label>
    <label class="f full">Me interesa<select name="interes" id="interes"><option>Página completa</option><option>Media página</option><option>Faldón o listón</option><option>Contraportada o interiores</option><option>Patrocinio de sección</option><option>FOCO Session</option><option>Ser punto de reparto (gratis)</option><option>Otra cosa</option></select></label>
    <label class="f full">Mensaje<textarea name="mensaje" id="mensaje"></textarea></label>
    <label class="check full"><input type="checkbox" name="privacidad" required><span class="legal">He leído la <a href="<?php echo esc_url( $priv ); ?>">información sobre privacidad</a>. Media Show BCN usará estos datos solo para responder a tu solicitud.</span></label>
    <p class="full legal" id="f-msg" role="status" aria-live="polite"></p>
    <div class="full" style="display:flex;flex-wrap:wrap;gap:12px"><button class="btn p" type="submit" id="f-send">Enviar solicitud</button>
      <a class="btn" href="https://wa.me/34615782087?text=Hola%2C%20quiero%20informaci%C3%B3n%20para%20anunciarme%20en%20FOCO" rel="noopener">WhatsApp 615 78 20 87</a></div>
  </form>
</div></section>
</main>

<footer><div class="wrap"><div><span class="logo" role="img" aria-label="FOCO">F<i></i>C<i></i></span><p class="m" style="margin-top:10px">FOCO es una publicación de Media Show BCN.<br>Cowork Rambla Catalunya · Carrer de Còrsega 284 · Barcelona<br><a href="mailto:info@mediashowbcn.com">info@mediashowbcn.com</a> · <a href="<?php echo esc_url( $priv ); ?>">Privacidad</a></p></div>
<a href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="Media Show BCN"><img class="ms" src="<?php echo esc_url( $b ); ?>img/mediashow-negro.webp" width="400" height="290" alt="Media Show Barcelona" loading="lazy"></a><p class="m" style="flex-basis:100%;font-size:13px">© <?php echo esc_html( gmdate( 'Y' ) ); ?> Media Show BCN. Todos los derechos reservados.</p></div></footer>

<div class="mbar"><a class="btn" href="https://wa.me/34615782087" rel="noopener">WhatsApp</a><a class="btn p" href="#formatos">Calcular anuncio</a></div>
<dialog id="zoom"><button class="btn p" id="zclose" aria-label="Cerrar">Cerrar</button><div class="z"><img id="zimg" alt=""></div></dialog>

<script>
const D={"ads": {"2": [{"l": "Interior de portada", "p": 950, "b": [0, 0, 100, 100], "n": ""}], "5": [{"l": "Página completa", "p": 750, "b": [0, 0, 100, 100], "n": ""}], "27": [{"l": "Página completa", "p": 750, "b": [0, 0, 100, 100], "n": ""}], "31": [{"l": "Página completa", "p": 750, "b": [0, 0, 100, 100], "n": ""}], "41": [{"l": "Página completa", "p": 750, "b": [0, 0, 100, 100], "n": ""}], "10": [{"l": "Página completa", "p": 750, "b": [0, 0, 100, 100], "n": "hoy: autopromoción"}], "15": [{"l": "Página completa", "p": 750, "b": [0, 0, 100, 100], "n": "hoy: autopromoción"}], "47": [{"l": "Interior de contraportada", "p": 950, "b": [0, 0, 100, 100], "n": ""}], "48": [{"l": "Contraportada", "p": 1200, "b": [0, 0, 100, 100], "n": "hoy: autopromoción"}], "8": [{"l": "Faldón", "p": 240, "b": [72.79, 6.82, 84.85, 20.83], "n": ""}], "19": [{"l": "Faldón", "p": 240, "b": [72.79, 8.33, 84.85, 20.83], "n": ""}], "29": [{"l": "Faldón", "p": 240, "b": [72.79, 8.33, 84.85, 20.83], "n": ""}], "40": [{"l": "Faldón", "p": 240, "b": [72.79, 6.82, 84.85, 20.83], "n": ""}], "21": [{"l": "Listón", "p": 140, "b": [83.33, 8.33, 84.85, 10.29], "n": ""}, {"l": "Patrocinio Top 10", "p": 450, "b": [2.5, 6, 88, 7], "n": ""}], "35": [{"l": "Listón", "p": 140, "b": [83.33, 8.33, 84.85, 10.29], "n": ""}], "36": [{"l": "Media página", "p": 420, "b": [50.98, 6.82, 84.85, 42.65], "n": ""}], "44": [{"l": "Media página", "p": 420, "b": [50.98, 6.82, 84.85, 42.65], "n": ""}], "16": [{"l": "Patrocinio Horóscopo", "p": 450, "b": [2.5, 6, 88, 7], "n": ""}], "17": [{"l": "Patrocinio Horóscopo", "p": 450, "b": [2.5, 6, 88, 7], "n": ""}], "20": [{"l": "Patrocinio Top 10", "p": 450, "b": [2.5, 6, 88, 7], "n": ""}], "24": [{"l": "Patrocinio Mapa central", "p": 1500, "b": [2.5, 6, 88, 7], "n": ""}], "25": [{"l": "Patrocinio Mapa central", "p": 1500, "b": [2.5, 6, 88, 7], "n": ""}], "32": [{"l": "Patrocinio Agenda", "p": 450, "b": [2.5, 6, 88, 7], "n": ""}], "33": [{"l": "Patrocinio Agenda", "p": 450, "b": [2.5, 6, 88, 7], "n": ""}], "34": [{"l": "Punto destacado (×12)", "p": 180, "b": [20, 6, 88, 60], "n": ""}]}, "fmt": [{"id": "contra", "n": "Contraportada", "p": 1200, "m": "140 × 216 mm + 3 mm sangre", "b": [0, 0, 100, 100], "pg": 48}, {"id": "interior", "n": "Interior de portada / contra", "p": 950, "m": "140 × 216 mm + 3 mm sangre", "b": [0, 0, 100, 100], "pg": 2}, {"id": "doble", "n": "Doble página", "p": 1300, "m": "280 × 216 mm + 3 mm sangre", "b": [0, 0, 100, 100], "pg": 6}, {"id": "pagina", "n": "Página completa", "p": 750, "m": "140 × 216 mm + 3 mm sangre", "b": [0, 0, 100, 100], "pg": 5}, {"id": "media", "n": "Media página", "p": 420, "m": "118 × 92 mm, en caja", "b": [50.98, 6.82, 84.85, 42.65], "pg": 36}, {"id": "faldon", "n": "Faldón", "p": 240, "m": "118 × 45 mm, en caja", "b": [72.79, 6.82, 84.85, 20.83], "pg": 8}, {"id": "liston", "n": "Listón", "p": 140, "m": "118 × 22 mm, en caja", "b": [83.33, 8.33, 84.85, 10.29], "pg": 21}, {"id": "mapa", "n": "Patrocinio Mapa central", "p": 1500, "m": "Logo + «presentado por» + punto en el mapa", "b": [2.5, 6, 88, 7], "pg": 24}, {"id": "seccion", "n": "Patrocinio de sección", "p": 450, "m": "Agenda, horóscopo o Top 10", "b": [2.5, 6, 88, 7], "pg": 32}, {"id": "punto", "n": "Punto destacado directorio", "p": 180, "m": "Ficha destacada + número en el mapa", "b": [20, 6, 88, 60], "pg": 34}, {"id": "publi", "n": "Publirreportaje (1 página)", "p": 850, "m": "Redacción y foto incluidas", "b": [0, 0, 100, 100], "pg": 31}], "fund": 0.3, "anual": 0.2, "wa": "34615782087"};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=x=>String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'), eur=x=>fmt(x)+' €';
/* visor */
const track=$('#track'), pages=$$('.pg:not(.ghost)'), wide=()=>matchMedia('(min-width:720px)').matches;
function cur(){const w=track.clientWidth/(wide()?2:1),i=Math.round(track.scrollLeft/w);return wide()?Math.min(48,i):Math.min(48,Math.max(1,i+1))}
function go(n){const el=pages[n-1];const w=track.clientWidth/(wide()?2:1);let idx=wide()?(n%2===0?n:n-1):n-1;track.scrollTo({left:idx*w,behavior:'instant'})}
function upd(){const n=cur();const t=wide()?(n===0?'Portada':(n%2===0&&n<48?`Páginas ${n}–${n+1}`:`Página ${n}`)):`Página ${n} de 48`;$('#count').textContent=t;
  $$('.th').forEach(b=>b.classList.toggle('on',+b.dataset.go===n||(wide()&&+b.dataset.go===n+1)));
  const a=$('.th.on'),s=$('#thumbs');if(a)s.scrollTo({left:a.offsetLeft-s.clientWidth/2+a.offsetWidth/2,behavior:'smooth'});}
let raf;track.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(upd)},{passive:true});
$('#prev').onclick=()=>track.scrollBy({left:-track.clientWidth,behavior:'smooth'});
$('#next').onclick=()=>track.scrollBy({left:track.clientWidth,behavior:'smooth'});
track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){$('#next').click();e.preventDefault()}if(e.key==='ArrowLeft'){$('#prev').click();e.preventDefault()}});
$$('.th').forEach(b=>b.onclick=()=>go(+b.dataset.go));
$('#showads').onchange=e=>$('#viewer').classList.toggle('show-ads',e.target.checked);
pages.forEach(p=>p.addEventListener('click',()=>{$('#zimg').src=p.querySelector('img').src;$('#zoom').showModal()}));
$('#zclose').onclick=()=>$('#zoom').close();
upd();
/* calculadora */
let F=D.fmt[3], N=1;
$('#fmts').innerHTML=D.fmt.map(f=>`<button class="chip" aria-pressed="${f.id===F.id}" data-id="${f.id}">${f.n}</button>`).join('');
$$('#fmts .chip').forEach(b=>b.onclick=()=>{F=D.fmt.find(f=>f.id===b.dataset.id);$$('#fmts .chip').forEach(c=>c.setAttribute('aria-pressed',c===b));calc()});
$$('#nums button').forEach(b=>b.onclick=()=>{N=+b.dataset.v;$$('#nums button').forEach(c=>c.setAttribute('aria-pressed',c===b));calc()});
$('#fund').onchange=calc;
function calc(){const fund=$('#fund').checked;let base,disc;
  if(fund){const k=Math.min(N,2);base=F.p*(1-D.fund)*k+F.p*(N===4?(1-D.anual):1)*(N-k);disc=N>2?'−30 % (Nº 01–02) + −20 %':'−30 % socio fundador'}
  else if(N===4){base=F.p*(1-D.anual)*N;disc='−20 % plan anual'} else {base=F.p*N;disc='—'}
  $('#rname').textContent=F.n;$('#rsize').textContent=F.m;$('#rpp').textContent=eur(F.p);$('#rn').textContent=N;$('#rd').textContent=disc;
  $('#rb').textContent=eur(base);$('#ri').textContent=eur(base*.21);$('#rt').textContent=eur(base*1.21);
  const m=$('#mock'),a=$('#mocka');m.classList.toggle('two',F.id==='doble');const b=F.b;a.style.cssText=`top:${b[0]}%;left:${b[1]}%;width:${b[2]}%;height:${b[3]}%`;
  $('#seeit').onclick=()=>{$('#showads').checked=true;$('#viewer').classList.add('show-ads');setTimeout(()=>go(F.pg),400)};
  $('#reserve').onclick=()=>{const sel=$('#interes');const map={pagina:0,doble:0,publi:0,media:1,faldon:2,liston:2,contra:3,interior:3,mapa:4,seccion:4,punto:4};sel.selectedIndex=map[F.id]??7;
    $('#mensaje').value=`Me interesa: ${F.n} en ${N} número(s)${fund?' como socio fundador':''}. Precio orientativo: ${eur(base)} + IVA.`};}
calc();
/* contadores y aparición */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target;io.unobserve(el);
  if(el.dataset.count){const to=+el.dataset.count,t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/1200);el.textContent=fmt(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
  else el.classList.add('in')}),{threshold:.2});
$$('[data-count]').forEach(e=>io.observe(e));
$$('main section:not(.hero) .wrap>.lab,main section:not(.hero) .wrap>h2,main section:not(.hero) .wrap>.lead,.vbar,.viewer,.calc,.scroll,form,.card,.step,.stat,.adslot').forEach(e=>{
  const sib=[...e.parentElement.children].filter(x=>x.matches('.card,.step,.stat')),i=sib.indexOf(e);
  if(i>0)e.style.setProperty('--dl',(Math.min(i,5)*.08)+'s');e.classList.add('reveal');io.observe(e)});
/* vídeo de portada: no se carga si el visitante pide menos movimiento o ahorro de datos */
{const v=$('#hv'),c=navigator.connection;
 if(v&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!(c&&c.saveData)){v.preload='auto';v.addEventListener('playing',()=>v.classList.add('on'),{once:true});
  new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?v.play().catch(()=>{}):v.pause())).observe(v)}}
$$('.adph [data-interes]').forEach(a=>a.addEventListener('click',()=>{$('#interes').value=a.dataset.interes;$('#mensaje').value='Me interesa anunciar mi marca en la web de FOCO (revista y app).'}));

</script>
<script>window.MSB_FOCO=<?php echo wp_json_encode( array( 'ajax' => admin_url( 'admin-ajax.php' ) ) ); ?>;
{const f=document.getElementById('form'),msg=document.getElementById('f-msg'),btn=document.getElementById('f-send');
document.getElementById('f-t0').value=Math.floor(Date.now()/1000);
f.addEventListener('submit',async e=>{e.preventDefault();msg.textContent='';
 if(!f.nombre.value.trim()){msg.textContent='Indica tu nombre.';f.nombre.focus();return}
 if(!f.empresa.value.trim()){msg.textContent='Indica tu empresa o local.';f.empresa.focus();return}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim())){msg.textContent='Revisa el correo electrónico.';f.email.focus();return}
 if(!f.privacidad.checked){msg.textContent='Acepta la información sobre privacidad para poder responderte.';return}
 btn.disabled=true;btn.textContent='Enviando…';
 const d=new FormData(f);d.append('action','msb_foco');
 try{const r=await fetch(MSB_FOCO.ajax,{method:'POST',body:d,credentials:'same-origin'});const j=await r.json();
  if(j&&j.success){const p=document.createElement('p');p.className='lead';p.textContent=j.data.message;f.replaceWith(p);return}
  msg.textContent=(j&&j.data&&j.data.message)||'No hemos podido enviar tu solicitud. Escríbenos por WhatsApp.'}
 catch(err){msg.textContent='No hemos podido enviar tu solicitud. Escríbenos por WhatsApp.'}
 btn.disabled=false;btn.textContent='Enviar solicitud'})}</script>
<?php if ( $adc && $ads ) : ?>
<div class="consent" id="consent" role="dialog" aria-labelledby="c-t" hidden><p id="c-t"><b>Publicidad y cookies.</b> Esta página muestra anuncios de Google. Si aceptas, Google puede usar cookies para elegirlos. Si no, no cargamos nada de Google. <a href="<?php echo esc_url( $priv ); ?>">Más información</a>.</p>
<div class="adbtns"><button class="btn p" type="button" id="c-ok">Aceptar</button><button class="btn" type="button" id="c-no">Rechazar</button></div></div>
<script>{const K='foco_ads_ok',c=document.getElementById('consent');let v=null;try{v=localStorage.getItem(K)}catch(e){}
function load(){const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=<?php echo esc_js( $adc ); ?>';document.head.appendChild(s);
 document.querySelectorAll('ins.adsbygoogle').forEach(()=>{(window.adsbygoogle=window.adsbygoogle||[]).push({})})}
function hide(){document.querySelectorAll('.adslot').forEach(a=>a.hidden=true)}
function set(x){try{localStorage.setItem(K,x)}catch(e){}c.hidden=true;x==='1'?load():hide()}
if(v==='1')load();else if(v==='0')hide();else{c.hidden=false;document.getElementById('c-ok').onclick=()=>set('1');document.getElementById('c-no').onclick=()=>set('0')}}</script>
<?php endif; ?>
</body>
</html>