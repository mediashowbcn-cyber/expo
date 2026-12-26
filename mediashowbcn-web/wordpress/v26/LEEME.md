# FOCO · App 26.0.1

Solo cambia el plugin **FOCO · App**. «FOCO · Recursos» (1.0.0) y «Media Show BCN» no cambian.

## 28.2.1 (2026-12-26) — SUBIDA
- Corrige `foco28e_quedan()`: llamaba a `managed_stock()`, que no existe en WC_Product (es `managing_stock()`). Con 28.1.0–28.2.0, en cuanto había una entrada publicada, /wp-json/foco/v28/entradas y /revista/ daban error 500. Pasó unos minutos tras subir 28.2.0; la prueba local no lo vio porque el simulacro definía el método mal escrito.
- 28.2.0 también SUBIDA: los 5 eventos de prueba existen (productos 364–368).

## 28.2.0 (2026-12-25)
- `includes/foco-v28-prueba.php` (nuevo): crea una sola vez 5 entradas de prueba marcadas «PRUEBA», ocultas en la tienda y visibles en /revista/app/#entradas. Tres son gratis, una cuesta 12 € y otra tiene dos tipos (General 15 €, Anticipada 10 €). Lugar «Lugar de prueba (no es un evento real)».
- Aviso en el escritorio con el botón «Borrar eventos de prueba» (permiso manage_woocommerce y nonce). Al borrarlos no se vuelven a crear (opción `foco28p_creados`).

## 28.1.1 (2026-12-25) — SUBIDA
Solo cambia `includes/foco-v28-entradas.php`. La app (JS, CSS, sw.js) no cambia.
- Límite de 8 intentos cada 15 minutos por IP: si REMOTE_ADDR es una IP interna del alojamiento, se usa la última IP de X-Forwarded-For. Si no, REMOTE_ADDR (no se puede falsear).
- Máximo 3 pedidos gratis por correo y evento (los cancelados no cuentan). El correo se guarda en minúsculas.
- `foco28e_db` solo se guarda si `SHOW TABLES` confirma la tabla `wp_foco_entradas`; si falla, se reintenta en la siguiente visita.
- Bloqueo por pedido en `foco28e_emitir` (add_option atómico, caduca a los 60 s) para no emitir entradas dos veces.

## Instalar
Plugins › Añadir nuevo › Subir plugin › `foco-app-26.0.1.zip` › «Reemplazar la versión actual».

## Qué trae
- Menú nuevo (Hoy · Mapa · Chollos · Revista · Tú) y menú lateral por grupos en el ordenador.
- Pestaña Chollos y experiencias (solo datos reales: panel, ofertas de locales, packs y el pack de Media Show BCN de la p. 38).
- Noticias arriba en «Hoy» con «Nuevo»; Revista con pestañas Noticias · Nº 01 · Artículos.
- Mapa: grupos de sitios, botones en fila en el móvil, «Tu ciudad» con los 73 barrios oficiales (Open Data BCN, CC BY 4.0), portada de barrio, rutas de la revista, Sorpréndeme con motivo, «Alrededor», capas de Bicing, Nitbus, farmacias y cultura.
- Panel **FOCO › Redacción** (rol Editor o Administrador): noticias, chollos, locales (con mapa), planes, anuncios, destacados, eventos y pendientes. Rutas `/wp-json/foco/v26/admin/*` con nonce; cada guardado deja copia para deshacer.

## Comprobar después de subir
1. `/revista/app/` abre y el menú muestra Hoy · Mapa · Chollos · Revista · Tú.
2. `/revista/app/data/barris.json` responde 200.
3. Escritorio › FOCO › Redacción abre; crear un chollo de prueba, verlo en la pestaña Chollos y borrarlo.
4. `/wp-json/foco/v26/admin/estado` sin sesión responde 401.

## 26.0.1
- Corrige el mapa: los locales no se pintaban («Invalid array length») porque el agrupado de pines usaba un zoom decimal (13.6). Ahora 13.

