# Monta el icono (rayos, contorno de tinta, sombra y personaje) y saca todos los tamaños.
#   pip install bpy pillow numpy
#   python tools/logo/modelo.py /tmp/jefe.png 1536 110
#   python tools/logo/icono.py /tmp/jefe.png
import os, sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CENTRO, BORDE, RAYO, TINTA = (85, 214, 255), (20, 80, 230), (166, 240, 255), (42, 20, 28)
W = 2048

y, x = np.mgrid[0:W, 0:W].astype(float)
cx, cy = W * 0.5, W * 0.47
d = np.hypot(x - cx, y - cy) / (W * 0.72)
t = np.clip(d, 0, 1)[..., None] ** 1.15
fondo = np.array(CENTRO) * (1 - t) + np.array(BORDE) * t
rayo = np.clip(np.sin((np.arctan2(y - cy, x - cx) + 0.13) * 7) * W * 0.08 * np.clip(d, 0.05, 1) + 0.5, 0, 1)[..., None] * 0.42
fondo = fondo * (1 - rayo) + np.array(RAYO) * rayo
im = Image.fromarray(fondo.clip(0, 255).astype('uint8')).convert('RGBA')

jefe = Image.open(sys.argv[1]).convert('RGBA').resize((W, W), Image.LANCZOS)
borrosa = np.asarray(jefe.getchannel('A').filter(ImageFilter.GaussianBlur(W * 0.0078)), float)
contorno = Image.fromarray(np.clip((borrosa - 28) * 6, 0, 255).astype('uint8'))
sombra = ImageChops.offset(contorno, int(W * 0.012), int(W * 0.022))
sombra.paste(0, (0, 0, W, int(W * 0.022)))
sombra = sombra.filter(ImageFilter.GaussianBlur(W * 0.012)).point(lambda v: int(v * 0.45))
im.paste(Image.new('RGBA', (W, W), (60, 8, 20, 255)), (0, 0), sombra)
im.paste(Image.new('RGBA', (W, W), TINTA + (255,)), (0, 0), contorno)
im.alpha_composite(jefe)
im = im.convert('RGB')

saca = lambda n, ruta, **o: im.resize((n, n), Image.LANCZOS).save(os.path.join(RAIZ, ruta), **o)
saca(1024, 'tools/logo/logo-1024.png', optimize=True)
saca(384, 'img/logo.webp', quality=88, method=6)
saca(192, 'img/logo-192.png', optimize=True)
saca(180, 'img/logo-180.png', optimize=True)
