"""Genera fotos/fotos.json leyendo la fecha de cada foto o video (EXIF, o AAAA-MM-DD en el nombre).

Uso:  python3 herramientas/generar_lista.py
Conserva los textos ("texto") que ya estuvieran escritos en fotos.json.
"""
import json
import re
from datetime import datetime
from pathlib import Path

from PIL import Image

CARPETA = Path(__file__).resolve().parent.parent / "fotos"
SALIDA = CARPETA / "fotos.json"
IMAGENES = {".jpg", ".jpeg", ".png", ".webp"}
VIDEOS = {".mp4", ".mov", ".webm"}
EXTENSIONES = IMAGENES | VIDEOS

# Archivos cuyo nombre empieza así se muestran juntos en un solo álbum
GRUPOS = {"rtc-snapshot": "Videollamada"}


def fecha_de(ruta: Path) -> str | None:
    if ruta.suffix.lower() in VIDEOS:
        return fecha_en_nombre(ruta)
    try:
        exif = Image.open(ruta).getexif()
        valor = exif.get_ifd(0x8769).get(36867) or exif.get(306)  # DateTimeOriginal / DateTime
        if valor:
            return datetime.strptime(valor[:10], "%Y:%m:%d").strftime("%Y-%m-%d")
    except Exception:
        pass
    return fecha_en_nombre(ruta)


def fecha_en_nombre(ruta: Path) -> str | None:
    # Solo fechas reales como 20231225 o 2023-12-25, no números largos al azar
    m = re.search(r"(?<!\d)((?:19|20)\d{2})[-_]?(0[1-9]|1[0-2])[-_]?(0[1-9]|[12]\d|3[01])(?!\d)", ruta.stem)
    return f"{m[1]}-{m[2]}-{m[3]}" if m else None


def main():
    anteriores = {}
    if SALIDA.exists():
        anteriores = {f["archivo"]: f for f in json.loads(SALIDA.read_text(encoding="utf-8"))}

    fotos, sin_fecha = [], []
    for ruta in sorted(CARPETA.iterdir()):
        if ruta.suffix.lower() not in EXTENSIONES:
            continue
        previa = anteriores.get(ruta.name, {})
        fecha = previa.get("fecha") or fecha_de(ruta)
        if not fecha:
            sin_fecha.append(ruta.name)
        foto = {"archivo": ruta.name, "fecha": fecha, "texto": previa.get("texto", "")}
        grupo = previa.get("grupo") or next((g for pre, g in GRUPOS.items() if ruta.name.startswith(pre)), None)
        if grupo:
            foto["grupo"] = grupo
        fotos.append(foto)

    fotos.sort(key=lambda f: (f["fecha"] is None, f["fecha"] or "", f["archivo"]))
    SALIDA.write_text(json.dumps(fotos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(fotos)} fotos guardadas en {SALIDA}")
    if sin_fecha:
        print(f"{len(sin_fecha)} sin fecha (salen en la galería pero no en la fecha random; añádela a mano en fotos.json)")


if __name__ == "__main__":
    main()
