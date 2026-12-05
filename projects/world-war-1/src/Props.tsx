/** More hand-drawn props and set pieces for the World War One film (all through the ink engine). */
import React from 'react';
import { interpolate, Easing } from '@engine/lib/core';
import { WorldMap, MapTag, MapPin, QC, camAt, moveCam, P, type Cam } from '@engine/qgis/QgisMap';
import { InkG, Chip, drawPerson, drawCar, drawPaper, drawSmoke, drawDomino, Crowd, ell, rot, sq, box, INK, PAPER, BRASS, MUD, type Pt, type PersonOpt } from './Ink';
import { D } from './Pilot';
import type { PartArgs, Part } from './Cuts';

/* ---------------- people shortcuts ---------------- */
export const NATION: Record<string, Partial<PersonOpt>> = {
  brit: { coat: '#9C8A55', trousers: '#8A7A4A', hat: 'helmet' },
  brit14: { coat: '#9C8A55', trousers: '#8A7A4A', hat: 'cap', hatCol: '#8A7A4A' },
  anzac: { coat: '#A08A5A', trousers: '#8A7A4A', hat: 'slouch' },
  french14: { coat: '#4E6A9E', trousers: '#B5342C', hat: 'kepi' },
  french: { coat: '#7E92B8', trousers: '#6E82A8', hat: 'adrian' },
  german14: { coat: '#7A806C', trousers: '#5E6456', hat: 'pickel' },
  german: { coat: '#7A806C', trousers: '#5E6456', hat: 'stahl' },
  austrian: { coat: '#8C98A6', trousers: '#6A7684', hat: 'kepi', hatCol: '#7A8694' },
  russian: { coat: '#8A8A5A', trousers: '#6E6E46', hat: 'cap', hatCol: '#7A7A4E' },
  serb: { coat: '#6E7A5E', trousers: '#5A6448', hat: 'cap', hatCol: '#5A6448' },
  ottoman: { coat: '#A08A62', trousers: '#8A7652', hat: 'fez', hatCol: '#8A7652' },
  american: { coat: '#8E7E52', trousers: '#7A6A44', hat: 'helmet', hatCol: '#7A7A55' },
  worker: { coat: '#6B5B48', trousers: '#3B3F4A', hat: 'flatcap' },
  sailor: { coat: '#2F3B5A', trousers: '#2F3B5A', hat: 'cap', hatCol: '#F2F2F2' },
  nurse: { coat: '#5A6E8A', dress: true, hat: 'nurse' },
  woman: { coat: '#7A4A5E', dress: true, hat: 'bonnet' },
};
/** Draw several people. Each entry: [nation, seed, x, y, k, extra]. */
export type PDef = [string, string, number, number, number, Partial<PersonOpt>?];
export const People: React.FC<{ list: PDef[]; seed?: number }> = ({ list, seed = 301 }) => (
  <InkG seed={seed} draw={(ink, t) => list.flatMap(([n, s, x, y, k, e]) => drawPerson(ink, { ...(NATION[n] ?? {}), seed: s, x, y, k, ...(e ?? {}) } as PersonOpt, t))} />
);
/** A labelled silhouette of a real person. */
export const Sil: React.FC<{ a: PartArgs; seed: string; x: number; y: number; k: number; name: string; hat?: any; tr?: any; pose?: any; flip?: boolean; at?: number; labelY?: number }> = ({ a, seed, x, y, k, name, hat = 'none', tr, pose = 'stand', flip, at = 4, labelY }) => (
  <>
    <InkG seed={seed.length * 31} draw={(ink, t) => drawPerson(ink, { seed, x, y, k, sil: true, hat, traits: tr, pose, flip, medals: true }, t)} />
    <Chip x={x} y={labelY ?? y - 640 * k} text={name} size={30} k={a.pk(at)} />
  </>
);
export const SILS: Record<string, { seed: string; hat: any; tr: any }> = {
  kaiser: { seed: 'wilhelm', hat: 'pickel', tr: { tache: 'handlebar' } },
  nicholas: { seed: 'nicholas', hat: 'kepi', tr: { tache: 'beard' } },
  george: { seed: 'george', hat: 'crown', tr: { tache: 'beard' } },
  churchill: { seed: 'churchill', hat: 'bowler', tr: { tache: 'none', hair: 'bald' } },
  kemal: { seed: 'kemal', hat: 'cap', tr: { tache: 'none' } },
  lenin: { seed: 'lenin', hat: 'flatcap', tr: { tache: 'beard', hair: 'bald' } },
  zimmermann: { seed: 'zimmermann', hat: 'none', tr: { tache: 'handlebar' } },
  foch: { seed: 'foch', hat: 'kepi', tr: { tache: 'walrus' } },
  ludendorff: { seed: 'ludendorff', hat: 'pickel', tr: { tache: 'none', hair: 'bald' } },
  chancellor: { seed: 'bethmann', hat: 'none', tr: { tache: 'beard' } },
  falkenhayn: { seed: 'falkenhayn', hat: 'pickel', tr: { tache: 'walrus' } },
  hitler: { seed: 'corporal-1918', hat: 'none', tr: { tache: 'none', hair: 'slick' } },
  gunther: { seed: 'gunther', hat: 'helmet', tr: { tache: 'none' } },
};
export const RealSil: React.FC<{ a: PartArgs; who: string; name: string; x?: number; y?: number; k?: number; pose?: any; flip?: boolean; at?: number }> = ({ a, who, name, x = 960, y = 940, k = 0.95, pose, flip, at }) => {
  const s = SILS[who];
  return <Sil a={a} seed={s.seed} hat={s.hat} tr={s.tr} x={x} y={y} k={k} name={name} pose={pose} flip={flip} at={at} />;
};

