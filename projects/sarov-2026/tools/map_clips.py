#!/usr/bin/env python3
"""map_clips.py <build/clip_timing.json> <out clips.json>
History Map clip definitions for every map in the film. Clip-local seconds (0 = the clip's first frame =
the start of the sentence holding its sync phrase). Key actions land on the measured phrase times. Every sfx
event comes from the same number that drives the picture; render_map.mjs snaps each to the first frame it shows.
Satellite style, globe projection; places from the brief's coordinates; region outlines from History Map's
Natural Earth data. Nothing is drawn by hand."""
import json, math, sys

T = json.load(open(sys.argv[1]))
FPS = 30
def run(cid, i=0): return T[cid]['runs'][i]
def dur(cid, i=0): r = run(cid, i); return math.floor((r['end'] - r['start']) * FPS + 1e-6) / FPS
def key(cid, k, i=0): r = run(cid, i); return round(r['keys'][k] - r['start'], 3)
F1 = 1 / FPS

SAROV = [43.32, 54.93]; MOSCOW = [37.62, 55.76]; ARZAMAS = [43.84, 55.39]; SEMIPAL = [77.81, 50.44]
NOVZEM = [54.5, 73.8]; LOSALAMOS = [-106.30, 35.88]; MAYAK = [60.80, 55.69]; CHERNOBYL = [30.10, 51.39]
FORSMARK = [18.17, 60.40]; ARGAYASH = [60.88, 55.49]; NYONOKSA = [39.18, 64.622]; SEVERO = [39.83, 64.56]   # Nyonoksa from OpenStreetMap (brief said 64.41 N, 39.22 E: ~23 km inland; the village is on the coast)
PLATFORM = [39.08, 64.70]       # approximate offshore point in Dvina Bay, north of Nyonoksa (checked against the coastline in the frame), unlabelled (brief: "small platform pin offshore")
SPACE = lambda c: {'center': [c[0] - 55, max(-25, min(35, c[1] * 0.5))], 'zoom': 2.03}
RUS = 'data/provinces/RUS.geojson'
REGION = {'file': RUS, 'id': 'RUS:8089'}
R_VIEW = {'center': [41.9, 56.0], 'zoom': 6.35}           # Sarov + Moscow + Nizhny Novgorod region
pin = lambda ll, label, at, lab=None, **k: {'lng': ll[0], 'lat': ll[1], 'label': label, 'dropAt': at, 'labelAt': at + 0.4 if lab is None else lab, **k}
still = lambda ll, label, **k: {'lng': ll[0], 'lat': ll[1], 'label': label, 'dropAt': 0, 'drop': False, 'labelAt': 0, **k}
clips = []
def add(cid, d, cams, ev, **kw):
    clips.append({'id': cid, 'dur': d, 'cams': cams, 'events': sorted(ev, key=lambda e: e['t']), **kw})

# M1 — whole Earth → Russia → unlabelled forest; the two M1 runs are one continuous clip (cut away and back)
d = round(T['M1']['end'] - T['M1']['start'], 3); d = math.floor(d * FPS) / FPS
r1 = T['M1']['runs'][-1]; p = round(r1['keys']['pin'] - T['M1']['start'], 3); sv = round(r1['keys']['sarov'] - T['M1']['start'], 3)
add('M1', d, [{'t': 0, **SPACE(SAROV)}, {'t': 0.5, **SPACE(SAROV)}, {'t': 3.4, 'center': [46.0, 57.5], 'zoom': 4.2, 'ease': 'io'},
              {'t': 7.2, 'center': SAROV, 'zoom': 11.2, 'ease': 'io'}, {'t': d, 'center': SAROV, 'zoom': 11.55, 'ease': 'linear'}],
    [{'type': 'fly_start', 't': 0.5 + F1}, {'type': 'fly_land', 't': 7.2}, {'type': 'pin_drop', 't': p + 0.30, 'what': 'SAROV pin lands ("This is Sarov")'},
     {'type': 'label_pop', 't': sv, 'what': 'SAROV ("Sarov")'}],
    pins=[pin(SAROV, 'SAROV', p, sv, pointAt=sv)])

