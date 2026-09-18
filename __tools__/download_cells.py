#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Descarga las 3 imagenes de celulas regeneradas."""
import sys, io, json, shutil, subprocess
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from pathlib import Path
from datetime import datetime

ROOT = Path(r"D:\naturales_1")
GEN_DIR = ROOT / "__tools__" / "_generated"
BACKUP_DIR = ROOT / "__meta_backup__" / f"images-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
MCODE = r"C:\Users\javie\.minimax-code\mcode-tools.cmd"

GENERATED = [
    ("443253307695311", "plant-cell-microscope_v2.jpg", "plant-cell-microscope.jpg"),
    ("443252684185817", "fluorescent-cell_v2.jpg", "fluorescent-cell.jpg"),
    ("443253342855372", "dna-helix_v2.jpg", "dna-helix.jpg"),
]

GEN_DIR.mkdir(parents=True, exist_ok=True)

for node_id, gen_name, final_name in GENERATED:
    print(f"\n--- {gen_name} -> {final_name} ---")
    result = subprocess.run([MCODE, "get_asset_url", node_id], capture_output=True, text=True)
    if result.returncode != 0:
        print(f"  ERROR: {result.stderr}")
        continue
    url = json.loads(result.stdout)["download_url"]

    gen_path = GEN_DIR / gen_name
    import urllib.request
    urllib.request.urlretrieve(url, gen_path)
    print(f"  Descargada: {gen_path.stat().st_size:,} bytes")

    target = ROOT / "assets" / "biologia" / "celulas" / final_name
    if target.exists():
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        backup_path = BACKUP_DIR / final_name
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(target, backup_path)
        print(f"  Backup: {backup_path.relative_to(ROOT)}")

    # JPG viene del connector, copiar directamente como JPG
    shutil.copy2(gen_path, target)
    print(f"  Guardada en: {target.relative_to(ROOT)}")

print(f"\nBackup dir: {BACKUP_DIR.relative_to(ROOT)}")