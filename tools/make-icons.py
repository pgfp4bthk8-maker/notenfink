# Erzeugt die App-Symbole (icons/*.png) aus denselben Formen wie js/finch.js.
# Aufruf im Projektordner (Python mit Pillow):  python tools/make-icons.py
import os
from PIL import Image, ImageDraw

def quad(p0, c, p1, n=16):
    pts = []
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1]
        pts.append((x, y))
    return pts

def draw_icon(size):
    S = size * 4                      # vierfach zeichnen, dann glätten
    img = Image.new('RGB', (S, S), '#bfe3ff')
    d = ImageDraw.Draw(img)
    k = S / 100 * 0.84                # Fink etwas kleiner als das Symbol (Rand für runde Ecken)
    ox, oy = S * 0.06, S * 0.04
    P = lambda x, y: (ox + x * k, oy + y * k)
    def ell(cx, cy, rx, ry, fill):
        a, b = P(cx - rx, cy - ry), P(cx + rx, cy + ry)
        d.ellipse([a, b], fill=fill)
    d.polygon([P(14, 66), P(2, 76), P(6, 60)], fill='#8a5a2b')
    ell(44, 60, 34, 28, '#f6c343')
    ell(50, 68, 22, 16, '#fff3c4')
    wing = quad((22, 52), (36, 42), (52, 56)) + quad((52, 56), (42, 72), (22, 66))
    d.polygon([P(x, y) for x, y in wing], fill='#d98a2b')
    ell(60, 36, 20, 20, '#f6c343')
    cap = quad((46, 22), (58, 12), (72, 22)) + quad((72, 22), (60, 20), (46, 22))
    d.polygon([P(x, y) for x, y in cap], fill='#e0533d')
    ell(64, 33, 4.2, 4.2, '#2b2b2b')
    ell(65.4, 31.6, 1.4, 1.4, '#ffffff')
    ell(58, 44, 4, 4, '#f7b9a8')
    d.polygon([P(78, 34), P(92, 38), P(78, 42)], fill='#f08a24')
    w = int(2.4 * k)
    for a, b in [((38, 86), (35, 94)), ((38, 86), (40, 94)), ((54, 86), (52, 94)), ((54, 86), (57, 94))]:
        d.line([P(*a), P(*b)], fill='#8a5a2b', width=w)
    # Note oben rechts
    ell(88, 16, 4.5, 3.4, '#3b6fd8')
    d.rectangle([P(91.4, 0), P(93.2, 15)], fill='#3b6fd8')
    return img.resize((size, size), Image.LANCZOS)

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
os.makedirs(root, exist_ok=True)
for name, size in [('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)]:
    draw_icon(size).save(os.path.join(root, name))
    print('geschrieben:', name)
