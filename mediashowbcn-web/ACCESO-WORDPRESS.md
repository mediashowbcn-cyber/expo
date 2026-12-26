# Cómo conecta un agente con el WordPress de mediashowbcn.com

Claude entra por el **conector de WordPress.com** (Jetpack, sitio 258969453). Antigravity no tiene ese conector, así que usa una de estas vías. Todas las claves las crea y las guarda **Félix**; nunca van en git ni en el chat.

## Vía A — API REST de WordPress con «contraseña de aplicación» (recomendada)

Sirve para: leer y editar páginas, entradas, medios, menús, ajustes, productos de WooCommerce, y leer el estado de los plugins.

1. Félix entra en wp-admin › **Usuarios › Perfil** › **Contraseñas de aplicación**.
2. Nombre: `Antigravity`. Pulsa «Añadir nueva contraseña de aplicación». Copia la contraseña (sale una sola vez).
3. En el ordenador donde corre Antigravity, crea el archivo `mediashowbcn-web/.env.local` (ya está en `.gitignore`):
   ```
   WP_URL=https://mediashowbcn.com
   WP_USER=<usuario de WordPress de Félix>
   WP_APP_PASSWORD=<la contraseña de aplicación>
   ```
4. El agente llama a la API así (lee las variables, nunca las imprime):
   ```bash
   set -a; source .env.local; set +a
   curl -s -u "$WP_USER:$WP_APP_PASSWORD" "$WP_URL/wp-json/wp/v2/pages?search=revista&_fields=id,title,link"
   ```
   - Editar una página: `POST /wp-json/wp/v2/pages/<id>` con JSON `{"content":"…"}`.
   - Subir una imagen: `POST /wp-json/wp/v2/media` con el archivo.
   - Productos: `/wp-json/wc/v3/products` (mismo usuario y contraseña de aplicación).
   - **Nota IONOS (desde plugin 7.41.1):** Apache en IONOS recorta la cabecera `Authorization`. Si `-u` devuelve `401 rest_not_logged_in`, envía la cabecera alternativa `X-WP-Authorization` (solo sobre HTTPS hacia `/wp-json/`):
     ```bash
     AUTH_B64=$(printf '%s:%s' "$WP_USER" "$WP_APP_PASSWORD" | base64 | tr -d '\n')
     curl -s -H "X-WP-Authorization: Basic $AUTH_B64" "$WP_URL/wp-json/wp/v2/users/me"
     ```
5. Para quitar el acceso: borra esa contraseña de aplicación en el perfil. No afecta a la contraseña normal.

**Antes de editar una página:** lee la versión actual, cambia solo la sección pedida y conserva el resto. Muchas páginas las pinta el plugin (portada, revista, presupuesto, contacto…): esas se cambian en el código del plugin, no en el editor.

## Vía B — Subir una versión nueva del plugin

La API REST no sube zips de plugins. Opciones:

1. **A mano (sin claves):** wp-admin › Plugins › Añadir nuevo › Subir plugin › zip › «Reemplazar el actual por el subido».
2. **SFTP de IONOS:** Félix crea un usuario SFTP en el panel de IONOS (Hosting › SFTP y SSH). El agente copia `wordpress/mediashow-bcn/` a `wp-content/plugins/mediashow-bcn/`. Los datos SFTP se guardan en el gestor de credenciales del sistema o en `.env.local`, nunca en git.
3. **Pedírselo a Claude:** Claude lo sube con su conector (es lo más rápido).

Tras cualquier subida: wp-admin › Jetpack Boost › «Limpiar caché» y comprobar con `?v=$RANDOM`.

## Vía C — Servidor MCP de WordPress (opcional, para que Antigravity lo use como herramienta)

Antigravity admite servidores MCP (Agent › menú «…» › MCP Servers). WordPress tiene adaptadores MCP oficiales que se instalan como plugin en la web y usan la misma contraseña de aplicación de la Vía A. Es opcional: la Vía A ya cubre lo mismo con `curl`. Si Félix lo quiere, instalarlo primero en una copia de prueba o avisar a Claude para revisarlo, porque da acceso de escritura a la web.

## Lo que NO debe hacer ningún agente

- Cambiar `.htaccess`, la URL del sitio, PHP o DNS sin el sí explícito de Félix.
- Borrar páginas, productos, pedidos o clientes.
- Activar, desactivar o actualizar plugins sin avisar en `BITACORA.md`.
- Escribir claves en código, documentos, commits o chats.
