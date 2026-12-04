#!/usr/bin/env python3
"""render_source.py <captureDir> <out.mp4> <durSeconds> [highlightAtSeconds]  → prints JSON {frames, sfx}
(with highlightAt: the page sits still, scrolls so the scroll ends just before it, and the swipe starts on that frame)

Timeline (30 fps), all events logged from the frame they are drawn on:
  frame 0                page_in
  scroll frames          scroll_start .. scroll_end   (real page scroll captured in Chrome; skipped if none)
  +3 frames              highlight  (yellow swipe left→right, line by line, 0.7 s)
  after swipe            zoom_push  (1.00 → 1.06, eased, to the last frame, centred on the line)
"""
import json, subprocess, sys, os, glob
from PIL import Image

FPS, W, H = 30, 1920, 1080
cap_dir, out, dur = sys.argv[1], sys.argv[2], float(sys.argv[3])
cap = json.load(open(os.path.join(cap_dir, 'capture.json')))
N = round(dur * FPS)
S = W / cap['vw']                   # css px → output px  (1.5 for a 1280 viewport)
dpr = cap['dpr']

def ease(t): return t * t * (3 - 2 * t)

scroll = sorted(glob.glob(os.path.join(cap_dir, 'scroll_*.png')))
plain = Image.open(os.path.join(cap_dir, 'plain.png')).convert('RGB')
hl = Image.open(os.path.join(cap_dir, 'hl.png')).convert('RGB')
lines = cap['lines']
QS = 2 if os.environ.get('QUIET') else 1      # quiet clips: scroll at half speed
nS = (len(scroll) - 1) * QS if len(scroll) > 1 else 0
sfx = [{'type': 'page_in', 't': 0.0}]
f_hl = (nS + 3) if nS else 6
f_hl = max(f_hl, round(float(sys.argv[4]) * FPS)) if len(sys.argv) > 4 else f_hl
s0 = max(0, f_hl - 3 - nS)          # first scroll frame
SWIPE = 21 * (2 if os.environ.get('QUIET') else 1)
f_zoom = f_hl + SWIPE
if nS:
    sfx += [{'type': 'scroll_start', 't': round(s0 / FPS, 3)}, {'type': 'scroll_end', 't': round((s0 + nS) / FPS, 3)}]
sfx += [{'type': 'highlight', 't': round(f_hl / FPS, 3)}, {'type': 'zoom_push', 't': round(f_zoom / FPS, 3)}]
assert f_zoom < N - 10, 'clip too short for its moves'

# swipe: reveal hl over plain along the total line length, in reading order (css px)
total = sum(l['x1'] - l['x0'] for l in lines)
cx = sum((l['x0'] + l['x1']) / 2 for l in lines) / len(lines) * dpr
cy = sum((l['y0'] + l['y1']) / 2 for l in lines) / len(lines) * dpr
BW, BH = plain.size

def frame_img(i):
    if nS and i <= s0 + nS:
        return Image.open(scroll[max(0, i - s0) // QS]).convert('RGB')
    if i < f_hl:
        return plain
    p = min(1.0, (i - f_hl) / SWIPE)
    p = 1 - (1 - p) ** 2
    img = plain.copy()
    left = total * p
    for l in lines:
        w = l['x1'] - l['x0']
        take = max(0.0, min(w, left)); left -= take
        if take <= 0: break
        pad = 2
        box = tuple(int(round(v * dpr)) for v in (l['x0'] - pad, l['y0'] - pad, l['x0'] + take + pad, l['y1'] + pad))
        img.paste(hl.crop(box), box[:2])
    if p >= 1: img = hl
    return img

proc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                         '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-movflags', '+faststart', out],
                        stdin=subprocess.PIPE)
for i in range(N):
    img = frame_img(i)
    z = 1.0 if i < f_zoom else 1.0 + 0.06 * ease((i - f_zoom) / max(1, N - 1 - f_zoom))
    cw, ch = BW / z, BH / z
    # keep focus: shift the crop toward the line centre proportionally to the zoom
    x0 = (BW - cw) * (cx / BW); y0 = (BH - ch) * (cy / BH)
    img = img.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch))).resize((W, H), Image.LANCZOS)
    proc.stdin.write(img.tobytes())
proc.stdin.close(); proc.wait()
print(json.dumps({'frames': N, 'sfx': sfx}))
