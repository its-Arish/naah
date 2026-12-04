// render_map.mjs <clips.json> <outDir> [clipId ...]
// Renders History Map (vendor/historymap) clips frame by frame in real Chrome:
//   the app's own MapLibre map, satellite (Esri World Imagery) style, globe projection, its GIS province data,
//   and its compositor look (accent pins with white ring, dark label pills). Every frame waits for all
//   satellite tiles, so nothing is half-loaded. Output: 1920x1080, 30 fps, H.264, no audio.
// Each clip's sfx events are taken from the frame each action first becomes visible (frame / 30).
// Needs: python3 -m http.server 8743 in vendor/historymap.
import { chromium } from '/Users/arish/naah/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';

const FPS = 30, W = 1920, H = 1080;
const clips = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3];
const only = process.argv.slice(4);

const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1960,1240', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('pageerror', e.message));
await page.goto('http://localhost:8743/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.map === undefined ? typeof map !== 'undefined' && map.isStyleLoaded && map.getLayer && map.getLayer('satellite') : true, null, { timeout: 60000 });
await page.waitForTimeout(1500);

// full-bleed stage, no editor UI; globe projection; satellite style
await page.addStyleTag({ content: `
  #sidebar, .maplibregl-control-container, #output, .toast, #loading { display:none !important }
  #map { position:fixed !important; left:0 !important; top:0 !important; width:${W}px !important; height:${H}px !important; z-index:1 }
  body { margin:0; overflow:hidden; background:#06101f }` });
await page.evaluate(() => {
  settings.style = 'satellite'; settings.globe = true; settings.labels = true;
  map.resize(); applyProjection();
});
await page.waitForTimeout(1000);

// in-page renderer
await page.evaluate(() => {
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = t => t * t * (3 - 2 * t);
  const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const outBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const geo = {};
  window.__loadRegion = async (file, rid) => {
    if (!geo[file]) geo[file] = await fetch(file).then(r => r.json());
    const f = geo[file].features.find(x => x.properties.id === rid);
    return f;
  };
  // camera at time t from keyframes [{t, center, zoom, ease}]
  function camAt(keys, t) {
    if (t <= keys[0].t) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (t <= b.t) {
        const u = (t - a.t) / (b.t - a.t);
        const e = (b.ease === 'linear' ? u : b.ease === 'smooth' ? smooth(u) : easeIO(u));
        // centre leads the zoom on dives (zoom in), trails it on pull-outs → reads like a flight
        const ec = b.zoom > a.zoom ? Math.pow(e, 0.65) : 1 - Math.pow(1 - e, 0.65);
        return { center: slerpLL(a.center, b.center, ec), zoom: a.zoom + (b.zoom - a.zoom) * e };
      }
    }
    return keys[keys.length - 1];
  }
  window.__setupClip = async (clip) => {
    window.__clip = clip;
    for (const id of ['clip-region-fill', 'clip-region-line']) if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource('clip-region')) map.removeSource('clip-region');
    const feats = [];
    for (const r of clip.regions || []) { const f = await __loadRegion(r.file, r.id); if (!f) throw new Error('region ' + r.id); feats.push(f); }
    map.addSource('clip-region', { type: 'geojson', data: { type: 'FeatureCollection', features: feats }, tolerance: 0.2 });
    map.addLayer({ id: 'clip-region-fill', type: 'fill', source: 'clip-region', paint: { 'fill-color': '#ffd23f', 'fill-opacity': 0 } });
    map.addLayer({ id: 'clip-region-line', type: 'line', source: 'clip-region', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffd23f', 'line-width': 3, 'line-opacity': 0 } });
    if (!document.getElementById('__comp')) { const c = document.createElement('canvas'); c.id = '__comp'; c.width = 1920; c.height = 1080; c.style.display = 'none'; document.body.appendChild(c); }
  };
  async function settle(maxMs) {
    const t0 = performance.now();
    while (true) {
      await new Promise(r => { map.once('render', r); map.triggerRepaint(); setTimeout(r, 250); });
      if (map.loaded() && map.areTilesLoaded()) { await new Promise(r => { map.once('render', r); map.triggerRepaint(); setTimeout(r, 200); }); return true; }
      if (performance.now() - t0 > maxMs) return false;
    }
  }
  const S = 1.75;                          // overlay scale at 1080p (labels readable on a phone)
  const FONT = fs => `700 ${fs}px system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`;
  function pill(ctx, text, x, y, alpha, scale, bg = 'rgba(12,16,21,.84)', anchor = 'left') {
    if (alpha <= 0.01) return;
    const fs = 15 * S * scale; ctx.save(); ctx.globalAlpha = alpha; ctx.font = FONT(fs);
    const tw = ctx.measureText(text).width, px = 10 * S * scale, py = 6 * S * scale, bw = tw + 2 * px, bh = fs + 2 * py;
    const lx = anchor === 'center' ? x - bw / 2 : x, ly = y - bh / 2;
    roundRect(ctx, lx, ly, bw, bh, 7 * S * scale); ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, lx + px, ly + bh / 2);
    ctx.restore();
  }
  window.__frame = async (t) => {
    const clip = window.__clip, fr = 1 / 30;
    const cam = camAt(clip.cams, t);
    map.jumpTo({ center: cam.center, zoom: cam.zoom, pitch: 0, bearing: 0 });
    // region outline: fade in/out windows
    let ra = 0;
    for (const r of clip.regions || []) {
      const a = clampN((t - r.in) / (r.inDur || 0.8), 0, 1) * (r.out != null ? 1 - clampN((t - r.out) / 0.6, 0, 1) : 1);
      const pulse = r.glowAt != null ? Math.exp(-Math.pow((t - r.glowAt - 0.45) / 0.35, 2)) : 0;
      ra = Math.max(ra, smooth(a)); map.setPaintProperty('clip-region-fill', 'fill-opacity', 0.16 * smooth(a) + 0.18 * pulse);
      map.setPaintProperty('clip-region-line', 'line-width', 3 + 2.5 * pulse);
    }
    map.setPaintProperty('clip-region-line', 'line-opacity', 0.95 * ra);
    const ok = await settle(clip.settleMs || 15000);
    const c = document.getElementById('__comp'), ctx = c.getContext('2d');
    ctx.fillStyle = '#06101f'; ctx.fillRect(0, 0, 1920, 1080);
    ctx.drawImage(map.getCanvas(), 0, 0, 1920, 1080);
    const P = (lng, lat) => { const p = map.project([lng, lat]); return [p.x, p.y]; };
    const vis = (lng, lat) => !occludedByGlobe(lng, lat);
    // soft clouds (translucent radial blobs drifting along a path)
    for (const cl of clip.clouds || []) {
      // soft translucent cloud: overlapping radial blobs whose centre drifts from→to and spreads over [start, end]
      const p = clampN((t - cl.start) / (cl.end - cl.start), 0, 1); if (t < cl.start) continue;
      const e = smooth(p), a = clampN((t - cl.start) / 1.0, 0, 1) * (cl.fadeOut != null ? 1 - clampN((t - cl.fadeOut) / 0.8, 0, 1) : 1);
      const pts = greatCircle(cl.from, cl.to, 60);
      const n = cl.blobs || 9;
      for (let i = 0; i < n; i++) {
        const k = clampN(e - (i / n) * (cl.spread ?? 0.75) * e, 0, 1);                 // trailing blobs lag behind the head
        const q = pts[Math.round(k * (pts.length - 1))];
        if (!vis(q[0], q[1])) continue;
        const [x, y] = P(q[0], q[1]);
        const wob = Math.sin(t * 0.7 + i * 1.9) * 18;
        const r = (cl.r0 + (cl.r1 - cl.r0) * e) * (0.75 + 0.5 * ((i * 37) % 10) / 10);
        const g = ctx.createRadialGradient(x + wob, y - wob * 0.6, 0, x + wob, y - wob * 0.6, r);
        g.addColorStop(0, `rgba(${cl.rgb || '235,225,170'},${0.30 * a})`); g.addColorStop(1, `rgba(${cl.rgb || '235,225,170'},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + wob, y - wob * 0.6, r, 0, 7); ctx.fill();
      }
    }
    // lines (great circle, drawn progressively)
    for (const ln of clip.lines || []) {
      const p = clampN((t - ln.start) / (ln.end - ln.start), 0, 1); if (p <= 0) continue;
      const fade = ln.fadeOut != null ? 1 - clampN((t - ln.fadeOut) / 0.6, 0, 1) : 1;
      const pts = greatCircle(ln.from, ln.to, 160);
      const n = Math.max(2, Math.round(pts.length * easeIO(p)));
      const xy = pts.slice(0, n).filter(q => vis(q[0], q[1])).map(q => P(q[0], q[1]));
      ctx.save(); ctx.globalAlpha = fade; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (ln.dash) ctx.setLineDash(ln.dash.map(v => v * S));
      ctx.beginPath(); xy.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 7 * S * 0.6; ctx.stroke();
      ctx.strokeStyle = ln.color || '#ffffff'; ctx.lineWidth = 3.2 * S * 0.6; ctx.stroke();
      ctx.restore();
      if (ln.label && t >= ln.labelAt) {
        const mid = pts[Math.floor(pts.length / 2)], [x, y] = P(mid[0], mid[1]);
        const k = clampN((t - ln.labelAt) / 0.25, 0, 1);
        pill(ctx, ln.label, x, y - 34, fade * k, 0.75 + 0.25 * outBack(k), 'rgba(12,16,21,.88)', 'center');
      }
    }
    // pins
    for (const pn of clip.pins || []) {
      if (t < pn.dropAt) continue;
      if (!vis(pn.lng, pn.lat)) continue;
      const fade = pn.fadeOut != null ? 1 - clampN((t - pn.fadeOut) / (pn.fadeDur || 0.8), 0, 1) : 1;
      if (fade <= 0) continue;
      let [x, y] = P(pn.lng, pn.lat);
      // drop: gravity fall from 140 px, one small bounce (lands at dropAt + 0.30 s)
      const u = t - pn.dropAt; let dy = 0, sq = 1;
      if (pn.drop !== false) {
        if (u < 0.30) { dy = -140 * (1 - Math.pow(u / 0.30, 2)); }
        else if (u < 0.44) { const v = (u - 0.30) / 0.14; dy = -18 * 4 * v * (1 - v); }
        if (u >= 0.30 && u < 0.36) sq = 0.75;
      }
      const a = (pn.drop === false ? (pn.dropAt <= 0 ? 1 : clampN(u / 0.3, 0, 1)) : 1) * fade;   // carried-over pins show from frame 0
      ctx.save(); ctx.globalAlpha = a; const r = 6 * S;
      // pulse rings
      for (const pa of pn.pulses || []) {
        const k = (t - pa) / 1.4; if (k < 0 || k > 1) continue;
        ctx.beginPath(); ctx.arc(x, y, r + 70 * S * 0.6 * easeIO(k), 0, 7); ctx.strokeStyle = `rgba(255,90,60,${0.9 * (1 - k)})`; ctx.lineWidth = 3 * S * 0.7; ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(x, y + dy, r / sq * (sq < 1 ? 1.15 : 1), r * sq, 0, 0, 7);
      ctx.fillStyle = '#ff5a3c'; ctx.fill(); ctx.lineWidth = 2.5 * S; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y + dy, 11 * S, 0, 7); ctx.strokeStyle = 'rgba(255,90,60,.45)'; ctx.lineWidth = 2 * S; ctx.stroke();
      ctx.restore();
      if (pn.label && t >= pn.labelAt) {
        const k = pn.labelAt <= 0 ? 1 : clampN((t - pn.labelAt) / 0.25, 0, 1);
        pill(ctx, pn.label, x + 13 * S, y - 15 * S, fade * k, 0.75 + 0.25 * outBack(k));
      }
    }
    // free labels (e.g. region names)
    for (const lb of clip.labels || []) {
      if (t < lb.at) continue; const k = clampN((t - lb.at) / 0.25, 0, 1);
      const fade = lb.fadeOut != null ? 1 - clampN((t - lb.fadeOut) / 0.6, 0, 1) : 1;
      const [x, y] = P(lb.lng, lb.lat); pill(ctx, lb.text, x, y, fade * k, (0.75 + 0.25 * outBack(k)) * (lb.scale || 1), lb.bg || 'rgba(12,16,21,.70)', 'center');
    }
    const pinsXY = (clip.pins || []).map(pn => { const [x, y] = P(pn.lng, pn.lat); return { label: pn.label || '', x: Math.round(x), y: Math.round(y), vis: vis(pn.lng, pn.lat) }; });
    return { ok, url: c.toDataURL('image/jpeg', 0.95), zoom: map.getZoom(), pinsXY };
  };
});

const repPath = `${OUT}/render_report.json`; const report = fs.existsSync(repPath) ? JSON.parse(fs.readFileSync(repPath, 'utf8')) : {};
for (const clip of clips) {
  if (only.length && !only.includes(clip.id)) continue;
  const N = Math.round(clip.dur * FPS);
  await page.evaluate(c => __setupClip(c), clip);
  // prewarm: visit the camera path once so tiles are cached
  for (let i = 0; i <= 24; i++) await page.evaluate(t => __frame(t), clip.dur * i / 24);
  const out = `${OUT}/${clip.id}.mp4`;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-s', `${W}x${H}`, '-movflags', '+faststart', out]);
  let unsettled = 0; const targets = [];
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const r = await page.evaluate(t => __frame(t), i / FPS);
    if (!r.ok) unsettled++;
    // where each pin is on screen when it appears (and at the end): the narrator points there
    (clip.pins || []).forEach((pn, k) => {
      const when = Math.max(0, Math.ceil((pn.pointAt ?? Math.max(pn.dropAt, 0)) * FPS));
      if (i === when || i === N - 1) (targets[k] ||= []).push({ label: pn.label || '', t: +(i / FPS).toFixed(3), x: r.pinsXY[k].x, y: r.pinsXY[k].y, vis: r.pinsXY[k].vis });
    });
    const buf = Buffer.from(r.url.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));
    if (i % 60 === 0) process.stdout.write(`${clip.id} ${i}/${N} z=${r.zoom.toFixed(2)}\n`);
  }
  ff.stdin.end(); await new Promise(res => ff.on('close', res));
  // sfx from the frame each action first shows: ceil(t*30)/30
  const f = t => Math.ceil(t * FPS - 1e-6) / FPS;
  const ev = [];
  for (const e of clip.events || []) ev.push({ type: e.type, t: +f(e.t).toFixed(3), what: e.what });
  ev.sort((a, b) => a.t - b.t);
  report[clip.id] = { file: out, frames: N, unsettled, sfx: ev, targets: targets.flat(), secs: Math.round((Date.now() - t0) / 1000) };
  console.log(clip.id, JSON.stringify({ frames: N, unsettled, secs: report[clip.id].secs }));
}
fs.writeFileSync(repPath, JSON.stringify(report, null, 1));
await browser.close();
