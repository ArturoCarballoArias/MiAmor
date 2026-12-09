# Reporte del proyecto: Mi Amor

Fecha del reporte: 2026-12-09

## Resumen
Página web estática (HTML, CSS y JavaScript, sin dependencias ni servidor) publicada en GitHub Pages. Es un regalo digital hecho de fotos, mensajes y pequeñas sorpresas. Tiene 16 commits, todos del 5 de diciembre de 2026, y las últimas funciones añadidas son el contador, Nonito y el adviento.

## Funciones
| Función | Archivo(s) | Estado |
|---|---|---|
| Fecha random (elige un día con fotos y muestra el tiempo transcurrido en vivo) | `script.js` | Listo |
| Galería agrupada por fecha, con visor y mensaje por foto | `script.js`, `fotos/fotos.json` | Listo |
| Nuestro contador (tiempo juntos y cuenta regresiva al aniversario; inicio 2016-02-02) | `juntos.js`, `nosotros.json` | Listo |
| Nonito, mascota en pixel art (bulldog francés) que pasea, come, duerme y reacciona al toque | `nonito.js` | Listo, con commits de pulido recientes |
| Calendario de adviento (24 puertas en orden, tamaño según el premio, vales canjeables) | `adviento.js`, `adviento.json` | Listo; hoy hay 9 puertas abiertas (1–9 dic) |
| Herramienta para generar la lista de fotos | `herramientas/generar_lista.py` | Listo |

## Contenido
- **Fotos y videos:** 50 entradas en `fotos/fotos.json` (48 fotos y 2 videos `.mp4`), 6.6 MB en total.
- **Fechas:** todas las entradas tienen fecha. Se reparten así: 2018 (3), 2019 (2), 2021 (34), 2023 (4) y 2024 (7).
- **Álbum de videollamada:** 29 capturas del 5 de octubre de 2021, agrupadas como "Videollamada".
- **Mensajes:** las 50 entradas tienen `texto`. Algunas fotos comparten el mismo mensaje.
- **Adviento:** `adviento.json` define los 24 días del año 2026.

## Tamaño del código
Unas 1,230 líneas en total: `nonito.js` 360, `estilos.css` 286, `script.js` 251, `adviento.js` 158, `index.html` 111 y `juntos.js` 64.

## Observaciones y riesgos
1. **Privacidad:** los mensajes personales y las fotos están en un repositorio. Si el repo o la página de GitHub Pages es público, cualquiera con el link puede verlos. Conviene confirmar que el repo es privado, o que se comparte solo con la persona indicada.
2. **Progreso del adviento:** se guarda en `localStorage`, es decir por navegador y por dispositivo. Si se cambia de teléfono o se borran los datos, se pierden los vales canjeados.
3. **Peso de las fotos:** 6.6 MB es razonable. Si se agregan muchas más, conviene comprimirlas o cargarlas de forma diferida.
4. **Pruebas:** el proyecto no tiene pruebas automáticas. Para ver el adviento en otro día se puede usar `?hoy=AAAA-MM-DD`.
5. **Mensajes repetidos:** varias fotos de enero de 2018 tienen el mismo texto. Es posible que sea intencional, pero se podría agrupar en un álbum, como ya se hace con la videollamada.
6. **Pendiente:** el adviento llega hasta el 24 de diciembre. Faltan 15 puertas por abrir, así que conviene revisar los premios antes de esas fechas.

## Siguientes pasos sugeridos
- Verificar la privacidad del repositorio y de GitHub Pages.
- Probar el adviento completo con `?hoy=2026-12-24` en un teléfono.
- Revisar el contenido de los días que aún no se abren.
