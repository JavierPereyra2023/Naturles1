#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Descarga las 4 imagenes criticas generadas y las mueve a sus paths finales."""
import sys, io, json, shutil, subprocess
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from pathlib import Path
from datetime import datetime

ROOT = Path(r"D:\naturales_1")
GEN_DIR = ROOT / "__tools__" / "_generated"
BACKUP_DIR = ROOT / "__meta_backup__" / f"images-{datetime.now().strftime('%Y%m%d-%H%M%S')}"

GENERATED = [
    ("443248798036071", "celula_comparacion_v2.jpg", "celula_comparacion.png",
        r"D:\naturales_1\assets\celula_comparacion.png"),
    ("443246706856187", "cinco_reinos_v2.jpg", "cinco_reinos.png",
        r"D:\naturales_1\assets\cinco_reinos.png"),
    ("443250419519688", "niveles_organizacion_v2.jpg", "niveles_organizacion.png",
        r"D:\naturales_1\assets\niveles_organizacion.png"),
    ("443248798036073", "cadena_trofica_v2.jpg", "cadena_trofica.png",
        r"D:\naturales_1\assets\cadena_trofica.png"),
]

GEN_DIR.mkdir(parents=True, exist_ok=True)

for node_id, gen_name, final_name, final_path in GENERATED:
    print(f"\n{'='*60}")
    print(f"  {gen_name} -> {final_name}")
    print(f"{'='*60}")

    # 1. Get URL
    print(f"  [1/3] Obteniendo URL de nodo {node_id}...")
    result = subprocess.run(
        [r"C:\Users\javie\.minimax-code\mcode-tools.cmd", "get_asset_url", node_id],
        capture_output=True, text=True
    )
    if result.returncode != 0:
        print(f"  ERROR get_asset_url: {result.stderr}")
        continue
    data = json.loads(result.stdout)
    url = data["download_url"]
    print(f"  URL OK")

    # 2. Download
    gen_path = GEN_DIR / gen_name
    print(f"  [2/3] Descargando...")
    import urllib.request
    urllib.request.urlretrieve(url, gen_path)
    size = gen_path.stat().st_size
    print(f"  Tam: {size:,} bytes ({size/1024:.0f} KB)")

    # 3. Backup original y reemplazar
    target = Path(final_path)
    if target.exists():
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        backup_path = BACKUP_DIR / final_name
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(target, backup_path)
        print(f"  Backup del original en: {backup_path.relative_to(ROOT)}")

    # El connector genero JPG; queremos mantener .png (consistencia con HTML)
    # Pero como el HTML usa .png en el src, NECESITAMOS .png
    # Convertimos JPG -> PNG usando Pillow si esta disponible
    final_target = target
    try:
        from PIL import Image
        png_path = GEN_DIR / gen_name.replace(".jpg", ".png")
        img = Image.open(gen_path)
        # Guardar como PNG
        img.save(png_path, "PNG")
        # Mover al destino final
        shutil.copy2(png_path, final_target)
        print(f"  [3/3] Convertido a PNG y guardado en: {final_target.relative_to(ROOT)}")
    except ImportError:
        # Sin Pillow, copiamos como JPG y avisamos
        jpg_target = target.with_suffix(".jpg")
        shutil.copy2(gen_path, jpg_target)
        print(f"  [3/3] Sin Pillow: guardado como {jpg_target.relative_to(ROOT)}")
        print(f"  AVISO: revisar manualmente - el HTML espera .png")
        final_target = jpg_target

print(f"\n{'='*60}")
print(f"  Listo. Backup de originales en: {BACKUP_DIR.relative_to(ROOT)}")
print(f"{'='*60}")