# Monta el icono (fondo liso, contorno de tinta y personaje) y saca todos los tamaños.
#   pip install bpy pillow numpy
#   python tools/logo/modelo.py /tmp/jefe.png 1536 110
#   python tools/logo/icono.py /tmp/jefe.png
import os, sys
import numpy as np
from PIL import Image, ImageFilter

RAIZ = os.environ.get('SALIDA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FONDO, TINTA = '#2f8fff', (42, 20, 28)
W = 2048

im = Image.new('RGBA', (W, W), sys.argv[2] if len(sys.argv) > 2 else FONDO)
jefe = Image.open(sys.argv[1]).convert('RGBA').resize((W, W), Image.LANCZOS)
borrosa = np.asarray(jefe.getchannel('A').filter(ImageFilter.GaussianBlur(W * 0.0078)), float)
contorno = Image.fromarray(np.clip((borrosa - 28) * 6, 0, 255).astype('uint8'))
im.paste(Image.new('RGBA', (W, W), TINTA + (255,)), (0, 0), contorno)
im.alpha_composite(jefe)
im = im.convert('RGB')

saca = lambda n, ruta, **o: im.resize((n, n), Image.LANCZOS).save(os.path.join(RAIZ, ruta), **o)
saca(1024, 'tools/logo/logo-1024.png', optimize=True)
saca(384, 'img/logo.webp', quality=88, method=6)
saca(192, 'img/logo-192.png', optimize=True)
saca(180, 'img/logo-180.png', optimize=True)
