#!/usr/bin/env python3
"""sync_preview.py <manifest.json> <voiceover.mp3> <out.mp4> [from_s to_s]
Every clip at its manifest start over a dark-grey 1280x720 background, the voiceover as audio.
With from/to, only that window of the voiceover (clips keep their true positions)."""
import json, subprocess, sys
man = json.load(open(sys.argv[1])); vo, out = sys.argv[2], sys.argv[3]
dur_vo = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vo], capture_output=True, text=True).stdout)
a, b = (float(sys.argv[4]), float(sys.argv[5])) if len(sys.argv) > 5 else (0.0, dur_vo)
clips = [c for c in man['clips'] if c.get('file') and c['end'] > a and c['start'] < b]
base = man['root'] if 'root' in man else '.'
inp = ['-f', 'lavfi', '-i', f'color=c=0x2a2a2a:s=1280x720:r=30:d={b - a:.3f}', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', vo]
fl, last = [], '[0:v]'
for k, c in enumerate(clips):
    inp += ['-i', f"{base}/{c['file']}"]
    off = c['start'] - a
    trim = f"trim=start={-off:.3f}," if off < 0 else ''
    fl.append(f"[{k + 2}:v]{trim}scale=1280:720,setpts=PTS-STARTPTS+{max(0, off):.3f}/TB[c{k}]")
    fl.append(f"{last}[c{k}]overlay=eof_action=pass:enable='between(t,{max(0, off):.3f},{off + c['end'] - c['start']:.3f})'[v{k}]")
    last = f'[v{k}]'
fl.append(f"{last}null[vout]")
cmd = ['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(fl), '-map', '[vout]', '-map', '1:a',
       '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', out]
subprocess.run(cmd, check=True)
print(out, [c['id'] for c in clips])
