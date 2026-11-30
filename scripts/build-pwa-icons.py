"""Reproducible raster icons from the approved mascot, not a new drawing."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
import sys
dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
face=Image.open(dist/'ludi-face.webp').convert('RGBA')
# Keep a fully opaque color underneath the circular artwork; transparent corners
# for 'any', full bleed for the Android adaptive icon's safe zone.
def render(size,maskable=False):
    scale=3
    n=size*scale
    green=(216,248,201,255)
    canvas=Image.new('RGBA',(n,n),green if maskable else (0,0,0,0))
    radius=int(n*(.35 if maskable else .48))
    diameter=2*radius
    inset=(n-diameter)//2
    circle=Image.new('L',(diameter,diameter),0)
    ImageDraw.Draw(circle).ellipse((0,0,diameter-1,diameter-1),fill=255)
    art=Image.new('RGBA',(diameter,diameter),green)
    image=ImageOps.contain(face,(diameter,diameter),Image.Resampling.LANCZOS)
    art.alpha_composite(image,((diameter-image.width)//2,(diameter-image.height)//2))
    art.putalpha(circle)
    canvas.alpha_composite(art,(inset,inset))
    return canvas.resize((size,size),Image.Resampling.LANCZOS)
for size in (192,512):
    render(size).save(dist/f'pwa-icon-{size}.png',optimize=True)
render(512,True).save(dist/'pwa-maskable-512.png',optimize=True)
