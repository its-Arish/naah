/**
 * Sarov ink kit: hand-drawn backgrounds, buildings, props and cast, built on the WW1 ink engine
 * (inkline wobble, pencil pressure, off-register fills, warm ink, unique seeded faces, no line boil).
 * Everything is drawn in film pixels (1920×1080). Origin of people = between the feet.
 */
import React from 'react';
import { random } from '@engine/lib/core';
import { InkG, Chip, drawPerson, ell, sq, box, type Pt, type PersonOpt } from '../../world-war-1/src/Ink';

export { InkG, Chip, ell, sq, box };
export type { Pt, PersonOpt };
export const INK = '#261C16', PAPER = '#F6F1E4', RED = '#B3261E', GOLD = '#F2C94C', NIGHT = '#141A26';

/* ------------------------------------------------------------------ skies and ground (plain SVG under the ink) */
export const Sky: React.FC<{ kind?: 'day' | 'dusk' | 'night' | 'grey' | 'dawn' }> = ({ kind = 'day' }) => {
  const g = { day: ['#9CC7E2', '#E6F1F4'], dusk: ['#E7A672', '#F6DDB0'], night: ['#0F1626', '#2A3552'], grey: ['#A9B2B8', '#D9DDDA'], dawn: ['#C9B8D8', '#F4E2C8'] }[kind];
  const id = 'sk_' + kind;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={g[0]} /><stop offset="1" stopColor={g[1]} /></linearGradient></defs>
      <rect x={-400} y={-400} width={2800} height={1900} fill={`url(#${id})`} />
      {kind === 'night' && [...Array(70)].map((_, i) => <circle key={i} cx={random('sx' + i) * 1920} cy={random('sy' + i) * 560} r={1.2 + random('sr' + i) * 2} fill="#F4F2E0" opacity={0.35 + 0.6 * random('so' + i)} />)}
    </g>
  );
};
export const Room: React.FC<{ wall?: string; floor?: string; dark?: boolean; y?: number }> = ({ wall = '#D9CBA8', floor = '#8A6A48', dark, y = 760 }) => (
  <g>
    <rect x={-400} y={-400} width={2800} height={y + 400} fill={dark ? '#2B2F38' : wall} />
    <rect x={-400} y={y} width={2800} height={800} fill={dark ? '#1E2128' : floor} />
    <rect x={-400} y={y - 14} width={2800} height={14} fill={dark ? '#17191F' : '#6B5238'} />
  </g>
);
export const Dim: React.FC<{ o?: number; c?: string }> = ({ o = 0.35, c = '#0E1118' }) => <rect x={-400} y={-400} width={2800} height={1900} fill={c} opacity={o} />;

/* ------------------------------------------------------------------ nature */
export function pine(ink: any, x: number, y: number, k: number, col = '#3E6B3A'): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  const out = [...ink.shape(box(x - 9 * k, y - 26 * k, x + 9 * k, y + 4 * k), '#5A4030', 1.4)];
  [[0, 110], [-70, 88], [-130, 64], [-182, 40]].forEach(([dy, w]) => out.push(...ink.shape(S([[-w, dy - 20], [0, dy - 120], [w, dy - 20]]), col, 1.8)));
  return out;
}
export function hills(ink: any, y: number, col: string, amp = 50, seed = 1): any[] {
  const pts: Pt[] = [[-300, 1200]];
  for (let i = 0; i <= 14; i++) pts.push([-300 + i * 190, y - amp * (0.5 + 0.5 * Math.sin(i * 1.7 + seed))]);
  pts.push([2300, 1200]);
  return ink.shape(pts, col, 1.6);
}
export function ground(ink: any, y: number, col: string): any[] {
  return ink.shape([[-300, y + 6], [400, y - 4], [1000, y + 8], [1600, y - 6], [2300, y + 4], [2300, 1400], [-300, 1400]], col, 1.8);
}
export function forestRow(ink: any, y: number, n: number, k: number, col: string, seed = 0): any[] {
  return [...Array(n)].flatMap((_, i) => pine(ink, -80 + i * (2080 / n) + ((i * 37 + seed * 13) % 60), y + ((i * 17 + seed) % 22), k * (0.85 + ((i * 7 + seed) % 5) * 0.06), col));
}
export function river(ink: any, y: number): any[] {
  return ink.shape([[-300, y + 120], [300, y + 50], [700, y + 150], [1100, y + 70], [1600, y + 20], [2300, y + 60], [2300, y + 130], [1600, y + 90], [1150, y + 140], [700, y + 210], [300, y + 120], [-300, y + 200]], '#6FA8C8', 2.0);
}
export function rock(ink: any, x: number, y: number, k = 1): any[] {
  return ink.shape(sq([[x - 190 * k, y], [x - 160 * k, y - 90 * k], [x - 30 * k, y - 130 * k], [x + 120 * k, y - 100 * k], [x + 190 * k, y - 20 * k], [x + 200 * k, y]], 0.2), '#8A8E96', 2.2);
}

