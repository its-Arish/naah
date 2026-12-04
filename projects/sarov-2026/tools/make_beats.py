#!/usr/bin/env python3
"""make_beats.py <words.json>  (faster-whisper medium.en word times of voiceover.mp3)

From tools/plan.py (the directed beats) and the recording, writes:
  beats/01-sarov.json        one section, captions of at most ~13 words; long plan beats split, sharing one shot id
  build/vo_align.json        every beat and word timed to the recording (no pauses cut: the audio is untouched)
  build/vo_env_src.txt       lip-sync envelope (one mouth state per frame of the recording)
  src/vis.json               the visual of every shot id (clip or teaching parts, part start frames)
  build/clip_timing.json     each History Map / source clip: start/end in voiceover seconds + key-phrase times
Checks that the plan's texts join into script.txt exactly."""
import difflib, json, os, re, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
from plan import BEATS

FPS = 30
words = json.load(open(sys.argv[1]))
script = open(os.path.join(HERE, 'script.txt'), encoding='utf-8').read()
ws = lambda s: ' '.join(s.split())
joined = ' '.join(b[0] for b in BEATS)
if ws(joined) != ws(script):
    a, b = ws(joined), ws(script)
    i = next(i for i in range(min(len(a), len(b))) if a[i] != b[i]) if a != b[:len(a)] else len(a)
    sys.exit(f'plan text differs from script.txt at char {i}:\n plan:   ...{a[max(0, i - 60):i + 60]}\n script: ...{b[max(0, i - 60):i + 60]}')

# ------------------------------------------------------------ align script words to the recording
toks = ws(script).split()
NUM = {'fifty': '50', 'third': '3rd'}
norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower().replace('-', ''))
A = [norm(t) for t in toks]
Bw = [norm(w['w']) for w in words]
sm = difflib.SequenceMatcher(None, A, Bw, autojunk=False)
st, en = [None] * len(A), [None] * len(A)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == 'equal' or (tag == 'replace'):
        n, m = i2 - i1, j2 - j1
        for k in range(n):
            j = j1 + min(m - 1, int(k * m / n)); jn = j1 + min(m - 1, int((k + 1) * m / n) - 1 if k < n - 1 else m - 1)
            st[i1 + k] = words[j]['s']; en[i1 + k] = words[max(j, jn)]['e']
for i in range(len(A)):           # words not heard: between neighbours
    if st[i] is None:
        p = next((en[q] for q in range(i - 1, -1, -1) if en[q] is not None), 0.0)
        nx = next((st[q] for q in range(i + 1, len(A)) if st[q] is not None), p)
        st[i] = p; en[i] = max(p, nx)
for i in range(1, len(A)):        # monotonic
    st[i] = max(st[i], st[i - 1]); en[i] = max(en[i], st[i])
matched = sum(b.size for b in sm.get_matching_blocks())
print(f'{len(A)} script words, {len(Bw)} heard, {matched} matched exactly')

# ------------------------------------------------------------ onset snap (waveform)
vo = os.path.join(HERE, 'voiceover.mp3')
pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(np.float32)
duration = len(pcm) / 16000
rms = np.sqrt(np.convolve(pcm ** 2, np.ones(400) / 400, 'same')[::160]); db = 20 * np.log10(rms + 1)
thr = np.percentile(db, 25) + 0.35 * (np.percentile(db, 90) - np.percentile(db, 25))
def snap(t):
    k0, k1 = max(0, int((t - 0.6) * 100)), int((t + 0.3) * 100)
    sil = db[k0:k1] < thr; best, bd, k = t, None, 0
    while k < len(sil):
        if sil[k]:
            j = k
            while j < len(sil) and sil[j]: j += 1
            end = (k0 + j) / 100
            if j - k >= 6 and j < len(sil) and -0.40 <= end - t <= 0.30 and (bd is None or abs(end - t) < bd):
                seg = db[k0 + k:k0 + j]; m = int(np.argmin(seg)); fl = seg[m]
                first = next((q for q in range(m, len(seg)) if all(seg[q:] > fl + 18)), len(seg))
                best, bd = (k0 + k + first) / 100, abs(end - t)
            k = j
        else: k += 1
    return round(best, 3)

