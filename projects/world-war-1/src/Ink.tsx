/**
 * Hand-drawn toolkit for the World War One film. Every character and prop goes through the ink engine
 * (hand-drawn-toon skill) and every person gets a unique face (engine/lib/inkface.ts): hair, nose, brows,
 * moustache and jaw come from their seed, drawn as strokes like an artist would, never ovals.
 * Real people are labelled silhouettes (repo rule): dark fill, their hat/moustache shape, a name chip.
 */
import React from 'react';
import '@engine/lib/inkline.js';
import { useCurrentFrame, onTwos, springPop } from '@engine/lib/core';
import { drawHead, faceTraits, type Traits } from '@engine/lib/inkface';

export const IL: any = (globalThis as any).Inkline;
export type Pt = [number, number];
export type Ink = any;
export const INK = '#261C16', PAPER = '#F6F1E4', BRASS = '#D9A93C', MUD = '#7B5B3A', MUD_D = '#5E4329', SIL = '#2E2A30';
export const ell = (cx: number, cy: number, rx: number, ry: number, n = 12): Pt[] => IL.ell(cx, cy, rx, ry, n);
export const rot = (c: Pt, p: Pt, a: number): Pt => [c[0] + (p[0] - c[0]) * Math.cos(a) - (p[1] - c[1]) * Math.sin(a), c[1] + (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)];
export const curve = (a: Pt, c: Pt, b: Pt, n = 8): Pt[] => [...Array(n)].map((_, i) => { const t = i / (n - 1), u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });

/** Keep corners square through the ink smoothing: adds two close points around every vertex. */
export const sq = (pts: Pt[], d = 0.07): Pt[] => pts.flatMap((v, i) => {
  const p = pts[(i - 1 + pts.length) % pts.length], n = pts[(i + 1) % pts.length];
  return [[v[0] + (p[0] - v[0]) * d, v[1] + (p[1] - v[1]) * d], v, [v[0] + (n[0] - v[0]) * d, v[1] + (n[1] - v[1]) * d]] as Pt[];
});
export const box = (x0: number, y0: number, x1: number, y1: number, j = 3): Pt[] => sq([[x0, y0 + j], [x1 - j, y0], [x1, y1 - j], [x0 + j, y1]]);

/** Ink drawing as SVG paths. `draw` gets the ink api and the on-twos local frame. */
export const InkG: React.FC<{ seed: number; draw: (ink: Ink, f: number) => any[]; scale?: number; at?: number }> = ({ seed, draw, scale = 2.4 }) => {
  const f = useCurrentFrame();
  const ink = IL.svg({ seed, boilEvery: 1e9, scale }); // no line boil: it read as blinking (creator, Dec 2026); lines keep their hand-drawn wobble but hold still
  ink.frame(f);
  const specs = draw(ink, onTwos(f));
  return <g>{specs.map((p: any, i: number) => <path key={i} d={p.d} fill={p.fill} fillOpacity={p.opacity} fillRule={p.fillRule} />)}</g>;
};

/** Paper grain over the frame (rule 8). */
export const Grain: React.FC = () => (
  <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <filter id="ww1grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={4} /><feColorMatrix values="0 0 0 0 0.31  0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0.55 0" /></filter>
    <rect width={1920} height={1080} filter="url(#ww1grain)" opacity={0.32} />
  </svg>
);

/** Hand-lettered label chip (for names on silhouettes, places, dates). */
export const Chip: React.FC<{ x: number; y: number; text: string; k?: number; size?: number; bg?: string; c?: string; rot?: number }> = ({ x, y, text, k = 1, size = 34, bg = PAPER, c = INK, rot = -2 }) => {
  if (k <= 0) return null;
  const w = text.length * size * 0.56 + 40, h = size * 1.5;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
      <InkG seed={text.length * 7 + 3} draw={(ink) => ink.shape(sq([[-w / 2, -h / 2 + 3], [w / 2 - 2, -h / 2], [w / 2 + 3, h / 2 - 2], [-w / 2 + 2, h / 2 + 2]], 0.12), bg, 1.6)} />
      <text y={size * 0.34} textAnchor="middle" fontFamily="Patrick Hand, TagBold, cursive" fontSize={size} fill={c}>{text}</text>
    </g>
  );
};

