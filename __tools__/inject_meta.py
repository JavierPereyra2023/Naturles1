#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Inyecta <meta name="description"> + bloque Open Graph/Twitter en las
paginas HTML del proyecto que aun no lo tienen.

Uso:
    python inject_meta.py --dry-run     # Solo muestra que haria
    python inject_meta.py               # Aplica cambios (con backup)
    python inject_meta.py --restore     # Restaura desde el ultimo backup
"""
from __future__ import annotations

# Forzar UTF-8 en stdout para evitar errores cp1252 en Windows
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")
import argparse
import os
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(r"D:\naturales_1")
BACKUP_BASE = ROOT / "__meta_backup__"

# Imágenes OG por sección
OG_BY_SECTION = {
    "biologia": "assets/biologia/plantas/rainforest.jpg",
    "fisica":   "assets/fisica/energia/energia-mecanica-real.jpg",
    "quimica":  "assets/quimica/agua/potabilizacion-card.jpg",
    "podcast":  "assets/podcast/podcast-cover.jpg",
    "revista":  "assets/revista/next-pandemias-card.jpg",
}
OG_DEFAULT = "assets/biologia/plantas/rainforest.jpg"

# ───────────────────────── helpers ─────────────────────────

HTML_ENTITIES = {
    "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"',
    "&#039;": "'", "&nbsp;": " ",
    "&aacute;": "á", "&eacute;": "é", "&iacute;": "í", "&oacute;": "ó", "&uacute;": "ú",
    "&Aacute;": "Á", "&Eacute;": "É", "&Iacute;": "Í", "&Oacute;": "Ó", "&Uacute;": "Ú",
    "&ntilde;": "ñ", "&Ntilde;": "Ñ",
}

def decode_entities(s: str) -> str:
    for k, v in HTML_ENTITIES.items():
        s = s.replace(k, v)
    return s

def strip_html(s: str) -> str:
    s = re.sub(r"<[^>]+>", " ", s)
    s = decode_entities(s)
    s = re.sub(r"\s+", " ", s).strip()
    return s

def truncate_word(s: str, max_len: int) -> str:
    if not s:
        return ""
    if len(s) <= max_len:
        return s
    cut = s[:max_len]
    sp = cut.rfind(" ")
    if sp > 60:
        cut = cut[:sp]
    return cut.rstrip(",;:-") + "."

def escape_attr(s: str) -> str:
    if not s:
        return ""
    s = s.replace("&", "&amp;")
    s = s.replace('"', "&quot;")
    return s

# ───────────────────────── extractores ─────────────────────────

def get_title(html: str) -> str:
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.IGNORECASE | re.DOTALL)
    return strip_html(m.group(1)).strip() if m else ""

def get_first_paragraph(html: str) -> str:
    body_m = re.search(r"<body[^>]*>(.*?)</body>", html, re.IGNORECASE | re.DOTALL)
    body = body_m.group(1) if body_m else html

    paragraphs = re.findall(r"<p\b[^>]*>(.*?)</p>", body, re.IGNORECASE | re.DOTALL)
    for raw in paragraphs:
        text = strip_html(raw)
        if len(text) < 40:
            continue
        if re.match(r"^(saltar|skip|menu|menú|nav|navigation|cookie|loading|cargando|este sitio)$", text, re.IGNORECASE):
            continue
        if not text.strip():
            continue
        return text
    return ""

def get_first_image(html: str, page_rel: str) -> str | None:
    body_m = re.search(r"<body[^>]*>(.*?)</body>", html, re.IGNORECASE | re.DOTALL)
    body = body_m.group(1) if body_m else html

    imgs = re.findall(r'<img\b[^>]*\bsrc\s*=\s*"([^"]+)"', body, re.IGNORECASE)
    for src in imgs:
        if src.startswith("data:"):
            continue
        if re.match(r"^https?://", src):
            continue
        page_dir = os.path.dirname(page_rel)
        if page_dir:
            base = ROOT / page_dir / src
        else:
            base = ROOT / src
        try:
            resolved = base.resolve()
        except OSError:
            continue
        if not resolved.exists():
            continue
        try:
            rel = str(resolved.relative_to(ROOT)).replace("\\", "/")
        except ValueError:
            continue
        return "/" + rel
    return None

def get_section(rel: str) -> str:
    if rel.startswith("unidades/biologia/"):  return "biologia"
    if rel.startswith("unidades/fisica/"):    return "fisica"
    if rel.startswith("unidades/quimica/"):   return "quimica"
    if rel.startswith("unidades/ciencia/"):   return "ciencia"
    if rel.startswith("podcast/"):            return "podcast"
    if rel.startswith("revista/"):            return "revista"
    if rel.startswith("evaluaciones/"):       return "evaluaciones"
    if re.match(r"^modelos?3[Dd]", rel):      return "modelos3d"
    return "general"

def build_meta_block(title: str, description: str, og_image: str, rel: str) -> str:
    desc_short = truncate_word(description, 155)
    title_safe = escape_attr(title)
    desc_safe  = escape_attr(desc_short)
    img_safe   = escape_attr(og_image)
    slug       = "/" + re.sub(r"\.html$", "", rel).lstrip("/")
    slug_safe  = escape_attr(slug)

    lines = [
        f'    <meta name="description" content="{desc_safe}">',
        f'    <meta property="og:type" content="website">',
        f'    <meta property="og:title" content="{title_safe}">',
        f'    <meta property="og:description" content="{desc_safe}">',
        f'    <meta property="og:image" content="{img_safe}">',
        f'    <meta property="og:locale" content="es_AR">',
        f'    <meta property="og:site_name" content="Ciencias Naturales · 1° Año">',
        f'    <meta property="og:url" content="{slug_safe}">',
        f'    <meta name="twitter:card" content="summary_large_image">',
        f'    <meta name="twitter:title" content="{title_safe}">',
        f'    <meta name="twitter:description" content="{desc_safe}">',
        f'    <meta name="twitter:image" content="{img_safe}">',
    ]
    return "\n".join(lines)

# ───────────────────────── main ─────────────────────────

VIEWPORT_RE = re.compile(r'(<meta\s+name\s*=\s*"viewport"[^>]*>)', re.IGNORECASE)
CHARSET_RE  = re.compile(r'(<meta\s+charset[^>]*>)', re.IGNORECASE)
DESC_RE     = re.compile(r'<meta\s+name\s*=\s*"description"', re.IGNORECASE)
HEAD_RE     = re.compile(r"<head\b", re.IGNORECASE)

def process(dry_run: bool, verbose: bool = False):
    html_files = [
        p for p in ROOT.rglob("*.html")
        if "__meta_backup__" not in p.parts
        and "__tools__" not in p.parts
    ]
    print(f"Total HTML: {len(html_files)}")

    stats = {"skip": 0, "process": 0, "errors": 0, "backup": None}
    if not dry_run:
        BACKUP_BASE.mkdir(exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        backup_dir = BACKUP_BASE / stamp
        backup_dir.mkdir(exist_ok=True)
        stats["backup"] = backup_dir

    report = []

    for path in html_files:
        rel = str(path.relative_to(ROOT)).replace("\\", "/")
        try:
            text = path.read_text(encoding="utf-8")
        except Exception as e:
            stats["errors"] += 1
            print(f"  ERROR leyendo {rel}: {e}", file=sys.stderr)
            continue

        if DESC_RE.search(text):
            stats["skip"] += 1
            continue

        if not HEAD_RE.search(text):
            stats["skip"] += 1
            continue

        if not (VIEWPORT_RE.search(text) or CHARSET_RE.search(text)):
            stats["errors"] += 1
            print(f"  WARN sin viewport/charset: {rel}", file=sys.stderr)
            continue

        title    = get_title(text)
        first_p  = get_first_paragraph(text)
        first_i  = get_first_image(text, rel)
        section  = get_section(rel)

        desc_base = first_p if len(first_p) >= 40 else title

        og_image = first_i or ("/" + OG_BY_SECTION.get(section, OG_DEFAULT))

        block = build_meta_block(title, desc_base, og_image, rel)
        stats["process"] += 1

        report.append({
            "file": rel,
            "title": title,
            "desc": truncate_word(desc_base, 90),
            "image": og_image,
            "section": section,
            "len": len(desc_base),
        })

        if dry_run:
            continue

        # Backup
        backup_path = stats["backup"] / rel
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, backup_path)

        # Insertar
        new_text, n = VIEWPORT_RE.subn(lambda m: f"{m.group(1)}\n{block}", text, count=1)
        if n == 0:
            new_text, n = CHARSET_RE.subn(lambda m: f"{m.group(1)}\n{block}", text, count=1)

        if new_text == text:
            stats["errors"] += 1
            print(f"  ERROR no pude insertar en {rel}", file=sys.stderr)
            continue

        path.write_text(new_text, encoding="utf-8")

    print()
    print("=" * 48)
    print(f"  Ya tenian description (skip): {stats['skip']}")
    print(f"  Procesadas:                    {stats['process']}")
    print(f"  Errores:                       {stats['errors']}")
    if stats["backup"]:
        print(f"  Backup en:                     {stats['backup']}")
    print("=" * 48)

    if report:
        print()
        if dry_run:
            print("DRY-RUN -- primeros 20 ejemplos:")
        else:
            print("Primeros 5 aplicados:")
        for r in (report[:20] if dry_run else report[:5]):
            print()
            print(f"  {r['file']}")
            print(f"    title:    {r['title']}")
            print(f"    section:  {r['section']}")
            print(f"    desc:     {r['desc']}")
            print(f"    image:    {r['image']}")

    return stats

def restore() -> bool:
    if not BACKUP_BASE.exists():
        print(f"No existe {BACKUP_BASE}")
        return False
    backups = sorted(BACKUP_BASE.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True)
    if not backups:
        print("No hay backups disponibles")
        return False
    latest = backups[0]
    print(f"Restaurando desde: {latest}")
    count = 0
    for src in latest.rglob("*"):
        if not src.is_file():
            continue
        rel = src.relative_to(latest)
        dst = ROOT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        count += 1
    print(f"  {count} archivos restaurados")
    return True

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--dry-run", action="store_true", help="Solo muestra qué haría, no modifica archivos")
    g.add_argument("--restore", action="store_true", help="Restaura el último backup")
    args = ap.parse_args()

    if args.restore:
        sys.exit(0 if restore() else 1)

    process(dry_run=args.dry_run)

if __name__ == "__main__":
    main()