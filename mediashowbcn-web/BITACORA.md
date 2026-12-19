# Bitácora compartida

Una línea por cambio, la más nueva arriba. Formato: `AAAA-MM-DD · agente · versión · qué cambió · qué falta`.
Estados: EN CURSO · LISTO PARA SUBIR · SUBIDO · PENDIENTE DE FÉLIX.

- 2026-12-19 · Claude · FOCO · App 26.3.0 · SUBIDO (con el sí de Félix): mapa con buscador + «Capas» arriba, tres modos (Esta noche · Explorar · Volver), panel inferior deslizable (resumen, tarjetas, lista), tarjetas con foto estilo guía, etiqueta del sitio elegido, grupos de puntos con el color del tipo dominante; Chollos con «Gratis esta noche» (o «los próximos días»). Comprobado en producción: app.js?v=26.3.0, sw foco-app-v26.3.0, 3 modos, 40 tarjetas, Chollos sin errores, APK, admin 401 · —
- 2026-12-19 · Claude · FOCO · App 26.2.0 · SUBIDO (con el sí de Félix): agenda de la ciudad en «Hoy» (Open Data BCN, 359 planes de noche hasta el 19/02, etiqueta «Agenda BCN», ficha propia), capas «Música en directo» (48 salas) y «Miradores» (19) en el mapa, textos en ca/en/fr/it. Ruta foco/v26/agenda-bcn y actualización nocturna 04:40; Herramientas › FOCO · Agenda BCN para actualizar o subir el CSV. Comprobado en producción: app.js?v=26.2.0, sw foco-app-v26.2.0, 17 planes hoy, APK, admin 401 · Ver mañana si la descarga nocturna funcionó (si no, subir opendatabcn_agenda-csv.csv a mano)
- 2026-12-19 · Claude · FOCO · App 26.1.2 · SUBIDO (con el sí de Félix; incluye 26.1.1): los enlaces compartidos ya no quedan tapados por el cuestionario de bienvenida, y el botón de una noticia con enlace https lo abre en otra pestaña. Comprobado en producción: app.js?v=26.1.2, sw foco-app-v26.1.2, mapa, APK, http→https, admin 401 · —
- 2026-12-19 · Claude · FOCO · App 26.1.0 · SUBIDO (con el sí de Félix): Redacción › «Cinta de abajo» y «Redes de FOCO», botones de compartir en redes y bloque «Síguenos» (solo si hay redes dadas de alta). Comprobado en producción: app, mapa, APK, http→https, rutas de admin protegidas (401) · —
- 2026-12-19 · Claude · FOCO · App 26.0.3 · SUBIDO (con el sí de Félix): el panel «FOCO · v25» pasa a llamarse «FOCO · Estadísticas y avanzado» (misma dirección tools.php?page=foco-v25) · —
- 2026-12-18 · Claude · FOCO · App 26.0.2 · SUBIDO (con el sí de Félix): /revista/app/ por http redirige a https (regla en .htaccess, solo dominio real y puerto 80); zip con el APK incluido · —
- 2026-12-18 · Claude · FOCO · App 26.0.1 · SUBIDO (con el sí de Félix): menú Hoy · Mapa · Chollos · Revista · Tú, pestaña Chollos, mapa «Tu ciudad» con barrios, agrupado de pines y panel FOCO › Redacción (26.0.0 no se subió: mapa sin locales) · Félix: vaciar caché de Jetpack Boost y probar en el móvil
- 2026-12-18 · Claude · 7.43.3 · SUBIDO (con el sí de Félix): compresión gzip, http→https, Dirección de WordPress en https y sitemap de Yoast en https · Félix: reenviar sitemap en Search Console; vaciar caché de Jetpack Boost (la portada y /presupuesto/ por http salen de la caché vieja)
- 2026-12-18 · Claude · FOCO · App 25.0.1 · SUBIDO (con el sí de Félix): título limpio de cada página al escanear su QR; 42 QR de la revista en foco/qr-paginas-n01/ · —
- 2026-12-18 · Claude · 7.42.0 + FOCO · App 25.0.0 + FOCO · Recursos 1.0.0 · SUBIDO (con el sí de Félix): la app FOCO v25 pasa a dos plugins propios; incluye la 7.41.1 · probar envío real de evento, email de aprobación y Herramientas › FOCO · v25
- 2026-12-18 · Antigravity · 7.41.1 · SUBIDO dentro de la 7.42.0 (antes: LISTO PARA SUBIR): puente `X-WP-Authorization` en `includes/rest-auth.php` para API REST en IONOS sin tocar `.htaccess` · Claude sube la 7.41.1 y comprobamos 200 en `/wp-json/wp/v2/users/me`
- 2026-12-18 · Claude · — · Kit para Antigravity (CONTEXTO-PROYECTO, DELEGACION, ACCESO-WORDPRESS, GEMINI.md, .agent/, foco/) · —
- 2026-12-18 · Claude · 7.41.0 · SUBIDO: app FOCO v12 (idiomas, eventos del público, grupos, paneles, informe) · probar un envío real de evento
- 2026-12-17 · Claude · 7.40.0 · SUBIDO: app v11, mapa más claro · —
- 2026-12-17 · Claude · 7.39.0 · SUBIDO: app v10, mapa por trozos (PMTiles) · —
- PENDIENTE DE FÉLIX: reenviar sitemap en Search Console, slot de AdSense, pago IONOS antes del 22/12, datos del render 3D