## 26.0.3 (sobre 26.0.2)
- La página de Herramientas «FOCO · v25» pasa a llamarse «FOCO · Estadísticas y avanzado» (título, menú y textos de los correos). La dirección sigue siendo tools.php?page=foco-v25 para no romper enlaces.
- El zip incluye app/descargar/FOCO-Barcelona-v9.apk.

## 26.1.0 (sobre 26.0.3)
- Redacción › Cinta de abajo: mensajes propios en la cinta de «Hoy» (texto, botón opcional, fechas y días) e interruptor para mostrar o no los próximos eventos de la agenda.
- Redacción › Redes de FOCO: perfiles oficiales (solo https). Salen en «Síguenos» (Tú, Revista y final de cada artículo). Sin redes dadas de alta, no sale nada.
- Fila «Compartir en» en artículos, noticias, locales, planes y eventos: WhatsApp, Instagram/TikTok (menú del móvil o enlace copiado), Telegram, X, Facebook y copiar enlace.
- Textos nuevos traducidos (ca/en/fr/it). app.js?v=26.1, sw foco-app-v26.1.0. El zip incluye el APK.

## 26.1.1 (sobre 26.1.0)
- Quien abre un enlace compartido (#art-, #local-, #plan-, #chollos…) ve primero lo que le han enviado; el cuestionario «¿Con quién sales?» no se abre encima y queda para la siguiente visita sin enlace. Antes el aviso miraba la dirección después de que deep() la cambiara.

## 26.1.2 (sobre 26.1.1)
- Noticias: el botón con un enlace https:// (campo «Qué hace el botón») ahora abre ese enlace en otra pestaña. Antes no hacía nada; leer, form, #sección y wa: siguen igual.
- app.js?v=26.1.2, v26.css?v=26.1.2, sw foco-app-v26.1.2. El zip incluye el APK.

## 26.2.0 (sobre 26.1.2)
- Agenda de la ciudad en «Hoy»: conciertos, humor, danza y fiestas de la agenda del Ayuntamiento (Open Data BCN, CC BY 4.0) que empiezan entre las 19:00 y las 6:00. Salen con la etiqueta «Agenda BCN», su categoría y su precio, y entran en el filtro «Música y clubs» y «Gratis». La ficha tiene «Entradas e información», «Cómo llegar», calendario, compartir y la fuente.
- La agenda de partida (359 eventos del 19/12 al 19/02) sale del conjunto curado de Félix (agenda ampliada). WordPress intenta actualizarla cada noche a las 04:40 (includes/foco-v26-ciudad.php): primero la agenda ampliada, si no la diaria. Si falla, se queda la última buena; nunca guarda menos de 20 eventos.
- Herramientas › «FOCO · Agenda BCN»: estado, «Actualizar ahora» y subida manual del CSV. Ruta pública GET /wp-json/foco/v26/agenda-bcn.
- Mapa › Capas: «Música en directo» (48 salas con licencia de música en viu) y «Miradores» (19). Datos en data/salas-directo.json y data/miradores.json.
- Textos nuevos traducidos (ca/en/fr/it). app.js?v=26.2.0, i18n-v26.js?v=26.2, sw foco-app-v26.2.0. El zip incluye el APK.

### Comprobar después de subir
1. /revista/app/ → «Hoy» enseña eventos con la etiqueta «Agenda BCN».
2. /wp-json/foco/v26/agenda-bcn responde 200 (lista vacía hasta la primera actualización; la app usa entonces data/agenda-bcn.json).
3. Herramientas › FOCO · Agenda BCN → «Actualizar ahora» y mirar «Último intento».

## 26.3.0 (sobre 26.2.0)
Subir `foco-app-26.3.0.zip` con «Reemplazar la versión actual».
- Mapa: arriba solo el buscador y «Capas»; tres modos (Esta noche · Explorar · Volver) que encienden sus capas solos.
- Panel de abajo que se arrastra en tres alturas: resumen, tarjetas y lista. Botones flotantes «Dónde estoy» y «¿Cómo vuelvo?».
- Tarjetas con foto arriba y el tipo de sitio encima de la foto; al elegir un sitio sale una etiqueta con su nombre en el mapa.
- Los grupos de puntos toman el color del tipo de sitio que más hay. «Tu ciudad», «Alrededor» y «La noche en vivo» pasan a «Capas».
- Chollos: «Gratis esta noche» (o «los próximos días») con los planes de entrada libre de la agenda. No llevan la etiqueta de promoción.

Comprobar: `app.js?v=26.3.0` en `/revista/app/`, `sw.js` con `foco-app-v26.3.0`, los tres modos del mapa, el panel de abajo y la pestaña Chollos.

## 26.4.0 (sobre 26.3.0)
- «Barcelona ahora»: tarjeta flotante en Hoy (abajo a la derecha). Cerrada enseña hora, tiempo y tráfico; abierta: hora, tiempo actual con máx./mín. y probabilidad de lluvia (Open-Meteo), salida y puesta del sol, estado del metro, tráfico de la ciudad ahora y en 15 min y el dato del día (festivos de Barcelona, vísperas, Nochevieja/Sant Joan/Reyes o los planes de hoy en la agenda). Recuerda si la dejaste abierta.
- Nueva ruta pública GET /wp-json/foco/v26/trafico (includes/foco-v26-dia.php): lee «Estat del trànsit per trams» de Open Data BCN, resume toda la ciudad y lo guarda 5 min. Si la fuente falla, enseña el último dato bueno; si tiene más de 1 h, la app no muestra la fila de tráfico.
- Festivos de 2027 orientativos: revisar cuando la Generalitat publique el calendario oficial (array FEST26 en app.js).
- Traducido a ca/en/fr/it. app.js?v=26.4.0, i18n-v26.js?v=26.4, v26.css?v=26.4.0, sw foco-app-v26.4.0. El zip incluye el APK.

## 26.5.0 (sobre 26.4.0)
- Compartir lleva a lo compartido. Antes, al compartir una noticia se mandaba el enlace de la portada de la app.
- Nuevos enlaces /revista/app/compartir/{n|a|l|p}/{id} (includes/foco-v26-compartir.php) para noticias, artículos, locales y planes. Cada uno da a WhatsApp, Facebook, X y Telegram su propio título, texto y foto, y abre la app directamente en esa noticia, artículo, local o plan. Un id que no existe manda a la portada de la app. Las páginas llevan noindex y se guardan en caché 10 min.
- La app abre las noticias con #noticia-{id}.
- La página de compartir se engancha a init con prioridad −1, antes del servidor de archivos de la app (prioridad 0).
- app.js?v=26.5.0, sw foco-app-v26.5.0. El zip incluye el APK.

## 27.0.0 (sobre 26.5.0)
- Nuevo estilo «Neón nocturno» (app/v27.css, cargado tras v26.css):
  - Negro profundo con naranja y rosa neón, y botones y chips redondeados con brillo.
  - En el móvil, el menú de abajo es una cápsula flotante con el Mapa en un botón central (orden: Hoy, Revista, Mapa, Chollos, Tú).
  - En el ordenador, el menú lateral pasa a negro y los filtros del mapa bajan de línea en vez de cortarse.
- Compartir, de verdad:
  - El botón grande «Compartir» de noticias, artículos, locales, planes y eventos ya usa el enlace propio /revista/app/compartir/… Antes abría el menú del móvil con la portada de la app y solo la fila WhatsApp/Facebook/X usaba el enlace bueno.
  - Los eventos de la agenda tienen enlace propio (compartir/e/{id}) con el título, el día, la hora, el lugar y el precio. La app los abre con #evento-{id}.
  - El hash #noticia-… se conserva al abrir, así que recargar vuelve a abrir la noticia.
- app.js?v=27.0.0, sw foco-app-v27.0.0. El zip incluye el APK.

## 27.1.0 (sobre 27.0.0)
- La pantalla Hoy se parece al boceto «Neón nocturno»:
  - Arriba, el titular grande «Esta noche / en Barcelona».
  - Debajo, tarjetas grandes de los eventos de hoy que aún no han empezado (máx. 12, por hora), que se deslizan de lado como stories. Cada una lleva hora y precio, título y lugar y estilo, y al tocarla se abre la ficha del evento.
  - Sin eventos, sale un aviso.
  - Sustituye a la tarjeta «¿Qué hacemos esta noche?» (#saludo25, ahora oculta). El resto de Hoy sigue igual.
- Traducido a ca/en/fr/it. app.js?v=27.1.0, i18n-v26.js?v=27.1, v27.css?v=27.1.0, sw foco-app-v27.1.0. El zip incluye el APK.

## 27.3.0 (sobre 27.2.0 Chollos)
- Hoy: los días con menos de 6 eventos, la fila de tarjetas se completa:
  - Primero con planes FOCO (hasta 3).
  - Después con locales de la revista.
  - Cada tarjeta lleva foto y abre la ficha. Los eventos van siempre delante.
- Traducido a ca/en/fr/it. app.js?v=27.3.0, i18n-v26.js?v=27.3, v27.css?v=27.3.0, sw foco-app-v27.3.0. El zip incluye el APK.
- Sustituye a la rama claude/foco-27.2.0 (0d19b5c2), que queda descartada.

## 27.4.0 (sobre 27.3.0)
- Chollos: botón «Quitar filtros» cuando ningún chollo cumple los filtros. Vuelve a Todo, sin precio máximo, sin «A 15 min» ni «Guardados», y orden Recomendados.
- 5 chollos «De la casa» que salen solos de productos reales de la tienda (Starter, DJ profesional, 4 barras LED, Humo/fuego frío, Render 3D), con precio y foto en vivo. Si el producto deja de publicarse, el chollo desaparece. Un chollo del panel con id casa-<producto> lo sustituye.
- En «Recomendados», los chollos de la casa van después de los de locales.
- app.js?v=27.4.0, i18n-v26.js?v=27.4, v27.css?v=27.4.0, sw foco-app-v27.4.0. El zip incluye el APK.

## 27.5.0 (sobre 27.4.0) · fichas para Google y sitemap de la app
- Nuevo includes/foco-v27-fichas.php:
  - /revista/app/ficha/{l|p|n|a}/{id}/ es una página que Google puede indexar. Para cada local, plan, noticia o artículo lleva título, texto, foto y datos (dirección y barrio, o las paradas del plan con enlace a cada local).
  - También lleva schema.org (LocalBusiness / TouristTrip / NewsArticle / Article), el botón «Ver en FOCO» (deep link #local-… etc.) y 8 enlaces a otras fichas.
  - Un id desconocido redirige a la app con un 302.
- /revista/app/foco-sitemap.xml lista la app y todas las fichas: 183 URLs con los datos actuales. Se añade a sitemap_index.xml de Yoast con el filtro wpseo_sitemap_index.
- /compartir/ sigue siendo noindex, pero su canonical apunta ahora a la ficha (no para eventos).
- No cambia ningún archivo de app/. Solo cambia la versión del plugin (sin bump del sw). El zip incluye el APK.

## 28.0.0 (sobre 27.5.0) · Entradas FOCO, fase 1
- includes/foco-v28-entradas.php, con código propio:
  - En el producto de WooCommerce (pestaña General): casilla «Entrada FOCO» y campos de fecha, hora de puertas, lugar y dirección. El aforo es el stock; los tipos de entrada, las variaciones.
  - Cuando el pedido pasa a Procesando o Completado, se crea una entrada por unidad en la tabla wp_foco_entradas, que se crea sola. El código es de 12 caracteres con firma HMAC. Si el pedido se cancela, falla o se reembolsa, sus entradas quedan anuladas.
  - Página de la entrada /revista/app/entrada/{código}-{firma}/ (noindex): QR, estado (válida, usada o anulada), datos y botón Imprimir. La versión .png se usa en el email.
  - Las entradas se muestran en el email al cliente (con QR), en la página del pedido, en el escritorio de Mi cuenta y en el pedido del panel de administración.
- lib/foco-qr.php: qrcode-generator (MIT) con las clases renombradas. QR comprobado con un lector.
- Sin cambios en app/. Fases siguientes: botón en la app (2), modo puerta (3), canales e informes (4).

## 28.1.0 (sobre 28.0.0, Entradas fase 2)
- Nueva sección «Entradas» en la app (menú lateral y acceso rápido en Hoy): lista de eventos a la venta con fecha, lugar, precio y «Quedan N».
- Compra dentro de la app: tipo, cantidad, nombre, correo y casilla de privacidad. Gratis: las entradas salen al momento, se guardan en la app («Tus entradas») y llegan por correo. De pago: abre la página de pago de WooCommerce, sin pedir la cuenta de Media Show (necesita mediashow-bcn 7.45.2).
- API: GET /wp-json/foco/v28/entradas y POST /wp-json/foco/v28/comprar (campo trampa y límite de 8 intentos cada 15 min por IP).
- app.js?v=28.1.0, i18n-v26.js?v=28.1, v27.css?v=28.1.0, sw foco-app-v28.1.0. El zip incluye el APK.

## 28.2.2 (sobre 28.2.1) · el mapa ya no se corta en los bordes
- Causa: map/bcn.pmtiles solo cubre 2,05–2,26 E y 41,31–41,47 N. En tabletas o con el mapa inclinado se veía el fondo vacío.
- Nuevo app/map/entorno.pmtiles (alrededores, zoom 9–12, OpenStreetMap/Protomaps v4). Se dibuja debajo de la ciudad con los mismos colores y se pide por trozos. Si no carga, el mapa funciona como antes.
- Se genera con mediashowbcn-web/herramientas/extrae-entorno-mapa.py (argumentos: carpeta con el paquete pmtiles, bcn.pmtiles, salida).
- app.js?v=28.2.2, v26.css y v27.css?v=28.2.2, sw foco-app-v28.2.2. El zip incluye el APK. No hace falta subir FOCO · Recursos.

## 28.3.0 (sobre 28.2.2, que incluye) · Entradas FOCO, fase 3: pantalla de puerta
- includes/foco-v28-puerta.php. WooCommerce › «FOCO · Puerta»: un enlace privado por evento (con QR para abrirlo en el móvil), entradas usadas y totales, y botón «Cambiar el enlace».
- /revista/app/puerta/{evento}-{clave}/: lee los QR con la cámara (BarcodeDetector o app/lib/jsqr.js, Apache 2.0), o el código a mano. Verde: pasa. Rojo: ya usada, anulada, de otro evento o no es de FOCO. Amarillo: sin conexión, no comprobada.
- POST /wp-json/foco/v28/puerta. Un UPDATE condicionado: con varios móviles, cada entrada pasa una sola vez. «Deshacer» durante 10 minutos.
- sw: la página de la entrada se pide primero a la red (antes la app podía enseñar «Válida» con una entrada ya usada) y la de puerta no se guarda.
- Probado en WordPress 6.5 + MariaDB locales, con WooCommerce simulado solo para listar los eventos, y con cámara simulada en Chromium. Falta probar con un móvil real.
- app.js, v26.css y v27.css?v=28.3.0, sw foco-app-v28.3.0. El zip incluye el APK.

## 29.0.0 · Claro y Entradas (subida el 26-12-2026)
- `app/v29.css`: aspecto claro. Arriba, lo que antes era oscuro; debajo, las piezas nuevas. Los CSS se cargan desde `index.html`, ya no desde `app.js`.
- `app/app.js`, bloque «FOCO v29»: catálogo (agenda BCN + entradas FOCO), portada, ficha, compra en dos pasos y eventos guardados. Los carteles son tipográficos: la agenda no trae fotos.
- `/wp-json/foco/v28/entradas` no devuelve los productos con `_foco_prueba`; con `?pruebas=1` sí. En la app: `/revista/app/?pruebas=1`.
- Mapa claro. `SIN_METRO` quita estaciones cerradas o sin abrir.
- Vuelta atrás: subir `foco-app-28.3.0.zip` (en el historial de git).
