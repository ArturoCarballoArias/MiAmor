# Mi Amor

Página con dos botones:
- **Fecha random**: elige al azar uno de los días que tienen fotos, muestra un recuerdo de ese día y un contador en vivo del tiempo que ha pasado desde entonces.
- **Galería**: todas las fotos y videos agrupados por fecha. Al tocar una foto se ve su mensaje (el campo `texto` de `fotos/fotos.json`).
- **Nuestro contador**: tiempo juntos desde la fecha de `nosotros.json` y cuenta regresiva al próximo aniversario.
- **Nonito**: la mascota en pixel art que vive en su cuarto (`nonito.js`). Pasea, come, duerme, saca la lengua y se pone feliz si lo tocas. De noche duerme más.
- **Vestidor Barbie**: un clóset virtual (`vestidor.js`). Subes la foto de una prenda, una IA le quita el fondo ahí mismo en el navegador (librería `@imgly/background-removal`; la primera vez descarga el modelo, unos 80 MB) y se guarda recortada por categoría. En "Armar outfit" se tocan las prendas para ponérselas a la muñeca y se arrastran para acomodarlas. Todo se guarda solo en ese celular/navegador (IndexedDB), no se sube a ningún lado.
- **Calendario de adviento**: 24 puertitas en orden (1–24 de diciembre), de tamaño chico, mediano o grande según el premio, que solo se abren cuando llega su día. El contenido de cada día está en `adviento.json` y se puede editar ahí. Para probarlo como si fuera otro día, agrega `?hoy=2026-12-24` al link.

Las capturas de videollamada (`rtc-snapshot-…`) se agrupan en un solo álbum. Para agrupar otras fotos, ponles el mismo `"grupo"` en `fotos/fotos.json`.

## Añadir fotos
1. Sube las fotos o videos (`.mp4`) a la carpeta `fotos/`.
2. Ejecuta `python3 herramientas/generar_lista.py` para crear `fotos/fotos.json` con la fecha de cada foto.
3. (Opcional) Escribe un `texto` para cada foto en `fotos/fotos.json`.
