---
description: Editar una página, entrada o imagen de WordPress por la API REST
---
1. Carga las credenciales de `.env.local` (ver ACCESO-WORDPRESS.md). No las muestres nunca.
2. Busca el elemento: `curl -s -u "$WP_USER:$WP_APP_PASSWORD" "$WP_URL/wp-json/wp/v2/pages?search=<texto>&_fields=id,title,link,template"`.
3. Si la página usa una plantilla del plugin (template no vacío), el cambio va en el código del plugin: usa `preparar-version`.
4. Lee el contenido actual con `?context=edit` y guarda una copia en tu carpeta temporal.
5. Cambia solo la sección pedida y envía `POST /wp-json/wp/v2/pages/<id>` con el contenido completo.
6. Vacía la caché de Jetpack Boost y comprueba la página con `?v=$RANDOM`.
7. Apunta el cambio en `BITACORA.md`.