/* ---------------- GIS map scene with arrows, armies and lines ---------------- */
export type Arrow = { pts: [number, number][]; c?: string; at?: number | string; dur?: number; w?: number };
export const MapScene = (o: { at: number | string; from: [number, number, number]; to?: [number, number, number]; fill?: Record<string, string> | ((iso: string, a: PartArgs) => string); dim?: boolean;
  tags?: (a: PartArgs) => React.ReactNode; arrows?: Arrow[]; lines?: { pts: [number, number][]; c?: string; at?: number | string; w?: number; dash?: boolean }[]; pins?: [number, number][]; dots?: { ll: [number, number]; c?: string; at?: number | string; n?: number }[]; nar?: any; narNode?: any; quiet?: boolean }): Part => ({
  at: o.at,
  full: (a) => {
    const cam: Cam = moveCam(a.t, camAt(...o.from), camAt(...(o.to ?? o.from)), 0, 70);
    const tf = (v: number | string | undefined) => (v === undefined ? 0 : typeof v === 'number' ? v : Math.max(0, a.w(v)));
    const fill = (c: any) => (typeof o.fill === 'function' ? o.fill(c.iso, a) : o.fill?.[c.iso]) ?? (o.dim ? '#D8CDB4' : QC.land);
    const pw = 7 / cam.z;
    return (
      <WorldMap data={D} cam={cam} fill={fill} grid={false} sea={o.dim ? '#7E97A8' : undefined}>
        {(o.lines ?? []).map((l, i) => { const pts = l.pts.map(([lo, la]) => P(lo, la)); const d = 'M' + pts.map((p) => p.join(' ')).join(' L'); const len = pts.reduce((s, p, j) => (j ? s + Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1]) : 0), 0); const g = Math.min(1, Math.max(0, (a.t - tf(l.at)) / 45));
          return <path key={'l' + i} d={d} fill="none" stroke={l.c ?? '#7A2E22'} strokeWidth={(l.w ?? 1) * pw} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={l.dash ? `${pw * 2} ${pw * 1.6}` : `${len}`} strokeDashoffset={l.dash ? 0 : len * (1 - g)} opacity={l.dash ? g : 1} />; })}
        {(o.arrows ?? []).map((r, i) => {
          const pts = r.pts.map(([lo, la]) => P(lo, la)); const g = Math.min(1, Math.max(0, (a.t - tf(r.at)) / (r.dur ?? 40)));
          if (g <= 0) return null;
          const [p0, p2] = [pts[0], pts[pts.length - 1]]; const p1 = pts.length > 2 ? pts[1] : [(p0[0] + p2[0]) / 2 - (p2[1] - p0[1]) * 0.15, (p0[1] + p2[1]) / 2 + (p2[0] - p0[0]) * 0.15];
          const q = (t: number) => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
          const N = 24, seg = [...Array(Math.max(2, Math.round(N * g)))].map((_, j, arr) => q((j / (arr.length - 1)) * g));
          const e = seg[seg.length - 1], b = seg[Math.max(0, seg.length - 3)], ang = Math.atan2(e[1] - b[1], e[0] - b[0]), w = (r.w ?? 1.4) * pw, hs = w * 2.6;
          return <g key={'a' + i}><path d={'M' + seg.map((p) => p.join(' ')).join(' L')} fill="none" stroke={r.c ?? QC.red} strokeWidth={w} strokeLinecap="round" />
            <path d={`M${e[0] + Math.cos(ang) * hs} ${e[1] + Math.sin(ang) * hs} L${e[0] + Math.cos(ang + 2.4) * hs} ${e[1] + Math.sin(ang + 2.4) * hs} L${e[0] + Math.cos(ang - 2.4) * hs} ${e[1] + Math.sin(ang - 2.4) * hs} Z`} fill={r.c ?? QC.red} /></g>;
        })}
        {(o.dots ?? []).map((d, i) => { const [x, y] = P(...d.ll); const g = Math.min(1, Math.max(0, (a.t - tf(d.at)) / 20)); const n = d.n ?? 7;
          return <g key={'d' + i} opacity={g}>{[...Array(n)].map((_, j) => <rect key={j} x={x + ((j % 4) - 1.5) * 9 / cam.z * 2.2} y={y + (Math.floor(j / 4) - 0.5) * 9 / cam.z * 2.2} width={6 / cam.z * 2.2} height={6 / cam.z * 2.2} fill={d.c ?? '#3A3A3A'} stroke="#fff" strokeWidth={0.8 / cam.z} />)}</g>; })}
        {(o.pins ?? []).map(([lo, la], i) => { const [x, y] = P(lo, la); return <MapPin key={'p' + i} x={x} y={y} at={4 + i * 6} z={cam.z} />; })}
      </WorldMap>
    );
  },
  draw: (a) => o.tags?.(a),
  nar: o.nar, narNode: o.narNode,
});
export const T = (a: PartArgs, text: string, x = 960, y = 210, at: number = 4, bg?: string, size = 36) => <MapTag key={text} x={x} y={y} text={text} k={a.pk(at)} size={size} bg={bg} />;

