# Media Show BCN — Web y Cotizador 3D: registro de cambios

## 7.46.0 (2026-12-25) — PREPARADO, SIN SUBIR
- Web de FOCO para el lector en /revista/ (`templates/revista-lector.php`, nuevo), con la imagen de la revista y sin la cabecera de Media Show:
  - /revista/: portada del Nº 01, los 9 artículos, lo último de FOCO, Entradas FOCO (si hay), la agenda de esta semana (Open Data BCN) y acceso a la app.
  - /revista/articulos/{id}/: una página indexable por artículo, con título, entradilla, foto, texto, schema Article y «Sigue leyendo». Un id que no existe vuelve a /revista/#articulos.
  - /revista/numeros/: las 48 páginas del Nº 01 con visor a pantalla completa (flechas, teclado y deslizar). Cada página tiene su enlace (#p12).
  - /revista/donde/: aviso de que la lista de puntos FOCO se publica antes del 3 de febrero y botón «Ser punto FOCO».
  - /revista/anunciate/: la página para anunciantes de antes, sin cambios de contenido. Su logo lleva a /revista/.
  - /revista/sitemap.xml, añadido al índice de Yoast.
- Los textos salen de FOCO › Redacción (plugin «FOCO · App»). /revista/app/ y ?privacidad=1 no cambian.

## 7.45.2 (2026-12-25) — SUBIDO
- La puerta de la tienda («entra o regístrate») admite el filtro `msb_tienda_publica`. FOCO lo usa para que la página de pago y la de «pedido recibido» de una entrada comprada en la app FOCO se abran sin la cuenta de Media Show. El resto de la tienda sigue pidiendo la cuenta.

## 7.45.1 (2026-12-25) — SUBIDO
- Escaparate de la tienda adaptado al tema oscuro de la web: categorías, filtros, título y textos con el color del tema; categoría activa en naranja.
- Aforo con «Aforo mínimo» del producto: «Desde 200 personas» (antes salía «Más de 199 personas»).
- Los packs se ordenan por precio al cargar la página (en el móvil salían desordenados).

## 7.45.0 (2026-12-25) — SUBIDO
- Tienda al estilo de los buscadores de ofertas (`includes/tienda.php`, nuevo):
  - Escaparate «Elige tu pack» arriba de /tienda/ (solo en la primera página, sin búsqueda ni orden): tarjeta con foto, nombre sobre la foto, aforo («Hasta 120 personas»), para quién, etiquetas de qué incluye (5 y «+N más»), precio y «Ver el pack».
  - Filtro por número de invitados (marca «El que te encaja», el más barato que cabe) y orden por precio o por invitados.
  - Accesos por categoría con su número de productos (Todo, Packs, Extras, Equipos) en la tienda y en cada categoría.
  - Las tarjetas de packs del catálogo muestran también el aforo y 3 etiquetas.
  - Datos: los campos de aforo del producto y los nuevos «Para quién» y «Qué incluye»; si están vacíos, la descripción corta («Para …: lista. Hasta N personas.»).

## 7.44.1 (2026-12-22) — SUBIDO
- Arregla el error fatal en el carrito de un cliente con cuenta sin créditos: `get_user_meta()` devolvía '' y `(array) ''` daba una entrada que no era un crédito. Nueva `msb_creditos()` que solo devuelve créditos (`includes/acceso.php`).

## 7.44.0 (2026-12-22) — SUBIDO
- Descripción para buscadores (meta, Open Graph y Twitter) en /tienda/ y /presupuesto/ cuando Yoast no tiene una (`includes/servidor.php`).
- Productos sin precio muestran «Precio a consultar» en lugar de un hueco (`woocommerce_empty_price_html`, `includes/catalog.php`).

## 7.43.3 (2026-12-18) — SUBIDO
- Nuevo `includes/servidor.php`:
  - Compresión gzip (y brotli si IONOS la tiene) para HTML, CSS, JS, JSON, SVG y XML: bloque «MediaShow Compresion» en .htaccess, dentro de `<IfModule>` de cada módulo y de mod_filter. No comprime text/plain (el .txt del mapa se pide por trozos).
  - http → https con 301 (308 para POST) desde PHP, solo en mediashowbcn.com y www; /.well-known/ libre.
  - «Dirección de WordPress» en https con un filtro de `option_siteurl` (IONOS la fija en wp-config.php con http).
  - El índice de sitemaps de Yoast sale en https (filtro `wpseo_sitemap_index_links`); se vacía su caché una vez.
- 7.43.0–7.43.2 fueron pasos intermedios de la misma subida (comprobación de https en el servidor antes de forzarlo).

## 7.42.0 (2026-12-18) — SUBIDO
- La app FOCO sale de este plugin y pasa a dos plugins propios: «FOCO · App» 25.0.0 (código, datos y API /foco/v1/ y /foco/v25/) y «FOCO · Recursos de la app» 1.0.0 (mapa, revista, fotos, vídeo, librerías).
- Se quitan assets/foco-app/ e includes/foco-app.php, foco-api.php, foco-v12.php y assetlinks.json. templates/revista.php pide el vídeo a /revista/app/vid/.
- Incluye la 7.41.1 (rest-auth.php).
- Probado con Apache real en local (reglas .htaccess con RewriteCond -f) y en producción: app, mapa (206), API v1 y v25, assetlinks y ads.txt responden.

## 7.41.1 (2026-12-18)
- API REST en IONOS: añade `includes/rest-auth.php` para leer credenciales Basic desde `X-WP-Authorization` (o `HTTP_AUTHORIZATION`/`REDIRECT_HTTP_AUTHORIZATION`) solo en peticiones HTTPS a `/wp-json/`, sin tocar `.htaccess`. Resuelve el `401 rest_not_logged_in` cuando Apache recorta la cabecera `Authorization`.

## 7.41.0
- App FOCO v12: castellano, catalán e inglés; enlaces directos (#local-ID, #plan-ID…); sellos; ocio seguro; aviso de último metro; página de privacidad.
- Eventos del público: POST /foco/v1/evento guarda en una bandeja (máx. 300) y avisa por email. Se aprueban o descartan en Herramientas › FOCO · Eventos; los aprobados salen en /eventos sin el contacto.
- Planes de grupo con votos (POST grupo, GET grupo/{id}, POST grupo/{id}/voto), solo con locales de la guía y 14 días de vida.
- Panel privado de cada local (/revista/app/panel/, clave HMAC; enlaces en Herramientas › FOCO · Paneles) e informe público agregado (/revista/app/informe/).
- Nuevos eventos de estadística: llamar, llegar, instagram, web, guardar, sello, grupo, idioma, ocio-seguro, metro-aviso, evento-envio.

## 7.40.0
- App FOCO v11: mapa más claro y fácil de usar. Iconos por tipo de sitio, botones Metro y Más (¿Cómo vuelvo?, Sorpréndeme, Vista 3D), fichas con Cómo llegar.

## 7.39.0
- App FOCO v10: el mapa se carga por trozos (HTTP Range) desde map/bcn.pmtiles: unos 650 KB en vez de 11,3 MB. Si falla, usa el .txt de reserva.
- El plugin crea map/bcn.pmtiles a partir del .txt la primera vez que se pide (o en uploads/foco/ si la carpeta del plugin no deja escribir), porque no cabe en el ZIP.

## 7.38.2
- App FOCO: cabecera compacta con logo FOCO, buscar y guardados, y debajo la fecha y la hora. Se pliega al bajar.
- Historias nuevas con icono: Conciertos (agenda de hoy filtrada por música), Volver (metro y Nitbus), Sorpréndeme, Cócteles y Cenar.

## 7.38.1
- App FOCO: la cinta de próximos planes va pegada al menú de abajo y solo se ve en «Esta noche».
- «Listas FOCO» y «Guías de barrio» se juntan en un bloque «Descubre» con dos pestañas; listas en filas sin fotos y barrios en botones. Explorar usa las mismas filas, sin repetir fotos.

## 7.38.0
- App FOCO v9: los estilos ya no se quedan en caché (app.css?v=9, sw.js foco-app-v9) y aviso «Descarga la app» en el navegador.
- Nueva página /revista/app/descargar/ con el APK de Android FOCO-Barcelona-v9.apk.
- /.well-known/assetlinks.json para que la app Android abra mediashowbcn.com a pantalla completa.
- Nuevo evento de estadísticas «Clics en descargar la app».

## 7.37.0
- App FOCO v8 con estadísticas sin cookies: la app cuenta pantallas, entradas desde los QR de la revista, fichas, planes, artículos y clics en anuncios. No guarda IP ni usa cookies.
- Nueva API /wp-json/foco/v1/: locales, eventos, planes, artículos, noticias, metro y anuncios salen de los mismos archivos de la app; /hit suma los contadores; /resenas guarda las reseñas que envían los usuarios.
- Página Herramientas › FOCO · Estadísticas (7, 30, 90 y 365 días, CSV) con la lista de reseñas recibidas.

## 7.36.1
- Google AdSense: código de editor ca-pub-7055909360042939 por defecto. La web sirve /ads.txt y la etiqueta google-adsense-account para que Google verifique el sitio. No se carga ningún anuncio hasta poner el ID del bloque.

## 7.36.0
- App FOCO v7: inicio con «Ahora», «Volver a casa» y «Hoy», accesos tipo historias, destacados, noticias (data/noticias.json) y artículos de la revista con lector (data/articulos.json).
- Mapa vivo: líneas y estaciones de metro (data/metro.json, data/metro-lineas.json), buscador, modo «La noche en vivo» con reloj, capas, «Sorpréndeme» y «Cómo vuelvo a casa».

## 7.35.0
- App FOCO v4: huecos de publicidad («Publicidad · marca», o «Tu marca, aquí» si no están vendidos), data/anuncios.json y vídeo de noche (vid/noche.mp4).
- La app sirve mp4 y jpg con su tipo correcto y responde a peticiones por rangos, necesarias para el vídeo en iPhone.
- /revista/: vídeo de fondo en la portada (sin sonido, en bucle; no se carga con «reducir movimiento» ni con ahorro de datos).
- /revista/: dos huecos «Publicidad» con «Tu marca, aquí», que llevan al formulario o a WhatsApp.
- /revista/: Google AdSense opcional. Sin código ca-pub en los ajustes no se carga nada de Google. Con código, pide consentimiento antes de cargar y sirve /ads.txt.
- /revista/: más animación al hacer scroll (títulos, visor, calculadora, tarjetas escalonadas) y entrada animada de la portada; todo se desactiva con «reducir movimiento».

## 7.34.1
- Corrige las reglas de la app FOCO en .htaccess: el «$1» de la última regla se sustituía por la línea RewriteBase y Apache daba error 500 en toda la web.
- App FOCO v3: filtros Hoy, Mañana, Este finde y 7 días, «Para ti», Listas FOCO y Guías de barrio en Explorar, compartir y añadir al calendario; 3 ubicaciones de locales corregidas.

## 7.34.0
- App FOCO Barcelona (v2) en /revista/app/: agenda, planes, mapa de Barcelona, explorar, revista y guardados. Se sirve desde assets/foco-app/ con sus datos propios (data/*.json), sin API de WordPress por ahora.
- Reglas en .htaccess para que Apache entregue la app directamente; si no están, la sirve PHP con su tipo de archivo correcto.
- Botón «Abrir la app FOCO» en la portada de /revista/ y enlace «App FOCO» en su menú.

## 7.33.0
- Nuevo ajuste «Correo para avisos» (por defecto mediashowbcn@gmail.com). Los avisos de contacto, briefings, solicitudes del cotizador, FOCO y propuestas aprobadas van a ese correo. La web sigue mostrando el correo público de «Correo».

## 7.32.1
- Imágenes del email para marcas de FOCO en assets/foco/img/ (email-logo.png, email-hero.jpg, email-spread.jpg, email-mediashow.png).

## 7.32.0
- Nueva página /revista/ con FOCO, la revista de Media Show BCN: visor de las 48 páginas con los espacios publicitarios, calculadora de anuncios, patrocinios, calendario y formulario de anunciantes.
- El formulario de FOCO crea la ficha en «Clientes y solicitudes» (canal «Revista FOCO») y avisa por correo con Reply-To del anunciante.
- Privacidad del formulario en /revista/?privacidad=1.
- Enlace «Revista FOCO» en el menú Nosotros y en el pie.

## 7.31.0
- Una sola cabecera y un solo pie en toda la web, también en la tienda, las páginas de servicios y las legales. El menú tiene desplegables (Servicios, Eventos, Nosotros) y ya no incluye «Precios» ni «Cotizador 3D».
- Pie nuevo con servicios, eventos, empresa y contacto, y «© Media Show BCN. Todos los derechos reservados.» en lugar del crédito del tema.
- Páginas nuevas: Contacto (/contacto/) con formulario que crea la ficha en «Clientes y solicitudes» y avisa por correo, Quiénes somos (/quienes-somos/) y Cómo trabajamos (/como-trabajamos/) con pasos, consejos, preguntas frecuentes y llamada al render 3D.
- La antigua página de precios redirige (301) a «Cómo trabajamos».
- Galería con carrusel y miniaturas, con fotos reales de la biblioteca cuando no hay imágenes configuradas.
- Los packs de la portada usan fotos reales del equipo en lugar de los renders.
- Tienda: el título «Tienda» vuelve a verse en crudo con la tipografía de la marca, la etiqueta «¡Oferta!» pasa a naranja y la «Propuesta técnica» tiene foto.

## 7.30.1
- Página de presupuesto: el aviso de qué falta se ve al pulsar «Enviar», y los importes llevan punto de miles (3.140 €).
- /#cotizador sin sesión de cliente abre la cuenta en lugar de una vista vacía.
- Los extras van en un desplegable y el botón «Pedir presupuesto» del menú móvil recupera su color.

## 7.30.0
- Nueva página «Pedir presupuesto» (/presupuesto/): briefing del evento en 6 pasos (evento, espacio, servicios, pack y extras, render 3D y datos), con resumen y estimación orientativa al lado. Cada envío crea o actualiza la ficha en «Clientes y solicitudes», manda el briefing completo por correo a la empresa y una copia al cliente.
- Todos los botones «Pedir presupuesto», «Solicitar» y «Personalizar» llevan a esa página (con el pack ya elegido cuando viene de un pack).
- Menú en móvil y tablet con Servicios, Packs, Render 3D, Tienda, Equipo, Contacto, Entrar / Registrarse y Pedir presupuesto.
- La cuenta de cliente (Google o correo) tiene su propia vista (#cuenta) y ya no abre el cotizador 3D. La tienda y el acceso redirigen ahí.
- La portada ya no enlaza ni descarga el cotizador 3D: la sección pasa a ofrecer el render 3D como servicio. El cotizador sigue disponible para el equipo y para las propuestas compartidas en /#cotizador.
- Barra inferior del móvil: Presupuesto, WhatsApp y Llamar.

## 7.29.4
- Se vuelve a activar el asistente de chat propio de la web (estaba apagado en los ajustes). El widget de IONOS sigue apagado.
- Con el widget de IONOS activo, el botón del chat pasa a la esquina inferior izquierda para no taparse.

## 7.29.3
- Las tipografías Bebas Neue y Work Sans se muestran también en la primera visita (antes se veía la tipografía de reserva).
- El correo de la sección de contacto ya no se parte en dos líneas.

## 7.29.2
- El titular de la portada cabe en móvil aunque la tipografía Bebas Neue tarde en cargar.

## 7.29.1
- Los estilos de la portada nueva pasan a `msb.css`: Jetpack Boost no cargaba la hoja aparte `portada.css`.

## 7.29.0
- Portada nueva: titular grande, foto del equipo a todo el ancho, cifras clave, servicios en mosaico con fotos reales, packs como comparativa, cotizador 3D en tres pasos y contacto con cifras grandes.
- Bandas alternas en negro y crudo; naranja solo en botones y precios.
- Cabecera y pie con el logotipo oficial.
- Se mantienen el cotizador 3D, el acceso de clientes, la galería, el equipo y la banda para empresas de eventos.
- La llamada a la acción del teléfono 24/7 pasa a la sección de contacto.

## 7.28.2
- Servicios: tarjetas más amplias, títulos más grandes y un ligero desplazamiento al pasar el ratón.
- Packs: las tarjetas tienen el mismo radio y espaciado que la tienda; el precio «Desde» ya no se sale de la tarjeta.

## 7.28.1
- Portada: la cabecera se queda en una línea (antes «Contacto» bajaba a otra fila).
- Portada: más aire entre secciones y botones redondeados, en línea con la tienda.

## 7.28.0
- Tienda: las cabeceras de la tienda y de la ficha de producto usan el fondo oscuro de la marca (antes salían bandas blancas y grises de Kadence).
- Tienda: tarjetas de producto con imagen 4:5, título más grande y botones redondeados.
- Galería de portada: avance automático cada 5 segundos, con pausa al pasar el ratón, al enfocar con teclado o al salir de pantalla; puntos de navegación; respeta «reducir movimiento».

## 7.27.1
- Tienda: los packs y productos se ven sin cuenta. La compra, el carrito, el pago y «Mi cuenta» siguen pidiendo registro.
- Datos estructurados: se quita el horario de 24 horas, que no era el real.

## 7.27.0
- Acceso: el botón «Continuar con Google» aparece dentro de cada pestaña (crear cuenta y entrar).
- Acceso: las pestañas se pueden recorrer con las flechas del teclado.
- Rendimiento: conexión anticipada (`preconnect`) a Google Fonts.
- Textos: mensaje de respaldo de la sección de packs actualizado.
- Ajustes: el secreto de cliente de Google se muestra como contraseña.

## 7.26.2
- Fuentes con `display=optional`: se elimina el salto visual al cargar (CLS de escritorio de 0,36 a 0).

## 7.26.1
- Enlaces del pie y contactos con 44 px de área táctil en móvil.

## 7.26.0
- Acceso: tarjeta compacta con pestañas «Crear cuenta» y «Ya tengo cuenta».
- Acceso: enlace «Soy del equipo» al inicio de sesión de WordPress.
- Acceso: botón de Google en el formulario (visible cuando hay ID y secreto configurados).