/* ------------------------------------------------------------------ people */
export type Hat = 'none' | 'helmet' | 'cap' | 'kepi' | 'pickel' | 'top' | 'plume' | 'bowler' | 'crown' | 'fez' | 'flatcap' | 'bonnet' | 'stahl' | 'slouch' | 'adrian' | 'nurse';
export type Pose = 'stand' | 'point' | 'cheer' | 'walk' | 'run' | 'wave' | 'throw' | 'think' | 'shock' | 'salute' | 'watch' | 'dig' | 'sit' | 'aim' | 'shake' | 'march';
export type PersonOpt = {
  seed: string; x: number; y: number; k?: number; flip?: boolean; pose?: Pose; at?: number;
  coat?: string; trousers?: string; hat?: Hat; hatCol?: string; mouth?: 'shut' | 'open' | 'grin' | 'worried';
  look?: Pt; sil?: boolean | string; traits?: Partial<Traits>; dress?: boolean; medals?: boolean; belt?: boolean; blink?: boolean;
  rifle?: boolean; fireEvery?: number; fireOff?: number;
};
const POSES: Record<Pose, { l: [number, number]; r: [number, number]; legs?: [number, number] }> = {
  //            near arm [shoulder angle, elbow bend], far arm, legs [near, far] swing (radians from down)
  stand: { l: [0.18, 0.2], r: [-0.18, -0.2] },
  point: { l: [2.0, 0.1], r: [-0.2, -0.3] },
  cheer: { l: [2.7, 0.3], r: [-2.7, -0.3] },
  wave: { l: [2.6, 0.9], r: [-0.2, -0.2] },
  walk: { l: [0.5, 0.3], r: [-0.5, -0.3], legs: [0.35, -0.35] },
  run: { l: [1.0, 1.2], r: [-0.9, -1.2], legs: [0.6, -0.55] },
  throw: { l: [2.4, -0.9], r: [-0.6, -0.4], legs: [0.3, -0.2] },
  think: { l: [0.6, 2.3], r: [-0.3, -0.4] },
  shock: { l: [2.3, 1.0], r: [-2.3, -1.0] },
  salute: { l: [2.1, 1.25], r: [-0.15, -0.2] },
  watch: { l: [1.0, 1.5], r: [-0.3, -0.4] },
  dig: { l: [0.9, 0.6], r: [0.5, 0.9], legs: [0.25, -0.2] },
  sit: { l: [0.4, 0.8], r: [-0.4, -0.8], legs: [1.4, 1.2] },
  aim: { l: [1.5, 0.12], r: [1.15, 0.45], legs: [0.25, -0.2] },
  shake: { l: [1.15, 0.45], r: [-0.2, -0.2] },
  march: { l: [0.35, 0.25], r: [2.6, 0.9], legs: [0.35, -0.35] },
};
const limbPts = (sh: Pt, ang: number, bend: number, a: number, b: number): Pt[] => {
  const el: Pt = [sh[0] + Math.sin(ang) * a, sh[1] + Math.cos(ang) * a];
  const a2 = ang + bend;
  return [sh, el, [el[0] + Math.sin(a2) * b, el[1] + Math.cos(a2) * b]];
};
const shade = (hex: string, amt = -30) => '#' + hex.replace('#', '').match(/../g)!.map((h) => Math.max(0, Math.min(255, parseInt(h, 16) + amt)).toString(16).padStart(2, '0')).join('');

