# Reparto de trabajo: Claude y Google Antigravity

Dos agentes trabajan en el mismo proyecto. Para no pisarse, cada área tiene un responsable. Félix puede cambiar este reparto cuando quiera: basta con editar la tabla.

## Quién hace qué

| Área | Responsable | Por qué |
|---|---|---|
| Despliegues del plugin a la web en vivo | **Claude** | Tiene el conector de WordPress.com y sube sin pasos manuales |
| Ajustes de WordPress, caché, rendimiento, Jetpack | **Claude** | Conector directo |
| Gmail, Google Calendar, recordatorios | **Claude** | Conectores ya configurados |
| Nuevas versiones de la app FOCO (desde el artefacto) | **Claude** | Coordina con la sesión FOCO que mantiene la app |
| Diseño y maquetación de páginas (HTML/CSS en `templates/`, `includes/paginas.php`) | **Antigravity** | Buen editor visual y navegador integrado |
| Textos, traducciones (es/ca/en), contenidos de la revista | **Antigravity** | |
| Pruebas en navegador y capturas antes/después | **Antigravity** | Navegador integrado |
| Contenido editable en WordPress (páginas, entradas, medios) vía API REST | **Ambos**, avisando en la bitácora | |
| Cambios de seguridad, https, `.htaccess`, DNS | Solo con el sí de Félix | Riesgo de tumbar la web |

## Reglas para trabajar juntos

1. **Git es la única fuente de verdad.** Rama: `claude/media-show-bcn-landing-tgh3rq`. Antes de empezar: `git pull`. Al terminar: commit + push.
2. **Un área, un agente a la vez.** Si vas a tocar un archivo de otra área, apúntalo antes en `BITACORA.md` («EN CURSO»).
3. **Toda subida a la web** lleva versión nueva en `mediashow-bcn.php` (Version y MSB_VERSION) y entrada en `CHANGELOG-PLUGIN.md`.
4. **Antigravity prepara, Claude despliega** (por defecto): Antigravity hace commit y push y escribe en la bitácora «LISTO PARA SUBIR x.y.z». Félix le dice a Claude «sube la x.y.z».
5. **Nada de secretos** en git, documentos o chats. Ver `ACCESO-WORDPRESS.md`.
6. Cada cambio termina con una línea en `BITACORA.md`: fecha, agente, versión, qué cambió, qué falta.

## Frases útiles para Félix

- A Antigravity: «Lee CONTEXTO-PROYECTO.md y DELEGACION.md. Luego: …»
- A Claude: «Haz pull, mira la bitácora y sube lo que Antigravity dejó listo.»