# M2 — from the Sarov pin, pull out to Moscow; "about 370 km"; Nizhny Novgorod region outline
d = dur('M2')
add('M2', d, [{'t': 0, 'center': SAROV, 'zoom': 11.0}, {'t': 0.25, 'center': SAROV, 'zoom': 11.0}, {'t': 2.3, **R_VIEW, 'ease': 'io'}, {'t': d, 'center': R_VIEW['center'], 'zoom': 6.45, 'ease': 'linear'}],
    [{'type': 'fly_start', 't': 0.25 + F1}, {'type': 'fly_land', 't': 2.3}, {'type': 'label_pop', 't': 1.9, 'what': 'NIZHNY NOVGOROD REGION (outline fades in 1.5-2.3 s)'},
     {'type': 'pin_drop', 't': 2.4, 'what': 'MOSCOW pin lands'}, {'type': 'label_pop', 't': 2.5, 'what': 'MOSCOW'},
     {'type': 'line_draw_start', 't': 2.7 + F1}, {'type': 'line_draw_end', 't': 3.8}, {'type': 'label_pop', 't': 3.9, 'what': 'about 370 km (great circle 371.9 km)'}],
    regions=[{**REGION, 'in': 1.5, 'inDur': 0.8}], labels=[{'text': 'NIZHNY NOVGOROD REGION', 'lng': 45.2, 'lat': 57.35, 'at': 1.9, 'scale': 0.8}],
    pins=[still(SAROV, 'SAROV'), pin(MOSCOW, 'MOSCOW', 2.1, 2.5)],
    lines=[{'from': SAROV, 'to': MOSCOW, 'start': 2.7, 'end': 3.8, 'label': 'about 370 km', 'labelAt': 3.9}])

# M3 — same view; only the region outline is highlighted; no strike marker; Sarov pulses once on "Sarov was not on the list"
d = dur('M3'); sy = key('M3', 'sync'); ls = key('M3', 'list')
add('M3', d, [{'t': 0, 'center': R_VIEW['center'], 'zoom': 6.45}, {'t': d, 'center': R_VIEW['center'], 'zoom': 6.7, 'ease': 'linear'}],
    [{'type': 'label_pop', 't': sy, 'what': 'region outline highlight ("Ukrainian drones hit...")'}, {'type': 'pulse', 't': ls, 'what': 'SAROV pulse ("Sarov was not on the list")'}],
    regions=[{**REGION, 'in': -1, 'inDur': 0.1, 'glowAt': sy}], labels=[{'text': 'NIZHNY NOVGOROD REGION', 'lng': 45.2, 'lat': 57.35, 'at': -1, 'scale': 0.8}],
    pins=[still(SAROV, 'SAROV', pulses=[ls]), still(MOSCOW, 'MOSCOW')])

# M4 — the town disappears: SAROV fades; ARZAMAS appears; the code label ARZAMAS-16 where Sarov was
d = dur('M4'); sy = key('M4', 'sync'); az = key('M4', 'arzamas'); a16 = key('M4', 'a16')
add('M4', d, [{'t': 0, 'center': [43.6, 55.17], 'zoom': 8.2}, {'t': d, 'center': [43.6, 55.17], 'zoom': 8.6, 'ease': 'linear'}],
    [{'type': 'fade_out', 't': sy, 'what': 'SAROV pin and label fade ("disappears")'}, {'type': 'pin_drop', 't': az + 0.3, 'what': 'ARZAMAS pin lands'},
     {'type': 'label_pop', 't': az + 0.4, 'what': 'ARZAMAS'}, {'type': 'label_pop', 't': a16, 'what': 'ARZAMAS-16 ("Arzamas-Sixteen")'}],
    pins=[still(SAROV, 'SAROV', fadeOut=sy, fadeDur=1.2), pin(ARZAMAS, 'ARZAMAS', az, az + 0.4, pointAt=az + 0.4)],
    labels=[{'text': 'ARZAMAS-16', 'lng': SAROV[0], 'lat': SAROV[1], 'at': a16, 'scale': 1.25, 'bg': 'rgba(179,38,30,.92)'}])