/** Draw a whole person into ink specs. Origin = between the feet. Height ≈ 560·k (big toon head). */
export function drawPerson(ink: Ink, o: PersonOpt, t: number): any[] {
  const k = o.k ?? 1, fx = o.flip ? -1 : 1;
  const tr: Traits = { ...faceTraits(o.seed), ...(o.dress ? { tache: 'none' as const } : {}), ...(o.traits ?? {}) };
  const sil = o.sil ? (typeof o.sil === 'string' ? o.sil : SIL) : null;
  const coat = sil ?? o.coat ?? '#5E7A9A', coatD = sil ?? shade(o.coat ?? '#5E7A9A', -34), trou = sil ?? o.trousers ?? '#3B3F4A', skin = sil ?? tr.skin;
  const P = (x: number, y: number): Pt => [o.x + x * k * fx, o.y + y * k];
  const pose = POSES[o.pose ?? 'stand'];
  const walky = o.pose === 'walk' || o.pose === 'run' || o.pose === 'march';
  const swing = walky ? Math.sin(t / (o.pose === 'run' ? 3 : 5)) : 1;
  const bob = walky ? Math.abs(Math.sin(t / (o.pose === 'run' ? 3 : 5))) * -8 : Math.sin(t / 12) * 2;
  let gunHand: Pt | null = null, gunElbow: Pt | null = null;
  const out: any[] = [];
  const hip = -190 + bob, sh = -350 + bob;
  const legA = (pose.legs?.[0] ?? 0.08) * swing, legB = (pose.legs?.[1] ?? -0.08) * swing;
  const leg = (a: number, side: number, col: string) => {
    const pts = limbPts([side * 28, hip], a, -Math.abs(a) * 0.5, 96, 92).map(([x, y]) => P(x, y)); // P() mirrors for flip; angles stay unflipped
    out.push(...ink.limb(pts, [44 * k, 38 * k, 32 * k].map((w) => w / 2.4), col));
    const ft = pts[2];
    out.push(...ink.shape([[ft[0] - 22 * k, ft[1] - 14 * k], [ft[0] + 34 * k * fx, ft[1] - 12 * k], [ft[0] + 46 * k * fx, ft[1] + 8 * k], [ft[0] - 24 * k, ft[1] + 10 * k]], sil ?? '#2E2118', 1.8));
  };
  const arm = (ang: number, bend: number, side: number, col: string, near: boolean) => {
    const sal = near && o.pose === 'salute';
    const sk = near && o.pose === 'shake' ? Math.sin(t / 2.5) * 0.12 : 0; // handshake pump
    const pts = limbPts([side * 66, sh + 14], ang + sk, bend - sk, sal ? 100 : 86, sal ? 120 : 80).map(([x, y]) => P(x, y));
    if (near) { gunHand = pts[2]; gunElbow = pts[1]; }
    out.push(...ink.limb(pts, [36 * k, 30 * k, 26 * k].map((w) => w / 2.4), col));
    const hd = pts[2];
    out.push(...ink.shape([[hd[0] - 14 * k, hd[1] - 10 * k], [hd[0] + 12 * k, hd[1] - 14 * k], [hd[0] + 20 * k, hd[1] + 6 * k], [hd[0] + 4 * k, hd[1] + 20 * k], [hd[0] - 16 * k, hd[1] + 10 * k]], skin, 1.6));
    if (near && o.pose === 'watch') out.push(...ink.shape(ell(hd[0] - 8 * k * fx, hd[1] - 18 * k, 13 * k, 11 * k, 9), BRASS, 1.4));
  };
  // far limbs first (darker)
  leg(legB, -1, shade(trou, -28));
  arm(pose.r[0], pose.r[1], -1, coatD, false);
  leg(legA, 1, trou);
  // torso: tapered coat with belt; a long skirt if dress
  const skirt = o.dress ? 150 : 0;
  out.push(...ink.shape([P(-70, sh), P(70, sh), P(84, hip - 40), P(96 + skirt * 0.5, hip + 30 + skirt), P(-96 - skirt * 0.5, hip + 30 + skirt), P(-84, hip - 40)], coat, 2.4));
  out.push(...ink.line([P(4, sh + 10), P(-4, hip - 40), P(0, hip + 20)], 1.0, { alpha: 0.5 }));
  if (o.belt !== false && !o.dress) out.push(...ink.shape([P(-86, hip - 48), P(86, hip - 50), P(88, hip - 30), P(-88, hip - 28)], sil ?? shade(coat, -50), 1.4));
  if (o.medals && !sil) [[-36, sh + 50], [-14, sh + 54]].forEach(([x, y]) => out.push(...ink.shape([P(x - 7, y - 8), P(x + 7, y - 8), P(x + 6, y + 10), P(x - 6, y + 10)], BRASS, 1.0)));
  const armLate = o.pose === 'salute' || o.pose === 'think' || o.pose === 'watch';
  if (!armLate) arm(pose.l[0], pose.l[1], 1, coat, true);
  // head
  const hat = o.hat ?? 'none';
  const hc = sil ?? o.hatCol;
  if (sil) {
    // silhouette head: same contour language, dark, no eyes
    const hk = 0.95 * k;
    out.push(...drawHead(ink, P(0, sh - 110), hk, { ...tr, skin: sil, skinD: sil, hairCol: sil }, { helmet: hat === 'helmet' ? sil : false, mouth: 'shut', flip: o.flip, blink: true }).filter((p: any) => p.fill === sil || p.fill === INK || p.fill === '#261C16'));
  } else {
    out.push(...drawHead(ink, P(0, sh - 110), 0.95 * k, tr, { helmet: hat === 'helmet' ? (hc ?? '#6E7552') : false, mouth: o.mouth ?? 'shut', look: o.look, flip: o.flip, blink: o.blink }));
  }
  const H = (x: number, y: number) => P(x, sh - 110 + y);
  const hcol = hc ?? '#3A3A3A';
  if (hat === 'cap') out.push(...ink.shape([H(-100, -86), H(-80, -140), H(40, -150), H(110, -112), H(150, -100), H(100, -84)], hc ?? '#6E7552', 2.2));
  if (hat === 'kepi') out.push(...ink.shape([H(-86, -84), H(-80, -170), H(60, -176), H(90, -96), H(140, -86), H(80, -76)], hc ?? '#3D5A9A', 2.2), ...ink.shape([H(-84, -110), H(88, -116), H(90, -96), H(-86, -88)], sil ?? '#B5302A', 1.4));
  if (hat === 'pickel') out.push(...ink.shape([H(-104, -80), H(-90, -140), H(0, -160), H(90, -134), H(130, -90), H(30, -84)], hc ?? '#2F2F2F', 2.2), ...ink.shape([H(-10, -156), H(4, -214), H(16, -156)], sil ?? BRASS, 1.6));
  if (hat === 'top') out.push(...ink.shape([H(-70, -84), H(-64, -230), H(70, -236), H(76, -86)], hcol, 2.2), ...ink.shape([H(-120, -84), H(120, -90), H(118, -70), H(-118, -66)], hcol, 2.0));
  if (hat === 'bowler') out.push(...ink.shape([H(-130, -92), H(-80, -110), H(-70, -180), H(0, -200), H(70, -176), H(82, -110), H(130, -96), H(0, -86)], hcol, 2.2));
  if (hat === 'flatcap') out.push(...ink.shape([H(-104, -84), H(-60, -140), H(60, -142), H(150, -96), H(80, -82)], hc ?? '#6B5B48', 2.2));
  if (hat === 'plume') { out.push(...ink.shape([H(-96, -84), H(-84, -150), H(40, -168), H(100, -110), H(120, -88)], hc ?? '#4B5C3A', 2.2)); out.push(...ink.shape([H(-20, -160), H(-70, -260 + Math.sin(t / 6) * 8), H(10, -220), H(30, -166)], sil ?? '#F2F2F2', 1.6)); }
  if (hat === 'crown') out.push(...ink.shape([H(-80, -110), H(-90, -190), H(-46, -150), H(0, -206), H(46, -150), H(90, -190), H(80, -110)], sil ?? BRASS, 2.0));
  if (hat === 'fez') out.push(...ink.shape([H(-60, -110), H(-50, -200), H(56, -206), H(64, -112)], sil ?? '#B3261E', 2.0), ...ink.line([H(0, -204), H(40, -170), H(46, -130)], 1.6));
  if (hat === 'stahl') out.push(...ink.shape([H(-112, -40), H(-104, -120), H(-40, -168), H(60, -166), H(112, -110), H(120, -40), H(100, -50), H(80, -84), H(-80, -84), H(-96, -50)], hc ?? '#6A7064', 2.4));
  if (hat === 'slouch') out.push(...ink.shape([H(-170, -86), H(-90, -100), H(-70, -170), H(60, -176), H(90, -104), H(176, -96), H(150, -78), H(-150, -70)], hc ?? '#8A7A55', 2.2), ...ink.shape([H(-160, -90), H(-160, -150), H(-120, -100)], hc ?? '#8A7A55', 1.8));
  if (hat === 'adrian') out.push(...ink.shape([H(-130, -76), H(-96, -150), H(-10, -184), H(90, -150), H(130, -78), H(40, -84), H(-40, -84)], hc ?? '#6E7E9A', 2.4), ...ink.line([H(-20, -184), H(0, -206), H(20, -184)], 2));
  if (hat === 'nurse') out.push(...ink.shape([H(-110, -60), H(-96, -150), H(0, -170), H(100, -150), H(114, -60), H(70, -96), H(-70, -96)], '#F6F4EE', 2.0), ...ink.shape(sq([H(-14, -150), H(14, -150), H(14, -110), H(-14, -110)]), '#C8312B', 0));
  if (armLate) arm(pose.l[0], pose.l[1], 1, coat, true);
  if (hat === 'bonnet') out.push(...ink.shape([H(-120, -40), H(-110, -150), H(0, -180), H(110, -140), H(124, -40), H(90, -90), H(-90, -96)], hc ?? '#E9DCC6', 2.0));
  if (o.rifle && gunHand && gunElbow) {
    const hd = gunHand as Pt, el = gunElbow as Pt;
    // aiming / firing: rifle level along the forearm; otherwise carried on the shoulder or held diagonally
    let dir: Pt = [hd[0] - el[0], hd[1] - el[1]];
    if (o.pose === 'march') dir = [0.25 * fx, -1];
    if (o.pose === 'run' || o.pose === 'walk' || o.pose === 'stand') dir = [0.8 * fx, -0.6];
    const dl = Math.hypot(dir[0], dir[1]) || 1; const u: Pt = [dir[0] / dl, dir[1] / dl], nrm: Pt = [-u[1], u[0]];
    const L = (s: number, n = 0): Pt => [hd[0] + u[0] * s * k + nrm[0] * n * k, hd[1] + u[1] * s * k + nrm[1] * n * k];
    const wood = sil ?? '#7A5230', steel = sil ?? '#3A3A3A';
    out.push(...ink.shape([L(-150, -6), L(-60, -10), L(40, -8), L(40, 8), L(-60, 12), L(-150, 20)], wood, 1.8));
    out.push(...ink.shape([L(30, -6), L(200, -4), L(200, 4), L(30, 6)], steel, 1.4));
    out.push(...ink.line([L(-20, 10), L(-14, 24)], 1.2));
    if (o.fireEvery && o.pose === 'aim') {
      const ph = (t + (o.fireOff ?? 0)) % o.fireEvery;
      const mz = L(214);
      if (ph < 3) out.push(...ink.burst(mz[0] + u[0] * 26 * k, mz[1] + u[1] * 26 * k, 14 * k, 44 * k, '#FFD54A', 7, 1.2), ...ink.shape(ell(mz[0] + u[0] * 30 * k, mz[1] + u[1] * 30 * k, 18 * k, 12 * k, 8), '#FFF2B0', 0));
      if (ph >= 2 && ph < 14) { const g = (ph - 2) / 12; out.push(...ink.shape(ell(mz[0] + u[0] * (40 + g * 40) * k, mz[1] - g * 30 * k, (16 + g * 24) * k, (12 + g * 18) * k, 9), '#D8D2C8', 1.0, { fillAlpha: 0.8 - g * 0.6 })); }
    }
  }
  return out;
}

