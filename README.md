# Mi Amor

Página con dos botones:
- **Fecha random**: elige al azar uno de los días que tienen fotos, muestra un recuerdo de ese día y un contador en vivo del tiempo que ha pasado desde entonces.
- **Galería**: todas las fotos y videos agrupados por fecha.

Las capturas de videollamada (`rtc-snapshot-…`) se agrupan en un solo álbum. Para agrupar otras fotos, ponles el mismo `"grupo"` en `fotos/fotos.json`.

## Añadir fotos
1. Sube las fotos o videos (`.mp4`) a la carpeta `fotos/`.
2. Ejecuta `python3 herramientas/generar_lista.py` para crear `fotos/fotos.json` con la fecha de cada foto.
3. (Opcional) Escribe un `texto` para cada foto en `fotos/fotos.json`.
