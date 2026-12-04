#!/usr/bin/env python3
"""render_montage.py <out.mp4> <seg_seconds> <still1.png> <still2.png> ...  → prints JSON {frames, sfx}
Headline montage: each still holds seg_seconds with a gentle 1.00→1.02 push, hard cut ("shutter") at every change."""
import json, subprocess, sys
from PIL import Image
FPS, W, H = 30, 1920, 1080
out, seg, stills = sys.argv[1], float(sys.argv[2]), sys.argv[3:]
n = round(seg * FPS)
proc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                         '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
sfx = []
for k, path in enumerate(stills):
    im = Image.open(path).convert('RGB'); BW, BH = im.size
    sfx.append({'type': 'shutter', 't': round(k * n / FPS, 3), 'what': path.split('/')[-2]})
    for i in range(n):
        z = 1 + 0.02 * i / (n - 1)
        cw, ch = BW / z, BH / z; x0, y0 = (BW - cw) * 0.3, (BH - ch) * 0.3     # push toward the headline (upper left third)
        proc.stdin.write(im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch))).resize((W, H), Image.LANCZOS).tobytes())
proc.stdin.close(); proc.wait()
print(json.dumps({'frames': n * len(stills), 'sfx': sfx}))
