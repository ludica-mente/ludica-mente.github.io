"""Reframe the original approved illustration for ordinary and adaptive PWA icons."""
from pathlib import Path
from PIL import Image, ImageDraw
import base64, io, re, sys, math

dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
# The old ludi-face.webp is intentionally kept for the small site avatar.
# The full scene contains the bow, smile and both paws; do not reuse the cropped avatar.
source=(Path(__file__).resolve().parent.parent/'src/data/ludArt.ts').read_text()
encoded=re.search(r'export const LUD_SCENE\s*=\s*"data:image/webp;base64,([A-Za-z0-9+/=]+)"',source)
if not encoded:
    raise ValueError('Original Ludi scene not found')
scene=Image.open(io.BytesIO(base64.b64decode(encoded.group(1)))).convert('RGB')
if scene.size != (1672,595):
    raise ValueError('Approved scene dimensions changed; review icon framing')
# Square crop includes the original silhouette and both complete paws.
# Landmark positions are measured in the approved source image.
left,top,side=646,-48,690
# Extend the original top/bottom edge instead of introducing a border.
strip=scene.crop((left,0,left+side,scene.height))
portrait=Image.new('RGB',(side,side))
portrait.paste(strip,(0,-top))
portrait.paste(strip.crop((0,0,side,1)).resize((side,-top)),(0,0))
bottom=side+top-scene.height
portrait.paste(strip.crop((0,scene.height-1,side,scene.height)).resize((side,bottom)),(0,side-bottom))
landmarks=[(1070,55),(1207,135),(843,521),(919,527),(1120,530),(1162,494),(759,508),(845,220),(1204,346)]
def render(size,maskable=False):
    n=size*3
    # No second small circle in the adaptive icon. Extend the backdrop to the edges.
    # Android's guaranteed safe circle has radius 40% of the full icon width.
    art_size=round(n*(.84 if maskable else 1.0))
    offset=(n-art_size)//2
    safe_radius=n*(.4 if maskable else .49)
    for x,y in landmarks:
        px=offset+(x-left)*art_size/side
        py=offset+(y-top)*art_size/side
        assert math.hypot(px-n/2,py-n/2)<safe_radius, 'Mascot landmark outside safe crop'
    art=portrait.resize((art_size,art_size),Image.Resampling.LANCZOS)
    canvas=Image.new('RGB',(n,n))
    canvas.paste(art,(offset,offset))
    if maskable:
        right=n-offset-art_size
        bottom=n-offset-art_size
        # Extend edge pixels instead of adding a contrasting border.
        canvas.paste(art.crop((0,0,1,art_size)).resize((offset,art_size)),(0,offset))
        canvas.paste(art.crop((art_size-1,0,art_size,art_size)).resize((right,art_size)),(offset+art_size,offset))
        canvas.paste(canvas.crop((0,offset,n,offset+1)).resize((n,offset)),(0,0))
        canvas.paste(canvas.crop((0,offset+art_size-1,n,offset+art_size)).resize((n,bottom)),(0,offset+art_size))
    canvas=canvas.convert('RGBA')
    if not maskable:
        alpha=Image.new('L',(n,n),0)
        pad=round(n*.01)
        ImageDraw.Draw(alpha).ellipse((pad,pad,n-1-pad,n-1-pad),fill=255)
        canvas.putalpha(alpha)
    return canvas.resize((size,size),Image.Resampling.LANCZOS)

for size in (192,512):
    render(size).save(dist/f'pwa-icon-{size}.png',optimize=True)
render(512,True).save(dist/'pwa-maskable-512.png',optimize=True)
