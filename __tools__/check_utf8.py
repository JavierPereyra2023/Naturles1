# -*- coding: utf-8 -*-
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
import re

files = [
    r'D:\naturales_1\index.html',
    r'D:\naturales_1\unidades\biologia\ecologia\index.html',
    r'D:\naturales_1\evaluaciones\resultado.html',
]

for path in files:
    with open(path, 'rb') as f:
        raw = f.read(2000)
    bom = 'CON BOM' if raw.startswith(b'\xef\xbb\xbf') else 'SIN BOM'
    text = raw.decode('utf-8', errors='replace')
    m = re.search(r'<meta property="og:title" content="([^"]+)"', text)
    og_title = m.group(1) if m else '(no encontrado)'
    m = re.search(r'<title>([^<]+)</title>', text)
    title = m.group(1) if m else '(no encontrado)'
    m = re.search(r'<meta name="description" content="([^"]+)"', text)
    desc = m.group(1) if m else '(no encontrado)'
    print(f'{path}')
    print(f'  BOM: {bom}')
    print(f'  title:    {title}')
    print(f'  og:title: {og_title}')
    print(f'  desc:     {desc[:80]}{"..." if len(desc) > 80 else ""}')
    print()