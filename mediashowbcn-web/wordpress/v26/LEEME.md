# FOCO · App 26.0.1

Solo cambia el plugin **FOCO · App**. «FOCO · Recursos» (1.0.0) y «Media Show BCN» no cambian.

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
