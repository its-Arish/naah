#!/usr/bin/env python3
"""build_manifest.py <capDir>  → footage/manifest.json (every S and M clip)

Times are voiceover seconds. start = first frame of the clip (the start of the sentence that holds the sync phrase,
so the page or map is on screen while the whole line is spoken); sync_s = when the sync phrase itself is spoken
(the highlight swipe / pin / line lands there). srt cue = the cue whose time span contains sync_s.
sfx = events logged by the renderers at the frame they are drawn (seconds from the clip's first frame)."""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cap = sys.argv[1]; FPS = 30
T = json.load(open(os.path.join(HERE, 'build', 'clip_timing.json')))
mrep = json.load(open(os.path.join(HERE, 'footage', 'maps', 'render_report.json')))
mdef = {c['id']: c for c in json.load(open(os.path.join(HERE, 'build', 'map_clips.json')))}
from make_beats_keys import KEYS  # noqa: E402  (sync phrases, shared with make_beats.py)

def srt():
    out = []
    for blk in re.split(r'\n\s*\n', open(os.path.join(HERE, 'voiceover.srt'), encoding='utf-8').read().strip()):
        L = blk.strip().splitlines()
        if len(L) < 2: continue
        m = re.findall(r'(\d+):(\d+):(\d+)[,.](\d+)', L[1])
        s, e = [int(h) * 3600 + int(mi) * 60 + int(se) + int(ms) / 1000 for h, mi, se, ms in m]
        out.append({'i': int(L[0]), 's': s, 'e': e, 'text': ' '.join(L[2:])})
    return out
CUES = srt()
def cue_at(t):
    c = next((c for c in CUES if c['s'] <= t < c['e']), None) or min(CUES, key=lambda c: min(abs(c['s'] - t), abs(c['e'] - t)))
    return {'srt_cue': c['i'], 'srt_cue_start': c['s'], 'srt_cue_end': c['e']}
def frames(f):
    return int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().strip(','))

URL = {
 'S2': 'https://www.rferl.org/a/deadly-incident-nuclear-research-center-sarov-russia/33913260.html',
 'S3': 'https://www.aa.com.tr/en/world/5-employees-killed-in-incident-with-serious-consequences-at-russian-nuclear-center-in-sarov/4147617',
 'S4': 'https://www.euronews.com/2026/12/04/five-dead-in-russian-nuclear-centre-incident-with-casualties-among-staff',
 'S5': 'https://www.jpost.com/international/article-917098',
 'S6': 'https://www.cbsnews.com/news/russia-sarov-nuclear-facility-fire-five-deaths/', 'S7': 'https://www.cbsnews.com/news/russia-sarov-nuclear-facility-fire-five-deaths/',
 'S8': 'https://www.iaea.org/node/59680', 'S9': 'https://sgp.fas.org/othergov/doe/lanl/lib-www/la-pubs/00460067.pdf', 'S10': 'https://www.vpm.org/?p=303886',
 'S11': 'https://thebulletin.org/2019/08/the-nenoksa-accident-a-timeline-of-confusing-and-conflicting-reports/',
 'S12': 'https://www.armscontrol.org/act/2019-09/news/russian-weapons-accident-raises-nuclear-concerns', 'S13': 'https://bigthink.com/the-present/russia-nuclear-evacuation/',
 'S14': 'https://www.rferl.org/a/five-russian-nuclear-scientists-buried-after-rocket-explosion/30106121.html',
 'S15': 'https://www.washingtontimes.com/news/2019/aug/12/russian-nuclear-engineers-killed-by-rocket-explosi/',
 'S16a': 'https://www.rferl.org/a/deadly-incident-nuclear-research-center-sarov-russia/33913260.html', 'S16b': 'https://www.rferl.org/a/deadly-incident-nuclear-research-center-sarov-russia/33913260.html'}