/* ------------------------------------------------------------------ buildings */
export function church(ink: any, x: number, y: number, k = 1, o: { dome?: string; wall?: string; lit?: boolean } = {}): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  const wall = o.wall ?? '#F2EDE2', dome = o.dome ?? '#D9A93C';
  const out = [
    ...ink.shape(sq(S([[-150, 0], [-150, -220], [150, -220], [150, 0]]), 0.04), wall, 2.2),
    ...ink.shape(sq(S([[-60, -220], [-60, -330], [60, -330], [60, -220]]), 0.05), wall, 2.0),
    ...ink.shape(S([[-72, -330], [-90, -380], [-60, -440], [0, -500], [60, -440], [90, -380], [72, -330]]), dome, 2.2),
    ...ink.line(S([[0, -500], [0, -570]]), 2.2), ...ink.line(S([[-22, -545], [22, -545]]), 2.0),
    ...ink.shape(sq(S([[-30, 0], [-30, -110], [0, -140], [30, -110], [30, 0]]), 0.1), '#4A3424', 1.8),
  ];
  [[-105, -150], [75, -150], [-20, -300]].forEach(([a, b]) => out.push(...ink.shape(sq(S([[a, b], [a + 30, b], [a + 30, b + 60], [a, b + 60]]), 0.1), o.lit ? '#FFD98A' : '#7FA6C2', 1.4)));
  return out;
}
export function monastery(ink: any, x: number, y: number, k = 1, o: { dome?: string; wall?: string; n?: number; closed?: boolean; lit?: boolean } = {}): any[] {
  const n = o.n ?? 5;
  const spots: [number, number][] = [[0, 1.05], [-260, 0.72], [260, 0.72], [-470, 0.55], [470, 0.55]];
  const out: any[] = [];
  [...spots].slice(0, n).sort((a, b) => a[1] - b[1]).forEach(([dx, s]) => out.push(...church(ink, x + dx * k, y - 20 * k, k * s, o)));
  out.push(...ink.shape(sq([[x - 640 * k, y], [x - 640 * k, y - 80 * k], [x + 640 * k, y - 80 * k], [x + 640 * k, y]], 0.02), o.wall ?? '#EAE3D4', 2.2));
  for (let i = 0; i < 24; i++) out.push(...ink.shape(box(x - 630 * k + i * 54 * k, y - 104 * k, x - 600 * k + i * 54 * k, y - 80 * k), o.wall ?? '#EAE3D4', 1.2));
  out.push(...ink.shape(sq([[x - 60 * k, y], [x - 60 * k, y - 70 * k], [x, y - 110 * k], [x + 60 * k, y - 70 * k], [x + 60 * k, y]], 0.1), '#4A3424', 2.0));
  if (o.closed) out.push(...ink.line([[x - 64 * k, y - 96 * k], [x + 64 * k, y - 6 * k]], 5), ...ink.line([[x + 64 * k, y - 96 * k], [x - 64 * k, y - 6 * k]], 5));
  return out;
}
export function block(ink: any, x: number, y: number, w: number, h: number, col: string, t = 0, o: { lit?: number; seed?: number; roof?: string } = {}): any[] {
  const out = [...ink.shape(box(x, y - h, x + w, y), col, 2.0)];
  if (o.roof) out.push(...ink.shape([[x - 12, y - h], [x + w / 2, y - h - 70], [x + w + 12, y - h]], o.roof, 2.0));
  const cols = Math.max(1, Math.floor((w - 30) / 62)), rows = Math.max(1, Math.floor((h - 40) / 78));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = ((r * 7 + c * 13 + (o.seed ?? 0)) % 10) < (o.lit ?? 5);
    out.push(...ink.shape(box(x + 22 + c * 62, y - h + 26 + r * 78, x + 58 + c * 62, y - h + 76 + r * 78), lit ? '#FFD98A' : '#6E8496', 1.1));
  }
  return out;
}
export function chimney(ink: any, x: number, y: number, h: number, t: number, smoke = true): any[] {
  const out = [...ink.shape(box(x, y - h, x + 44, y), '#8A8F96', 1.8)];
  if (smoke) for (let i = 0; i < 4; i++) {
    const p = ((t / 70 + i / 4) % 1);
    out.push(...ink.shape(ell(x + 22 + Math.sin(p * 6 + i) * 18 + p * 60, y - h - 30 - p * 240, 22 + p * 46, 18 + p * 34, 10), '#C9CDD2', 1.0));
  }
  return out;
}
export function fence(ink: any, y: number, x0 = -200, x1 = 2120, open = 0): any[] {
  const out: any[] = [];
  for (let x = x0; x <= x1; x += 110) {
    if (open && x > 1180 && x < 1480) continue;
    out.push(...ink.shape(box(x, y - 280, x + 14, y), '#6A7078', 1.2));
  }
  for (let r = 0; r < 5; r++) out.push(...ink.line([[x0, y - 250 + r * 52], [open ? 1180 : x1, y - 250 + r * 52]], 1.1), ...(open ? ink.line([[1480, y - 250 + r * 52], [x1, y - 250 + r * 52]], 1.1) : []));
  for (let x = x0; x < x1; x += 34) out.push(...ink.line([[x, y - 296], [x + 14, y - 280], [x + 28, y - 296]], 0.9));
  return out;
}
export function tower(ink: any, x: number, y: number, k = 1, lamp = false): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  const out = [...ink.line(S([[-60, 0], [-30, -300]]), 2.4), ...ink.line(S([[60, 0], [30, -300]]), 2.4), ...ink.line(S([[-50, -100], [40, -200]]), 1.6), ...ink.line(S([[50, -100], [-40, -200]]), 1.6),
    ...ink.shape(sq(S([[-70, -300], [70, -300], [70, -390], [-70, -390]]), 0.05), '#8A6A4A', 2.0), ...ink.shape(sq(S([[-48, -372], [48, -372], [48, -330], [-48, -330]]), 0.05), lamp ? '#FFE7A0' : '#2A2A30', 1.4),
    ...ink.shape(S([[-92, -390], [0, -450], [92, -390]]), '#5A4A3A', 2.0)];
  return out;
}
export function gateSign(ink: any, x: number, y: number, w = 300): any[] {
  return [...ink.shape(box(x - 12, y - 220, x + 12, y), '#6A5A48', 1.6), ...ink.shape(box(x + w - 12, y - 220, x + w + 12, y), '#6A5A48', 1.6), ...ink.shape(sq([[x - 20, y - 250], [x + w + 20, y - 252], [x + w + 22, y - 180], [x - 22, y - 178]], 0.06), '#F2EAD4', 2.0)];
}
export function hospital(ink: any, x: number, y: number, k = 1, lit = 4): any[] {
  const out = block(ink, x, y, 520 * k, 330 * k, '#EDEBE4', 0, { lit, seed: 3 });
  out.push(...ink.shape(box(x + 230 * k, y - 120 * k, x + 290 * k, y), '#6B4A2B', 1.6));
  const cx = x + 260 * k, cy = y - 380 * k;
  out.push(...ink.shape(sq([[cx - 46, cy - 16], [cx + 46, cy - 16], [cx + 46, cy + 16], [cx - 46, cy + 16]], 0.05), RED, 1.4), ...ink.shape(sq([[cx - 16, cy - 46], [cx + 16, cy - 46], [cx + 16, cy + 46], [cx - 16, cy + 46]], 0.05), RED, 1.4));
  return out;
}

