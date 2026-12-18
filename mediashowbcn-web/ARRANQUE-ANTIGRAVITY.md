# Arranque de Antigravity (copiar y pegar)

Abre Antigravity con una carpeta vacía (File › Open Folder), abre el panel del agente y pega este mensaje:

---

Prepara este proyecto en esta carpeta. Ejecuta tú los comandos:

1. git clone --filter=blob:none --sparse https://github.com/mediashowbcn-cyber/expo.git mediashow
2. cd mediashow && git sparse-checkout set mediashowbcn-web && git checkout claude/media-show-bcn-landing-tgh3rq
3. Abre la carpeta mediashow/mediashowbcn-web como espacio de trabajo.
4. Lee GEMINI.md, CONTEXTO-PROYECTO.md, DELEGACION.md, ACCESO-WORDPRESS.md, BITACORA.md y foco/FOCO-DOSSIER.md. Mira también las páginas de la revista en wordpress/mediashow-bcn/assets/foco-app/p/ (01.webp a 48.webp).
5. Copia .env.local.example como .env.local y ábrelo en el editor para que yo rellene el usuario y la contraseña de aplicación. No me pidas la contraseña en el chat.
6. Cuando yo te diga que ya está, comprueba la conexión con WordPress sin mostrar la contraseña:
   set -a; . ./.env.local; set +a; curl -s -o /dev/null -w "%{http_code}\n" -u "$WP_USER:$WP_APP_PASSWORD" "$WP_URL/wp-json/wp/v2/users/me"
   Si sale 200, la conexión funciona.
7. Resúmeme en 10 líneas qué es el proyecto y qué te toca hacer a ti.

---

Si git pide iniciar sesión en GitHub, acepta con tu cuenta.
