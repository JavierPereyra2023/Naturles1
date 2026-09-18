# -*- coding: utf-8 -*-
"""Valida que la insercion de <main> queda correcta en una pagina por patron."""
import sys, io, re, shutil
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from pathlib import Path

# Misma logica del script principal
MAIN_OPEN_RE = re.compile(r"<main\b[^>]*>", re.IGNORECASE)
NAV_CLOSE_RE = re.compile(r"</nav>", re.IGNORECASE)
HEADER_CLOSE_RE = re.compile(r"</header>", re.IGNORECASE)
FOOTER_OPEN_RE = re.compile(r"<footer\b", re.IGNORECASE)
BODY_CLOSE_RE = re.compile(r"</body>", re.IGNORECASE)
NAV_OPEN_RE = re.compile(r"<nav\b", re.IGNORECASE)
HEADER_OPEN_RE = re.compile(r"<header\b", re.IGNORECASE)

def detect(text):
    if NAV_OPEN_RE.search(text) and HEADER_OPEN_RE.search(text) and FOOTER_OPEN_RE.search(text): return "D"
    if NAV_OPEN_RE.search(text) and FOOTER_OPEN_RE.search(text): return "A"
    if HEADER_OPEN_RE.search(text) and not NAV_OPEN_RE.search(text) and not FOOTER_OPEN_RE.search(text): return "C"
    if not NAV_OPEN_RE.search(text) and not HEADER_OPEN_RE.search(text) and not FOOTER_OPEN_RE.search(text): return "B"
    return "?"

def apply(text):
    pat = detect(text)
    if pat == "B":
        body_open = re.search(r"<body[^>]*>", text, re.IGNORECASE)
        body_close = BODY_CLOSE_RE.search(text)
        return text[:body_open.end()] + "\n    <main>" + text[body_open.end():body_close.start()].rstrip() + "\n    </main>\n" + text[body_close.start():], pat
    if pat == "A":
        nav_end = NAV_CLOSE_RE.search(text).end()
        footer_start = FOOTER_OPEN_RE.search(text).start()
        return text[:nav_end] + "\n    <main>" + text[nav_end:footer_start].rstrip() + "\n    </main>\n\n  " + text[footer_start:], pat
    if pat == "C":
        h_end = HEADER_CLOSE_RE.search(text).end()
        b_close = BODY_CLOSE_RE.search(text).start()
        return text[:h_end] + "\n    <main>" + text[h_end:b_close].rstrip() + "\n    </main>\n" + text[b_close():], pat
    if pat == "D":
        h_end = HEADER_CLOSE_RE.search(text).end()
        f_start = FOOTER_OPEN_RE.search(text).start()
        return text[:h_end] + "\n    <main>" + text[h_end:f_start].rstrip() + "\n    </main>\n\n  " + text[f_start:], pat
    return text, "?"

# Muestras: una por patron
ROOT = Path(r"D:\naturales_1")
samples = {
    "A": r"unidades/biologia/ecologia/index.html",
    "B": r"modelado3D_pulmon/pulmon-3d-interactivo.html",
    "C": r"modelo3D-central_nuclear/central-nuclear-3d.html",
    "D": r"modelos3D_rocket/falcon-9/Falcon 9 Especificaciones.dc.html",
}

for pat, rel in samples.items():
    src = ROOT / rel
    text = src.read_text(encoding="utf-8")
    print(f"\n{'='*70}\n  Patron {pat}: {rel}\n{'='*70}")
    print(f"  Tam original: {len(text)}")

    # Verificar que no tenga <main> previo
    assert not MAIN_OPEN_RE.search(text), f"ya tiene <main>: {rel}"
    new_text, detected = apply(text)
    assert detected == pat, f"patron detectado {detected} != {pat}"

    # Validar resultado
    has_main_open = bool(MAIN_OPEN_RE.search(new_text))
    assert has_main_open, f"<main> no se inserto en {rel}"
    print(f"  Tam nuevo:    {len(new_text)}")
    print(f"  <main> insertado: OK")

    # Mostrar el contexto de la insercion (10 lineas alrededor de <main>)
    main_pos = MAIN_OPEN_RE.search(new_text).start()
    line_start = new_text.rfind("\n", 0, max(0, main_pos - 500)) + 1
    line_end = new_text.find("\n", main_pos + 200)
    if line_end < 0: line_end = len(new_text)
    snippet = new_text[max(0, main_pos - 200):min(len(new_text), main_pos + 200)]
    # Mostrar solo las lineas que contienen <main> o cerca
    lines = snippet.split("\n")
    print(f"\n  Contexto alrededor de <main>:")
    for ln in lines:
        print(f"    | {ln}")
    print()