# ------------------------------------------------------------ split plan beats into captions
def split_caption(tokens, maxw=13):
    """indices where to cut: sentence ends first, then commas/ellipses, then even halves"""
    if len(tokens) <= maxw: return [tokens]
    best = None
    for i in range(3, len(tokens) - 2):
        w = tokens[i - 1]
        score = 0 if re.search(r'[.?!]$', w) else 1 if re.search(r'(,|\.\.\.)$', w) else 3
        score += abs(i - len(tokens) / 2) / len(tokens)
        if best is None or score < best[0]: best = (score, i)
    i = best[1]
    return split_caption(tokens[:i], maxw) + split_caption(tokens[i:], maxw)

beats, vis, clips, pos, run_id = [], {}, {}, 0, 0
for pi, (text, visual, opts) in enumerate(BEATS):
    tk = text.split()
    i0, i1 = pos, pos + len(tk); pos = i1
    is_clip = isinstance(visual, str)
    sid = f'v_{visual}' if is_clip else f'p{pi:03d}'
    # a clip used twice (M1) keeps one shot id per appearance so runs stay separate
    if is_clip and any(b['shot'] == sid for b in beats) and beats[-1]['shot'] != sid: sid = f'{sid}_{pi:03d}'
    caps = split_caption(tk)
    k = i0
    g_start = snap(st[i0])
    for ci, cap in enumerate(caps):
        bid = f'b{len(beats) + 1:03d}'
        b = {'id': bid, 'shot': sid, 'type': opts.get('type', 'INSERT'), 'text': ' '.join(cap), 'date': opts.get('date', 'keep')}
        if opts.get('quiet'): b['quiet'] = True
        if opts.get('gag') and ci == len(caps) - 1: b['gag'] = True
        b['_w'] = (k, k + len(cap)); k += len(cap)
        beats.append(b)
    if is_clip:
        c = clips.setdefault(visual, {'id': visual, 'runs': []})
        if c['runs'] and c['runs'][-1]['shot'] == sid: c['runs'][-1]['w1'] = i1; c['runs'][-1]['hold_end'] = opts.get('hold_end', 0)
        else: c['runs'].append({'shot': sid, 'start': g_start, 'w0': i0, 'w1': i1, 'quiet': bool(opts.get('quiet')), 'hold_end': opts.get('hold_end', 0)})
        vis[sid] = {'clip': visual}
    else:
        parts = []
        for p in visual:
            q = dict(p); at = q.pop('at', None)
            if at:
                hit = next((j for j in range(i0, i1) if norm(toks[j]) == norm(at)), None) or next((j for j in range(i0, i1) if norm(toks[j]).startswith(norm(at))), None)
                if hit is None: sys.exit(f'part word {at!r} not in beat: {text}')
                q['t'] = (snap(st[hit]) if re.search(r'[.?!]$', toks[hit - 1]) else st[hit]) if hit > i0 else g_start
            else: q['t'] = None
            parts.append(q)
        n_free = [i for i, q in enumerate(parts) if q['t'] is None]
        # parts without a word: spread evenly over the beat before the next timed part
        g_end_guess = st[i1] if i1 < len(st) else en[-1]
        for i in n_free:
            parts[i]['t'] = g_start if i == 0 else None
        for i, q in enumerate(parts):
            if q['t'] is None:
                prev = parts[i - 1]['t']; nxt = next((parts[j]['t'] for j in range(i + 1, len(parts)) if parts[j]['t'] is not None), g_end_guess)
                q['t'] = prev + (nxt - prev) / 2
        for q in parts: q['abs'] = round(q.pop('t') * FPS)
        vis[sid] = {'parts': parts, 'host': opts.get('type') == 'HOST', 'quiet': bool(opts.get('quiet'))}

# dates: 'keep' → previous beat's date
last = None
for b in beats:
    if b['date'] == 'keep': b['date'] = last
    last = b['date']

# ------------------------------------------------------------ vo_align.json
out = []
for bi, b in enumerate(beats):
    a, z = b.pop('_w')
    s0 = snap(st[a])
    nxt = snap(st[beats[bi + 1]['_w'][0]]) if bi + 1 < len(beats) else duration
    wl = [{'w': toks[j], 'start': round(max(s0, st[j]), 3), 'end': round(en[j], 3)} for j in range(a, z)]
    out.append({'id': b['id'], 'start': s0, 'end': round(min(nxt, en[z - 1] + 0.4), 3), 'text': b['text'], 'source': 'script', 'words': wl})
    b['_t'] = (s0, nxt)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
