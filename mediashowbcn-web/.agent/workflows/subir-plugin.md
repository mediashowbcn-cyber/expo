---
description: Subir el plugin a mediashowbcn.com a mano (solo si Félix lo pide a Antigravity)
---
1. Ten el zip de `preparar-version` listo.
   - Si es `foco-app`: el zip debe llevar `foco-app/app/descargar/FOCO-Barcelona-v9.apk`. Ese archivo no está en git (`.gitignore` ignora `*.apk`); cógelo del último zip publicado (`wordpress/v26/`). Subir sin él borra la descarga de Android, porque la subida reemplaza la carpeta entera.
2. En wp-admin › Plugins › Añadir nuevo › Subir plugin, elige el zip y pulsa «Instalar ahora».
3. Pulsa «Reemplazar el actual por el subido». No desactives ni borres el plugin antes.
4. wp-admin › Jetpack Boost › «Limpiar caché».
5. Abre https://mediashowbcn.com/?v=123 y https://mediashowbcn.com/revista/app/?v=123 y comprueba que cargan sin errores en consola.
6. Si algo falla: vuelve a subir el zip de la versión anterior (están en el historial de git) y avisa a Félix.
7. Cambia la línea de la bitácora a «SUBIDO».
