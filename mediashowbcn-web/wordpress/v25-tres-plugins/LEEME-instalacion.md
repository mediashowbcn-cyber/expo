# FOCO v25 · El plugin partido en tres

| Zip | Plugin | Qué lleva | Cuándo se actualiza |
|---|---|---|---|
| `mediashow-bcn-7.42.0.zip` | Media Show BCN — Web y Cotizador 3D | La web de Media Show BCN, **sin la app** | Cuando cambie la web |
| `foco-app-25.0.0.zip` | FOCO · App | Código y datos de la app v25; PHP de `/foco/v1/` (foco-app, foco-api, foco-v12 sin cambios de rutas) y el nuevo `/foco/v25/` | Con cada versión de la app |
| `foco-recursos-1.0.0.zip` | FOCO · Recursos de la app | Mapa, letras del mapa, páginas de la revista, fotos, vídeo y librerías del mapa | Una vez por número de la revista |

Pesos de cada zip: ver `pesos.txt`. Todos quedan muy por debajo de 20 MB.

## Orden de instalación (con el «sí» de Félix en el chat de la sesión de la web)

1. Subir y activar **FOCO · Recursos de la app**. No hace nada por sí solo.
2. Subir y activar **FOCO · App**. Mientras la web siga en 7.41.x, la app nueva se queda en pausa con un aviso en el escritorio, y la app de siempre sigue funcionando.
3. Actualizar **Media Show BCN** a 7.42.0. Desde ese momento sirve la app el plugin nuevo.
4. Ajustes › Enlaces permanentes › Guardar (para regenerar `.htaccess`). El plugin también lo hace solo una vez.
5. Probar (lista de abajo).

**Para volver atrás:** reinstalar Media Show BCN 7.41.1. La app nueva se vuelve a poner en pausa sola. No se borra ningún dato.

## Cambios en Media Show BCN (7.41.1 → 7.42.0)
Ver `mediashow-bcn/cambios-mediashow-bcn.diff`.

- Quita los `require_once` de foco-app.php, foco-api.php y foco-v12.php.
- Borra `assets/foco-app/` e `includes/{foco-app,foco-api,foco-v12}.php` y `assetlinks.json`, que pasan a FOCO · App.
- `templates/revista.php`: el vídeo se pide a `/revista/app/vid/`.
- `.gitignore`: ya no hace falta la línea del pmtiles.

## Qué cambia en el PHP que ya existía (movido a FOCO · App)
- `msb_foco_app_dir()` ahora devuelve `FOCO · App/app/`.
- Nueva `msb_foco_archivo($rel)`: busca el archivo primero en FOCO · App y, si no está, en FOCO · Recursos. La usan la entrega de archivos y `msb_foco_pmtiles()`.
- Reglas de Apache: `RewriteCond -f` para cada plugin; si ninguno tiene el archivo, responde PHP.
- `msb_opt()` se llama solo si existe.
- `MSB_FOCO_EVENTS`: se añaden los eventos de la v25: a11y, audio, avisos, cerca, cerca-ir, chollo, chollos, codigo, entradas, foto, guia, hotel, instalar, llegado, onboarding, pasaporte-compartir, reserva, revista-busca, sin-alcohol, subir-enlace, una-cosa, velocidad, vocab, volver25.
- Todas las rutas, opciones y claves de `/foco/v1/` son las mismas. Los paneles de los locales siguen con la misma clave.

## foco-v25.php (nuevo)
- Usa `msb_foco_app_dir`, `msb_foco_freno`, `msb_foco_eventos_ok` y `msb_email_avisos`.
- Opciones `foco_v25_*`, transients `foco25_*`, mensajes de error en español. Compatible con PHP 7.4.
- Los eventos aprobados (por el enlace del email o en Herramientas › FOCO · v25) se añaden a `foco_eventos_ok`, la misma opción que sirve `/foco/v1/eventos`. **No escribe archivos dentro del plugin.**
- Eventos semanales: cada hora se pasa su fecha a la semana siguiente hasta la fecha final.
- El editor de contenidos guarda en opciones (`foco_v25_datos_*`). `/foco/v1/locales|planes|articulos|noticias|anuncios` devuelven la versión editada, que no se pierde al actualizar el plugin.
- Tareas programadas: `foco25_lunes` (resumen semanal a los locales con email y copia de seguridad en uploads/foco25-copias) y `foco25_hora` (hoja de cálculo y eventos semanales).

## Probado en local (WordPress 6.x + PHP 8.3, sin Apache: todo por la vía PHP)
- `/revista/app/` y los archivos de los dos plugins: 200. Mapa `.pmtiles` y `.txt`: 200. Vídeo con Range: 206. Archivo que no existe: 404.
- `/foco/v1/locales`, `/eventos`, `/hit` con evento nuevo; `/foco/v25/config`, `/agenda.json`, `/datos/nitbus`: correctos.
- Evento nuevo → enlace de aprobación → aparece en `/foco/v1/eventos` y en la agenda iCal/JSON. El duplicado se detecta.
- Edición de planes en el panel → `/foco/v1/planes` la devuelve.
- Web antigua 7.41.1 + FOCO · App: sin errores; la v25 en pausa y la app antigua funcionando.
- Sin Media Show BCN activo: FOCO · App en pausa, sin errores.
- App abierta en iPhone simulado contra este WordPress: sin errores de JavaScript ni peticiones fallidas.

## Qué probar en tu local o staging
1. El orden de instalación de arriba, con el sitio en marcha.
2. Que Apache entregue los archivos directamente (en mi prueba no había Apache): `curl -I /revista/app/app.js` y `/revista/app/p/01.webp`. La respuesta no debe tener cabeceras de WordPress.
3. PHP 7.4 real (yo solo he podido comprobar la sintaxis con 8.3).
4. Que `wp_mail` envíe el email de «Evento para aprobar» con los enlaces de aprobar y rechazar.
5. Herramientas › FOCO · v25: pestañas Hoy, Eventos, Locales y Contenidos.