/** One person as a component (pose on twos, own seed). */
export const Person: React.FC<PersonOpt> = (o) => <InkG seed={(o.seed.length * 131) % 997} draw={(ink, t) => drawPerson(ink, o, t)} />;

/** A row of distinct people (a crowd); each gets its own face, clothes and hat from its index. */
const COATS = ['#5E7A9A', '#8A5A3C', '#6B7B4A', '#7A4A5E', '#9C8A55', '#4E5D6C', '#A0563E', '#5A6E5E', '#B89A62'];
const HATS: Hat[] = ['bowler', 'flatcap', 'none', 'top', 'bonnet', 'flatcap', 'none', 'bowler', 'cap'];
export const Crowd: React.FC<{ x: number; y: number; n: number; gap?: number; k?: number; seed: string; pose?: Pose; dressEvery?: number; flip?: boolean; hats?: Hat[] }> = ({ x, y, n, gap = 140, k = 0.55, seed, pose = 'stand', dressEvery = 3, flip, hats }) => (
  <InkG seed={seed.length * 17} draw={(ink, t) => [...Array(n)].flatMap((_, i) => {
    const dress = i % dressEvery === 1;
    return drawPerson(ink, { seed: `${seed}-${i}`, x: x + i * gap + (i % 2) * 18, y: y + (i % 3) * 14, k: k * (0.92 + (i % 4) * 0.04), pose: i % 4 === 2 ? (pose === 'stand' ? 'wave' : pose) : pose, coat: COATS[(i * 5 + seed.length) % COATS.length], trousers: dress ? undefined : '#3B3F4A', dress, hat: hats ? hats[i % hats.length] : dress ? 'bonnet' : HATS[(i * 7 + seed.length) % HATS.length], flip: flip ?? i % 3 === 0, mouth: pose === 'cheer' ? 'open' : i % 3 === 0 ? 'grin' : 'shut' }, t + i * 3);
  })} />
);

