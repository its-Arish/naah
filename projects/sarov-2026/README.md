# Sarov (2026)

Animated documentary (~11.5 min) on the 3 Dec 2026 RFNC-VNIIEF incident in Sarov. Script `script.txt`, voiceover `voiceover.mp3`
(copies of `scripts/russ.txt`, `voice/russ/russ_full_voiceover.mp3`, `russ_full_voiceover.srt`; originals untouched).

## Rebuild
```
python3 tools/make_beats.py <whisper words.json>     # beats, vo_align.json (no pause cuts), lip-sync envelope, vis.json, clip timing
python3 tools/map_clips.py build/clip_timing.json build/map_clips.json
python3 -m http.server 8743 -d ../../vendor/historymap &   # History Map, then:
node tools/render_map.mjs build/map_clips.json footage/maps        # every History Map clip
node tools/capture_source.mjs <spec.json> <capDir>                 # real pages in Chrome (see tools/), then render_source.py per clip
python3 tools/clip_meta.py <capDir>                                # clip frames → build/maps, narrator targets, credits
node ../../scripts/studio.mjs all sarov-2026                       # → out/sarov-2026.mp4
python3 tools/build_manifest.py <capDir>; python3 tools/sync_preview.py footage/manifest.json voiceover.mp3 footage/sync_preview.mp4
```
The beat plan (every caption, its visual and its spoken word cues) is `tools/plan.py`; its texts joined must equal `script.txt`.

## Corrections and changes
| Where | Brief / original | Changed to | Reason |
|---|---|---|---|
| M12 Nyonoksa pin | 64.41 N, 39.22 E | 64.622 N, 39.180 E | brief's point is ~23 km inland; OpenStreetMap puts the coastal village here |
| M12 platform pin | — | 64.70 N, 39.08 E (approximate, unlabelled) | "small platform pin offshore" |
| S8 (IAEA) | node/59680 | skipped; narrator covers the beat | page returns 404 |
| S10 (VPM), S15 (Washington Times) | — | skipped; narrator covers the beats | Cloudflare check (403) in real Chrome; not bypassed |
| M13 | coffins line | rendered as an alternate, not in the film | S14 covers the same line (choose one source when two overlap) |
| Source clips | 2.5 s max | run until the spoken line ends | creator's instruction |
| M1 | 6–8 s | 19.8 s | the SAROV pin must land on "This is Sarov" |