/* ------------------------------------------------------------------ props */
export function desk(ink: any, x: number, y: number, w = 520, col = '#7A5235'): any[] {
  return [...ink.shape(box(x - w / 2, y - 26, x + w / 2, y), col, 2.0), ...ink.shape(box(x - w / 2 + 20, y, x - w / 2 + 44, y + 180), col, 1.6), ...ink.shape(box(x + w / 2 - 44, y, x + w / 2 - 20, y + 180), col, 1.6)];
}
export function paper(ink: any, x: number, y: number, w: number, h: number, a = 0, lines = 6, col = '#F3EAD2', stamp = false): any[] {
  const c = Math.cos(a), s = Math.sin(a), R = (p: Pt): Pt => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c];
  const out = [...ink.shape(sq([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map((p) => R(p as Pt)), 0.04), col, 1.6)];
  for (let i = 0; i < lines; i++) out.push(...ink.line([R([-w / 2 + 24, -h / 2 + 34 + i * (h - 60) / Math.max(1, lines)]), R([w / 2 - 24 - (i % 3) * 30, -h / 2 + 34 + i * (h - 60) / Math.max(1, lines)])], 0.8));
  if (stamp) out.push(...ink.shape(ell(...R([w / 4, h / 3]), 34, 22, 12), 'none', 1.0), ...ink.dot(...R([w / 4, h / 3]), 30, 20, RED + '80'));
  return out;
}
export function candle(ink: any, x: number, y: number, t: number, k = 1): any[] {
  const fl = Math.sin(t / 3 + x) * 2;
  return [...ink.shape(box(x - 10 * k, y - 70 * k, x + 10 * k, y), '#F4EEDC', 1.2), ...ink.shape([[x - 8 * k, y - 74 * k], [x + fl, y - 112 * k], [x + 8 * k, y - 74 * k]], '#F5B640', 1.0), ...ink.dot(x, y - 82 * k, 4 * k, 6 * k, '#FFF1B0')];
}
export function clock(ink: any, x: number, y: number, r: number, h: number, m: number): any[] {
  const out = [...ink.shape(ell(x, y, r, r, 22), '#F6F1E4', 2.4)];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; out.push(...ink.line([[x + Math.sin(a) * r * 0.8, y - Math.cos(a) * r * 0.8], [x + Math.sin(a) * r * 0.9, y - Math.cos(a) * r * 0.9]], 1.2)); }
  const ha = (h % 12 + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
  out.push(...ink.line([[x, y], [x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5]], 3.2), ...ink.line([[x, y], [x + Math.sin(ma) * r * 0.75, y - Math.cos(ma) * r * 0.75]], 2.2));
  return out;
}
export function calendar(ink: any, x: number, y: number, flip = 0): any[] {
  const out = [...ink.shape(box(x - 130, y - 160, x + 130, y + 160), '#F6F1E4', 2.0), ...ink.shape(box(x - 130, y - 160, x + 130, y - 96), RED, 1.6)];
  [-70, 0, 70].forEach((dx) => out.push(...ink.line([[x + dx, y - 176], [x + dx, y - 146]], 2)));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) out.push(...ink.dot(x - 92 + c * 46, y - 50 + r * 52, 7, 7, (r * 5 + c) % 7 === 3 ? RED : '#8A7A5A'));
  if (flip > 0.05 && flip < 0.95) out.push(...ink.shape([[x - 130, y - 96], [x + 130, y - 96], [x + 130 - 40 * flip, y - 96 - 200 * Math.sin(flip * Math.PI)], [x - 130 + 40 * flip, y - 96 - 200 * Math.sin(flip * Math.PI)]], '#EFE6CF', 1.4));
  return out;
}
export function board(ink: any, x: number, y: number, w: number, h: number, col = '#B98B5A'): any[] {
  return [...ink.shape(box(x - w / 2 - 16, y - h / 2 - 16, x + w / 2 + 16, y + h / 2 + 16), '#6B4A2B', 2.0), ...ink.shape(box(x - w / 2, y - h / 2, x + w / 2, y + h / 2), col, 1.4)];
}
export function blackboard(ink: any, x: number, y: number, w: number, h: number): any[] {
  return board(ink, x, y, w, h, '#2F4A3C');
}
export function lamp(ink: any, x: number, y: number, on = true): any[] {
  return [...ink.line([[x, y], [x, y - 120]], 2.0), ...ink.shape([[x - 60, y - 120], [x + 60, y - 120], [x + 30, y - 180], [x - 30, y - 180]], '#2F5A3A', 1.8), ...(on ? ink.shape([[x - 60, y - 120], [x + 60, y - 120], [x + 160, y + 60], [x - 160, y + 60]], '#FFE9A060', 0.1) : [])];
}
export function streetLamp(ink: any, x: number, y: number): any[] {
  return [...ink.shape(box(x - 8, y - 460, x + 8, y), '#3A3A40', 1.4), ...ink.shape([[x - 40, y - 460], [x + 40, y - 460], [x + 24, y - 500], [x - 24, y - 500]], '#3A3A40', 1.4), ...ink.shape([[x - 40, y - 460], [x + 40, y - 460], [x + 220, y], [x - 220, y]], '#FFE9A040', 0.1)];
}
export function plane(ink: any, x: number, y: number, k: number, t: number, col = '#C9CED3'): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [
    ...ink.shape(sq(S([[-260, -20], [180, -26], [240, -6], [190, 18], [-250, 20]]), 0.05), col, 2.2),
    ...ink.shape(S([[-40, -10], [-120, -150], [-70, -150], [60, -12]]), col, 2.0),
    ...ink.shape(S([[-40, 12], [-110, 120], [-64, 120], [50, 14]]), '#B4BAC0', 2.0),
    ...ink.shape(S([[-230, -16], [-280, -110], [-240, -110], [-190, -18]]), col, 1.8),
    ...[-80, 20].flatMap((ex) => [...ink.shape(ell(...S([[ex, -60]])[0], 34 * k, 16 * k, 10), '#9AA0A6', 1.4), ...ink.line(S([[ex + 34, -60 - 30 * Math.sin(t)], [ex + 34, -60 + 30 * Math.sin(t)]]), 1.6)]),
    ...[-170, -120, -70, -20, 30, 80, 130].map((wx) => ink.dot(...S([[wx, -6]])[0], 6 * k, 6 * k, '#7FA6C2')).flat(),
  ];
}
export function bomb(ink: any, x: number, y: number, k: number, col = '#5E6650'): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [...ink.shape(sq(S([[-380, -90], [220, -120], [330, -60], [340, 0], [330, 60], [220, 120], [-380, 90]]), 0.08), col, 2.6),
    ...ink.shape(S([[-370, -80], [-470, -170], [-470, 170], [-370, 80]]), '#4E5644', 2.2), ...ink.line(S([[-120, -104], [-120, 104]]), 1.2), ...ink.line(S([[60, -116], [60, 116]]), 1.2)];
}
export function missile(ink: any, x: number, y: number, k: number, a = 0): any[] {
  const c = Math.cos(a), s = Math.sin(a), S = (p: Pt[]) => p.map(([u, v]) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k] as Pt);
  return [...ink.shape(sq(S([[-200, -22], [150, -22], [220, 0], [150, 22], [-200, 22]]), 0.06), '#D8DCE0', 2.0), ...ink.shape(S([[-40, -18], [-90, -90], [-60, -90], [20, -18]]), '#BFC4C9', 1.6), ...ink.shape(S([[-200, -18], [-240, -70], [-215, -70], [-170, -18]]), '#BFC4C9', 1.6), ...ink.shape(S([[-200, 0], [-230, 26], [-200, 22]]), '#BFC4C9', 1.2)];
}
export function platform(ink: any, x: number, y: number, k = 1): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [...ink.shape(sq(S([[-260, 0], [260, 0], [240, 50], [-240, 50]]), 0.05), '#6A6E74', 2.0), ...[-200, -60, 80, 210].flatMap((lx) => ink.shape(box(x + (lx - 12) * k, y + 40 * k, x + (lx + 12) * k, y + 180 * k), '#55595E', 1.4)),
    ...ink.shape(box(x - 200 * k, y - 140 * k, x - 20 * k, y), '#9AA0A6', 1.8), ...ink.line(S([[100, 0], [100, -220]]), 2.0), ...ink.line(S([[100, -220], [200, -120]]), 1.6)];
}
export function sea(ink: any, y: number, t: number, col = '#3E6E8E'): any[] {
  const out = [...ink.shape([[-300, y], [2300, y], [2300, 1400], [-300, 1400]], col, 1.2)];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    const x = -200 + i * 260 + ((t * (0.6 + r * 0.2) + r * 90) % 260), yy = y + 40 + r * 70;
    out.push(...ink.line([[x, yy], [x + 40, yy - 12], [x + 80, yy]], 1.0));
  }
  return out;
}
export function bear(ink: any, x: number, y: number, k: number, t: number, flip = false): any[] {
  const fx = flip ? -1 : 1, S = (p: Pt[]) => p.map(([a, b]) => [x + a * k * fx, y + b * k] as Pt);
  const out: any[] = [];
  [-90, -40, 50, 100].forEach((lx, i) => out.push(...ink.limb(S([[lx, -70], [lx + Math.sin(t / 6 + i) * 8, -10]]), [26 * k, 22 * k], '#5E3E24')));
  out.push(...ink.shape(ell(...S([[0, -110]])[0], 150 * k, 90 * k, 18), '#7A5230', 2.4));
  out.push(...ink.shape(ell(...S([[150, -170]])[0], 64 * k, 58 * k, 16), '#7A5230', 2.2), ...ink.shape(ell(...S([[118, -222]])[0], 18 * k, 18 * k, 8), '#7A5230', 1.4), ...ink.shape(ell(...S([[178, -224]])[0], 18 * k, 18 * k, 8), '#7A5230', 1.4));
  out.push(...ink.shape(ell(...S([[196, -156]])[0], 30 * k, 22 * k, 10), '#C9A27A', 1.4), ...ink.dot(...S([[222, -164]])[0], 9 * k, 7 * k, INK), ...ink.dot(...S([[166, -186]])[0], 6 * k, 6 * k, INK));
  return out;
}
export function bread(ink: any, x: number, y: number, k = 1): any[] {
  return [...ink.shape(ell(x, y, 44 * k, 26 * k, 12), '#D9A050', 1.6), ...ink.line([[x - 18 * k, y - 10 * k], [x - 8 * k, y + 6 * k]], 0.8), ...ink.line([[x + 4 * k, y - 12 * k], [x + 14 * k, y + 4 * k]], 0.8)];
}
export function envelope(ink: any, x: number, y: number, k = 1, a = 0): any[] {
  const c = Math.cos(a), s = Math.sin(a), R = (p: Pt): Pt => [x + (p[0] * c - p[1] * s) * k, y + (p[0] * s + p[1] * c) * k];
  return [...ink.shape([[-80, -50], [80, -50], [80, 50], [-80, 50]].map((p) => R(p as Pt)), '#FBF6EA', 1.6), ...ink.line([R([-80, -50]), R([0, 10]), R([80, -50])], 1.2)];
}
export function flagPole(ink: any, x: number, y: number, h: number, low: number, col: string, t: number): any[] {
  const top = y - h + low * (h - 140);
  return [...ink.shape(box(x - 6, y - h, x + 6, y), '#8A8F96', 1.2), ...ink.shape([[x + 6, top], [x + 190 + Math.sin(t / 8) * 10, top + 10 + Math.sin(t / 6) * 8], [x + 186 + Math.sin(t / 7) * 10, top + 120], [x + 6, top + 110]], col, 1.8)];
}
export function weatherStation(ink: any, x: number, y: number, t: number): any[] {
  return [...ink.shape(box(x - 90, y - 210, x + 90, y - 90), '#F4F2EC', 2.0), ...[0, 1, 2, 3].flatMap((i) => ink.line([[x - 80, y - 190 + i * 26], [x + 80, y - 190 + i * 26]], 0.8)), ...ink.line([[x - 70, y - 90], [x - 70, y]], 2), ...ink.line([[x + 70, y - 90], [x + 70, y]], 2),
    ...ink.line([[x + 240, y], [x + 240, y - 420]], 2.2), ...[0, 1, 2].flatMap((i) => { const a = t / 6 + i * 2.1; return ink.shape(ell(x + 240 + Math.cos(a) * 50, y - 420 + Math.sin(a) * 14, 16, 12, 8), '#D8DCE0', 1.2); })];
}
export function geiger(ink: any, x: number, y: number, t: number, k = 1): any[] {
  const n = Math.sin(t / 2.3) * 0.6 + Math.sin(t / 0.9) * 0.3;
  return [...ink.shape(box(x - 90 * k, y - 60 * k, x + 90 * k, y + 60 * k), '#E2C64A', 2.0), ...ink.shape(box(x - 64 * k, y - 44 * k, x + 64 * k, y + 6 * k), '#F6F1E4', 1.4), ...ink.line([[x, y + 4 * k], [x + Math.sin(n) * 50 * k, y - 34 * k]], 1.8), ...ink.limb([[x + 90 * k, y], [x + 170 * k, y + 50 * k], [x + 220 * k, y + 20 * k]], [10 * k, 10 * k, 10 * k], '#3A3A40')];
}
export function stack(ink: any, x: number, y: number, n: number, glow = 0): any[] {
  const out = [...ink.shape(box(x - 340, y - 20, x + 340, y + 22), '#5A5A64', 2.0), ...ink.shape(box(x - 300, y + 22, x - 272, y + 220), '#4A4A54', 1.4), ...ink.shape(box(x + 272, y + 22, x + 300, y + 220), '#4A4A54', 1.4)];
  for (let i = 0; i < n; i++) out.push(...ink.shape(ell(x, y - 30 - i * 24, 150 - i * 4, 22, 14), i % 2 ? '#8A8F96' : '#A3A9AE', 1.4));
  if (glow > 0) out.push(...ink.shape(ell(x, y - 30 - n * 12, 320 * glow, 220 * glow, 20), '#BFE4FF40', 0.1));
  return out;
}
export function radio(ink: any, x: number, y: number): any[] {
  return [...ink.shape(sq([[x - 140, y], [x - 140, y - 150], [x - 100, y - 200], [x + 100, y - 200], [x + 140, y - 150], [x + 140, y]], 0.05), '#8A5A34', 2.0), ...ink.shape(ell(x - 50, y - 100, 50, 50, 14), '#C9B07A', 1.4), ...ink.shape(box(x + 30, y - 140, x + 100, y - 60), '#F2E6C0', 1.2)];
}
export function phone(ink: any, x: number, y: number): any[] {
  return [...ink.shape(sq([[x - 70, y], [x - 60, y - 60], [x + 60, y - 60], [x + 70, y]], 0.08), '#2A2A30', 1.8), ...ink.limb([[x - 70, y - 70], [x, y - 90], [x + 70, y - 70]], [16, 12, 16], '#2A2A30')];
}
export function car40s(ink: any, x: number, y: number, k: number, t: number, col = '#3A4A3A'): any[] {
  const S = (p: Pt[]) => p.map(([a, b]) => [x + a * k, y + b * k] as Pt);
  return [...ink.shape(sq(S([[-230, -40], [-200, -110], [-90, -120], [-40, -190], [120, -190], [170, -120], [240, -100], [250, -40]]), 0.1), col, 2.2),
    ...ink.shape(sq(S([[-30, -180], [110, -180], [150, -124], [-70, -124]]), 0.1), '#9CC3DA', 1.4),
    ...[-140, 150].flatMap((wx) => [...ink.shape(ell(...S([[wx, -36]])[0], 46 * k, 46 * k, 14), '#2A2A30', 1.8), ...ink.line([S([[wx, -36]])[0], [x + (wx + Math.cos(t / 3) * 30) * k, y + (-36 + Math.sin(t / 3) * 30) * k]], 1.0)])];
}