/* ------------------------------------------------------------------ props */
/** 1914 open-top touring car, facing right. Origin = road level under the middle. */
export function drawCar(ink: Ink, x: number, y: number, k: number, t: number, o: { col?: string; wheelRot?: number; stall?: boolean } = {}): any[] {
  const P = (a: number, b: number): Pt => [x + a * k, y + b * k];
  const col = o.col ?? '#2F3B33';
  const shake = o.stall ? Math.sin(t * 2.3) * 3 : 0;
  const out: any[] = [];
  out.push(...ink.shape([P(-300, -70 + shake), P(-290, -150 + shake), P(-120, -158 + shake), P(-100, -200 + shake), P(-40, -204 + shake), P(-20, -150 + shake), P(200, -150 + shake), P(300, -126 + shake), P(310, -70 + shake)], col, 2.6));
  out.push(...ink.shape([P(140, -150 + shake), P(150, -196 + shake), P(300, -180 + shake), P(300, -130 + shake)], shade(col, 30), 2.2)); // bonnet
  out.push(...ink.line([P(160, -176 + shake), P(290, -164 + shake)], 1.0, { alpha: 0.6 }));
  out.push(...ink.shape([P(-120, -150 + shake), P(-110, -200 + shake), P(-30, -206 + shake), P(-20, -150 + shake)], '#4A3426', 1.8)); // seat back
  out.push(...ink.shape([P(-320, -170 + shake), P(-250, -186 + shake), P(-160, -178 + shake), P(-170, -150 + shake), P(-300, -150 + shake)], '#2A2420', 2.0)); // folded roof
  out.push(...ink.line([P(60, -150 + shake), P(80, -232 + shake), P(110, -236 + shake)], 2.0)); // steering wheel post
  [[-200, -40], [190, -40]].forEach(([wx, wy]) => {
    out.push(...ink.shape(ell(...P(wx, wy), 64 * k, 64 * k, 14), '#2A2420', 2.4));
    out.push(...ink.shape(ell(...P(wx, wy), 30 * k, 30 * k, 10), '#C9B48A', 1.6));
    const r = (o.wheelRot ?? 0);
    for (let i = 0; i < 4; i++) { const a = r + (i * Math.PI) / 4; out.push(...ink.line([P(wx + Math.cos(a) * 28, wy + Math.sin(a) * 28), P(wx - Math.cos(a) * 28, wy - Math.sin(a) * 28)], 1.0)); }
  });
  out.push(...ink.shape([P(-280, -70), P(-120, -96), P(-120, -70)], shade(col, 20), 1.6)); // running board
  out.push(...ink.shape(ell(...P(300, -150 + shake), 14 * k, 18 * k, 8), '#F3E3A0', 1.4)); // lamp
  return out;
}
export const Car: React.FC<{ x: number; y: number; k?: number; flip?: boolean; wheelRot?: number; stall?: boolean; riders?: PersonOpt[] }> = ({ x, y, k = 1, flip, wheelRot, stall, riders = [] }) => (
  <g transform={flip ? `translate(${x * 2} 0) scale(-1 1)` : undefined}>
    <InkG seed={77} draw={(ink, t) => [...riders.flatMap((r) => drawPerson(ink, { ...r, k: r.k ?? 0.42 * k }, t)), ...drawCar(ink, x, y, k, t, { wheelRot, stall })]} />
  </g>
);

