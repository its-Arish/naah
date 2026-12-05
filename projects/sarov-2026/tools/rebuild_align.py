#!/usr/bin/env python3
"""Rebuild build/vo_align.json and build/vo_env_src.txt without Whisper.
Exact anchors: every shot group's start frame (src/vis.json parts[0].abs, src/clips.json start). Word times inside
groups come from voiceover.srt (cue times, spread by character length), remapped piecewise-linearly onto the anchors."""
import json, re, os, subprocess, difflib
import numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(HERE, *a)
FPS = 30
beats = json.load(open(P('beats', '01-sarov.json')))['sections'][0]['beats']
vis = json.load(open(P('src', 'vis.json'))); clips = json.load(open(P('src', 'clips.json')))
norm = lambda w: re.sub(r"[^a-z0-9]", '', w.lower())
toks, bidx = [], []
for i, b in enumerate(beats):
    for w in b['text'].split(): toks.append(w); bidx.append(i)
# --- srt word times
srt = open(P('voiceover.srt'), encoding='utf-8').read().strip().split('\n\n')
sw, st = [], []
def ts(s):
    h, m, r = s.replace(',', '.').split(':'); return int(h) * 3600 + int(m) * 60 + float(r)
for blk in srt:
    L = blk.strip().split('\n')
    if len(L) < 3: continue
    a, b = [ts(x.strip()) for x in L[1].split('-->')]
    ws = ' '.join(L[2:]).split()
    tot = sum(len(w) + 1 for w in ws); acc = 0
    for w in ws:
        sw.append(norm(w)); st.append(a + (b - a) * acc / tot); acc += len(w) + 1
tn = [norm(w) for w in toks]
t = [None] * len(toks)
for blk in difflib.SequenceMatcher(None, tn, sw, autojunk=False).get_matching_blocks():
    for k in range(blk.size): t[blk.a + k] = st[blk.b + k]
# --- exact anchors at shot-group starts
anch = {}
prev = None
first = {}
for i, b in enumerate(beats):
    if b['shot'] != prev:
        sid = b['shot']; v = vis[sid]
        ti = bidx.index(i)
        if 'parts' in v and sid not in first:
            anch[ti] = v['parts'][0]['abs'] / FPS
        elif 'clip' in v and v['clip'] not in first:
            anch[ti] = clips[v['clip']]['start'] / FPS if v['clip'] in clips else None
        first[sid] = 1; first[v.get('clip', sid)] = 1
    prev = b['shot']
anch = {k: v for k, v in anch.items() if v is not None}
# fill unmatched srt times by interpolation
idx = [i for i in range(len(t)) if t[i] is not None]
t = list(np.interp(range(len(t)), idx, [t[i] for i in idx]))
# remap piecewise-linear onto anchors
ks = sorted(anch)
src = [t[k] for k in ks]; dst = [anch[k] for k in ks]
out_t = []
for i in range(len(t)):
    if i in anch: out_t.append(anch[i]); continue
    j = np.searchsorted(ks, i)
    if j == 0: out_t.append(max(0.0, t[i] - src[0] + dst[0])); continue
    if j >= len(ks): out_t.append(t[i] - src[-1] + dst[-1]); continue
    a, b = ks[j - 1], ks[j]
    sa, sb, da, db = t[a], t[b], anch[a], anch[b]
    f = (t[i] - sa) / (sb - sa) if sb > sa else (i - a) / (b - a)
    out_t.append(da + min(max(f, 0), 1) * (db - da))
for i in range(1, len(out_t)): out_t[i] = max(out_t[i], out_t[i - 1] + 0.05)
vo = P('voiceover.mp3')
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vo], capture_output=True, text=True).stdout)
res = []
for bi, b in enumerate(beats):
    ii = [i for i in range(len(toks)) if bidx[i] == bi]
    s0 = round(out_t[ii[0]], 3)
    nxt = out_t[ii[-1] + 1] if ii[-1] + 1 < len(toks) else dur
    wl = []
    for j in ii:
        e = out_t[j + 1] - 0.03 if j + 1 < len(toks) else min(dur, out_t[j] + 0.5)
        wl.append({'w': toks[j], 'start': round(out_t[j], 3), 'end': round(min(e, out_t[j] + 0.9), 3)})
    res.append({'id': b['id'], 'start': s0, 'end': round(min(nxt, wl[-1]['end'] + 0.4), 3), 'text': b['text'], 'source': 'script', 'words': wl})
json.dump({'duration': dur, 'method': 'srt+shot-anchors', 'file': 'voiceover.mp3', 'cuts': [], 'beats': res}, open(P('build', 'vo_align.json'), 'w'), indent=1)
x44 = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', '44100', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
hop = 44100 // FPS; n = len(x44) // hop
r = np.sqrt(np.mean(x44[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12); d = 20 * np.log10(r)
sp = d[d > np.percentile(d, 30)]; lo, hi = np.percentile(sp, 20), np.percentile(sp, 70)
state = np.where(d > hi, 2, np.where(d > lo, 1, 0)); state[1::2] = state[0::2][: len(state[1::2])]
open(P('build', 'vo_env_src.txt'), 'w').write(''.join(str(int(s)) for s in state))
print(len(res), 'beats', len(anch), 'anchors', 'matched srt words', len(idx), '/', len(toks), 'dur', dur)