/* ---------------- objects ---------------- */
export function drawShip(ink: any, x: number, y: number, k: number, t: number, o: { tilt?: number; col?: string; funnels?: number } = {}): any[] {
  const R = (p: Pt) => rot([x, y], p, o.tilt ?? 0); const S = (pts: Pt[]) => pts.map(([a, b]) => R([x + a * k, y + b * k]));
  const out = [...ink.shape(sq(S([[-420, -40], [420, -40], [360, 60], [-380, 60]]), 0.04), o.col ?? '#2E2A30', 2.6), ...ink.shape(sq(S([[-300, -110], [280, -110], [290, -40], [-310, -40]]), 0.04), '#F1ECE0', 2.2)];
  for (let i = 0; i < (o.funnels ?? 4); i++) out.push(...ink.shape(sq(S([[-200 + i * 120, -200], [-140 + i * 120, -200], [-140 + i * 120, -110], [-200 + i * 120, -110]]), 0.08), '#B3402E', 2.0));
  for (let i = 0; i < 10; i++) out.push(...ink.dot(...R([x + (-260 + i * 56) * k, y - 76 * k]), 8 * k, 8 * k, '#2E3A4A'));
  return out;
}
export function drawSub(ink: any, x: number, y: number, k: number): any[] {
  const S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [...ink.shape(S([[-260, 0], [-200, -40], [220, -40], [280, 0], [220, 34], [-200, 34]]), '#4A5048', 2.4), ...ink.shape(sq(S([[-40, -40], [-30, -110], [40, -110], [60, -40]]), 0.06), '#4A5048', 2.2), ...ink.line(S([[0, -110], [0, -150], [30, -150]]), 2)];
}
export function drawTank(ink: any, x: number, y: number, k: number, t: number, o: { col?: string } = {}): any[] {
  const S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  const out = [...ink.shape(S([[-330, 0], [-260, -200], [260, -200], [340, 0], [260, 60], [-260, 60]]), o.col ?? '#7A7650', 2.8),
    ...ink.shape(S([[-300, 0], [-240, -150], [240, -150], [300, 0], [240, 40], [-240, 40]]), '#5E5A3E', 2.0),
    ...ink.shape(sq(S([[-90, -200], [90, -200], [80, -260], [-80, -260]]), 0.06), o.col ?? '#7A7650', 2.2),
    ...ink.shape(sq(S([[-380, -110], [-330, -110], [-330, -60], [-380, -60]]), 0.08), '#5E5A3E', 2.0)];
  for (let i = 0; i < 9; i++) { const xx = -240 + ((i * 60 + t * 3) % 540); out.push(...ink.line(S([[xx, 40], [xx + 6, 60]]), 1.4, { alpha: 0.7 })); }
  for (let i = 0; i < 5; i++) out.push(...ink.dot(...S([[-200 + i * 100, -40]])[0], 18 * k, 18 * k, '#3A3826'));
  return out;
}
export function drawTrain(ink: any, x: number, y: number, k: number, t: number, o: { cars?: number; col?: string; sealed?: boolean } = {}): any[] {
  const S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  const out = [...ink.shape(sq(S([[0, 0], [320, 0], [330, -150], [230, -160], [220, -220], [160, -220], [150, -150], [0, -140]]), 0.05), o.col ?? '#2F3A44', 2.6),
    ...[0, 1, 2].flatMap((i) => ink.shape(ell(...S([[60 + i * 100, 4]])[0], 40 * k, 40 * k, 12), '#2A2420', 2.2)),
    ...[0, 1, 2].flatMap((i) => ink.shape(ell(...S([[210 - i * 50, -260 - i * 46 - (t % 20) * 2]])[0], (40 + i * 14) * k, (28 + i * 10) * k, 9), '#E8E2D8', 1.6))];
  for (let c = 1; c <= (o.cars ?? 1); c++) {
    out.push(...ink.shape(box(x - c * 360 * k, y - 150 * k, x - (c * 360 - 330) * k, y), o.sealed ? '#5E2A24' : '#7A3A2A', 2.4));
    if (o.sealed) out.push(...ink.shape(ell(x - (c * 360 - 165) * k, y - 80 * k, 26 * k, 26 * k, 10), '#C8312B', 1.6), ...ink.line([[x - (c * 360 - 140) * k, y - 120 * k], [x - (c * 360 - 190) * k, y - 40 * k]], 2));
    out.push(...ink.shape(ell(x - (c * 360 - 70) * k, y + 4 * k, 34 * k, 34 * k, 10), '#2A2420', 2), ...ink.shape(ell(x - (c * 360 - 260) * k, y + 4 * k, 34 * k, 34 * k, 10), '#2A2420', 2));
  }
  return out;
}
export function drawPlane(ink: any, x: number, y: number, k: number, t: number): any[] {
  const S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [...ink.shape(sq(S([[-200, -10], [-200, 20], [180, 20], [220, 0], [180, -20]]), 0.06), '#8A7A55', 2.2), ...ink.shape(sq(S([[-40, -90], [60, -90], [60, -70], [-40, -70]]), 0.08), '#B8A878', 2.0), ...ink.shape(sq(S([[-40, 40], [60, 40], [60, 60], [-40, 60]]), 0.08), '#B8A878', 2.0), ...ink.line(S([[-20, -70], [-20, 40]]), 1.4), ...ink.line(S([[40, -70], [40, 40]]), 1.4), ...ink.shape(S([[-200, -10], [-240, -60], [-180, -10]]), '#8A7A55', 1.8), ...ink.line(S([[226, -40 + (t % 4) * 20], [226, 40 - (t % 4) * 20]]), 2.4)];
}
export function drawGun(ink: any, x: number, y: number, k: number, recoil = 0): any[] {
  const S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [...ink.limb(S([[-60 - recoil, -110 + recoil * 0.4], [260 - recoil, -260 + recoil * 0.4]]), [40 * k, 28 * k], '#4A4A42'), ...ink.shape(sq(S([[-140, -60], [80, -60], [100, -150], [-120, -150]]), 0.05), '#5A5A4E', 2.4), ...ink.shape(ell(...S([[-80, 0]])[0], 70 * k, 70 * k, 14), '#6B4A2B', 2.4), ...ink.shape(ell(...S([[60, 0]])[0], 70 * k, 70 * k, 14), '#6B4A2B', 2.4)];
}
export function drawTree(ink: any, x: number, y: number, k: number, lights = false, t = 0): any[] {
  const S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  const out = [...ink.shape(sq(S([[-14, 0], [14, 0], [14, 30], [-14, 30]]), 0.1), '#6B4A2B', 1.6)];
  [[0, -60, 110], [0, -130, 86], [0, -190, 60]].forEach(([dx, dy, w]) => out.push(...ink.shape(S([[-w, dy + 60], [0, dy - 40], [w, dy + 60]]), '#3E6B3A', 2.0)));
  if (lights) [[-50, -20], [40, -40], [-20, -110], [30, -150], [0, -210]].forEach(([a, b], i) => out.push(...ink.dot(...S([[a, b]])[0], 7 * k, 7 * k, (t / 6 + i) % 2 < 1 ? '#FFD84A' : '#F2A03A')));
  return out;
}
export function drawRat(ink: any, x: number, y: number, k: number, t: number, flip = false): any[] {
  const f = flip ? -1 : 1, S = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k * f, y + b * k] as Pt);
  return [...ink.shape(S([[-60, 0], [-50, -34], [0, -46], [50, -30], [80, -14], [60, 4]]), '#6E6258', 2.0), ...ink.line(S([[-60, -6], [-110, -20 + Math.sin(t / 3) * 8], [-140, -4]]), 1.6), ...ink.dot(...S([[56, -20]])[0], 4, 4), ...ink.shape(ell(...S([[30, -42]])[0], 12 * k, 14 * k, 8), '#8E8076', 1.4)];
}
export function drawWire(ink: any, x0: number, x1: number, y: number): any[] {
  const out: any[] = [];
  for (let x = x0; x < x1; x += 140) out.push(...ink.line([[x, y], [x + 10, y - 90]], 2), ...ink.line([[x - 30, y - 20], [x + 60, y - 70], [x + 150, y - 30]], 1.4), ...ink.line([[x - 20, y - 60], [x + 70, y - 20], [x + 140, y - 80]], 1.2));
  return out;
}
export function drawCrater(ink: any, x: number, y: number, w: number): any[] {
  return [...ink.shape([[x - w, y], [x - w * 0.6, y - 30], [x, y - 40], [x + w * 0.6, y - 28], [x + w, y], [x + w * 0.5, y + 24], [x - w * 0.5, y + 24]], '#5E4329', 2.0), ...ink.shape(ell(x, y, w * 0.6, 14, 10), '#4E6070', 1.2, { fillAlpha: 0.7 })];
}
export function drawPoppy(ink: any, x: number, y: number, k: number): any[] {
  return [...ink.line([[x, y], [x + 4 * k, y + 90 * k]], 1.6), ...[0, 1, 2, 3].flatMap((i) => { const a = i * 1.57 + 0.4; return ink.shape(ell(x + Math.cos(a) * 18 * k, y + Math.sin(a) * 16 * k, 22 * k, 18 * k, 9), '#C8312B', 1.4); }), ...ink.dot(x, y, 8 * k, 8 * k, '#1E1A18')];
}
export function drawFlag(ink: any, x: number, y: number, k: number, cols: string[], t: number, vertical = true): any[] {
  const out = [...ink.line([[x, y], [x, y - 260 * k]], 2.2)];
  const w = 200 * k, h = 130 * k, wv = (u: number) => Math.sin(t / 5 + u * 3) * 8 * k;
  cols.forEach((c, i) => {
    const pts: Pt[] = vertical ? [[x + (w / cols.length) * i, y - 260 * k + wv(i / cols.length)], [x + (w / cols.length) * (i + 1), y - 260 * k + wv((i + 1) / cols.length)], [x + (w / cols.length) * (i + 1), y - 260 * k + h + wv((i + 1) / cols.length)], [x + (w / cols.length) * i, y - 260 * k + h + wv(i / cols.length)]]
      : [[x, y - 260 * k + (h / cols.length) * i + wv(0)], [x + w, y - 260 * k + (h / cols.length) * i + wv(1)], [x + w, y - 260 * k + (h / cols.length) * (i + 1) + wv(1)], [x, y - 260 * k + (h / cols.length) * (i + 1) + wv(0)]];
    out.push(...ink.shape(sq(pts, 0.05), c, 1.4));
  });
  return out;
}
export const FLAG: Record<string, [string[], boolean]> = { DE: [['#1E1E1E', '#F2F2F2', '#C8312B'], false], FR: [['#2A4A9A', '#F2F2F2', '#C8312B'], true], RU: [['#F2F2F2', '#2A4A9A', '#C8312B'], false], AT: [['#C8312B', '#F2F2F2', '#C8312B'], false], IT: [['#2E8B4A', '#F2F2F2', '#C8312B'], true], BE: [['#1E1E1E', '#F2C230', '#C8312B'], true], RS: [['#C8312B', '#2A4A9A', '#F2F2F2'], false] };
export const Flags: React.FC<{ list: [string, number, number, number?][] }> = ({ list }) => <InkG seed={411} draw={(ink, t) => list.flatMap(([c, x, y, k]) => drawFlag(ink, x, y, k ?? 1, FLAG[c][0], t, FLAG[c][1]))} />;