/** A domino tile; `fall` 0..1 tips it over to the right about its bottom-right corner. */
export function drawDomino(ink: Ink, x: number, y: number, h: number, fall: number, label?: string, col = '#F4EEE0'): any[] {
  const w = h * 0.42, c: Pt = [x + w / 2, y];
  const R = (p: Pt) => rot(c, p, fall * 1.45);
  const out = ink.shape(sq([R([x - w / 2, y]), R([x - w / 2, y - h]), R([x + w / 2, y - h]), R([x + w / 2, y])], 0.1), col, 2.6);
  out.push(...ink.line([R([x - w / 2 + 6, y - h / 2]), R([x + w / 2 - 6, y - h / 2])], 1.8));
  [[0, -h * 0.75], [0, -h * 0.25]].forEach(([dx, dy]) => out.push(...ink.dot(...R([x + dx, y + dy]), h * 0.05, h * 0.05)));
  return out;
}

/** Old paper (telegram, treaty, list). Lines of handwriting are wobbly strokes. */
export function drawPaper(ink: Ink, x: number, y: number, w: number, h: number, a = 0, lines = 6, col = '#F3EAD2'): any[] {
  const c: Pt = [x, y];
  const R = (p: Pt) => rot(c, p, a);
  const out = ink.shape(sq([R([x - w / 2, y - h / 2 + 4]), R([x + w / 2 - 6, y - h / 2]), R([x + w / 2, y + h / 2 - 4]), R([x - w / 2 + 4, y + h / 2])]), col, 2.0);
  for (let i = 0; i < lines; i++) { const yy = y - h / 2 + 40 + i * ((h - 70) / Math.max(1, lines - 1)); out.push(...ink.line([R([x - w / 2 + 30, yy]), R([x + w / 2 - 30 - (i % 3) * 40, yy + 2])], 1.1, { alpha: 0.55 })); }
  return out;
}

