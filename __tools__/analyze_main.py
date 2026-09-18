# -*- coding: utf-8 -*-
"""Analiza las 59 paginas sin <main>."""
import sys, io, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from pathlib import Path

ROOT = Path(r"D:\naturales_1")
SKIP = {"__meta_backup__", "__tools__", "node_modules"}

MAIN_RE = re.compile(r"<main\b", re.IGNORECASE)
NAV_RE = re.compile(r"<nav\b", re.IGNORECASE)
HEADER_RE = re.compile(r"<header\b", re.IGNORECASE)
FOOTER_RE = re.compile(r"<footer\b", re.IGNORECASE)
BODY_OPEN_RE = re.compile(r"<body[^>]*>", re.IGNORECASE)
BODY_CLOSE_RE = re.compile(r"</body>", re.IGNORECASE)
SCRIPT_RE = re.compile(r"<script\b", re.IGNORECASE)

sin_main = []
for p in ROOT.rglob("*.html"):
    if any(part in SKIP for part in p.relative_to(ROOT).parts):
        continue
    text = p.read_text(encoding="utf-8")
    if MAIN_RE.search(text):
        continue
    rel = str(p.relative_to(ROOT)).replace("\\", "/")
    sin_main.append({
        "rel": rel,
        "has_nav": bool(NAV_RE.search(text)),
        "has_header": bool(HEADER_RE.search(text)),
        "has_footer": bool(FOOTER_RE.search(text)),
        "size": len(text),
    })

print(f"Total sin <main>: {len(sin_main)}")
print()
tipos = {}
for r in sin_main:
    key = ("nav", r["has_nav"], "header", r["has_header"], "footer", r["has_footer"])
    tipos[key] = tipos.get(key, 0) + 1

print("Patrones:")
for k, v in sorted(tipos.items(), key=lambda x: -x[1]):
    desc = []
    for i in range(0, len(k), 2):
        desc.append(f"{k[i]}={'Y' if k[i+1] else 'N'}")
    print(f"  {v:3d}  paginas: {', '.join(desc)}")

print()
print("Detalle:")
for r in sin_main:
    flags = f"N={'Y' if r['has_nav'] else 'N'} H={'Y' if r['has_header'] else 'N'} F={'Y' if r['has_footer'] else 'N'}"
    print(f"  [{flags}] {r['rel']}")