NOTES = {
 'S1': '4 headlines x 0.6 s, hard cuts, gentle 1.00-1.02 push each (headlines as live on 5 Dec 2026). Euronews headline is now "Munitions blast kills five at Russian nuclear research centre" (was "Fire kills five..."); RFE/RL now "5 Killed In Incident..." (was "Five Killed...").',
 'S2': 'Page appears with its sentence; scrolls and the swipe lands on "serious consequences". Push-notification prompt closed.',
 'S3': 'AA subtitle line (under the headline).', 'S4': 'QUIET: scroll and swipe at half speed.', 'S5': 'Subtitle under the headline.',
 'S6': 'Headline: the "media blame accidental gunpowder detonation" part highlighted.', 'S7': 'Swipe lands on "have not linked".',
 'S8': 'SKIPPED: the IAEA page (node/59680) now returns 404 "Page not found"; the line is gone. In the film the narrator covers the beat (fact tag + credit).',
 'S9': 'PDF title page (LA-13600-MS) shown in Chrome\'s PDF viewer, page cropped onto dark grey; the title lines are highlighted as an image region (multiply yellow), no text changed.',
 'S10': 'SKIPPED: vpm.org is behind a Cloudflare check ("Just a moment...", HTTP 403) in real Chrome, also after a 25 s wait. Not bypassed. In the film the narrator covers the beat.',
 'S11': 'Highlighted exactly as the page prints it: "...at Dubna and Kirov, site go offline." (the page\'s own wording, not corrected).',
 'S12': 'Swipe lands on "the international warning rules".', 'S13': 'Swipe lands on "told to evacuate".', 'S14': 'QUIET: scroll and swipe at half speed. Swipe lands on "five coffins lay".',
 'S15': 'SKIPPED: washingtontimes.com is behind a Cloudflare check (HTTP 403) in real Chrome. Not bypassed. In the film the narrator covers the beat.',
 'S16a': 'Second shot on the S2 page, lower down: the sanctions line. Swipe lands on "put it under sanctions".', 'S16b': 'Same page: the Burevestnik line. Swipe lands on "a briefing on, once again, Burevestnik".',
 'M1': 'Runs from "On the map on your phone" to S1 (19.8 s) so the SAROV pin lands on "This is Sarov". Fly-in takes 7.2 s, then a slow settle on the unlabelled forest; the film cuts away during the settle and comes back for the pin.',
 'M2': 'Line label "about 370 km": great-circle Sarov-Moscow = 371.9 km. Region: Nizhny Novgorod Oblast, History Map data/provinces/RUS.geojson id RUS:8089 (Natural Earth 1:10m).',
 'M3': 'Same view; region outline glows on "Ukrainian drones hit"; no strike marker; Sarov pulses once on "Sarov was not on the list".',
 'M4': 'SAROV fades on "disappears"; ARZAMAS drops on "nearest town, Arzamas"; red code label ARZAMAS-16 where Sarov was, on "Arzamas-Sixteen".',
 'M5': 'Line Sarov -> Semipalatinsk test site, chip 29 AUG 1949.', 'M6': 'Wide North Pacific; dotted flight path Kurils -> Alaska; soft dust cloud drifting; label RADIOACTIVE DUST on "Radioactive dust".',
 'M7': 'Calm ring pulses, no fireball.', 'M8': 'Globe arc Los Alamos <-> ARZAMAS-16 (Sarov), "1992" mid-arc.', 'M9': 'Calm.',
 'M10': 'CHERNOBYL pin on "after Chernobyl"; FORSMARK, SWEDEN on "It came from a power plant in Sweden"; line labelled 1986.',
 'M11': 'Soft translucent cloud spreading west from Argayash over Europe, chip 2017.',
 'M12': 'NYONOKSA placed at 64.622 N, 39.180 E (OpenStreetMap): the brief\'s 64.41 N, 39.22 E is about 23 km inland, the village is on the coast. Unlabelled platform pin offshore at 64.70 N, 39.08 E (approximate). Severodvinsk pulses on "a short spike in radiation".',
 'M13': 'ALTERNATE, not used in the film: the coffins line ("five coffins lay in the main square of Sarov") is covered by S14 (the user asked to choose one source when two overlap). QUIET slow line Nyonoksa -> Sarov.',
 'M14': 'Slow pull-out from the Sarov pin to the whole Earth; last 2 s held.'}