/** Brick/plaster town houses for an old European street. */
export function drawStreet(ink: Ink, y: number, t: number, seed = 0): any[] {
  const r = IL.rng(91 + seed), out: any[] = [];
  const cols = ['#E7D3AE', '#D9B98C', '#EADFC8', '#CFA77E', '#E2C9A6'];
  let x = -200;
  while (x < 2200) {
    const w = 240 + r() * 120, h = 360 + r() * 200, col = cols[Math.floor(r() * cols.length)];
    const roof = r() < 0.5;
    out.push(...ink.shape(sq(roof ? [[x, y], [x + 4, y - h], [x + w * 0.5, y - h - 70 - r() * 40], [x + w - 4, y - h], [x + w, y]] : [[x, y], [x + 4, y - h], [x + w - 4, y - h - 6], [x + w, y]], 0.04), col, 2.2));
    if (!roof) out.push(...ink.shape(sq([[x - 10, y - h], [x + w + 10, y - h - 6], [x + w + 8, y - h + 16], [x - 8, y - h + 20]], 0.08), shade(col, -40), 1.6));
    for (let row = 0; row < 3; row++) for (let c = 0; c < 2; c++) {
      const wx = x + w * (0.25 + c * 0.42), wy = y - h + 70 + row * 100;
      if (wy > y - 70) continue;
      out.push(...ink.shape(sq([[wx - 24, wy], [wx + 24, wy - 2], [wx + 26, wy + 62], [wx - 22, wy + 64]], 0.12), '#5B7591', 1.6));
      out.push(...ink.line([[wx, wy], [wx, wy + 62]], 0.9, { alpha: 0.6 }));
    }
    x += w + 10;
  }
  out.push(...ink.shape(sq([[-300, y], [2300, y - 4], [2300, y + 400], [-300, y + 400]]), '#B8A88A', 2.0)); // street
  for (let i = 0; i < 26; i++) out.push(...ink.line([[-200 + i * 90, y + 60 + (i % 3) * 40], [-160 + i * 90, y + 62 + (i % 3) * 40]], 1.0, { alpha: 0.35 }));
  return out;
}

/** Explosion puff: soft smoke cloud (symbolic, no injuries). */
export function drawSmoke(ink: Ink, x: number, y: number, s: number, t: number, col = '#9A948C'): any[] {
  if (s <= 0) return [];
  const out: any[] = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.02; out.push(...ink.shape(IL.ell(x + Math.cos(a) * 60 * s, y - Math.abs(Math.sin(a)) * 50 * s - i * 6 * s, 70 * s, 54 * s, 9), i % 2 ? col : shade(col, 18), 1.8, { fillAlpha: 0.92 })); }
  return out;
}

/** Labelled pop helper. */
export const pop = (f: number, at: number) => (f < at ? 0 : Math.max(0, springPop(f, at)));
