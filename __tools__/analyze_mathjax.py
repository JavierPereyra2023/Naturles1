# -*- coding: utf-8 -*-
"""Analiza qué páginas cargan MathJax pero NO usan fórmulas LaTeX."""
import sys, io, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from pathlib import Path

ROOT = Path(r"D:\naturales_1")

# Patrones que indican uso real de MathJax
MATHJAX_USAGE_PATTERNS = [
    r'\\\(.+?\\\)',           # inline \(...\)
    r'\\\[.+?\\\]',           # display \[...\]
    r'\$\$.+?\$\$',           # $$ ... $$
    r'\\begin\{equation',     # \begin{equation}
    r'\\begin\{align',
    r'\\frac\{',              # \frac{
    r'\\sqrt\{',              # \sqrt{
    r'\\sum_?\{',             # \sum o \sum_
    r'\\int_?\{',             # \int
    r'class="mord',
    r'class="math',
    r'class="mathjax',
    r'data-math',
    r'aria-hidden="true"[^>]*>\$',
]
USAGE_RE = re.compile("|".join(MATHJAX_USAGE_PATTERNS), re.IGNORECASE | re.DOTALL)

MATHJAX_SCRIPT_RE = re.compile(
    r'<script[^>]*mathjax[^>]*></script>|<script[^>]*mathjax[^>]*></script>',
    re.IGNORECASE
)

SKIP_DIRS = {"__meta_backup__", "__tools__", "node_modules"}

results = {"uses": [], "waste": []}

for path in ROOT.rglob("*.html"):
    if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
        continue
    try:
        text = path.read_text(encoding="utf-8")
    except Exception:
        continue
    if not MATHJAX_SCRIPT_RE.search(text):
        continue
    rel = str(path.relative_to(ROOT)).replace("\\", "/")
    uses = bool(USAGE_RE.search(text))
    if uses:
        results["uses"].append(rel)
    else:
        results["waste"].append(rel)

print(f"Paginas con MathJax que SI usan formulas: {len(results['uses'])}")
print(f"Paginas con MathJax que NO usan formulas:  {len(results['waste'])}")
print()
print("=" * 60)
print("PAGINAS QUE NO USAN MATHJAX (candidatas a quitar):")
print("=" * 60)
for p in results["waste"]:
    print(f"  {p}")