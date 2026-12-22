# Erzeugt icons/qr-notenfink.svg: QR-Code zur Live-App (Einstellungen → „Notenfink auf einem anderen Gerät“).
# Nur neu ausführen, wenn sich die Adresse ändert. Braucht das Python-Paket reportlab.
import os
from reportlab.graphics.barcode.qrencoder import QRCode, QRErrorCorrectLevel, QR8bitByte

URL = 'https://pgfp4bthk8-maker.github.io/notenfink/'
RAND = 4  # heller Rand in Kästchen, den Kameras zum Erkennen brauchen

qr = QRCode(None, QRErrorCorrectLevel.M)
qr.addData(QR8bitByte(URL))
qr.make()
n = qr.getModuleCount()
teile = []
for y in range(n):
    x = 0
    while x < n:
        if qr.isDark(y, x):
            start = x
            while x < n and qr.isDark(y, x):
                x += 1
            teile.append('M%d %dh%dv1h-%dz' % (start + RAND, y + RAND, x - start, x - start))
        else:
            x += 1
g = n + 2 * RAND
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" shape-rendering="crispEdges">'
       '<path fill="#fff" d="M0 0h%dv%dH0z"/><path fill="#000" d="%s"/></svg>\n') % (g, g, g, g, ''.join(teile))
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons', 'qr-notenfink.svg')
with open(ziel, 'w', encoding='utf-8', newline='\n') as f:
    f.write(svg)
print(n, 'Kästchen,', len(svg), 'Zeichen')
