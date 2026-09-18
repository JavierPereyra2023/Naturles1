#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quita el <script src="...mathjax..."> de las paginas que NO usan formulas
LaTeX ni MathML ni KaTeX en el body. Conserva MathJax donde hay senales
reales de uso.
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

# Cubre los dos CDNs vistos en el proyecto: jsdelivr y cloudflare
MATHJAX_SCRIPT_RE = re.compile(
    r'<script[^>]+(?:mathjax|cdn\.jsdelivr\.net/npm/mathjax)[^>]*></script>\s*\n?',
    re.IGNORECASE
)

# Patrones que indican uso real de Matematicas en el body
USAGE_PATTERNS = [
    r'\\\(.+?\\\)',
    r'\\\[.+?\\\]',
    r'\$\$.+?\$\$',
    r'\\begin\{equation',
    r'\\begin\{align',
    r'\\frac\{',
    r'\\sqrt\{',
    r'\\sum_?\{',
    r'\\int_?\{',
    r'class="mord',
    r'class="math',
    r'class="mathjax',
    r'data-math',
    r'<math\b',
    r'<mrow',
    r'katex',
    r'math/tex',
]
USAGE_RE = re.compile("|".join(USAGE_PATTERNS), re.IGNORECASE | re.DOTALL)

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

    skip = stripped = kept = errors = 0
    report = []

    for path in html_files:
        rel = str(path.relative_to(ROOT)).replace("\\", "/")
        try:
            text = path.read_text(encoding="utf-8")
        except Exception as e:
            errors += 1
            print(f"  ERROR leyendo {rel}: {e}", file=sys.stderr)
            continue

        matches = list(MATHJAX_SCRIPT_RE.finditer(text))
        if not matches:
            skip += 1
            continue

        uses_math = bool(USAGE_RE.search(text))
        if uses_math:
            kept += 1
            continue

        # Quitar todos los <script mathjax ...>
        new_text = MATHJAX_SCRIPT_RE.sub("", text)

        if new_text == text:
            errors += 1
            print(f"  WARN regex no produjo cambio en {rel}", file=sys.stderr)
            continue

        stripped += len(matches)
        report.append({"file": rel, "scripts": len(matches), "size_before": len(text)})

        if dry_run:
            continue

        if backup_dir:
            backup_path = backup_dir / rel
            backup_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, backup_path)

        path.write_text(new_text, encoding="utf-8")

    print()
    print("=" * 56)
    print(f"  Sin MathJax (skip):                {skip}")
    print(f"  MathJax conservado (usa formulas): {kept}")
    print(f"  MathJax quitado (paginas):         {stripped}")
    print(f"  Errores:                           {errors}")
    if backup_dir:
        print(f"  Backup en:                         {backup_dir}")
    print("=" * 56)

    if dry_run:
        print()
        print("DRY-RUN -- paginas donde se quitara MathJax:")
        for r in report:
            print(f"  [{r['scripts']} script(s)] {r['file']}")

    return {"skip": skip, "kept": kept, "stripped": stripped, "errors": errors}

if __name__ == "__main__":
    dry = "--dry-run" in sys.argv
    process(dry_run=dry)