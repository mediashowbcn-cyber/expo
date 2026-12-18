---
description: Preparar una versión nueva del plugin mediashow-bcn lista para subir
---
1. `git pull` en la rama claude/media-show-bcn-landing-tgh3rq.
2. Haz el cambio en `wordpress/mediashow-bcn/`.
3. Sube la versión en `wordpress/mediashow-bcn/mediashow-bcn.php`: la línea `Version:` y la constante `MSB_VERSION` (mismo número; parche para arreglos, menor para novedades).
4. Añade una entrada arriba en `CHANGELOG-PLUGIN.md` con la versión, la fecha y lo que cambia.
5. Si tocaste la app FOCO: sube `?v=N` en `assets/foco-app/index.html` y `foco-app-vN` en `assets/foco-app/sw.js`. Conserva la línea `window.FOCO_API`.
6. Comprueba la sintaxis PHP: `for f in wordpress/mediashow-bcn/includes/*.php wordpress/mediashow-bcn/*.php; do php -l "$f"; done`
7. Crea el zip desde `wordpress/`: `zip -qr ../mediashow-bcn-X.Y.Z.zip mediashow-bcn -x '*.DS_Store' -x '*/map/bcn.pmtiles'` (debe pesar menos de 20 MB).
8. Commit y push. Escribe en `BITACORA.md`: «LISTO PARA SUBIR X.Y.Z · qué cambia».
