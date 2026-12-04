#!/usr/bin/env python3
"""sync_times.py <words.json> <voiceover.mp3> <voiceover.srt> <syncs.json> → prints JSON per clip:
word-level start of the sync phrase (faster-whisper small.en), snapped to the speech onset in the waveform
(end of the preceding pause, searched -0.35..+0.20 s), plus the srt cue that contains that moment."""
import json, re, subprocess, sys, difflib
import numpy as np
words = json.load(open(sys.argv[1]))
pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[2], '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(np.float32)
hop = 160  # 10 ms
rms = np.sqrt(np.convolve(pcm ** 2, np.ones(400) / 400, 'same')[::hop])
db = 20 * np.log10(rms + 1)
thr = np.percentile(db, 25) + 0.35 * (np.percentile(db, 90) - np.percentile(db, 25))
cues = []
for blk in open(sys.argv[3], encoding='utf-8').read().strip().split('\n\n'):
    L = blk.strip().split('\n')
    a, b = L[1].split(' --> ')
    ts = lambda x: int(x[:2]) * 3600 + int(x[3:5]) * 60 + float(x[6:].replace(',', '.'))
    cues.append({'i': int(L[0]), 's': ts(a), 'e': ts(b), 'text': ' '.join(L[2:])})
norm = lambda s: re.sub(r"[^a-z0-9 ]", '', s.lower().replace('-', ' '))
W = [norm(w['w']) for w in words]
out = {}
for cid, phrase in json.load(open(sys.argv[4])).items():
    p = norm(phrase).split()
    best = None
    for i in range(len(W) - len(p) + 1):
        r = difflib.SequenceMatcher(None, ' '.join(W[i:i + len(p)]), ' '.join(p)).ratio()
        if best is None or r > best[0] + 1e-9: best = (r, i)
    r, i = best
    t = words[i]['s']
    # nearest pause (>= 60 ms below the speech threshold) whose end lies within -0.40..+0.30 s of the
    # whisper start: the phrase begins where that pause ends. No pause nearby → keep the whisper time.
    k0, k1 = int((t - 0.60) * 100), int((t + 0.30) * 100)
    sil = db[k0:k1] < thr
    onset, best_d = t, None
    k = 0
    while k < len(sil):
        if sil[k]:
            j = k
            while j < len(sil) and sil[j]: j += 1
            end = (k0 + j) / 100
            if j - k >= 6 and j < len(sil) and -0.40 <= end - t <= 0.30 and (best_d is None or abs(end - t) < best_d):
                # soft onsets (s, sh, f, h) sit below the speech threshold: step back from the pause end to the
                # first frame that is 18 dB above the pause's own floor
                seg = db[k0 + k:k0 + j]; m = int(np.argmin(seg)); floor = seg[m]
                first = next((q for q in range(m, len(seg)) if all(seg[q:] > floor + 18)), len(seg))
                onset, best_d = (k0 + k + first) / 100, abs(end - t)
            k = j
        else:
            k += 1
    cue = next((c for c in cues if c['s'] <= onset < c['e']), None)
    out[cid] = {'phrase': phrase, 'heard': ' '.join(w['w'] for w in words[i:i + len(p)]), 'match': round(r, 3),
                'whisper_start': t, 'start': round(onset, 2), 'cue': cue and cue['i'], 'cue_start': cue and cue['s'], 'cue_end': cue and cue['e'],
                'cue_has_phrase': bool(cue and difflib.SequenceMatcher(None, norm(cue['text']), ' '.join(p)).find_longest_match().size >= len(' '.join(p)) * 0.6)}
print(json.dumps(out, indent=1))
