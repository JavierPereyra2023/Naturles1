#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Inyecta <link rel="icon" type="image/svg+xml" href="ruta"> en las
paginas HTML que aun no tienen favicon, apuntando a favicon.svg con
la ruta relativa correcta segun la profundidad del archivo.
"""
from __future__ import annotations
import sys, io, re, shutil
from datetime import datetime
from pathlib import Path

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

ROOT = Path(r"D:\naturales_1")
FAVICON_REL = "favicon.svg"   # existe en la raiz
BACKUP_BASE = ROOT / "__meta_backup__"

# Paths a saltar
SKIP_DIRS = {"__meta_backup__", "__tools__", "node_modules", ".git"}

ICON_RE = re.compile(r'<link\s+[^>]*rel="icon"', re.IGNORECASE)
TITLE_RE = re.compile(r'</title>', re.IGNORECASE)

def depth(path: Path) -> int:
    """Cuantas carpetas de profundidad tiene path dentro de ROOT."""
    rel = path.relative_to(ROOT)
    return len(rel.parts) - 1   # sin contar el nombre de archivo

def favicon_href(path: Path) -> str:
    d = depth(path)
    return ("../" * d) + FAVICON_REL

def process(dry_run: bool):
    html_files = [
        p for p in ROOT.rglob("*.html")
        if not any(part in SKIP_DIRS for part in p.relative_to(ROOT).parts)
    ]
    print(f"Total HTML: {len(html_files)}")

    if not dry_run:
        BACKUP_BASE.mkdir(exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        backup_dir = BACKUP_BASE / stamp
        backup_dir.mkdir(exist_ok=True)
    else:
        backup_dir = None

    skip = process = errors = 0
    report = []

    for path in html_files:
        rel = str(path.relative_to(ROOT)).replace("\\", "/")
        try:
            text = path.read_text(encoding="utf-8")
        except Exception as e:
            errors += 1
            print(f"  ERROR leyendo {rel}: {e}", file=sys.stderr)
            continue

        if ICON_RE.search(text):
            skip += 1
            continue

        # Saltar si no tiene <title> (no tiene sentido agregar favicon sin title)
        if not TITLE_RE.search(text):
            skip += 1
            continue

        href = favicon_href(path)
        link_tag = f'<link rel="icon" type="image/svg+xml" href="{href}">'

        # Insertar justo despues de </title>
        new_text, n = TITLE_RE.subn(f'</title>\n    {link_tag}', text, count=1)
        if n == 0:
            errors += 1
            print(f"  WARN no pude insertar en {rel}", file=sys.stderr)
            continue

        process += 1
        report.append({"file": rel, "href": href})

        if dry_run:
            continue

        # Backup
        if backup_dir:
            backup_path = backup_dir / rel
            backup_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, backup_path)

        path.write_text(new_text, encoding="utf-8")

    print()
    print("=" * 48)
    print(f"  Ya tenian favicon (skip): {skip}")
    print(f"  Procesadas:               {process}")
    print(f"  Errores:                  {errors}")
    if backup_dir:
        print(f"  Backup en:                {backup_dir}")
    print("=" * 48)

    if dry_run:
        print()
        print("DRY-RUN -- primeros 15 ejemplos:")
        for r in report[:15]:
            print(f"  {r['file']}")
            print(f"    href: {r['href']}")

    return {"skip": skip, "process": process, "errors": errors}

if __name__ == "__main__":
    dry = "--dry-run" in sys.argv
    process(dry_run=dry)