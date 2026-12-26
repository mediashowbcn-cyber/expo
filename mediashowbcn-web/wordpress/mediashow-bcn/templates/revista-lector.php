<?php
/**
 * FOCO, la revista, para el lector: /revista/ (portada), /revista/articulos/{id}/, /revista/numeros/ y /revista/donde/.
 * Los textos salen de FOCO › Redacción (plugin «FOCO · App»). No hay anuncios ni cookies en estas páginas.
 */
defined( 'ABSPATH' ) || exit;
$rv    = $GLOBALS['msb_rv'] ?? array( 'vista' => 'inicio' );
$vista = $rv['vista'];
$b     = MSB_URL . 'assets/foco/';
$home  = home_url( '/revista/' );
$app   = home_url( '/revista/app/' );
$arts  = msb_rv_datos( 'articulos' );
$artu  = function ( $a ) {
	return home_url( '/revista/articulos/' . rawurlencode( (string) $a['id'] ) . '/' );
};
$wa    = function ( $t ) {
	return 'https://wa.me/34615782087?text=' . rawurlencode( $t );
};
$fecha = function ( $f ) {
	$ts = strtotime( $f . ' 12:00:00' );
	if ( ! $ts ) {
		return '';
	}
	$d = array( 'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado' );
	$m = array( '', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre' );
	return ucfirst( $d[ (int) gmdate( 'w', $ts ) ] ) . ' ' . gmdate( 'j', $ts ) . ' de ' . $m[ (int) gmdate( 'n', $ts ) ];
};
$paginas = array();
if ( defined( 'FOCO_APP_DIR' ) && is_readable( FOCO_APP_DIR . 'app/data/revista-n01.json' ) ) {
	foreach ( (array) json_decode( (string) file_get_contents( FOCO_APP_DIR . 'app/data/revista-n01.json' ), true ) as $pg ) {
		if ( is_array( $pg ) && isset( $pg['p'] ) ) {
			$paginas[ (int) $pg['p'] ] = (string) ( $pg['h'] ?? '' );
		}
	}
}

/* Título, descripción, canonical e imagen de cada vista */
if ( 'articulo' === $vista ) {
	$a     = $rv['a'];
	$title = $a['t'] . ' · FOCO';
	$desc  = (string) ( $a['d'] ?? '' );
	$canon = $artu( $a );
	$ogimg = msb_rv_img( $a['img'] ?? '' );
} elseif ( 'numeros' === $vista ) {
	$title = 'Números de FOCO · Hojea la revista';
	$desc  = 'Hojea FOCO Nº 01, invierno 2027, página a página: 48 páginas sobre la noche de Barcelona.';
	$canon = home_url( '/revista/numeros/' );
	$ogimg = $b . 'img/og.jpg';
} elseif ( 'donde' === $vista ) {
	$title = 'Dónde encontrar FOCO en papel';
	$desc  = 'FOCO se reparte gratis en hoteles, salas, bares y restaurantes de Barcelona.';
	$canon = home_url( '/revista/donde/' );
	$ogimg = $b . 'img/og.jpg';
} else {
	$title = 'FOCO · La revista de la noche de Barcelona';
	$desc  = 'FOCO es la revista gratuita de la noche de Barcelona: reportajes, entrevistas, salas, agenda y cómo volver a casa. Nº 01, invierno 2027.';
	$canon = $home;
	$ogimg = $b . 'img/og.jpg';
}
$nav = array(
	'inicio'  => array( 'Revista', $home ),
	'arts'    => array( 'Artículos', $home . '#articulos' ),
	'numeros' => array( 'Números', home_url( '/revista/numeros/' ) ),
	'donde'   => array( 'Dónde encontrarla', home_url( '/revista/donde/' ) ),
	'app'     => array( 'App FOCO', $app ),
);

/* Cuerpo de un artículo: bloques p, h, quote, q, li, li2 y las listas especiales top y horo. */
$cuerpo = function ( $a ) {
	$h = '';
	foreach ( (array) ( $a['b'] ?? array() ) as $bl ) {
		if ( ! is_array( $bl ) ) {
			continue;
		}
		if ( isset( $bl['p'] ) ) {
			$h .= '<p>' . esc_html( $bl['p'] ) . '</p>';
		} elseif ( isset( $bl['h'] ) ) {
			$h .= '<h2>' . esc_html( $bl['h'] ) . '</h2>';
		} elseif ( isset( $bl['quote'] ) ) {
			$h .= '<blockquote>' . esc_html( $bl['quote'] ) . '</blockquote>';
		} elseif ( isset( $bl['q'] ) ) {
			$h .= '<p class="q">' . esc_html( $bl['q'] ) . '</p>';
		} elseif ( isset( $bl['li'] ) ) {
			$h .= '<ul>';
			foreach ( (array) $bl['li'] as $x ) {
				$h .= '<li>' . esc_html( $x ) . '</li>';
			}
			$h .= '</ul>';
		} elseif ( isset( $bl['li2'] ) ) {
			$x  = array_values( (array) $bl['li2'] );
			$h .= '<div class="hito"><b>' . esc_html( $x[0] ?? '' ) . '</b><div><strong>' . esc_html( $x[1] ?? '' ) . '</strong><p>' . esc_html( $x[2] ?? '' ) . '</p></div></div>';
		}
	}
	if ( ! empty( $a['top'] ) ) {
		$h .= '<ol class="top">';
		foreach ( (array) $a['top'] as $i => $x ) {
			$n  = esc_html( $x['n'] ?? '' );
			$n  = ! empty( $x['l'] ) ? '<a href="' . esc_url( home_url( '/revista/app/ficha/l/' . rawurlencode( $x['l'] ) . '/' ) ) . '">' . $n . '</a>' : $n;
			$h .= '<li><span class="d">' . ( (int) $i + 1 ) . '</span><div><strong>' . $n . '</strong> <em>' . esc_html( $x['b'] ?? '' ) . '</em><p>' . esc_html( $x['t'] ?? '' ) . '</p></div></li>';
		}
		$h .= '</ol>';
	}
	if ( ! empty( $a['horo'] ) ) {
		$h .= '<div class="horo">';
		foreach ( (array) $a['horo'] as $x ) {
			$h .= '<div><strong class="d">' . esc_html( $x['n'] ?? '' ) . '</strong><small>' . esc_html( $x['b'] ?? '' ) . '</small><p>' . esc_html( $x['t'] ?? '' ) . '</p>'
				. ( ! empty( $x['l'] ) ? '<a href="' . esc_url( home_url( '/revista/app/ficha/l/' . rawurlencode( $x['l'] ) . '/' ) ) . '">' . esc_html( $x['x'] ?? 'Ver el sitio' ) . '</a>' : '' ) . '</div>';
		}
		$h .= '</div>';
	}
	if ( ! empty( $a['nota'] ) ) {
		$h .= '<p class="nota">' . esc_html( $a['nota'] ) . '</p>';
	}
	return $h;
};
$tarjeta = function ( $a, $grande = false ) use ( $artu ) {
	return '<a class="art' . ( $grande ? ' big' : '' ) . '" href="' . esc_url( $artu( $a ) ) . '"><img src="' . esc_url( msb_rv_img( $a['img'] ?? '', $grande ? 1280 : 720 ) ) . '" alt="" loading="lazy" width="720" height="480">'
		. '<div><span class="lab o">' . esc_html( $a['tipo'] ?? '' ) . '</span><h3>' . esc_html( $a['t'] ) . '</h3><p>' . esc_html( $a['d'] ?? '' ) . '</p>'
		. '<small class="m">' . ( ! empty( $a['min'] ) ? (int) $a['min'] . ' min de lectura' : '' ) . ( ! empty( $a['pag'] ) ? ' · pág. ' . (int) $a['pag'] : '' ) . '</small></div></a>';
};
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?php echo esc_html( $title ); ?></title>
<meta name="description" content="<?php echo esc_attr( wp_trim_words( $desc, 30, '…' ) ); ?>">
<link rel="canonical" href="<?php echo esc_url( $canon ); ?>">
<meta name="theme-color" content="#0A0A0A">
<link rel="icon" href="<?php echo esc_url( $b ); ?>icons/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="<?php echo esc_url( $b ); ?>icons/apple-touch-icon.png">
<meta property="og:type" content="<?php echo 'articulo' === $vista ? 'article' : 'website'; ?>"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="FOCO Barcelona">
<meta property="og:title" content="<?php echo esc_attr( $title ); ?>"><meta property="og:description" content="<?php echo esc_attr( $desc ); ?>">
<meta property="og:image" content="<?php echo esc_url( $ogimg ); ?>"><meta property="og:url" content="<?php echo esc_url( $canon ); ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="<?php echo esc_url( $b ); ?>fonts/bebas-neue.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="<?php echo esc_url( $b ); ?>fonts/work-sans.woff2" as="font" type="font/woff2" crossorigin>
<?php
$ld = array( '@context' => 'https://schema.org', '@type' => 'Periodical', 'name' => 'FOCO', 'description' => 'La revista trimestral y gratuita de la noche de Barcelona.', 'inLanguage' => 'es', 'url' => $home, 'publisher' => array( '@type' => 'Organization', 'name' => 'Media Show BCN', 'url' => home_url( '/' ) ) );
if ( 'articulo' === $vista ) {
	$ld = array( '@context' => 'https://schema.org', '@type' => 'Article', 'headline' => $a['t'], 'description' => $desc, 'image' => $ogimg, 'url' => $canon, 'inLanguage' => 'es', 'isPartOf' => array( '@type' => 'PublicationIssue', 'issueNumber' => '1', 'isPartOf' => array( '@type' => 'Periodical', 'name' => 'FOCO' ) ), 'publisher' => array( '@type' => 'Organization', 'name' => 'Media Show BCN', 'url' => home_url( '/' ) ) );
}
?>
<script type="application/ld+json"><?php echo wp_json_encode( $ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ); ?></script>
<style>
@font-face{font-family:"Bebas Neue";src:url(<?php echo esc_url( $b ); ?>fonts/bebas-neue.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Work Sans";src:url(<?php echo esc_url( $b ); ?>fonts/work-sans.woff2) format("woff2");font-weight:300 800;font-display:swap}
:root{--n:#0A0A0A;--o:#E65837;--c:#F4F0E8;--g:#A7A49B;--l:#2A2926;--s:#161513}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{font-family:"Work Sans",system-ui,sans-serif;background:var(--n);color:var(--c);font-size:17px;line-height:1.6;overflow-x:hidden}
img{max-width:100%;height:auto;display:block}
a{color:inherit}
.d,h1,h2,h3{font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;line-height:.95;letter-spacing:.01em}
.o{color:var(--o)}.m{color:var(--g)}
.lab{display:block;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase}
.wrap{width:min(1120px,100% - 40px);margin-inline:auto}
section{padding:56px 0}
.sh{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:22px}.sh h2{font-size:clamp(40px,7vw,64px)}.sh a{font-size:14px;font-weight:600;color:var(--o);text-decoration:none}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:999px;font-weight:600;text-decoration:none;border:1.5px solid var(--c);font-size:15px;background:none;color:var(--c);cursor:pointer}
.btn.p{background:var(--o);border-color:var(--o);color:var(--n)}
a:focus-visible,button:focus-visible{outline:3px solid var(--o);outline-offset:3px}
.logo{font-family:"Bebas Neue";font-size:34px;display:inline-flex;align-items:center;line-height:.8;text-decoration:none}
.logo i{display:inline-block;width:.62em;height:.62em;border-radius:50%;background:var(--o);margin:0 .035em}
header{position:sticky;top:0;z-index:20;background:rgba(10,10,10,.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--l)}
header .wrap{display:flex;align-items:center;gap:22px;min-height:64px}
header nav{display:flex;gap:20px;margin-left:auto;font-size:14px;font-weight:500}
header nav a{text-decoration:none;color:var(--g)}header nav a[aria-current]{color:var(--c)}
header .btn{min-height:40px;padding:0 16px;font-size:14px}
.menu{display:none;background:none;border:0;color:var(--c);font:600 14px "Work Sans";margin-left:auto;min-height:44px;cursor:pointer}
@media (max-width:900px){header nav{display:none;position:absolute;left:0;right:0;top:64px;flex-direction:column;gap:0;background:var(--n);border-bottom:1px solid var(--l);padding:8px 20px 16px}header nav.on{display:flex}header nav a{padding:12px 0;font-size:17px;color:var(--c)}.menu{display:block}header .btn.an{display:none}}
.hero{padding:40px 0 24px}
.hero .wrap{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center}
.hero h1{font-size:clamp(60px,10vw,128px);margin:12px 0 18px}
.hero .lead{font-size:clamp(17px,2.2vw,20px);color:#E6E1D6;max-width:560px}
.hero .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.hero .cover{border-radius:6px;box-shadow:0 30px 80px rgba(0,0,0,.6);transform:rotate(2deg);max-width:420px;justify-self:center}
@media (max-width:760px){.hero .wrap{grid-template-columns:1fr}.hero .cover{max-width:300px;order:-1}}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
@media (max-width:900px){.grid{grid-template-columns:repeat(2,1fr)}}@media (max-width:600px){.grid{grid-template-columns:1fr}}
.art{display:block;text-decoration:none}.art img{aspect-ratio:3/2;object-fit:cover;border-radius:12px;margin-bottom:14px;background:var(--s)}
.art h3{font-size:32px;margin:6px 0 8px}.art p{color:#DAD5CA;font-size:15px;margin-bottom:8px}.art small{font-size:13px}
.art.big{grid-column:1/-1;display:grid;grid-template-columns:1.3fr 1fr;gap:28px;align-items:center}.art.big img{margin:0}.art.big h3{font-size:clamp(40px,6vw,64px)}
@media (max-width:760px){.art.big{grid-template-columns:1fr}}
.news{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.nw{background:var(--s);border:1px solid var(--l);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.nw img{aspect-ratio:16/9;object-fit:cover}.nw div{padding:16px;display:flex;flex-direction:column;gap:8px;flex:1}.nw h3{font-size:26px}.nw p{font-size:15px;color:#DAD5CA;flex:1}.nw a{font-weight:600;color:var(--o);text-decoration:none;font-size:15px}
.ag{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.ag a,.ag div{display:grid;grid-template-columns:64px 1fr;gap:14px;padding:14px;border-radius:14px;background:var(--s);border:1px solid var(--l);text-decoration:none}
.ag .f{text-align:center;font-family:"Bebas Neue";font-size:30px;line-height:1;color:var(--o)}.ag .f small{display:block;font:600 11px "Work Sans";letter-spacing:.1em;text-transform:uppercase;color:var(--g)}
.ag b{display:block;font-size:15px;line-height:1.3}.ag span{font-size:13px;color:var(--g)}
.src{font-size:12px;color:var(--g);margin-top:12px}
.band{background:var(--o);color:var(--n)}.band .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px}.band h2{font-size:clamp(40px,7vw,72px)}.band p{max-width:520px}.band .btn{border-color:var(--n);color:var(--n)}.band .btn.p{background:var(--n);color:var(--c)}
.light{background:var(--c);color:var(--n)}.light .m{color:#5b5850}
article.post{padding:30px 0 40px}.post .wrap{max-width:760px}
.post h1{font-size:clamp(52px,9vw,96px);margin:12px 0 16px}.post .ent{font-size:clamp(19px,2.6vw,22px);color:#E6E1D6;margin-bottom:18px}
.post .hero-img{width:min(1120px,100% - 40px);margin:0 auto 34px;border-radius:14px;aspect-ratio:16/9;object-fit:cover}
.post .body p{margin:0 0 1.1em}.post .body h2{font-size:44px;margin:1.2em 0 .4em;color:var(--o)}
.post blockquote{font-family:"Bebas Neue";font-size:clamp(34px,5vw,48px);line-height:1;margin:1em 0;padding-left:18px;border-left:4px solid var(--o)}
.post .q{font-weight:700;color:var(--o)}.post ul{margin:0 0 1.2em 1.2em}.post li{margin:.3em 0}
.hito{display:grid;grid-template-columns:80px 1fr;gap:14px;padding:14px 0;border-top:1px solid var(--l)}.hito b{font-family:"Bebas Neue";font-size:30px;color:var(--o);font-weight:400}.hito p{margin:4px 0 0!important;color:#DAD5CA}
.top{list-style:none;margin:0!important}.top li{display:grid;grid-template-columns:54px 1fr;gap:14px;padding:16px 0;border-top:1px solid var(--l)}.top .d{font-size:48px;color:var(--o)}.top em{color:var(--g);font-style:normal;font-size:14px}.top p{margin:4px 0 0!important;color:#DAD5CA}.top a{color:var(--c)}
.horo{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.horo div{background:var(--s);border:1px solid var(--l);border-radius:14px;padding:14px}.horo strong{font-size:30px;font-weight:400;display:block}.horo small{color:var(--g);font-size:12px}.horo p{font-size:15px;margin:8px 0!important}.horo a{color:var(--o);font-size:14px;font-weight:600}
.nota{color:var(--g);font-style:italic}
.meta{display:flex;flex-wrap:wrap;gap:10px 18px;font-size:14px;color:var(--g)}
.pages{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px}
.pages button{background:none;border:0;color:inherit;cursor:pointer;text-align:left;font:inherit}.pages img{border-radius:4px;box-shadow:0 10px 30px rgba(0,0,0,.5);aspect-ratio:150/232;object-fit:cover;width:100%}
.pages small{display:block;margin-top:8px;font-size:13px;color:var(--g)}.pages b{color:var(--c);font-weight:600}
dialog{border:0;background:rgba(0,0,0,.94);color:var(--c);width:100vw;height:100vh;max-width:none;max-height:none;padding:0}
dialog .v{display:flex;align-items:center;justify-content:center;height:100%;padding:56px 12px 70px}dialog img{max-height:100%;width:auto;margin:auto;border-radius:4px}
dialog .x{position:fixed;top:12px;right:12px}dialog .pv,dialog .nx{position:fixed;top:50%;transform:translateY(-50%);width:52px;height:52px;padding:0;font-size:26px}dialog .pv{left:12px}dialog .nx{right:12px}
dialog .cap{position:fixed;bottom:18px;left:0;right:0;text-align:center;font-size:14px;color:var(--g)}
.card{background:var(--s);border:1px solid var(--l);border-radius:18px;padding:24px}
footer{border-top:1px solid var(--l);padding:40px 0 60px;font-size:14px;color:var(--g)}footer .wrap{display:flex;flex-wrap:wrap;gap:24px;justify-content:space-between}footer nav{display:flex;flex-wrap:wrap;gap:16px}footer a{text-decoration:none}
</style>
</head>
<body>
<header><div class="wrap">
<a class="logo" href="<?php echo esc_url( $home ); ?>" aria-label="FOCO, la revista">F<i></i>C<i></i></a>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menú</button>
<nav id="nav" aria-label="Secciones">
<?php
foreach ( $nav as $k => $n ) {
	$cur = ( $k === $vista || ( 'arts' === $k && 'articulo' === $vista ) ) ? ' aria-current="page"' : '';
	echo '<a href="' . esc_url( $n[1] ) . '"' . $cur . '>' . esc_html( $n[0] ) . '</a>'; // phpcs:ignore WordPress.Security.EscapeOutput
}
?>
</nav>
<a class="btn an" href="<?php echo esc_url( home_url( '/revista/anunciate/' ) ); ?>">Anúnciate</a>
</div></header>
<main>
<?php if ( 'inicio' === $vista ) : ?>
<section class="hero"><div class="wrap">
	<div><span class="lab o">Nº 01 · Invierno 2027 · Gratis</span>
	<h1>La ciudad se apaga.<br><span class="o">Empieza el show.</span></h1>
	<p class="lead">FOCO es la revista gratuita de la noche de Barcelona: dónde suena bien, dónde se cena a las dos, qué sala merece el viaje y cómo volver a casa. Sale en papel el 3 de febrero; aquí ya puedes leerla.</p>
	<div class="cta"><a class="btn p" href="<?php echo esc_url( home_url( '/revista/numeros/' ) ); ?>">Hojear el Nº 01</a><a class="btn" href="#articulos">Leer los artículos</a><a class="btn" href="<?php echo esc_url( $app ); ?>">Abrir la app FOCO</a></div></div>
	<a href="<?php echo esc_url( home_url( '/revista/numeros/' ) ); ?>"><img class="cover" src="<?php echo esc_url( $b ); ?>p/01.webp" width="780" height="1205" alt="Portada de FOCO Nº 01: La ciudad se apaga. Empieza el show." fetchpriority="high"></a>
</div></section>

	<?php if ( $arts ) : ?>
<section id="articulos"><div class="wrap">
	<div class="sh"><h2>En este <span class="o">número</span></h2></div>
	<div class="grid"><?php foreach ( $arts as $i => $a ) { echo $tarjeta( $a, 0 === $i ); } // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
</div></section>
	<?php endif; ?>

	<?php
	$news = msb_rv_datos( 'noticias' );
	usort(
		$news,
		function ( $x, $y ) {
			return strcmp( (string) ( $y['f'] ?? '' ), (string) ( $x['f'] ?? '' ) );
		}
	);
	if ( $news ) :
		?>
<section id="noticias" style="padding-top:0"><div class="wrap">
	<div class="sh"><h2>Lo último en <span class="o">FOCO</span></h2></div>
	<div class="news">
		<?php
		foreach ( array_slice( $news, 0, 6 ) as $n ) {
			$ac = (string) ( $n['accion'] ?? '' );
			if ( 0 === strpos( $ac, 'wa:' ) ) {
				$href = $wa( substr( $ac, 3 ) );
			} elseif ( 'leer' === $ac ) {
				$href = home_url( '/revista/numeros/' );
			} elseif ( 0 === strpos( $ac, '#' ) ) {
				$href = $app . $ac;
			} elseif ( preg_match( '#^https://#', $ac ) ) {
				$href = $ac;
			} else {
				$href = $app;
			}
			echo '<div class="nw"><img src="' . esc_url( msb_rv_img( $n['img'] ?? '', 720 ) ) . '" alt="" loading="lazy" width="720" height="405"><div>'
				. ( ! empty( $n['f'] ) ? '<span class="lab m">' . esc_html( $fecha( $n['f'] ) ) . '</span>' : '' )
				. '<h3>' . esc_html( $n['t'] ?? '' ) . '</h3><p>' . esc_html( $n['d'] ?? '' ) . '</p>'
				. '<a href="' . esc_url( $href ) . '" rel="noopener">' . esc_html( ( $n['cta'] ?? '' ) ?: 'Ver más' ) . ' →</a></div></div>';
		}
		?>
	</div>
</div></section>
	<?php endif; ?>

	<?php
	$ents = function_exists( 'foco28e_publicas' ) ? array_slice( foco28e_publicas(), 0, 3 ) : array();
	if ( $ents ) :
		?>
<section id="entradas" style="padding-top:0"><div class="wrap">
	<div class="sh"><h2>Entradas <span class="o">FOCO</span></h2><a href="<?php echo esc_url( $app . '#entradas' ); ?>">Todas en la app →</a></div>
	<div class="ag">
		<?php
		foreach ( $ents as $e ) {
			$ts = $e['fecha'] ? strtotime( $e['fecha'] . ' 12:00:00' ) : 0;
			echo '<a href="' . esc_url( $app . '#entradas' ) . '"><span class="f">' . ( $ts ? esc_html( gmdate( 'j', $ts ) ) . '<small>' . esc_html( date_i18n( 'M', $ts ) ) . '</small>' : '·' ) . '</span><span><b>' . esc_html( $e['t'] ) . '</b><span>'
				. esc_html( trim( ( $e['hora'] ? $e['hora'] . ' · ' : '' ) . $e['lugar'] . ' · ' . ( $e['agotado'] ? 'Agotadas' : $e['desde_txt'] ), ' ·' ) ) . '</span></span></a>';
		}
		?>
	</div>
</div></section>
	<?php endif; ?>

	<?php
	$ag = msb_rv_agenda();
	if ( $ag ) :
		?>
<section id="agenda" style="padding-top:0"><div class="wrap">
	<div class="sh"><h2>Esta semana en <span class="o">Barcelona</span></h2><a href="<?php echo esc_url( $app . '#noche' ); ?>">Toda la agenda en la app →</a></div>
	<div class="ag">
		<?php
		foreach ( $ag as $e ) {
			$ts = strtotime( $e['f'] . ' 12:00:00' );
			$tx = trim( implode( ' · ', array_filter( array( $e['h'] ?? '', $e['lugar'] ?: ( $e['b'] ?? '' ), $e['p'] ?? '' ) ) ) );
			$in = '<span class="f">' . esc_html( gmdate( 'j', $ts ) ) . '<small>' . esc_html( date_i18n( 'D', $ts ) ) . '</small></span><span><b>' . esc_html( $e['t'] ) . '</b><span>' . esc_html( $tx ) . '</span></span>';
			echo ! empty( $e['u'] ) && preg_match( '#^https?://#', $e['u'] ) ? '<a href="' . esc_url( $e['u'] ) . '" rel="noopener nofollow">' . $in . '</a>' : '<div>' . $in . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput
		}
		?>
	</div>
	<?php if ( defined( 'FOCO26C_FUENTE' ) ) : ?><p class="src">Fuente: <?php echo esc_html( FOCO26C_FUENTE ); ?>.</p><?php endif; ?>
</div></section>
	<?php endif; ?>

<section class="band"><div class="wrap">
	<div><h2>La noche, en tu móvil</h2><p>La app FOCO es gratis: agenda de hoy, mapa de locales, planes, chollos, entradas y el último metro para volver.</p></div>
	<div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn p" href="<?php echo esc_url( $app ); ?>">Abrir la app</a><a class="btn" href="<?php echo esc_url( home_url( '/revista/donde/' ) ); ?>">Dónde recoger la revista</a></div>
</div></section>

<?php elseif ( 'articulo' === $vista ) : ?>
<article class="post">
	<div class="wrap">
		<span class="lab o"><?php echo esc_html( $a['tipo'] ?? '' ); ?> · FOCO Nº 01</span>
		<h1><?php echo esc_html( $a['t'] ); ?></h1>
		<?php if ( ! empty( $a['d'] ) ) : ?><p class="ent"><?php echo esc_html( $a['d'] ); ?></p><?php endif; ?>
		<p class="meta"><?php echo ! empty( $a['min'] ) ? '<span>' . (int) $a['min'] . ' min de lectura</span>' : ''; ?><?php echo ! empty( $a['pag'] ) ? '<a href="' . esc_url( home_url( '/revista/numeros/#p' . (int) $a['pag'] ) ) . '">Página ' . (int) $a['pag'] . ' de la revista</a>' : ''; ?></p>
	</div>
	<img class="hero-img" src="<?php echo esc_url( msb_rv_img( $a['img'] ?? '' ) ); ?>" alt="" width="1280" height="720" fetchpriority="high" style="margin-top:28px">
	<div class="wrap body"><?php echo $cuerpo( $a ); // phpcs:ignore WordPress.Security.EscapeOutput -- escapado dentro ?></div>
</article>
	<?php
	$otros = array_values(
		array_filter(
			$arts,
			function ( $x ) use ( $a ) {
				return ( $x['id'] ?? '' ) !== $a['id'];
			}
		)
	);
	if ( $otros ) :
		?>
<section style="border-top:1px solid var(--l)"><div class="wrap">
	<div class="sh"><h2>Sigue <span class="o">leyendo</span></h2><a href="<?php echo esc_url( $home . '#articulos' ); ?>">Todos los artículos →</a></div>
	<div class="grid"><?php foreach ( array_slice( $otros, 0, 3 ) as $x ) { echo $tarjeta( $x ); } // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
</div></section>
	<?php endif; ?>

<?php elseif ( 'numeros' === $vista ) : ?>
<section><div class="wrap">
	<span class="lab o">Hemeroteca</span>
	<div class="sh"><h2>Nº 01 · <span class="o">Invierno 2027</span></h2><a href="<?php echo esc_url( $wa( 'Hola, quiero el PDF de FOCO Nº 01' ) ); ?>" rel="noopener">Pedir el PDF →</a></div>
	<p class="m" style="margin:-8px 0 24px">48 páginas. Toca una página para verla en grande; usa las flechas para pasar.</p>
	<div class="pages" id="pages">
		<?php
		for ( $i = 1; $i <= 48; $i++ ) {
			$nn = sprintf( '%02d', $i );
			$ti = ( $paginas[ $i ] ?? '' ) ?: 'Publicidad';
			echo '<button type="button" id="p' . (int) $i . '" data-p="' . (int) $i . '" data-src="' . esc_url( $b . 'p/' . $nn . '.webp' ) . '" data-cap="' . esc_attr( 'Página ' . $i . ' · ' . $ti ) . '"><img src="' . esc_url( $b . 'p/t' . $nn . '.webp' ) . '" width="150" height="232" alt="' . esc_attr( 'Página ' . $i . ': ' . $ti ) . '" loading="lazy"><small><b>' . (int) $i . '</b> · ' . esc_html( $ti ) . '</small></button>';
		}
		?>
	</div>
	<p class="m" style="margin-top:36px">El Nº 02 sale en primavera de 2027.</p>
</div></section>
<dialog id="dlg" aria-label="Página de la revista"><div class="v"><img id="dimg" alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></div><button class="btn x" type="button" data-x>Cerrar</button><button class="btn pv" type="button" data-d="-1" aria-label="Página anterior">‹</button><button class="btn nx" type="button" data-d="1" aria-label="Página siguiente">›</button><p class="cap" id="dcap" aria-live="polite"></p></dialog>

<?php elseif ( 'donde' === $vista ) : ?>
<section><div class="wrap" style="max-width:820px">
	<span class="lab o">FOCO en papel</span>
	<h2 style="font-size:clamp(48px,9vw,88px);margin:10px 0 18px">Dónde <span class="o">encontrarla</span></h2>
	<p style="font-size:19px;color:#E6E1D6">FOCO se reparte gratis en hoteles, salas, bares y restaurantes de Barcelona. El Nº 01 sale el 3 de febrero de 2027.</p>
	<div class="card" style="margin:28px 0">
		<h3 style="font-size:32px;margin-bottom:8px">Lista de puntos FOCO</h3>
		<p class="m">Publicaremos aquí la lista de sitios donde recogerla antes del 3 de febrero. Mientras tanto, puedes leerla entera en esta web.</p>
		<p style="margin-top:16px"><a class="btn p" href="<?php echo esc_url( home_url( '/revista/numeros/' ) ); ?>">Hojear el Nº 01</a></p>
	</div>
	<div class="card">
		<h3 style="font-size:32px;margin-bottom:8px">¿Quieres FOCO en tu local?</h3>
		<p class="m">Buscamos hoteles, salas, bares y tiendas que quieran ser punto FOCO y repartir la revista gratis a sus clientes.</p>
		<p style="margin-top:16px"><a class="btn" href="<?php echo esc_url( $wa( 'Hola, quiero que mi local sea punto FOCO' ) ); ?>" rel="noopener">Ser punto FOCO por WhatsApp</a></p>
	</div>
</div></section>
<?php endif; ?>
</main>
<footer><div class="wrap">
	<div><a class="logo" href="<?php echo esc_url( $home ); ?>" aria-label="FOCO">F<i></i>C<i></i></a><p style="margin-top:10px">La revista gratuita de la noche de Barcelona.<br>Una publicación de <a href="<?php echo esc_url( home_url( '/' ) ); ?>">Media Show BCN</a>.</p></div>
	<nav aria-label="Pie"><a href="<?php echo esc_url( home_url( '/revista/numeros/' ) ); ?>">Números</a><a href="<?php echo esc_url( home_url( '/revista/donde/' ) ); ?>">Dónde encontrarla</a><a href="<?php echo esc_url( $app ); ?>">App FOCO</a><a href="<?php echo esc_url( home_url( '/revista/anunciate/' ) ); ?>">Anúnciate</a><a href="<?php echo esc_url( $wa( 'Hola, os escribo por la revista FOCO' ) ); ?>" rel="noopener">Contacto</a></nav>
</div></footer>
<script>
(() => {
  const m = document.querySelector('.menu'), n = document.getElementById('nav');
  m && m.addEventListener('click', () => { const on = n.classList.toggle('on'); m.setAttribute('aria-expanded', on) });
  n && n.addEventListener('click', e => { if (e.target.closest('a')) { n.classList.remove('on'); m.setAttribute('aria-expanded', 'false') } });
  const d = document.getElementById('dlg'); if (!d) return;
  const bs = [...document.querySelectorAll('#pages [data-p]')]; let i = 0;
  const show = k => { i = (k + bs.length) % bs.length; const b = bs[i]; document.getElementById('dimg').src = b.dataset.src; document.getElementById('dimg').alt = b.dataset.cap; document.getElementById('dcap').textContent = b.dataset.cap; history.replaceState(null, '', '#p' + b.dataset.p) };
  document.getElementById('pages').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { show(bs.indexOf(b)); d.showModal() } });
  d.addEventListener('click', e => { const x = e.target.closest('[data-d]'); if (x) show(i + +x.dataset.d); else if (e.target.closest('[data-x]') || e.target === d) d.close() });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1) });
  d.addEventListener('close', () => history.replaceState(null, '', location.pathname));
  let sx = 0; d.addEventListener('touchstart', e => { sx = e.touches[0].clientX }, { passive: true });
  d.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)) });
  const h = location.hash.match(/^#p(\d+)$/); if (h) { const k = bs.findIndex(b => b.dataset.p === h[1]); if (k >= 0) { show(k); d.showModal() } }
})();
</script>
</body>
</html>