json.dump({'duration': duration, 'method': 'whisper-medium.en+onset', 'file': 'voiceover.mp3', 'cuts': [], 'beats': out},
          open(os.path.join(HERE, 'build', 'vo_align.json'), 'w'), indent=1)

# lip-sync envelope (same recipe as scripts/align_srt.py)
x44 = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', '44100', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
hop = 44100 // FPS; n = len(x44) // hop
r = np.sqrt(np.mean(x44[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12); d = 20 * np.log10(r)
sp = d[d > np.percentile(d, 30)]; lo, hi = np.percentile(sp, 20), np.percentile(sp, 70)
state = np.where(d > hi, 2, np.where(d > lo, 1, 0)); state[1::2] = state[0::2][: len(state[1::2])]
open(os.path.join(HERE, 'build', 'vo_env_src.txt'), 'w').write(''.join(str(int(s)) for s in state))

# ------------------------------------------------------------ clip timing (voiceover seconds)
def wtime(i0, i1, phrase):
    p = [norm(x) for x in phrase.split()]
    for j in range(i0, i1 - len(p) + 1):
        if [norm(t) for t in toks[j:j + len(p)]] == p: return (snap(st[j]) if re.search(r'[.?!]$', toks[j - 1]) else round(st[j], 3)) if j > i0 else None   # pause snap only after a sentence end
    sys.exit(f'phrase {phrase!r} not found')
from make_beats_keys import KEYS
# clip run end = start of the beat after its last beat (so the clip fills its beats), plus any end hold
for cid, c in clips.items():
    for r in c['runs']:
        mine = [b for b in beats if b['shot'] == r['shot']]
        r['end'] = round(mine[-1]['_t'][1] + r.pop('hold_end'), 3)
        r['keys'] = {}
        for k, ph in KEYS.get(cid, {}).items():
            try:
                t = wtime(r['w0'], r['w1'], ph)
            except SystemExit:
                continue
            r['keys'][k] = t if t is not None else r['start']
    c['start'] = c['runs'][0]['start']; c['end'] = c['runs'][-1]['end']
    miss = [k for k in KEYS.get(cid, {}) if not any(k in r['keys'] for r in c['runs'])]
    if miss: sys.exit(f'{cid}: key phrases not found: {miss}')
json.dump(clips, open(os.path.join(HERE, 'build', 'clip_timing.json'), 'w'), indent=1)

for b in beats: b.pop('_t', None)
os.makedirs(os.path.join(HERE, 'beats'), exist_ok=True)
for f in os.listdir(os.path.join(HERE, 'beats')): os.remove(os.path.join(HERE, 'beats', f))
json.dump({'title': 'Sarov', 'sections': [{'title': 'Sarov', 'card': False, 'beats': beats}]},
          open(os.path.join(HERE, 'beats', '01-sarov.json'), 'w'), indent=1, ensure_ascii=False)
os.makedirs(os.path.join(HERE, 'src'), exist_ok=True)
json.dump(vis, open(os.path.join(HERE, 'src', 'vis.json'), 'w'), indent=1, ensure_ascii=False)
print(f'{len(beats)} beats, {len(vis)} shots, {len(clips)} clips; {duration:.1f} s of voice')
for cid, c in sorted(clips.items(), key=lambda kv: kv[1]['start']):
    print(f"  {cid:5s} {c['start']:7.2f} → {c['end']:7.2f}  ({c['end'] - c['start']:5.2f} s)  " + ' '.join(f"{k}={v:.2f}" for r in c['runs'] for k, v in r['keys'].items()))
# explicit shot index (studio check looks for every shot id in the sources)
open(os.path.join(HERE, 'src', 'ShotIds.ts'), 'w').write('/** Generated by tools/make_beats.py: every shot id and whether it is a clip. */\nexport const SHOT_IDS = {\n' + ''.join(f"  {k}: {'true' if 'clip' in v else 'false'},\n" for k, v in vis.items()) + '};\n')