/** A stage scene in the trench (side view). */
export const TrenchBg: React.FC<{ night?: boolean; snow?: boolean; rain?: boolean }> = ({ night, snow, rain }) => (
  <>
    <rect x={-300} y={-300} width={2600} height={1700} fill={night ? '#3A4250' : snow ? '#D9DEE2' : rain ? '#8E969A' : '#C9B79A'} />
    <InkG seed={67} draw={(ink, t) => [
      ...ink.shape([[-200, 520], [300, 480], [800, 505], [1300, 470], [2100, 500], [2100, 1300], [-200, 1300]], snow ? '#E8ECEE' : MUD, 2.4),
      ...[...Array(11)].flatMap((_, i) => ink.shape(ell(-80 + i * 210, 480 + (i % 2) * 18, 100, 40, 10), snow ? '#F4F6F7' : '#C2A36E', 2.2)),
      ...drawWire(ink, -100, 2100, 420),
      ...(rain ? [...Array(60)].flatMap((_, i) => { const x = (i * 97 + t * 14) % 2100 - 100, y = (i * 173 + t * 40) % 1200 - 100; return ink.line([[x, y], [x - 8, y + 40]], 0.8, { alpha: 0.5 }); }) : []),
      ...(snow ? [...Array(50)].flatMap((_, i) => { const x = (i * 131 + Math.sin(t / 20 + i) * 30) % 2000, y = (i * 97 + t * 3) % 1100; return ink.dot(x, y, 4, 4, '#FFFFFF'); }) : []),
    ]} />
  </>
);
/** Side view of two trench lines with no man's land between (for the truce, no man's land and attacks). */
export const NoMansLand: React.FC<{ snow?: boolean; night?: boolean }> = ({ snow, night }) => (
  <>
    <rect x={-300} y={-300} width={2600} height={1700} fill={night ? '#3A4250' : snow ? '#D9DEE2' : '#BFB29A'} />
    <InkG seed={71} draw={(ink) => [
      ...ink.shape([[-200, 640], [2100, 620], [2100, 1300], [-200, 1300]], snow ? '#EEF1F2' : '#8A6A48', 2.2),
      ...ink.shape(sq([[-200, 700], [300, 690], [320, 1300], [-200, 1300]], 0.04), snow ? '#C9D0D4' : MUD, 2.0),
      ...ink.shape(sq([[1600, 690], [2100, 700], [2100, 1300], [1580, 1300]], 0.04), snow ? '#C9D0D4' : MUD, 2.0),
      ...drawCrater(ink, 700, 720, 120), ...drawCrater(ink, 1150, 760, 90), ...drawCrater(ink, 940, 680, 70),
      ...drawWire(ink, 380, 600, 700), ...drawWire(ink, 1320, 1540, 700),
    ]} />
  </>
);
/** Generic counter text (big number) with a label. */
export const Big: React.FC<{ a: PartArgs; to: number; label?: string; y?: number; c?: string; from?: number; dur?: number }> = ({ a, to, label, y = 520, c = '#F2E6CF', from = 0, dur = 50 }) => {
  const n = Math.round(interpolate(a.t, [4, 4 + dur], [from, to], Easing.out));
  return <><text x={960} y={y} textAnchor="middle" fontFamily="TagBold" fontSize={120} fill={c}>{n.toLocaleString('en-US')}</text>{label && <text x={960} y={y + 80} textAnchor="middle" fontFamily="TagBold" fontSize={40} fill={c} opacity={a.pk(10)}>{label}</text>}</>;
};
/** Calendar page. */
export const Cal: React.FC<{ a: PartArgs; top: string; big: string; x?: number; y?: number }> = ({ a, top, big, x = 960, y = 440 }) => (
  <>
    <InkG seed={421} draw={(ink) => [...ink.shape(box(x - 190, y - 220, x + 190, y + 200), '#F4ECD8', 2.4), ...ink.shape(box(x - 190, y - 220, x + 190, y - 130), '#B3261E', 2.0), ...[-120, -40, 40, 120].flatMap((d) => ink.shape(ell(x + d, y - 230, 10, 18, 8), '#555', 1.2))]} />
    <text x={x} y={y - 158} textAnchor="middle" fontFamily="TagBold" fontSize={38} fill="#F4ECD8">{top}</text>
    <text x={x} y={y + 80} textAnchor="middle" fontFamily="TagBold" fontSize={big.length > 4 ? 90 : 150} fill={INK} opacity={a.pk(2)}>{big}</text>
  </>
);
/** Newspaper. */
export const Paper: React.FC<{ a: PartArgs; head: string; sub?: string; x?: number; y?: number; rot?: number }> = ({ a, head, sub, x = 960, y = 450, rot: r = -0.03 }) => (
  <g transform={`rotate(${(r * 180) / Math.PI} ${x} ${y})`}>
    <InkG seed={431} draw={(ink) => drawPaper(ink, x, y, 760, 520, 0, 0, '#EFE8D6')} />
    <text x={x} y={y - 190} textAnchor="middle" fontFamily="TagBold" fontSize={34} fill="#555">THE DAILY NEWS</text>
    <text x={x} y={y - 90} textAnchor="middle" fontFamily="TagBold" fontSize={head.length > 18 ? 52 : 72} fill={INK} opacity={a.pk(4)}>{head}</text>
    {sub && <text x={x} y={y - 20} textAnchor="middle" fontFamily="TagBold" fontSize={34} fill="#7A4E2C" opacity={a.pk(10)}>{sub}</text>}
    <InkG seed={432} draw={(ink) => [...Array(6)].flatMap((_, i) => ink.line([[x - 320, y + 40 + i * 34], [x + 320 - (i % 3) * 60, y + 42 + i * 34]], 1, { alpha: 0.45 }))} />
  </g>
);
/** Wall clock showing a given time (hours as decimal). */
export const WallClock: React.FC<{ h: number; x?: number; y?: number; r?: number }> = ({ h, x = 960, y = 440, r = 230 }) => (
  <InkG seed={441} draw={(ink) => {
    const c: Pt = [x, y], ha = ((h % 12) / 12) * Math.PI * 2, ma = ((h % 1) * Math.PI * 2);
    return [...ink.shape(ell(x, y, r * 1.1, r * 1.1, 16), '#6B4A2B', 2.6), ...ink.shape(ell(x, y, r, r, 16), PAPER, 2.0),
      ...[...Array(12)].flatMap((_, i) => { const an = (i / 12) * Math.PI * 2; return ink.line([[x + Math.sin(an) * r * 0.86, y - Math.cos(an) * r * 0.86], [x + Math.sin(an) * r * 0.74, y - Math.cos(an) * r * 0.74]], i % 3 ? 1.2 : 2.2); }),
      ...ink.limb([c, [x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5]], [16, 6], INK, { lw: 1.4 }), ...ink.limb([c, [x + Math.sin(ma) * r * 0.78, y - Math.cos(ma) * r * 0.78]], [10, 4], INK, { lw: 1.2 }), ...ink.dot(x, y, 12, 12)];
  }} />
);
/** Name plate (for Saxe-Coburg → Windsor). */
export const Plate: React.FC<{ a: PartArgs; text: string; flip?: number }> = ({ a, text, flip = 0 }) => (
  <g transform={`translate(960 460) scale(1 ${Math.abs(Math.cos(flip * Math.PI))})`}>
    <InkG seed={451} draw={(ink) => [...ink.shape(box(-460, -110, 460, 110), BRASS, 3.0), ...ink.shape(box(-430, -84, 430, 84), '#E9C46A', 1.6)]} />
    <text y={22} textAnchor="middle" fontFamily="TagBold" fontSize={text.length > 16 ? 56 : 80} fill={INK}>{text}</text>
  </g>
);
export const darkQuiet = { bg: 'dark' as const };

