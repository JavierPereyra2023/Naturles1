#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Agrega <main>...</main> a las paginas que no lo tienen, respetando los
limites del contenido principal segun el patron estructural:
  Patron A (nav + footer):          main va despues de </nav>, </main> antes de <footer>
  Patron B (sin nav/header/footer): main envuelve todo <body> (modelos 3D)
  Patron C (solo <header>):         main va despues de </header>, </main> antes de </body>
  Patron D (nav + header + footer): main despues de </header>, </main> antes de <footer>
  Saltea _test_poster_*.html (archivos de prueba)
"""
from __future__ import annotations
import sys, io, re, shutil
from datetime import datetime
from pathlib import Path

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

ROOT = Path(r"D:\naturales_1")
BACKUP_BASE = ROOT / "__meta_backup__"
SKIP_DIRS = {"__meta_backup__", "__tools__", "node_modules"}

MAIN_OPEN_RE  = re.compile(r"<main\b[^>]*>", re.IGNORECASE)
MAIN_CLOSE_RE = re.compile(r"</main>", re.IGNORECASE)
NAV_CLOSE_RE  = re.compile(r"</nav>", re.IGNORECASE)
HEADER_CLOSE_RE = re.compile(r"</header>", re.IGNORECASE)
FOOTER_OPEN_RE = re.compile(r"<footer\b", re.IGNORECASE)
BODY_CLOSE_RE = re.compile(r"</body>", re.IGNORECASE)
NAV_OPEN_RE = re.compile(r"<nav\b", re.IGNORECASE)
HEADER_OPEN_RE = re.compile(r"<header\b", re.IGNORECASE)
FOOTER_OPEN_STRICT_RE = re.compile(r"<footer\b[^>]*>", re.IGNORECASE)

# Detectar patron
def detect_pattern(text: str) -> str:
    has_nav = bool(NAV_OPEN_RE.search(text))
    has_header = bool(HEADER_OPEN_RE.search(text))
    has_footer = bool(FOOTER_OPEN_RE.search(text))
    if has_nav and has_header and has_footer:
        return "D"
    if has_nav and has_footer:
        return "A"
    if has_header and not has_nav and not has_footer:
        return "C"
    if not has_nav and not has_header and not has_footer:
        return "B"
    return "?"

# Detectar indentacion (espacios al inicio) de la linea donde vamos a insertar
def detect_indent(text: str, anchor_re: re.Pattern) -> str:
    m = anchor_re.search(text)
    if not m:
        return "    "
    # Buscar el inicio de la linea donde esta la coincidencia
    line_start = text.rfind("\n", 0, m.start()) + 1
    prefix = text[line_start:m.start()]
    spaces = re.match(r"\s*", prefix).group()
    return spaces if spaces else "  "

def process(dry_run: bool):
    html_files = [
        p for p in ROOT.rglob("*.html")
        if not any(part in SKIP_DIRS for part in p.relative_to(ROOT).parts)
    ]
    if not dry_run:
        BACKUP_BASE.mkdir(exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        backup_dir = BACKUP_BASE / stamp
        backup_dir.mkdir(exist_ok=True)
    else:
        backup_dir = None

    skip = skip_main = pattern_B = pattern_A = pattern_C = pattern_D = errors = 0
    test_skip = 0
    report = []

    for path in html_files:
        rel = str(path.relative_to(ROOT)).replace("\\", "/")
        if "_test_poster_" in path.name:
            test_skip += 1
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except Exception as e:
            errors += 1
            print(f"  ERROR leyendo {rel}: {e}", file=sys.stderr)
            continue

        if MAIN_OPEN_RE.search(text):
            skip_main += 1
            continue

        pattern = detect_pattern(text)
        if pattern == "?":
            errors += 1
            print(f"  WARN patron desconocido en {rel}", file=sys.stderr)
            continue

        if pattern == "B":
            # Envolver todo <body>
            # Encontrar <body...> y </body>
            body_open_m = re.search(r"<body[^>]*>", text, re.IGNORECASE)
            if not body_open_m:
                errors += 1
                continue
            # Indentacion: usar 4 espacios (convencion del proyecto)
            indent = "    "
            insert_open_at = body_open_m.end()
            insert_close_at = BODY_CLOSE_RE.search(text).start()
            new_text = (
                text[:insert_open_at]
                + f"\n{indent}<main>"
                + text[insert_open_at:insert_close_at].rstrip()
                + f"\n{indent}</main>\n"
                + text[insert_close_at:]
            )
            pattern_B += 1

        elif pattern == "A":
            # main despues de </nav>, </main> antes de <footer
            nav_end = NAV_CLOSE_RE.search(text).end()
            footer_start = FOOTER_OPEN_RE.search(text).start()
            # Detectar indentacion del footer
            line_start = text.rfind("\n", 0, footer_start) + 1
            prefix = text[line_start:footer_start]
            indent = re.match(r"\s*", prefix).group() or "    "
            new_text = (
                text[:nav_end]
                + f"\n{indent}<main>"
                + text[nav_end:footer_start].rstrip()
                + f"\n{indent}</main>\n\n{indent[:-2]}"
                + text[footer_start:]
            )
            pattern_A += 1

        elif pattern == "C":
            # main despues de </header>, </main> antes de </body>
            header_end = HEADER_CLOSE_RE.search(text).end()
            body_close_start = BODY_CLOSE_RE.search(text).start()
            indent = "    "
            new_text = (
                text[:header_end]
                + f"\n{indent}<main>"
                + text[header_end:body_close_start].rstrip()
                + f"\n{indent}</main>\n"
                + text[body_close_start:]
            )
            pattern_C += 1

        elif pattern == "D":
            # main despues de </header> (que es el ultimo delimitador de nav/header)
            header_end = HEADER_CLOSE_RE.search(text).end()
            footer_start = FOOTER_OPEN_RE.search(text).start()
            line_start = text.rfind("\n", 0, footer_start) + 1
            prefix = text[line_start:footer_start]
            indent = re.match(r"\s*", prefix).group() or "    "
            new_text = (
                text[:header_end]
                + f"\n{indent}<main>"
                + text[header_end:footer_start].rstrip()
                + f"\n{indent}</main>\n\n{indent[:-2]}"
                + text[footer_start:]
            )
            pattern_D += 1

        if new_text == text:
            errors += 1
            print(f"  WARN no produjo cambio {rel}", file=sys.stderr)
            continue

        report.append({"file": rel, "pattern": pattern})

        if dry_run:
            continue

        if backup_dir:
            backup_path = backup_dir / rel
            backup_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, backup_path)

        path.write_text(new_text, encoding="utf-8")

    print()
    print("=" * 56)
    print(f"  Ya tenian <main> (skip):   {skip_main}")
    print(f"  Archivos de test (skip):   {test_skip}")
    print(f"  Patron A (nav+footer):     {pattern_A}")
    print(f"  Patron B (sin delimit):    {pattern_B}")
    print(f"  Patron C (solo header):    {pattern_C}")
    print(f"  Patron D (nav+head+foot):  {pattern_D}")
    print(f"  Errores:                   {errors}")
    if backup_dir:
        print(f"  Backup en:                 {backup_dir}")
    print("=" * 56)

    if dry_run:
        print()
        print("DRY-RUN -- paginas donde se agregara <main>:")
        by_pat = {}
        for r in report:
            by_pat.setdefault(r["pattern"], []).append(r["file"])
        for pat in sorted(by_pat):
            print(f"\n  Patron {pat}:")
            for f in by_pat[pat]:
                print(f"    {f}")

if __name__ == "__main__":
    dry = "--dry-run" in sys.argv
    process(dry_run=dry)