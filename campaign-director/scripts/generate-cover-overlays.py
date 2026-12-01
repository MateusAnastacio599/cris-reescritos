"""Deterministic technical overlays; never modify the official cover.
Requires Pillow and ffmpeg. Run from any directory.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import random, subprocess, tempfile, base64
root = Path(__file__).resolve().parents[1] / 'dist/assets/campaign-cover'
root.mkdir(parents=True, exist_ok=True)
w, h, fps, frames = 960, 540, 24, 96
rng = random.Random(26107)
drops = [(rng.randrange(w), rng.randrange(h), rng.randint(9, 18), rng.randint(90, 180)) for _ in range(115)]
with tempfile.TemporaryDirectory() as tmp:
    for frame in range(frames):
        im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
        for x, y, length, alpha in drops:
            # A whole number of frame heights per loop keeps the seam continuous.
            yy = (y + frame * h / frames * 4) % h
            xx = (x - frame * w / frames) % w
            for dx in (-w, 0, w):
                for dy in (-h, 0, h):
                    d.line((xx+dx, yy+dy, xx+dx-4, yy+dy+length), fill=(174, 202, 218, alpha), width=1)
        im.save(Path(tmp) / f'{frame:03}.png')
        if frame == 0: im.save(root / 'rain.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', tmp+'/%03d.png', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '40', '-auto-alt-ref', '0', '-an', str(root/'rain.webm')], check=True)
im = Image.new('RGBA', (w,h)); d = ImageDraw.Draw(im)
for x,y,rx,ry,a in [(110,490,64,5,100),(430,502,110,4,65),(535,466,55,3,75),(825,436,45,3,65)]:
    d.ellipse((x-rx,y-ry,x+rx,y+ry), fill=(235,182,83,a))
im.filter(ImageFilter.GaussianBlur(7)).save(root/'reflections.png')

# Store binary sources losslessly as text for repository transports.
for name in ['rain.png', 'rain.webm', 'reflections.png']:
    path = root/name
    (root/(name+'.b64')).write_text(base64.b64encode(path.read_bytes()).decode()+'\n')
    path.unlink()
