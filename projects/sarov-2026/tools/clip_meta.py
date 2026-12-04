#!/usr/bin/env python3
"""clip_meta.py <capDir>  → src/clips.json, and every clip's frames as build/maps/<id>/fNNNN.jpg (shown by the film).

For each clip: where it starts in the film (absolute frame = voiceover seconds × 30), its frame count, what the
narrator points his staff at (a map pin as it lands, or the highlighted line as the swipe starts) and the source
credit shown on real pages."""
import json, os, subprocess, sys, math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cap = sys.argv[1]
FPS = 30
T = json.load(open(os.path.join(HERE, 'build', 'clip_timing.json')))
rep = json.load(open(os.path.join(HERE, 'footage', 'maps', 'render_report.json')))
CREDIT = {
 'S1': 'EURONEWS · RFE/RL · KYIV INDEPENDENT · CBS NEWS', 'S2': 'RFE/RL · 4 DEC 2026', 'S3': 'ANADOLU AGENCY · 4 DEC 2026',
 'S4': 'EURONEWS · 4 DEC 2026', 'S5': 'THE JERUSALEM POST · 4 DEC 2026', 'S6': 'CBS NEWS · 4 DEC 2026', 'S7': 'CBS NEWS · 4 DEC 2026',
 'S9': 'LOS ALAMOS NATIONAL LABORATORY · LA-13600-MS', 'S11': 'BULLETIN OF THE ATOMIC SCIENTISTS · AUG 2019',
 'S12': 'ARMS CONTROL TODAY · SEPT 2019', 'S13': 'BIG THINK · 14 AUG 2019', 'S14': 'RFE/RL · 12 AUG 2019',
 'S16a': 'RFE/RL · 4 DEC 2026', 'S16b': 'RFE/RL · 4 DEC 2026'}
out = {}
for cid, c in T.items():
    if cid in ('S8', 'S10', 'S15'):
        continue                                   # blocked pages: the narrator covers these beats (see plan.py)
    is_map = cid.startswith('M')
    f = os.path.join(HERE, 'footage', 'maps' if is_map else 'sources', cid + '.mp4')
    n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames',
                            '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().strip(','))
    d = os.path.join(HERE, 'build', 'maps', cid)
    if not (os.path.isdir(d) and len(os.listdir(d)) == n and os.path.getmtime(d) >= os.path.getmtime(f)):
        subprocess.run(['rm', '-rf', d]); os.makedirs(d)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-q:v', '3', '-start_number', '0', os.path.join(d, 'f%04d.jpg')], check=True)
    tg = []
    if is_map:
        seen = set()
        for t in rep[cid].get('targets', []):
            if t['vis'] and t['label'] + str(t['x']) not in seen and t['t'] < n / FPS - 0.5:
                seen.add(t['label'] + str(t['x'])); tg.append({'x': t['x'], 'y': t['y'], 'at': round(t['t'] * FPS)})
    elif cid != 'S1':
        cj = json.load(open(os.path.join(cap, cid, 'capture.json'))); rj = json.load(open(os.path.join(cap, cid + '.render.json')))
        k = 1920 / cj['vw']; L = cj['lines']
        hl = next(e['t'] for e in rj['sfx'] if e['type'] == 'highlight')
        x = sum(l['x0'] for l in L[:1]) * k + 40; y = sum((l['y0'] + l['y1']) / 2 for l in L[:1]) * k
        tg.append({'x': round(x), 'y': round(y), 'at': round(hl * FPS)})
    if cid == 'M3':   # point at Sarov when it pulses ("Sarov was not on the list"), not from the first frame
        r = c['runs'][0]; sv = next(t for t in rep[cid]['targets'] if t['label'] == 'SAROV')
        tg = [{'x': sv['x'], 'y': sv['y'], 'at': round((r['keys']['list'] - r['start']) * FPS) - 4}]
    out[cid] = {'start': round(c['start'] * FPS), 'frames': n, 'targets': sorted(tg, key=lambda t: t['at']), 'credit': CREDIT.get(cid), 'map': is_map,
                'quiet': any(r['quiet'] for r in c['runs'])}
    print(cid, out[cid]['start'], n, out[cid]['targets'])
json.dump(out, open(os.path.join(HERE, 'src', 'clips.json'), 'w'), indent=1)