/** A bullet streak from a muzzle to a target, with a dust puff where it lands (no one is hit). Repeats every `every` frames. */
export function drawTracer(ink: any, x0: number, y0: number, x1: number, y1: number, t: number, every = 18, off = 0): any[] {
  const ph = (t + off) % every, fly = 5;
  if (ph < 1 || ph > fly + 10) return [];
  if (ph <= fly) { const g = ph / fly, x = x0 + (x1 - x0) * g, y = y0 + (y1 - y0) * g, dx = (x1 - x0) / fly * 0.8, dy = (y1 - y0) / fly * 0.8; return ink.line([[x - dx, y - dy], [x, y]], 1.6, { alpha: 0.9 }); }
  const g = (ph - fly) / 10;
  return [...ink.shape(ell(x1, y1 - g * 30, 14 + g * 30, 10 + g * 20, 9), '#B8A080', 1.0, { fillAlpha: 0.85 - g * 0.7 }), ...[0, 1, 2].flatMap((i) => ink.dot(x1 + (i - 1) * 20 * (1 + g), y1 - g * 50 - i * 6, 4, 4, '#6E5A40'))];
}

/** Soldiers firing from the trench lines of <NoMansLand/>: muzzle flashes, smoke, bullet streaks and dust puffs in the craters (no one is hit). */
export const Firing: React.FC<{ a: PartArgs; side: 'left' | 'right' | 'both'; slow?: boolean }> = ({ a, side, slow }) => {
  const ev = slow ? 40 : 16;
  return (
    <InkG seed={461} draw={(ink, t) => [
      ...(side !== 'left' ? [0, 1, 2].flatMap((i) => [...drawPerson(ink, { seed: `de-fire-${i}`, x: 1660 + i * 150, y: 760 + i * 8, k: 0.42, coat: '#7A806C', trousers: '#5E6456', hat: 'stahl', pose: 'aim', rifle: true, flip: true, fireEvery: ev, fireOff: i * 5 }, t), ...drawTracer(ink, 1560 + i * 150, 600 + i * 8, 700 + i * 220, 712 + (i % 2) * 40, t, ev, i * 5)]) : []),
      ...(side !== 'right' ? [0, 1, 2].flatMap((i) => [...drawPerson(ink, { seed: `gb-fire-${i}`, x: 260 - i * 150, y: 760 + i * 8, k: 0.42, coat: '#9C8A55', trousers: '#8A7A4A', hat: 'helmet', pose: 'aim', rifle: true, fireEvery: ev, fireOff: 8 + i * 5 }, t), ...drawTracer(ink, 360 - i * 150, 600 + i * 8, 1150 + i * 140, 742 + (i % 2) * 30, t, ev, 8 + i * 5)]) : []),
    ]} />
  );
};