RADIATION = {'M6', 'M11', 'M12', 'S10'}
QUIET = {'S4', 'S14', 'S15', 'M13'}
clips = []
for cid in ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14', 'S15', 'S16a', 'S16b',
            'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12', 'M13', 'M14']:
    is_map = cid.startswith('M')
    tcid = 'S14' if cid == 'M13' else cid
    e = {'id': cid, 'type': 'map' if is_map else ('source_montage' if cid == 'S1' else 'source')}
    keys = KEYS.get(tcid, {})
    if tcid in T:
        r = T[tcid]['runs'][-1] if cid == 'M1' else T[tcid]['runs'][0]
        ph = keys.get('sync') or keys.get('pin') or keys.get('severo') or keys.get('chernobyl')
        k = 'sync' if 'sync' in keys else 'pin' if 'pin' in keys else next(iter(keys)) if keys else None
        sync_s = r['keys'].get(k, r['start']) if k else r['start']
        if cid == 'M12': ph, sync_s = 'Which brings us to Nyonoksa.', T[cid]['runs'][0]['start']
        if cid == 'M14': ph = 'Open the map on your phone. Type in Sarov.'
        st = T['M1']['start'] if cid == 'M1' else r['start']
        e.update({'sync_line': ph, 'heard_in_voiceover': True, 'sync_s': round(sync_s, 3), **cue_at(sync_s), 'start': round(st, 3)})
    if cid in ('S8', 'S10', 'S15'):
        ph = {'S8': 'Its first report ever on an accident like this.', 'S10': 'nine hundred and eighty-six times', 'S15': 'trying to regain control'}[cid]
        W = [w for b in json.load(open(os.path.join(HERE, 'build', 'vo_align.json')))['beats'] for w in b['words']]
        nz = lambda x: re.sub(r"[^a-z0-9]", '', x.lower())
        P = [nz(x) for x in ph.split()]
        j = next(j for j in range(len(W)) if [nz(w['w']) for w in W[j:j + len(P)]] == P)
        e.update({'sync_line': ph, 'heard_in_voiceover': True, 'sync_s': W[j]['start'], **cue_at(W[j]['start'])})
        e.update({'file': None, 'skipped': True, 'url': URL[cid], 'notes': NOTES[cid], 'sfx': [], 'quiet': cid in QUIET, 'radiation': cid in RADIATION})
        clips.append(e); continue
    f = f"{'maps' if is_map else 'sources'}/{cid}.mp4"
    n = frames(os.path.join(HERE, 'footage', f))
    e.update({'file': f, 'frames': n, 'end': round(e['start'] + n / FPS, 3)})
    if is_map:
        e['coordinates'] = {p['label'] or 'platform (unlabelled)': [p['lat'], p['lng']] for p in mdef[cid].get('pins', [])}
        e['coordinates_order'] = 'lat, lon'
        e['sfx'] = mrep[cid]['sfx']
    else:
        if cid == 'S1':
            e['urls'] = ['https://www.euronews.com/2026/12/04/five-dead-in-russian-nuclear-centre-incident-with-casualties-among-staff',
                         'https://www.rferl.org/a/deadly-incident-nuclear-research-center-sarov-russia/33913260.html',
                         'https://kyivindependent.com/breaking-5-dead-after-serious-incident-at-russian-nuclear-research-facility/',
                         'https://www.cbsnews.com/news/russia-sarov-nuclear-facility-fire-five-deaths/']
        else:
            e['url'] = URL[cid]
            e['highlight'] = json.load(open(os.path.join(cap, cid, 'capture.json')))['matched']
        e['sfx'] = json.load(open(os.path.join(cap, cid + '.render.json')))['sfx']
    e['notes'] = NOTES.get(cid, ''); e['quiet'] = cid in QUIET; e['radiation'] = cid in RADIATION
    e['in_film'] = cid != 'M13'
    clips.append(e)
clips.sort(key=lambda c: (c.get('start') or c.get('sync_s') or 1e9, c['id']))
json.dump({'film': 'Sarov', 'voiceover': 'projects/sarov-2026/voiceover.mp3', 'fps': FPS, 'size': '1920x1080', 'codec': 'H.264', 'audio_in_clips': False,
           'timing_method': 'faster-whisper medium.en word timestamps aligned to script.txt; each sentence/phrase start snapped to the speech onset in the waveform (tools/make_beats.py). srt cue = cue whose span contains sync_s.',
           'root': 'footage', 'clips': clips}, open(os.path.join(HERE, 'footage', 'manifest.json'), 'w'), indent=1, ensure_ascii=False)
for c in clips: print(f"{c['id']:5s} start={c.get('start')} sync={c.get('sync_s')} cue={c.get('srt_cue')} frames={c.get('frames')} {'SKIPPED' if c.get('skipped') else ''}")
