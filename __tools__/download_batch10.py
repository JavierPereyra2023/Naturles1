#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Descarga las 10 imagenes del lote final."""
import sys, io, json, shutil, subprocess
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from pathlib import Path
from datetime import datetime

ROOT = Path(r"D:\naturales_1")
GEN_DIR = ROOT / "__tools__" / "_generated"
BACKUP_DIR = ROOT / "__meta_backup__" / f"images-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
MCODE = r"C:\Users\javie\.minimax-code\mcode-tools.cmd"

# (node_id, gen_name, accion=replace|new, target_path)
GENERATED = [
    ("443250419519741", "food-chain_v2.jpg", "replace",
        r"D:\naturales_1\assets\biologia\ecologia\food-chain.jpg"),
    ("443252684185825", "bisontes-v2.jpg", "replace",
        r"D:\naturales_1\assets\biologia\ecologia\ia-generated\bisontes-yellowstone-logistica.webp"),
    ("443253342855383", "xy-graph_v2.jpg", "replace",
        r"D:\naturales_1\assets\fisica\movimientos\xy-graph.jpg"),
    ("443251568210154", "animalia-hero.jpg", "new",
        r"D:\naturales_1\assets\biologia\seres-vivos\reinos\animalia-hero.jpg"),
    ("443254806941763", "plantae-hero.jpg", "new",
        r"D:\naturales_1\assets\biologia\seres-vivos\reinos\plantae-hero.jpg"),
    ("443253307695333", "fungi-card.jpg", "new",
        r"D:\naturales_1\assets\biologia\seres-vivos\reinos\fungi-card.jpg"),
    ("443252684185827", "monera-card.jpg", "new",
        r"D:\naturales_1\assets\biologia\seres-vivos\reinos\monera-card.jpg"),
    ("443253342855388", "protista-card.jpg", "new",
        r"D:\naturales_1\assets\biologia\seres-vivos\reinos\protista-card.jpg"),
    ("443251568210156", "reproductor-hero.jpg", "new",
        r"D:\naturales_1\assets\biologia\cuerpo-humano\reproductor-hero.jpg"),
    ("443253307695340", "actividades-hero.jpg", "new",
        r"D:\naturales_1\assets\biologia\actividades-hero.jpg"),
]

GEN_DIR.mkdir(parents=True, exist_ok=True)

for node_id, gen_name, action, target_path in GENERATED:
    print(f"\n--- {gen_name} [{action}] -> {Path(target_path).relative_to(ROOT)} ---")

    result = subprocess.run([MCODE, "get_asset_url", node_id], capture_output=True, text=True)
    if result.returncode != 0:
        print(f"  ERROR get_asset_url: {result.stderr}")
        continue
    url = json.loads(result.stdout)["download_url"]

    gen_path = GEN_DIR / gen_name
    import urllib.request
    urllib.request.urlretrieve(url, gen_path)
    print(f"  Descargada: {gen_path.stat().st_size:,} bytes")

    target = Path(target_path)
    target.parent.mkdir(parents=True, exist_ok=True)

    if action == "replace" and target.exists():
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        backup_path = BACKUP_DIR / target.name
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(target, backup_path)
        print(f"  Backup: {backup_path.relative_to(ROOT)}")

    # El connector siempre devuelve JPG. Guardar como JPG en el path final.
    shutil.copy2(gen_path, target)
    print(f"  Guardada en: {target.relative_to(ROOT)}")

print(f"\nBackup dir: {BACKUP_DIR.relative_to(ROOT)}")