/* ------------------------------------------------------------------ cast (unique faces from seeds) */
export const MONK = (seed: string): PersonOpt => ({ seed, x: 0, y: 0, coat: '#24222A', trousers: '#24222A', dress: true, hat: 'none', traits: { tache: 'beard', hairCol: '#D9D4C8' } as any });
export const PEASANT = (seed: string, i: number): PersonOpt => ({ seed, x: 0, y: 0, coat: ['#8A6A4A', '#5A6A8A', '#8A4A3A', '#6A7A4A', '#7A5A6A'][i % 5], trousers: '#4A3A2E', hat: (['flatcap', 'none', 'bonnet', 'none', 'slouch'] as const)[i % 5], dress: i % 3 === 2 });
export const SOLDIER = (seed: string): PersonOpt => ({ seed, x: 0, y: 0, coat: '#5E6B45', trousers: '#4E5A3A', hat: 'cap', hatCol: '#4E5A3A', rifle: true, belt: true });
export const OFFICER = (seed: string): PersonOpt => ({ seed, x: 0, y: 0, coat: '#4A5A3A', trousers: '#2E3442', hat: 'cap', hatCol: '#2A3A6A', belt: true });
export const SCI = (seed: string, woman = false): PersonOpt => ({ seed, x: 0, y: 0, coat: '#EEF1F3', trousers: '#3A3A48', hat: 'none', dress: woman });
export const OFFICIAL = (seed: string): PersonOpt => ({ seed, x: 0, y: 0, coat: '#4A4E58', trousers: '#2E3038', hat: 'none' });
export const DOCTOR = (seed: string, woman = false): PersonOpt => ({ seed, x: 0, y: 0, coat: '#F4F6F6', trousers: '#5A7A8A', hat: woman ? 'nurse' : 'none', dress: woman });
export const FIRE = (seed: string): PersonOpt => ({ seed, x: 0, y: 0, coat: '#3A3A42', trousers: '#2E2E34', hat: 'helmet', hatCol: '#B8372E' });
export const TOWNS = (seed: string, i: number): PersonOpt => ({ seed, x: 0, y: 0, coat: ['#3A5A8A', '#8A4A3A', '#4A7A5A', '#7A6A3A', '#6A4A7A'][i % 5], trousers: '#3A3A44', hat: 'none', dress: i % 2 === 1 });