# M5 — the bomb carried from Sarov to the Semipalatinsk test site; chip 29 AUG 1949
d = dur('M5'); sy = key('M5', 'sync')
add('M5', d, [{'t': 0, 'center': SAROV, 'zoom': 6.0}, {'t': 0.3, 'center': SAROV, 'zoom': 6.0}, {'t': max(2.4, sy - 0.2), 'center': [60.5, 53.2], 'zoom': 4.15, 'ease': 'io'}, {'t': d, 'center': [60.5, 53.2], 'zoom': 4.25, 'ease': 'linear'}],
    [{'type': 'fly_start', 't': 0.3 + F1}, {'type': 'fly_land', 't': max(2.4, sy - 0.2)}, {'type': 'line_draw_start', 't': sy + F1}, {'type': 'line_draw_end', 't': sy + 1.8},
     {'type': 'pin_drop', 't': sy + 1.8, 'what': 'SEMIPALATINSK pin lands'}, {'type': 'label_pop', 't': sy + 1.9, 'what': 'SEMIPALATINSK TEST SITE + chip 29 AUG 1949'}],
    pins=[still(SAROV, 'SAROV'), pin(SEMIPAL, 'SEMIPALATINSK TEST SITE', sy + 1.5, sy + 1.9, pointAt=sy + 1.9)],
    lines=[{'from': SAROV, 'to': SEMIPAL, 'start': sy, 'end': sy + 1.8}],
    labels=[{'text': '29 AUG 1949', 'lng': 60.5, 'lat': 55.4, 'at': sy + 1.9, 'bg': 'rgba(179,38,30,.92)'}])

# M6 — wide North Pacific, dotted flight path near Kamchatka/Alaska, a soft dust cloud drifting
d = dur('M6'); sy = key('M6', 'sync'); du = key('M6', 'dust')
add('M6', d, [{'t': 0, 'center': [182, 52], 'zoom': 3.0}, {'t': d, 'center': [186, 53], 'zoom': 3.15, 'ease': 'linear'}],
    [{'type': 'line_draw_start', 't': sy + F1, 'what': 'dotted flight path'}, {'type': 'line_draw_end', 't': sy + 2.6},
     {'type': 'cloud_drift_start', 't': sy + F1}, {'type': 'label_pop', 't': du, 'what': 'RADIOACTIVE DUST'}, {'type': 'cloud_drift_end', 't': d}],
    lines=[{'from': [150.5, 46.0], 'to': [208.0, 61.0], 'start': sy, 'end': sy + 2.6, 'dash': [2, 7], 'color': '#ffffff'}],
    clouds=[{'from': [158.0, 50.5], 'to': [190.0, 56.5], 'start': sy, 'end': d, 'r0': 60, 'r1': 150, 'blobs': 10}],
    labels=[{'text': 'RADIOACTIVE DUST', 'lng': 182.0, 'lat': 59.2, 'at': du, 'scale': 0.9}])

# M7 — Novaya Zemlya, 30 Oct 1961: a calm ring pulse, no fireball
d = dur('M7'); sy = key('M7', 'sync')
add('M7', d, [{'t': 0, 'center': [44.0, 62.0], 'zoom': 3.8}, {'t': 0.3, 'center': [44.0, 62.0], 'zoom': 3.8}, {'t': sy + 1.3, 'center': NOVZEM, 'zoom': 4.7, 'ease': 'io'}, {'t': d, 'center': NOVZEM, 'zoom': 4.82, 'ease': 'linear'}],
    [{'type': 'fly_start', 't': 0.3 + F1}, {'type': 'fly_land', 't': sy + 1.3}, {'type': 'pin_drop', 't': sy + 1.6, 'what': 'NOVAYA ZEMLYA pin lands'},
     {'type': 'label_pop', 't': sy + 1.7, 'what': 'NOVAYA ZEMLYA, 30 OCT 1961'}, {'type': 'pulse', 't': sy + 2.2}, {'type': 'pulse', 't': sy + 4.0}],
    pins=[pin(NOVZEM, 'NOVAYA ZEMLYA, 30 OCT 1961', sy + 1.3, sy + 1.7, pulses=[sy + 2.2, sy + 4.0], pointAt=sy + 1.7)])

