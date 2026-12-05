"""Genera fotos/fotos.json leyendo la fecha de cada foto (EXIF, o AAAA-MM-DD en el nombre).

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
EXTENSIONES = {".jpg", ".jpeg", ".png", ".webp"}


def fecha_de(ruta: Path) -> str | None:
    try:
        exif = Image.open(ruta).getexif()
        valor = exif.get_ifd(0x8769).get(36867) or exif.get(306)  # DateTimeOriginal / DateTime
        if valor:
            return datetime.strptime(valor[:10], "%Y:%m:%d").strftime("%Y-%m-%d")
    except Exception:
        pass
    m = re.search(r"(\d{4})[-_]?(\d{2})[-_]?(\d{2})", ruta.stem)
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
            continue
        fotos.append({"archivo": ruta.name, "fecha": fecha, "texto": previa.get("texto", "")})

    fotos.sort(key=lambda f: f["fecha"])
    SALIDA.write_text(json.dumps(fotos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(fotos)} fotos guardadas en {SALIDA}")
    if sin_fecha:
        print("Sin fecha (añádela a mano en fotos.json):", ", ".join(sin_fecha))


if __name__ == "__main__":
    main()