/** A person at (x,y) with size k. */
export const P = (ink: any, o: PersonOpt, x: number, y: number, k: number, t: number, extra: Partial<PersonOpt> = {}) => drawPerson(ink, { ...o, ...extra, x, y, k }, t);
/** Labelled silhouette of a real person (studio rule): no likeness, a name chip. */
export const SILS: Record<string, Partial<PersonOpt>> = {
  theodosius: { seed: 'theodosius-1664', dress: true, hat: 'none', traits: { tache: 'beard' } as any },
  prokhor: { seed: 'prokhor-1778', hat: 'none', traits: { tache: 'none', hair: 'wavy' } as any },
  director: { seed: 'vniief-director', hat: 'none', traits: { tache: 'none', hair: 'crop' } as any },
  seraphim: { seed: 'seraphim-sarov', dress: true, hat: 'none', traits: { tache: 'beard', hair: 'scruffy' } as any },
  nicholas: { seed: 'nicholas-ii', hat: 'kepi', traits: { tache: 'beard' } as any, medals: true },
  alexandra: { seed: 'alexandra', hat: 'bonnet', dress: true },
  stalin: { seed: 'stalin-1945', hat: 'none', traits: { tache: 'walrus', hair: 'slick' } as any },
  beria: { seed: 'beria-1945', hat: 'none', traits: { tache: 'none', hair: 'bald' } as any },
  khariton: { seed: 'khariton', hat: 'none', traits: { tache: 'none', hair: 'crop' } as any },
  sakharov: { seed: 'sakharov', hat: 'none', traits: { tache: 'none', hair: 'bald' } as any },
  zakharov: { seed: 'zakharov-1997', hat: 'none', traits: { tache: 'none', hair: 'crop' } as any },
  putin: { seed: 'putin-2019', hat: 'none', traits: { tache: 'none', hair: 'crop' } as any },
};
export const sil = (ink: any, who: string, x: number, y: number, k: number, t: number, pose: any = 'stand', flip = false, col = '#2E2A30') => drawPerson(ink, { ...(SILS[who] as any), x, y, k, pose, flip, sil: col }, t);
export function ink_moon(ink: any, x = 1500, y = 180): any[] { return [...ink.shape(ell(x, y, 62, 62, 16), '#F4EFCF', 1.6), ...ink.dot(x - 18, y - 10, 10, 8, '#DDD6B0'), ...ink.dot(x + 20, y + 16, 7, 6, '#DDD6B0')]; }