# M8 — globe arc Los Alamos ↔ Sarov (Arzamas-16), "1992"
d = dur('M8'); sy = key('M8', 'sync')
add('M8', d, [{'t': 0, 'center': [-31.0, 58.0], 'zoom': 2.0}, {'t': d, 'center': [-28.0, 60.0], 'zoom': 2.12, 'ease': 'linear'}],
    [{'type': 'pin_drop', 't': 0.6, 'what': 'LOS ALAMOS'}, {'type': 'pin_drop', 't': 0.9, 'what': 'ARZAMAS-16'}, {'type': 'line_draw_start', 't': sy + F1}, {'type': 'line_draw_end', 't': sy + 2.2}, {'type': 'label_pop', 't': sy + 2.3, 'what': '1992'}],
    pins=[pin(LOSALAMOS, 'LOS ALAMOS', 0.3, 0.7, pointAt=sy), pin(SAROV, 'ARZAMAS-16', 0.6, 1.0, pointAt=sy + 2.2)],
    lines=[{'from': LOSALAMOS, 'to': SAROV, 'start': sy, 'end': sy + 2.2, 'label': '1992', 'labelAt': sy + 2.3, 'color': '#FFD84A'}])

# M9 — Ozyorsk / Mayak, 1957 (calm)
d = dur('M9'); sy = key('M9', 'sync')
add('M9', d, [{'t': 0, 'center': [52.0, 56.0], 'zoom': 5.0}, {'t': 0.3, 'center': [52.0, 56.0], 'zoom': 5.0}, {'t': sy + 0.2, 'center': MAYAK, 'zoom': 7.0, 'ease': 'io'}, {'t': d, 'center': MAYAK, 'zoom': 7.2, 'ease': 'linear'}],
    [{'type': 'fly_start', 't': 0.3 + F1}, {'type': 'fly_land', 't': sy + 0.2}, {'type': 'pin_drop', 't': sy + 0.3}, {'type': 'label_pop', 't': sy + 0.4, 'what': 'CHELYABINSK-65 (MAYAK), 1957'}],
    pins=[pin(MAYAK, 'CHELYABINSK-65 (MAYAK), 1957', sy, sy + 0.4, pointAt=sy + 0.4)])

# M10 — Chernobyl → Forsmark, Sweden, "1986"
d = dur('M10'); ch = key('M10', 'chernobyl'); sy = key('M10', 'sync')
add('M10', d, [{'t': 0, 'center': [24.0, 56.0], 'zoom': 4.3}, {'t': d, 'center': [24.0, 56.0], 'zoom': 4.5, 'ease': 'linear'}],
    [{'type': 'pin_drop', 't': ch + 0.3, 'what': 'CHERNOBYL'}, {'type': 'label_pop', 't': ch + 0.4}, {'type': 'pin_drop', 't': sy + 0.3, 'what': 'FORSMARK, SWEDEN'}, {'type': 'label_pop', 't': sy + 0.4},
     {'type': 'line_draw_start', 't': sy + 0.5 + F1}, {'type': 'line_draw_end', 't': sy + 2.0}, {'type': 'label_pop', 't': sy + 2.1, 'what': '1986'}],
    pins=[pin(CHERNOBYL, 'CHERNOBYL', ch, ch + 0.4, pointAt=ch + 0.4), pin(FORSMARK, 'FORSMARK, SWEDEN', sy, sy + 0.4, pointAt=sy + 0.4)],
    lines=[{'from': CHERNOBYL, 'to': FORSMARK, 'start': sy + 0.5, 'end': sy + 2.0, 'label': '1986', 'labelAt': sy + 2.1, 'color': '#FFD84A'}])

# M11 — 2017: a soft translucent cloud spreading west from Argayash over Europe
d = dur('M11'); sy = key('M11', 'sync')
add('M11', d, [{'t': 0, 'center': [38.0, 54.0], 'zoom': 3.5}, {'t': d, 'center': [34.0, 53.0], 'zoom': 3.6, 'ease': 'linear'}],
    [{'type': 'label_pop', 't': sy, 'what': 'chip 2017 at Argayash'}, {'type': 'cloud_drift_start', 't': sy + F1}, {'type': 'cloud_drift_end', 't': d}],
    pins=[pin(ARGAYASH, '', sy - 0.3, 99, drop=False, pointAt=sy)],
    labels=[{'text': '2017', 'lng': ARGAYASH[0], 'lat': ARGAYASH[1] + 2.3, 'at': sy, 'bg': 'rgba(179,38,30,.92)'}],
    clouds=[{'from': ARGAYASH, 'to': [12.0, 50.0], 'start': sy, 'end': d, 'r0': 50, 'r1': 230, 'blobs': 12, 'spread': 0.9}])

# M12 — Nyonoksa: White Sea, Nyonoksa + Severodvinsk, a small platform pin offshore; Severodvinsk pulses on the spike
d = dur('M12'); sp = key('M12', 'spike'); pf = key('M12', 'platform')
add('M12', d, [{'t': 0, 'center': [42.0, 59.0], 'zoom': 4.2}, {'t': 0.4, 'center': [42.0, 59.0], 'zoom': 4.2}, {'t': 3.4, 'center': [39.48, 64.60], 'zoom': 9.0, 'ease': 'io'}, {'t': d, 'center': [39.48, 64.60], 'zoom': 9.3, 'ease': 'linear'}],
    [{'type': 'fly_start', 't': 0.4 + F1}, {'type': 'fly_land', 't': 3.4}, {'type': 'pin_drop', 't': 3.8, 'what': 'NYONOKSA'}, {'type': 'label_pop', 't': 3.9},
     {'type': 'pin_drop', 't': 4.3, 'what': 'SEVERODVINSK'}, {'type': 'label_pop', 't': 4.4}, {'type': 'pin_drop', 't': pf + 0.3, 'what': 'platform (unlabelled)'}, {'type': 'pulse', 't': sp, 'what': 'SEVERODVINSK ("a short spike in radiation")'}],
    pins=[pin(NYONOKSA, 'NYONOKSA', 3.5, 3.9, pointAt=3.9), pin(SEVERO, 'SEVERODVINSK', 4.0, 4.4, pulses=[sp], pointAt=sp), pin(PLATFORM, '', pf, 99, pointAt=pf + 0.3)])

# M14 — Sarov pin from above, slow pull-out to the whole Earth, ending on the small dot; last 2 s held
d = dur('M14'); hold = 2.0
add('M14', d, [{'t': 0, 'center': SAROV, 'zoom': 11.3}, {'t': 0.5, 'center': SAROV, 'zoom': 11.3}, {'t': d - hold, 'center': SAROV, 'zoom': 2.0, 'ease': 'smooth'}, {'t': d, 'center': SAROV, 'zoom': 2.0}],
    [{'type': 'fly_start', 't': 0.5 + F1}, {'type': 'fly_land', 't': d - hold, 'what': 'whole Earth; held 2 s'}],
    pins=[still(SAROV, '', pointAt=0)])

json.dump(clips, open(sys.argv[2], 'w'), indent=1)
for c in clips: print(c['id'], c['dur'], 's')

# M13 — QUIET alternate for the coffins line (the film uses S14 there): slow line Nyonoksa → Sarov, ending on the Sarov pin.
# Timed like S14: starts with its sentence, the line begins on "five coffins lay", runs until S15.
r = T['S14']['runs'][0]; d = math.floor((T['S15']['runs'][0]['start'] if 'S15' in T else r['end']) * FPS - r['start'] * FPS) / FPS
sy = round(r['keys']['sync'] - r['start'], 3)
clips.append({'id': 'M13', 'dur': d, 'cams': [{'t': 0, 'center': [41.4, 59.8], 'zoom': 4.4}, {'t': d, 'center': [42.4, 57.6], 'zoom': 4.6, 'ease': 'linear'}],
  'events': [{'type': 'line_draw_start', 't': sy + F1}, {'type': 'line_draw_end', 't': sy + 3.2}, {'type': 'pin_drop', 't': sy + 3.5, 'what': 'SAROV pin lands (slow)'}, {'type': 'label_pop', 't': sy + 3.6, 'what': 'SAROV'}],
  'pins': [still(NYONOKSA, 'NYONOKSA'), pin(SAROV, 'SAROV', sy + 3.2, sy + 3.6)],
  'lines': [{'from': NYONOKSA, 'to': SAROV, 'start': sy, 'end': sy + 3.2}]})
json.dump(clips, open(sys.argv[2], 'w'), indent=1)
print('M13', d, 's')
