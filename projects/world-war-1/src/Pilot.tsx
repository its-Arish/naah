/**
 * Pilot: captions 1–56 (hook → Sarajevo). Every picture changes every 1.8 s in the first minute and every
 * 2.5 s after (cuts()). All drawing goes through the ink engine; every person has a unique face; real people
 * are labelled silhouettes; maps are GIS.
 */
import React from 'react';
import { interpolate, Easing, spring, followThrough, projectile } from '@engine/lib/core';
import { WorldMap, MapTag, MapPin, QC, camAt, moveCam, P, type QData } from '@engine/qgis/QgisMap';
import { Host } from '@engine/characters/Host';
import { Teach } from '@engine/moves';
import { talk, type SP } from '@engine/kit';
import { cuts, type Part, type PartArgs } from './Cuts';
import { STUNT } from './Stunts';
import raw from './qgis.json';
import { InkG, Chip, drawPerson, drawCar, drawDomino, drawPaper, drawStreet, drawSmoke, Crowd, ell, rot, curve, sq, box, INK, PAPER, BRASS, MUD, SIL, type Pt } from './Ink';

export const D = raw as unknown as QData;
export const KHAKI = '#9C8A55', COAT = '#B89A62', COAT_D = '#8E7446';
const host = (a: PartArgs) => a.s.kind === 'HOST';

/* ------------------------------------------------------------ hook props */
export const watchFace = (ink: any, c: Pt, r: number, f: number, minA = 0.2) => [
  ...ink.shape(ell(c[0], c[1], r * 1.12, r * 1.12), BRASS, 2.4),
  ...ink.shape(ell(c[0], c[1], r * 0.9, r * 0.9), PAPER, 1.6),
  ...[0, 1, 2, 3].flatMap((i) => { const a = (i * Math.PI) / 2; return ink.line([[c[0] + Math.sin(a) * r * 0.62, c[1] - Math.cos(a) * r * 0.62], [c[0] + Math.sin(a) * r * 0.8, c[1] - Math.cos(a) * r * 0.8]], 1.4); }),
  ...ink.line([c, [c[0] + Math.sin(2.1) * r * 0.5, c[1] - Math.cos(2.1) * r * 0.5]], 2.2),
  ...ink.line([c, [c[0] + Math.sin(minA) * r * 0.72, c[1] - Math.cos(minA) * r * 0.72]], 1.6),
  ...ink.line([c, [c[0] + Math.sin((Math.floor(f / 15) * Math.PI) / 5) * r * 0.78, c[1] - Math.cos((Math.floor(f / 15) * Math.PI) / 5) * r * 0.78]], 0.9),
  ...ink.dot(c[0], c[1], r * 0.07, r * 0.07),
];
export const Wrist: React.FC<{ a: PartArgs }> = ({ a }) => {
  const dx = -700 * (1 - spring(a.t, { damping: 14, stiffness: 160, mass: 0.8 }));
  return <g transform={`translate(${dx} 0)`}><InkG seed={11} draw={(ink, t) => {
    const w = Math.sin(t / 9) * 6;
    return [
      ...ink.limb([[-60, 650 + w], [400, 560 + w * 0.7], [880, 470 + w * 0.4]], [74, 66, 54], '#E8B48A', { lw: 2.4 }),
      ...ink.shape([[860, 420], [960, 392], [1060, 398], [1120, 420], [1126, 452], [1090, 478], [1000, 500], [900, 520], [862, 500]], '#E8B48A', 2.4),
      ...ink.shape([[960, 500], [1010, 520], [1050, 540], [1040, 560], [990, 552], [946, 528]], '#E8B48A', 2.2),
      ...ink.line([[1040, 410], [1060, 440], [1052, 466]], 1.2, { alpha: 0.6 }),
      ...ink.shape([[760, 400], [830, 384], [858, 548], [790, 566]], '#6B3F22', 2.2),
      ...watchFace(ink, [806, 474], 74, t, 0.35 + t * 0.002),
    ];
  }} /></g>;
};
export const TissueBox: React.FC<{ a: PartArgs }> = ({ a }) => {
  const up = spring(Math.max(0, a.t - 6), { damping: 8, stiffness: 240, mass: 0.6 }), flap = followThrough(Math.max(0, a.t - 6), 22, 10, 14);
  return <InkG seed={23} draw={(ink, t) => {
    const top = 560 - 230 * up, sw = flap + Math.sin(t / 6) * 5;
    return [
      ...ink.shape([[880, 590], [870 + sw * 0.3, top + 90], [850 + sw, top + 20], [900 + sw, top - 10], [930 + sw * 0.8, top + 30], [990 + sw, top + 4], [1010 + sw * 0.6, top + 70], [1000, 590]], '#FFFFFF', 2.0),
      ...ink.line([[920 + sw * 0.6, top + 40], [930 + sw * 0.4, top + 140]], 0.9, { alpha: 0.45 }),
      ...ink.shape(sq([[700, 600], [1180, 590], [1190, 820], [690, 830]]), '#5C8FC7', 2.4),
      ...ink.shape(sq([[700, 600], [780, 540], [1240, 532], [1180, 590]]), '#7DAAD8', 2.4),
      ...ink.shape([[860, 576], [900, 556], [1030, 552], [1000, 574]], '#2F4F78', 1.6),
      ...ink.shape(sq([[1180, 590], [1240, 532], [1250, 760], [1190, 820]]), '#43709F', 2.4),
      ...ink.line([[780, 700], [820, 680], [850, 710], [890, 690]], 1.2, { alpha: 0.6 }),
    ];
  }} />;
};
export const AlarmClock: React.FC<{ a: PartArgs; hit: number }> = ({ a, hit }) => {
  const f = a.t;
  const hop = projectile(f, hit, [0, 0], [0, -22], 2.2, { y: 0, e: 0.35, maxBounces: 3 });
  const hourA = (2 / 12 + (f < hit ? 0 : 1 / 12) * Math.min(1, spring(Math.max(0, f - hit), { damping: 10, stiffness: 300, mass: 0.6 }))) * Math.PI * 2;
  return (
    <g transform={`translate(0 ${hop.y})`}>
      <InkG seed={37} draw={(ink) => {
        const c: Pt = [900, 470];
        return [
          ...ink.shape(ell(780, 280, 62, 52), BRASS, 2.4), ...ink.shape(ell(1020, 280, 62, 52), BRASS, 2.4),
          ...ink.limb([[760, 690], [730, 750]], [26, 20], '#B5462F'), ...ink.limb([[1040, 690], [1070, 750]], [26, 20], '#B5462F'),
          ...ink.shape(ell(900, 470, 250, 240, 16), '#D8573E', 2.6), ...ink.shape(ell(900, 470, 200, 192, 16), PAPER, 2.0),
          ...[...Array(12)].flatMap((_, i) => { const an = (i / 12) * Math.PI * 2; return ink.line([[c[0] + Math.sin(an) * 170, c[1] - Math.cos(an) * 164], [c[0] + Math.sin(an) * (i % 3 ? 150 : 132), c[1] - Math.cos(an) * (i % 3 ? 146 : 128)]], i % 3 ? 1.2 : 2.2); }),
          ...ink.limb([c, [c[0] + Math.sin(hourA) * 100, c[1] - Math.cos(hourA) * 100]], [16, 6], INK, { lw: 1.4 }),
          ...ink.limb([c, [c[0], c[1] - 150]], [10, 4], INK, { lw: 1.2 }),
          ...ink.dot(c[0], c[1], 12, 12),
        ];
      }} />
      {f >= hit && <g opacity={Math.max(0, 1 - (f - hit) / 45)}><InkG seed={41} draw={(ink) => ink.burst(1200, 250, 30, 70, '#FFD54A', 9)} /><Chip x={1230} y={420} text="+1 HOUR!" size={52} k={1} rot={-8} /></g>}
    </g>
  );
};
export const CoatHanger: React.FC<{ a: PartArgs }> = ({ a }) => {
  const swing = followThrough(a.t, 0.22, 26, 30);
  return <InkG seed={53} draw={(ink, t) => {
    const piv: Pt = [900, 150]; const R = (p: Pt) => rot(piv, p, swing + Math.sin(t / 11) * 0.01); const PP = (pts: Pt[]) => pts.map(R);
    return [
      ...ink.line([[900, 90], [900, 150]], 1.6), ...ink.line(PP([[740, 220], [900, 160], [1060, 220]]), 2.4),
      ...ink.shape(PP([[760, 230], [900, 190], [1040, 230], [1080, 330], [1070, 520], [1120, 800], [680, 800], [730, 520], [720, 330]]), COAT, 2.6),
      ...ink.shape(PP([[800, 226], [900, 205], [960, 340], [900, 420]]), COAT_D, 2.0),
      ...ink.shape(PP([[1000, 226], [900, 205], [840, 340], [900, 420]]), '#C9AB72', 2.0),
      ...ink.shape(PP([[722, 520], [1078, 516], [1082, 560], [718, 566]]), COAT_D, 2.0),
      ...ink.shape(PP([[880, 510], [924, 510], [926, 568], [878, 570]]), BRASS, 1.6),
      ...ink.shape(PP([[740, 236], [800, 220], [806, 246], [748, 262]]), COAT_D, 1.6), ...ink.shape(PP([[1060, 236], [1000, 220], [994, 246], [1052, 262]]), COAT_D, 1.6),
      ...[[860, 460], [940, 460], [860, 640], [940, 640]].flatMap(([x, y]) => ink.dot(R([x, y])[0], R([x, y])[1], 9, 9, '#4A3A22')),
    ];
  }} />;
};

/** Trench set: earth wall, sandbags, wire, sky flashes. */
export const trenchSet = (ink: any, t: number, flash: boolean) => [
  ...(flash ? ink.burst(1500, 240, 20, 46, '#F2C14E', 8, 1.4) : []),
  ...ink.shape([[-200, 520], [300, 480], [800, 505], [1300, 470], [2100, 500], [2100, 1300], [-200, 1300]], MUD, 2.4),
  ...[...Array(11)].flatMap((_, i) => ink.shape(ell(-80 + i * 210, 480 + (i % 2) * 18, 100, 40, 10), '#C2A36E', 2.2)),
  ...ink.line([[-100, 400], [200, 420], [500, 396], [800, 426], [1100, 400], [1400, 424], [1700, 398], [2000, 420]], 1.4),
  ...[...Array(14)].flatMap((_, i) => ink.line([[-60 + i * 150, 395], [-40 + i * 150, 430]], 1.2)),
];
export const Sky: React.FC<{ c?: string }> = ({ c = '#C9B79A' }) => <rect x={-300} y={-300} width={2600} height={1700} fill={c} />;

/* ------------------------------------------------------------ map helpers (GIS) */
export const AH = ['AUT', 'HUN', 'CZE', 'SVK', 'SVN', 'HRV', 'BIH'];
export const CENTRAL = ['DEU', ...AH], ENTENTE = ['FRA', 'RUS', 'GBR'], NEUTRAL_ITA = ['ITA'];
export const mapPart = (o: { at: number | string; from: [number, number, number]; to?: [number, number, number]; fill?: (iso: string, a: PartArgs) => string; tags?: (a: PartArgs) => React.ReactNode; nar?: any; narNode?: any; pins?: [number, number][] }): Part => ({
  at: o.at,
  full: (a) => {
    const cam = moveCam(a.t, camAt(...o.from), camAt(...(o.to ?? o.from)), 0, 60);
    return (
      <WorldMap data={D} cam={cam} fill={(c: any) => o.fill?.(c.iso, a) ?? QC.land} grid={false}>
        {(o.pins ?? []).map(([lo, la], i) => { const [x, y] = P(lo, la); return <MapPin key={i} x={x} y={y} at={4 + i * 6} z={cam.z} />; })}
      </WorldMap>
    );
  },
  draw: (a) => o.tags?.(a),
  nar: o.nar, narNode: o.narNode,
});
export const teamFill = (iso: string, a: PartArgs, stage: number) => {
  if (stage >= 1 && CENTRAL.includes(iso)) return '#C8A04A';
  if (stage >= 2 && ENTENTE.includes(iso)) return '#5E8BC0';
  if (stage >= 1 && NEUTRAL_ITA.includes(iso)) return '#E8D9A8';
  return QC.land;
};

/* ------------------------------------------------------------ narrator helpers */
export const NarBig = (o: { arm?: string; expr?: string; spin?: boolean; x?: number }) => (a: PartArgs) => (
  <Host x={o.x ?? 1640} y={960} scale={1} keys={[{ at: 0, arm: o.arm ?? 'present', expr: o.expr ?? 'smile' }]} talking={talk(a.s)} staffMode={o.spin && a.t < 34 ? 'spin' : 'hold'} staffRot={interpolate(a.t, [0, 34], [0, 720], Easing.out)} />
);
export const teach = (x: number, y: number, word: string, scale = 0.5, nx = 1690) => (a: PartArgs) => (
  <Teach x={nx} y={1010} scale={scale} keys={[{ at: 0, arm: 'idle', expr: 'smile' }]} talking={talk(a.s)} targets={[{ x, y, at: Math.max(12, a.w(word)) }]} />
);

/* ------------------------------------------------------------ portrait of the cousins (silhouettes) */
export const COUSINS = [
  { name: 'GEORGE V', seed: 'george', hat: 'crown' as const, x: 560, tr: { tache: 'beard' as const } },
  { name: 'WILHELM II', seed: 'wilhelm', hat: 'pickel' as const, x: 900, tr: { tache: 'handlebar' as const } },
  { name: 'NICHOLAS II', seed: 'nicholas', hat: 'kepi' as const, x: 1240, tr: { tache: 'beard' as const } },
];
export const Portrait: React.FC<{ a: PartArgs; show?: number[]; cross?: number[] }> = ({ a, show = [0, 1, 2], cross = [] }) => (
  <>
    <InkG seed={61} draw={(ink) => [
      ...ink.shape(box(380, 155, 1428, 768), '#7A4E2C', 3.0),
      ...ink.shape(box(420, 194, 1390, 728), '#E9DEC4', 2.0),
    ]} />
    <InkG seed={62} draw={(ink, t) => COUSINS.flatMap((c, i) => (show.includes(i) && a.t >= i * 6 ? drawPerson(ink, { seed: c.seed, x: c.x, y: 690, k: 0.78, hat: c.hat, sil: true, traits: c.tr, pose: 'stand', medals: true }, t) : []))} />
    {COUSINS.map((c, i) => show.includes(i) && <Chip key={i} x={c.x} y={720} text={c.name} size={30} k={a.pk(6 + i * 6)} />)}
    {cross.map((i) => <InkG key={i} seed={70 + i} draw={(ink) => [...ink.line([[COUSINS[i].x - 140, 260], [COUSINS[i].x + 140, 660]], 5), ...ink.line([[COUSINS[i].x + 140, 260], [COUSINS[i].x - 140, 660]], 5)]} />)}
  </>
);

/* ------------------------------------------------------------ Sarajevo street with the motorcade */
export const ROYALS = [
  { seed: 'ff', x: -80, y: -150, hat: 'plume' as const, sil: true, traits: { tache: 'handlebar' as const } },
  { seed: 'sophie', x: -160, y: -150, hat: 'bonnet' as const, sil: '#3A3038', dress: true },
];
export const carRiders = (carX: number, carY: number, k: number) => ROYALS.map((r) => ({ ...r, x: carX + r.x * k, y: carY + r.y * k, k: 0.5 * k, pose: 'wave' as const }));
export const Street: React.FC<{ a: PartArgs; carX: (t: number) => number; stall?: boolean; crowd?: boolean; labels?: boolean }> = ({ a, carX, stall, crowd = true, labels = true }) => {
  const cx = carX(a.t);
  return (
    <>
      <InkG seed={81} draw={(ink, t) => drawStreet(ink, 720, t, 2)} />
      {crowd && <g opacity={0.9}><Crowd x={-40} y={735} n={16} gap={128} k={0.34} seed="sarajevo-crowd" pose="stand" /></g>}
      <InkG seed={83} draw={(ink, t) => [...carRiders(cx, 900, 1).flatMap((r) => drawPerson(ink, r, t)), ...drawCar(ink, cx, 900, 1, t, { wheelRot: cx / 64, stall })]} />
      {labels && <Chip x={cx - 80} y={560} text="FRANZ FERDINAND" size={28} k={a.pk(8)} />}
      {labels && <Chip x={cx - 230} y={610} text="SOPHIE" size={28} k={a.pk(14)} />}
    </>
  );
};

/* ------------------------------------------------------------ per-caption shots (one entry per voice line) */
/** frame of a word in this part, or a fallback when the word isn't in this line */
export const has = (a: PartArgs, word: string) => !!a.s.words?.some((x) => x.w.replace(/[^\w]/g, '').toLowerCase() === word.toLowerCase().replace(/[^\w]/g, ''));
export const W = (a: PartArgs, word: string, fb = 20) => (has(a, word) ? Math.max(0, a.w(word)) : fb);
const darkBox = (x0: number, y0: number, x1: number, y1: number, col: string) => (ink: any) => ink.shape(box(x0, y0, x1, y1), col, 2.4);
export const TownHall: React.FC = () => <InkG seed={119} draw={(ink) => [...ink.shape(sq([[440, 820], [450, 320], [960, 180], [1470, 320], [1480, 820]], 0.04), '#E7C9A0', 2.6), ...[0, 1, 2, 3].flatMap((i) => ink.shape(box(540 + i * 230, 420, 620 + i * 230, 620), '#5B7591', 1.8)), ...ink.shape(box(860, 680, 1060, 820), '#6B4A2B', 2.0), ...ink.shape(sq([[400, 330], [960, 170], [1520, 330], [1500, 350], [960, 200], [420, 350]], 0.05), '#B5462F', 2.0)]} />;
export const Hospital: React.FC = () => <InkG seed={120} draw={(ink) => [...ink.shape(box(560, 360, 1360, 820), '#F2EEE6', 2.6), ...ink.shape(box(915, 410, 1005, 610), '#D9534F', 0), ...ink.shape(box(860, 465, 1060, 555), '#D9534F', 0), ...[0, 1].flatMap((i) => ink.shape(box(620 + i * 520, 430, 740 + i * 520, 560), '#5B7591', 1.6)), ...ink.shape(box(900, 680, 1020, 820), '#6B4A2B', 2)]} />;
export const Bridge: React.FC = () => <InkG seed={124} draw={(ink) => [...ink.shape(box(-100, 820, 2020, 1100), '#8FB1C9', 1.6), ...ink.shape(box(200, 700, 1720, 760), '#CDB892', 2.4), ...[0, 1, 2, 3].flatMap((i) => ink.shape(sq([[260 + i * 380, 760], [300 + i * 380, 760], [340 + i * 380, 820], [540 + i * 380, 820], [580 + i * 380, 760], [620 + i * 380, 760], [620 + i * 380, 900], [260 + i * 380, 900]], 0.05), '#CDB892', 2.0))]} />;
export const Dominoes: React.FC<{ a: PartArgs; start?: number; cols?: string[]; x?: number; s?: number }> = ({ a, start = 1e9, cols = ['#F4EEE0', '#F4EEE0', '#F4EEE0', '#F4EEE0', '#F4EEE0'], x = 760, s = 1 }) => <g transform={`translate(${x} 760) scale(${s}) translate(${-x} -760)`}><InkG seed={107} draw={(ink) => [...ink.line([[x - 60, 760], [x + cols.length * 130 + 20, 760]], 3), ...cols.flatMap((c, i) => drawDomino(ink, x + i * 130, 760, 260, Math.max(0, Math.min(1, (a.t - start - i * 7) / 7)), undefined, c))]} /></g>;
export const Plotters: React.FC<{ pose?: any; spread?: number; y?: number }> = ({ pose = 'stand', spread = 0, y = 900 }) => <InkG seed={110} draw={(ink, t) => [0, 1, 2, 3, 4, 5].flatMap((i) => drawPerson(ink, { seed: `plotter-${i}`, x: 960 + (i - 2.5) * (230 + spread), y, k: 0.62, sil: '#2A2630', hat: i % 2 ? 'flatcap' : 'none', pose, flip: pose === 'run' ? i < 3 : false, traits: { tache: 'none' } }, t))} />;
export const PrincipSil = (x: number, y: number, k: number, pose: any = 'stand', flip = false) => (ink: any, t: number) => drawPerson(ink, { seed: 'princip', x, y, k, sil: '#2A2630', pose, flip, traits: { tache: 'none', hair: 'wavy' } }, t);
export const Trench: React.FC<{ pose?: any }> = ({ pose = 'watch' }) => <><Sky /><InkG seed={67} draw={(ink, t) => [...trenchSet(ink, t, t > 10), ...drawPerson(ink, { seed: 'tommy-hook', x: 860, y: 1000, k: 1.05, hat: 'helmet', coat: COAT, trousers: KHAKI, pose, look: [0.8, 0.6], mouth: 'worried' }, t)]} /></>;
export const Counter: React.FC<{ a: PartArgs; to: number; dots?: boolean }> = ({ a, to, dots = true }) => {
  const n = Math.round(interpolate(a.t, [4, 60], [0, to], Easing.out));
  return <>{dots && <InkG seed={87} draw={(ink) => [...Array(40)].flatMap((_, i) => (a.t > i * 1.4 ? ink.shape(ell(200 + (i % 10) * 170, 260 + Math.floor(i / 10) * 120, 14, 18, 8), '#B3261E', 1.2) : []))} />}
    <text x={960} y={820} textAnchor="middle" fontFamily="TagBold" fontSize={96} fill="#F2E6CF">{n.toLocaleString('en-US')}</text></>;
};
export const TurnCar: React.FC<{ a: PartArgs; turn: number }> = ({ a, turn }) => {
  const ang = a.t < turn ? 0 : -Math.min(0.5, (a.t - turn) * 0.035);
  return <><InkG seed={84} draw={(ink, t) => drawStreet(ink, 720, t, 2)} /><g transform={`rotate(${(ang * 180) / Math.PI} 960 900)`}><InkG seed={85} draw={(ink, t) => drawCar(ink, 700 + Math.min(a.t, turn) * 6, 900, 1, t, { wheelRot: a.t / 10 })} /></g>
    {a.t >= turn && <><InkG seed={86} draw={(ink) => ink.burst(1300, 400, 26, 60, '#FFD54A', 8)} /><Chip x={1300} y={520} text="WRONG WAY!" size={46} k={a.pk(turn)} rot={-6} /></>}</>;
};
export const Title: React.FC<{ a: PartArgs; top: string; big: string; c?: string; x?: number }> = ({ a, top, big, c = INK, x = 1060 }) => <><InkG seed={95} draw={(ink) => drawPaper(ink, x, 420, Math.max(340, big.length * 46 + 80), 300, 0.03, 0, '#F4ECD8')} /><text x={x} y={350} textAnchor="middle" fontFamily="TagBold" fontSize={32} fill="#B3261E" opacity={a.pk(2)}>{top}</text><text x={x} y={460} textAnchor="middle" fontFamily="TagBold" fontSize={big.length > 10 ? 54 : 96} fill={c} opacity={a.pk(6)}>{big}</text></>;
export const Stage2: React.FC<{ children: React.ReactNode }> = ({ children }) => <g transform={`translate(${1200 - 900 * 0.75} 60) scale(0.75)`}>{children}</g>; // props for HOST beats: right-hand area, clear of the narration text

const SC: Record<number, Part[]> = {
  1: [{ at: 0, draw: (a) => <Wrist a={a} />, nar: { arm: 'point' } }, { at: 'tissue', draw: (a) => <TissueBox a={a} />, nar: { arm: 'present' } }, { at: 'clock', draw: (a) => <AlarmClock a={a} hit={Math.max(8, a.w('jumps'))} />, nar: { arm: 'wave' } }],
  2: [{ at: 0, draw: (a) => <AlarmClock a={a} hit={4} />, z: [1.12, 1] }, { at: 'coat', draw: (a) => <CoatHanger a={a} />, nar: { arm: 'present' } }],
  3: [{ at: 0, draw: () => <Trench />, nar: { arm: 'point' } }, { at: 54, draw: () => <Trench pose="salute" />, z: [1.15, 1.05], focus: [860, 400] }, { at: 'driver', draw: (a) => <Street a={a} carX={(t) => 300 + t * 9} labels={false} />, nar: { arm: 'idle' } }],
  4: [{ at: 0, draw: (a) => <TurnCar a={a} turn={Math.max(6, a.w('wrong'))} />, nar: { arm: 'shrug', expr: 'shock' } }, { at: 'killing', bg: 'dark', draw: (a) => <Counter a={a} to={20000000} />, nar: false }],
  5: [{ at: 0, draw: (a) => <Stage2><Title a={a} top="THE ENTIRE HISTORY OF" big="WORLD WAR ONE" x={900} /></Stage2>, narNode: STUNT.twirl }],
  6: [{ at: 0, draw: (a) => <Stage2><InkG seed={92} draw={(ink, t) => drawCar(ink, 900, 420, 0.7, t, {})} /><Chip x={900} y={500} text="1 WRONG TURN" size={44} k={a.pk(6)} /></Stage2>, narNode: NarBig({ arm: 'chin', expr: 'worried' }) }, { at: '20', draw: (a) => <Stage2><Chip x={900} y={300} text="1 WRONG TURN" size={44} k={1} /><InkG seed={93} draw={(ink) => ink.line([[900, 360], [910, 440], [900, 500]], 4)} /><Chip x={900} y={580} text="20,000,000 DEAD?" size={52} k={a.pk(4)} bg="#F3D9C2" /></Stage2>, narNode: NarBig({ arm: 'shrug', expr: 'shock' }) }],
  7: [{ at: 0, draw: (a) => <Stage2><Chip x={900} y={420} text="THE WAR TO END ALL WARS" size={46} k={a.pk(4)} /></Stage2>, narNode: NarBig({ arm: 'present' }) }, { at: 'starting', draw: (a) => <Stage2><Chip x={900} y={330} text="THE WAR TO END ALL WARS" size={46} k={1} rot={-8} /><InkG seed={94} draw={(ink) => ink.line([[650, 300], [860, 380], [780, 410], [1150, 400]], 4)} /><Chip x={900} y={560} text="WORLD WAR TWO?" size={56} k={a.pk(6)} bg="#F3C9B8" /></Stage2>, narNode: NarBig({ arm: 'point', expr: 'shock' }) }],
  8: [{ at: 0, draw: (a) => { const y = Math.round(interpolate(a.t, [0, 40], [2026, 1914], Easing.out)); return <Stage2><Title a={a} top="SUMMER" big={String(y)} x={900} /></Stage2>; }, narNode: STUNT.vault }],
  9: [mapPart({ at: 0, from: [15, 50, 2.6], to: [12, 50, 3.4], fill: (iso) => (['GBR', 'FRA', 'DEU', 'AUT', 'HUN', 'CZE', 'SVK', 'ITA', 'RUS', 'BEL', 'NLD', 'ESP', 'PRT'].includes(iso) ? '#E9C46A' : QC.land), tags: (a) => <MapTag x={960} y={200} text="EUROPE, 1914: UNSTOPPABLE" k={a.pk(4)} size={40} />, nar: { arm: 'point' } })],
  10: [mapPart({ at: 0, from: [12, 50, 3.4], to: [20, 30, 1.3], fill: (iso) => (['GBR', 'FRA', 'DEU', 'RUS', 'BEL', 'NLD', 'PRT', 'ITA', 'IND', 'DZA', 'MAR', 'COD', 'VNM', 'IDN', 'AUS', 'CAN'].includes(iso) ? '#E9C46A' : QC.land), tags: (a) => <MapTag x={960} y={200} text="RUNS MOST OF THE PLANET" k={a.pk(4)} size={38} />, nar: { arm: 'present' } }),
    mapPart({ at: 'Britain', from: [20, 20, 1.05], fill: (iso) => (['GBR', 'IND', 'CAN', 'AUS', 'NZL', 'ZAF', 'EGY', 'SDN', 'NGA', 'KEN', 'MYS', 'MMR', 'PAK', 'BGD', 'IRL', 'GHA', 'UGA', 'TZA', 'ZMB', 'ZWE', 'BWA', 'GUY', 'JAM', 'LKA'].includes(iso) ? '#D9534F' : QC.land), tags: (a) => <MapTag x={960} y={200} text="BRITISH EMPIRE: ABOUT 1/4 OF ALL LAND" k={a.pk(6)} size={34} bg="#8A2A22" />, narNode: teach(1000, 420, 'quarter', 0.5) })],
  11: [{ at: 0, draw: (a) => <InkG seed={96} draw={(ink, t) => {
      const x = interpolate(a.t, [0, 70], [-300, 1200]);
      return [...ink.line([[-100, 640], [2100, 640]], 2.4), ...[...Array(30)].flatMap((_, i) => ink.line([[-80 + i * 72, 636], [-60 + i * 72, 660]], 1.6)),
        ...ink.shape(sq([[x, 620], [x + 320, 620], [x + 330, 470], [x + 230, 460], [x + 220, 400], [x + 160, 400], [x + 150, 470], [x, 480]], 0.05), '#2F4A3A', 2.6),
        ...ink.shape(sq([[x + 200, 400], [x + 190, 340], [x + 240, 340], [x + 236, 400]]), '#3A3A3A', 2.0),
        ...[0, 1, 2].flatMap((i) => ink.shape(ell(x + 60 + i * 100, 624, 40, 40, 12), '#2A2420', 2.2)),
        ...[0, 1, 2].flatMap((i) => ink.shape(ell(x + 210 - i * 50, 310 - i * 46 - (t % 20) * 2, 40 + i * 14, 28 + i * 10, 9), '#E8E2D8', 1.6)),
        ...ink.shape(box(x - 340, 480, x - 20, 620), '#7A3A2A', 2.4), ...[0, 1, 2].flatMap((i) => ink.shape(box(x - 320 + i * 100, 510, x - 260 + i * 100, 560), '#F3E3A0', 1.2))];
    }} />, nar: { arm: 'present' } },
    { at: 'telephones', draw: (a) => <InkG seed={97} draw={(ink, t) => {
      const ring = Math.sin(t * 1.6) * 0.06, R = (p: Pt) => rot([1160, 620], p, ring);
      return [...drawPerson(ink, { seed: 'lady-phone', x: 700, y: 840, k: 0.85, dress: true, coat: '#7A4A5E', hat: 'bonnet', pose: 'shock', mouth: 'open' }, t),
        ...ink.shape(sq([[1060, 760], [1260, 760], [1240, 600], [1080, 600]].map((p) => R(p as Pt)), 0.06), '#4A3426', 2.4),
        ...ink.shape(ell(...R([1160, 680]), 46, 46, 12), '#E9DEC4', 1.8), ...ink.dot(...R([1160, 680]), 8, 8),
        ...ink.limb([R([1070, 590]), R([1160, 540]), R([1250, 590])], [22, 14, 22], '#2A2420'),
        ...(t % 12 < 6 ? [...ink.line([[1310, 520], [1350, 490]], 2), ...ink.line([[1320, 580], [1370, 580]], 2), ...ink.line([[1010, 520], [970, 490]], 2)] : [])];
    }} />, nar: { arm: 'wave', expr: 'grin' } }],
  12: [{ at: 0, draw: (a) => <Stage2><InkG seed={98} draw={(ink, t) => drawPerson(ink, { seed: 'gent-1914', x: 900, y: 860, k: 0.9, hat: 'top', coat: '#2F3B4A', pose: 'think', mouth: 'grin' }, t)} /></Stage2>, narNode: NarBig({ arm: 'chin' }) }, { at: 'impossible.', draw: (a) => <Stage2><InkG seed={98} draw={(ink, t) => drawPerson(ink, { seed: 'gent-1914', x: 900, y: 860, k: 0.9, hat: 'top', coat: '#2F3B4A', pose: 'cheer', mouth: 'open' }, t)} /><Chip x={900} y={140} text="BIG WAR? IMPOSSIBLE!" size={46} k={a.pk(2)} /></Stage2>, narNode: NarBig({ arm: 'shrug', expr: 'grin' }) }],
  13: [{ at: 0, draw: (a) => <Stage2>{['TOO EXPENSIVE', 'TOO CONNECTED', 'TOO CIVILISED'].map((s, i) => <Chip key={s} x={900} y={260 + i * 160} text={s} size={56} k={a.pk([2, W(a, 'connected', 30), W(a, 'civilized', 60)][i])} rot={i % 2 ? 3 : -3} />)}</Stage2>, narNode: NarBig({ arm: 'present', expr: 'grin' }) }],
  14: [{ at: 0, draw: (a) => <Stage2><g transform="translate(400 200) scale(0.55)"><Portrait a={a} /></g></Stage2>, narNode: STUNT.cane }],
  15: [{ at: 0, draw: (a) => <Stage2><g transform="translate(400 200) scale(0.55)"><Portrait a={a} /></g></Stage2>, narNode: NarBig({ arm: 'point', expr: 'grin' }) }, { at: 'family.', draw: (a) => <Stage2><g transform="translate(400 200) scale(0.55)"><Portrait a={a} /></g><Chip x={900} y={880} text="FAMILY!" size={60} k={a.pk(2)} bg="#FFE9A8" /></Stage2>, narNode: NarBig({ arm: 'finger', expr: 'grin' }) }],
  16: [{ at: 0, draw: (a) => <Portrait a={a} show={[0]} />, narNode: teach(560, 470, 'George', 0.5) }, { at: 'Wilhelm', draw: (a) => <Portrait a={a} show={[0, 1]} />, narNode: teach(900, 470, 'Wilhelm', 0.5) }],
  17: [{ at: 0, draw: (a) => <Portrait a={a} />, narNode: teach(1240, 470, 'Nicholas', 0.5) }],
  18: [{ at: 0, draw: (a) => <Portrait a={a} show={[0, 1]} />, nar: { arm: 'point' } }, { at: 'grandsons', draw: (a) => <><InkG seed={101} draw={(ink, t) => [...drawPerson(ink, { seed: 'victoria', x: 960, y: 470, k: 0.62, sil: true, dress: true, hat: 'crown' }, t), ...ink.line([[960, 480], [660, 560], [600, 640]], 2), ...ink.line([[960, 480], [1260, 560], [1320, 640]], 2), ...drawPerson(ink, { seed: 'george', x: 600, y: 980, k: 0.55, sil: true, hat: 'crown', traits: { tache: 'beard' } }, t), ...drawPerson(ink, { seed: 'wilhelm', x: 1320, y: 980, k: 0.55, sil: true, hat: 'pickel', traits: { tache: 'handlebar' } }, t)]} />
      <Chip x={960} y={140} text="QUEEN VICTORIA" size={34} k={a.pk(W(a, 'Victoria.', 20))} /><Chip x={600} y={620} text="GEORGE" size={28} k={a.pk(4)} /><Chip x={1320} y={620} text="WILHELM" size={28} k={a.pk(8)} /></>, nar: { arm: 'present' } }],
  19: [{ at: 0, draw: (a) => <Portrait a={a} show={[0, 2]} />, narNode: teach(1240, 470, 'Nicholas', 0.5) }],
  20: [{ at: 0, draw: (a) => { const sw = interpolate(a.t, [10, 50], [0, 1], Easing.inOut); return <><InkG seed={102} draw={(ink, t) => [...drawPerson(ink, { seed: 'george', x: 660 + sw * 600, y: 800, k: 0.75, sil: true, hat: 'none', traits: { tache: 'beard' } }, t), ...drawPerson(ink, { seed: 'nicholas', x: 1260 - sw * 600, y: 800, k: 0.75, sil: true, hat: 'none', traits: { tache: 'beard' } }, t)]} /><Chip x={960} y={170} text="WHICH ONE IS WHICH?" size={40} k={a.pk(4)} /></>; }, nar: { arm: 'shrug', expr: 'grin' } }, { at: 'photos.', draw: (a) => <><InkG seed={102} draw={(ink, t) => [...ink.shape(box(560, 200, 1360, 760), '#E9DEC4', 2.4), ...drawPerson(ink, { seed: 'george', x: 800, y: 720, k: 0.7, sil: true, hat: 'none', traits: { tache: 'beard' } }, t), ...drawPerson(ink, { seed: 'nicholas', x: 1120, y: 720, k: 0.7, sil: true, hat: 'none', traits: { tache: 'beard' } }, t)]} /><Chip x={800} y={800} text="NICHOLAS?" size={30} k={a.pk(4)} rot={-6} /><Chip x={1120} y={800} text="GEORGE?" size={30} k={a.pk(10)} rot={5} /></>, nar: { arm: 'chin', expr: 'grin' } }],
  21: [{ at: 0, draw: (a) => { const fly = interpolate(a.t, [10, 60], [0, 1], Easing.inOut); return <><InkG seed={103} draw={(ink, t) => [...drawPerson(ink, { seed: 'wilhelm', x: 400, y: 860, k: 0.7, sil: true, hat: 'pickel', traits: { tache: 'handlebar' } }, t), ...drawPerson(ink, { seed: 'nicholas', x: 1440, y: 860, k: 0.7, sil: true, hat: 'kepi', traits: { tache: 'beard' }, flip: true }, t), ...drawPaper(ink, 560 + fly * 720, 420 - Math.sin(fly * Math.PI) * 160, 180, 130, fly * 6, 4)]} /><Chip x={400} y={360} text="WILHELM" size={30} k={a.pk(4)} /><Chip x={1440} y={360} text="NICHOLAS" size={30} k={a.pk(8)} /></>; }, nar: { arm: 'present' } },
    { at: 'English', draw: (a) => <><InkG seed={131} draw={(ink) => drawPaper(ink, 960, 440, 700, 440, -0.03, 6)} /><text x={760} y={330} fontFamily="Patrick Hand, cursive" fontSize={44} fill={INK}>Dear cousin…</text><text x={1080} y={620} fontFamily="Patrick Hand, cursive" fontSize={40} fill={INK} opacity={a.pk(W(a, 'letters', 30))}>your loving…</text></>, nar: { arm: 'point' } }],
  22: [{ at: 0, draw: (a) => <><InkG seed={132} draw={(ink) => [...drawPaper(ink, 640, 460, 420, 300, -0.06, 0), ...drawPaper(ink, 1280, 460, 420, 300, 0.05, 0)]} /><text x={640} y={480} textAnchor="middle" fontFamily="Patrick Hand, cursive" fontSize={72} fill={INK}>Willy</text><text x={1280} y={480} textAnchor="middle" fontFamily="Patrick Hand, cursive" fontSize={72} fill={INK} opacity={a.pk(W(a, 'Nicky.', 14))}>Nicky</text></>, nar: { arm: 'present', expr: 'grin' } }],
  23: [{ at: 0, draw: (a) => <Stage2><g transform="translate(400 200) scale(0.55)"><Portrait a={a} /></g></Stage2>, narNode: NarBig({ arm: 'finger' }) }],
  24: [{ at: 0, draw: (a) => <Stage2><g transform="translate(400 200) scale(0.55)"><Portrait a={a} /></g><Chip x={900} y={820} text="4 YEARS LATER: ONLY 1 THRONE" size={40} k={a.pk(W(a, 'only', 20))} bg="#FFE9A8" /></Stage2>, narNode: NarBig({ arm: 'point', expr: 'grin' }) }, { at: 'underneath', draw: (a) => <Stage2><Dominoes a={a} x={600} cols={['#C8A04A', '#C8A04A', '#5E8BC0', '#5E8BC0', '#5E8BC0']} /></Stage2>, narNode: NarBig({ arm: 'present' }) }],
  25: [mapPart({ at: 0, from: [15, 48, 3.4], fill: (iso) => teamFill(iso, null as any, 2), tags: (a) => <MapTag x={960} y={200} text="TWO TEAMS" k={a.pk(4)} size={44} />, nar: { arm: 'point' } })],
  26: [mapPart({ at: 0, from: [15, 48, 3.4], to: [15, 48, 3.8], fill: (iso, a) => teamFill(iso, a, a.t >= W(a, 'Germany', 10) ? 1 : 0), tags: (a) => <><MapTag x={620} y={240} text="GERMANY + AUSTRIA-HUNGARY" k={a.pk(W(a, 'Germany', 10))} size={32} bg="#7A5A1E" /></>, nar: { arm: 'point' } }),
    mapPart({ at: 'Italy', from: [13, 45, 4.2], fill: (iso, a) => teamFill(iso, a, 1), tags: (a) => <MapTag x={760} y={760} text="ITALY: LOOSELY ATTACHED" k={a.pk(4)} size={30} />, nar: { arm: 'shrug', expr: 'grin' } })],
  27: [mapPart({ at: 0, from: [15, 48, 3.0], to: [25, 50, 2.6], fill: (iso, a) => teamFill(iso, a, 2), tags: (a) => <MapTag x={1280} y={240} text="FRANCE + RUSSIA" k={a.pk(W(a, 'France', 6))} size={34} bg="#2A4A7A" />, nar: { arm: 'present' } }),
    mapPart({ at: 'Britain', from: [0, 52, 3.4], fill: (iso, a) => teamFill(iso, a, 2), tags: (a) => <MapTag x={960} y={240} text="BRITAIN, LEANING IN" k={a.pk(4)} size={34} bg="#2A4A7A" />, narNode: teach(900, 470, 'leaning', 0.5) })],
  28: [{ at: 0, draw: (a) => <InkG seed={106} draw={(ink, t) => [...drawPerson(ink, { seed: 'pal-1', x: 760, y: 900, k: 0.85, coat: '#7A806C', hat: 'pickel', pose: 'shake', mouth: 'grin' }, t), ...drawPerson(ink, { seed: 'pal-2', x: 760 + 2 * 0.85 * 228, y: 900, k: 0.85, coat: '#8C98A6', hat: 'kepi', hatCol: '#7A8694', pose: 'shake', mouth: 'grin', flip: true }, t)]} />, nar: { arm: 'present', expr: 'grin' } }],
  29: [{ at: 0, draw: (a) => <Stage2><Dominoes a={a} x={560} /></Stage2>, narNode: NarBig({ arm: 'present' }) }],
  30: [{ at: 0, draw: (a) => <Stage2><Dominoes a={a} x={560} start={Math.max(4, a.w('Knock'))} /></Stage2>, narNode: NarBig({ arm: 'point', expr: 'shock' }) }],
  31: [mapPart({ at: 0, from: [15, 48, 3.0], to: [19, 44, 5], fill: (iso, a) => teamFill(iso, a, 2), tags: (a) => <MapTag x={960} y={200} text="ONE PLACE…" k={a.pk(10)} size={40} />, narNode: STUNT.fly })],
  32: [mapPart({ at: 0, from: [19, 44, 5], to: [20, 43, 7], fill: (iso) => (['SRB', 'BIH', 'HRV', 'MNE', 'MKD', 'ALB', 'BGR', 'GRC', 'ROU', 'SVN'].includes(iso) ? '#E9C46A' : QC.land), tags: (a) => <MapTag x={960} y={200} text="THE BALKANS" k={a.pk(4)} size={44} />, nar: { arm: 'point' } }),
    mapPart({ at: 'empires', from: [24, 42, 5], fill: (iso) => (iso === 'TUR' ? '#C9A8A0' : AH.includes(iso) ? '#E2C98A' : QC.land), tags: (a) => <MapTag x={960} y={220} text="OLD EMPIRES, CRUMBLING" k={a.pk(4)} size={34} bg="#6B3A2E" />, nar: { arm: 'shrug' } })],
  33: [mapPart({ at: 0, from: [21, 43, 6], fill: (iso) => (['SRB', 'BGR', 'GRC', 'MNE', 'ROU', 'ALB'].includes(iso) ? '#9CC9A0' : QC.land), tags: (a) => <MapTag x={960} y={220} text="YOUNG NATIONS WANT MORE" k={a.pk(4)} size={34} bg="#2E5A3A" />, nar: { arm: 'present' } })],
  34: [mapPart({ at: 0, from: [18, 45, 7.5], fill: (iso, a) => (AH.includes(iso) && iso !== 'BIH' ? '#C8A04A' : iso === 'BIH' ? (a.t >= W(a, 'Bosnia.', 40) ? '#C8A04A' : '#E9C46A') : QC.land), tags: (a) => <MapTag x={960} y={210} text="AUSTRIA-HUNGARY GRABS BOSNIA" k={a.pk(4)} size={32} bg="#7A5A1E" />, narNode: teach(960, 600, 'Bosnia.', 0.5) })],
  35: [mapPart({ at: 0, from: [20, 44, 8.5], fill: (iso) => (iso === 'SRB' ? '#D9534F' : iso === 'BIH' ? '#C8A04A' : AH.includes(iso) ? '#E2C98A' : QC.land), tags: (a) => <MapTag x={1180} y={300} text="SERBIA: FURIOUS" k={a.pk(W(a, 'furious', 20))} size={36} bg="#8A2A22" />, nar: { arm: 'shrug', expr: 'worried' } }),
    mapPart({ at: 'people', from: [18, 44, 10], fill: (iso) => (iso === 'SRB' ? '#D9534F' : iso === 'BIH' ? '#C8A04A' : QC.land), tags: (a) => <MapTag x={960} y={240} text="MANY SERBS LIVE IN BOSNIA" k={a.pk(4)} size={32} />, narNode: teach(900, 560, 'Bosnia', 0.5) })],
  36: [mapPart({ at: 0, from: [18, 44, 10], to: [18.4, 43.86, 22], fill: (iso) => (iso === 'BIH' ? '#E9C46A' : QC.land), tags: (a) => <MapTag x={960} y={220} text="SERBS" k={a.pk(2)} size={36} />, nar: { arm: 'point' } }),
    mapPart({ at: '28th', from: [18.4, 43.86, 22], pins: [[18.41, 43.86]], tags: (a) => <><MapTag x={960} y={220} text="28 JUNE 1914" k={a.pk(2)} size={44} bg="#8A2A22" /><MapTag x={960} y={640} text="SARAJEVO" k={a.pk(8)} size={36} /></>, narNode: STUNT.drop })],
  37: [mapPart({ at: 0, from: [18.4, 43.86, 22], to: [18.4, 43.86, 30], pins: [[18.41, 43.86]], tags: (a) => <MapTag x={960} y={640} text="SARAJEVO, CAPITAL OF BOSNIA" k={a.pk(4)} size={34} />, nar: { arm: 'point' } }),
    { at: 'Archduke', draw: (a) => <><InkG seed={140} draw={(ink, t) => drawPerson(ink, { seed: 'ff', x: 960, y: 900, k: 1.1, sil: true, hat: 'plume', traits: { tache: 'handlebar' }, medals: true }, t)} /><Chip x={960} y={180} text="ARCHDUKE FRANZ FERDINAND" size={40} k={a.pk(4)} /><Chip x={960} y={260} text="HEIR TO AUSTRIA-HUNGARY" size={30} k={a.pk(W(a, 'heir', 30))} bg="#FFE9A8" /></>, narNode: teach(960, 460, 'heir', 0.5) },
    { at: 'throne', draw: (a) => <Street a={a} carX={(t) => interpolate(t, [0, 60], [-300, 600], Easing.out)} />, nar: { arm: 'present' } }],
  38: [{ at: 0, draw: (a) => <><Street a={a} carX={() => 700} /><InkG seed={88} draw={(ink) => [...ink.shape(ell(760, 430, 22, 20, 9), '#E06A7A', 1.4), ...ink.shape(ell(790, 410, 18, 16, 9), '#E06A7A', 1.4)]} /></>, nar: { arm: 'present', expr: 'grin' } }],
  39: [{ at: 0, draw: (a) => <><Street a={a} carX={() => 700} /><Chip x={1260} y={300} text="WEDDING ANNIVERSARY" size={40} k={a.pk(W(a, 'anniversary.', 10))} bg="#F6DCE0" /></>, nar: { arm: 'present' }, z: [1.15, 1.2], focus: [800, 600] }],
  40: [{ at: 0, draw: (a) => <Street a={a} carX={(t) => 400 + t * 3} />, nar: { arm: 'wave' } }, { at: 'waving', draw: (a) => <Street a={a} carX={(t) => 700 + t * 3} />, z: [1.25, 1.2], focus: [760, 640], nar: { arm: 'wave', expr: 'grin' } }],
  41: [{ at: 0, draw: (a) => <><InkG seed={109} draw={(ink, t) => drawStreet(ink, 720, t, 3)} /><g opacity={0.85}><Crowd x={-40} y={760} n={16} gap={128} k={0.4} seed="crowd-2" /></g><Plotters y={960} /><Chip x={960} y={200} text="SIX YOUNG MEN, ARMED" size={40} k={a.pk(W(a, 'six', 10))} /></>, nar: { arm: 'point', expr: 'worried' } },
    { at: 'Bosnian', draw: (a) => <><InkG seed={109} draw={(ink, t) => drawStreet(ink, 720, t, 3)} /><Plotters y={940} /><Chip x={960} y={220} text="BOSNIAN SERBS" size={40} k={a.pk(4)} /></>, nar: { arm: 'present' } }],
  42: [{ at: 0, draw: (a) => <><InkG seed={112} draw={(ink) => [...ink.shape(box(640, 240, 1280, 700), '#2A2522', 2.4),
      ...ink.shape(sq([[880, 640], [870, 470], [900, 460], [1000, 455], [1040, 470], [1040, 640], [1000, 660], [900, 660]], 0.05), '#0F0D0E', 2.2),
      ...[[885, 470, 870, 360], [925, 462, 920, 320], [965, 458, 968, 310], [1005, 462, 1016, 330], [1040, 520, 1100, 450]].flatMap(([x0, y0, x1, y1]) => ink.limb([[x0 + 10, y0], [x1 + 10, y1]], [16, 14], '#0F0D0E'))]} />
      <Chip x={960} y={780} text="SECRET GROUP: THE BLACK HAND" size={40} k={a.pk(W(a, 'Black', 20))} /></>, nar: { arm: 'point', expr: 'worried' } }],
  43: [{ at: 0, draw: (a) => { const thr = Math.max(6, a.w('throws')); const b = projectile(a.t, thr, [520, 600], [14, -18], 1.5); return <><InkG seed={113} draw={(ink, t) => [...drawStreet(ink, 720, t, 3), ...drawPerson(ink, { seed: 'plotter-0', x: 460, y: 960, k: 0.8, sil: '#2A2630', pose: a.t < thr ? 'stand' : 'throw', traits: { tache: 'none' } }, t), ...drawCar(ink, 1300, 940, 0.8, t, {}), ...(a.t >= thr ? ink.shape(ell(b.x, b.y, 20, 20, 9), '#2A2420', 2) : [])]} /></>; }, nar: { arm: 'shrug', expr: 'shock' } }],
  44: [{ at: 0, draw: (a) => { const b = projectile(a.t, 0, [1260, 660], [-10, -18], 1.4, { y: 920, e: 0.3, maxBounces: 2 }); return <><InkG seed={114} draw={(ink, t) => [...drawStreet(ink, 720, t, 3), ...carRiders(1300, 940, 0.8).flatMap((r) => drawPerson(ink, r, t)), ...drawCar(ink, 1300, 940, 0.8, t, {}), ...drawCar(ink, 400, 950, 0.8, t, { col: '#4A3A2E' }), ...ink.shape(ell(b.x, b.y, 20, 20, 9), '#2A2420', 2)]} /><Chip x={1300} y={500} text="BOING!" size={44} k={a.pk(W(a, 'bounces', 4))} rot={8} /></>; }, nar: { arm: 'shrug', expr: 'shock' } },
    { at: 'explodes', draw: (a) => <InkG seed={115} draw={(ink, t) => [...drawStreet(ink, 720, t, 3), ...drawCar(ink, 1400, 940, 0.8, t, {}), ...drawCar(ink, 400, 950, 0.8, t, { col: '#4A3A2E' }), ...drawSmoke(ink, 400, 900, interpolate(a.t, [0, 14], [0.4, 1.6], Easing.out), t)]} />, nar: { arm: 'shrug', expr: 'shock' } }],
  45: [{ at: 0, draw: (a) => <><Street a={a} carX={() => 900} /><InkG seed={133} draw={(ink, t) => drawSmoke(ink, 200, 860, 0.9, t, '#B8B2A8')} /><Chip x={1350} y={300} text="ARCHDUKE: FINE" size={40} k={a.pk(W(a, 'fine.', 20))} bg="#E2F0D9" /></>, nar: { arm: 'present', expr: 'worried' } }],
  46: [{ at: 0, draw: (a) => <><InkG seed={115} draw={(ink, t) => drawStreet(ink, 720, t, 3)} /><Plotters pose="run" spread={a.t * 8} y={960} /><Chip x={960} y={220} text="SCATTER!" size={44} k={a.pk(W(a, 'scatter.', 20))} rot={-4} /></>, nar: { arm: 'shrug' } }],
  47: [{ at: 0, draw: (a) => <><InkG seed={117} draw={(ink, t) => [...drawStreet(ink, 720, t, 4), ...PrincipSil(960, 960, 0.95)(ink, t)]} /><Chip x={960} y={250} text="GAVRILO PRINCIP, 19" size={42} k={a.pk(W(a, 'Gavrilo', 10))} /></>, narNode: teach(960, 520, 'Princip', 0.5) },
    { at: 'wanders', draw: (a) => <><InkG seed={118} draw={(ink, t) => [...drawStreet(ink, 720, t, 4), ...PrincipSil(800 + a.t * 4, 960, 0.95, 'walk')(ink, t)]} /><Chip x={700} y={300} text="PLAN FAILED…" size={40} k={a.pk(W(a, 'failed.', 30))} rot={4} /></>, nar: { arm: 'shrug' } }],
  48: [{ at: 0, draw: (a) => <><TownHall /><Chip x={960} y={120} text="TOWN HALL" size={38} k={a.pk(4)} /></>, nar: { arm: 'point' } },
    { at: 'visit', draw: (a) => <><InkG seed={134} draw={(ink, t) => drawPerson(ink, { seed: 'ff', x: 960, y: 920, k: 1.0, sil: true, hat: 'plume', traits: { tache: 'handlebar' }, pose: 'point', medals: true }, t)} /><Chip x={960} y={200} text="VISIT THE WOUNDED" size={40} k={a.pk(2)} /></>, nar: { arm: 'present' } }],
  49: [{ at: 0, draw: (a) => <><Hospital /><Chip x={960} y={290} text="HOSPITAL" size={38} k={a.pk(2)} /></>, nar: { arm: 'present' } }],
  50: [{ at: 0, draw: (a) => <><InkG seed={121} draw={(ink) => drawPaper(ink, 960, 450, 640, 420, -0.03, 0, '#F1E4C3')} /><InkG seed={122} draw={(ink) => [...ink.line([[720, 600], [880, 520], [1000, 540], [1200, 330]], 3.2, { alpha: 0.35 }), ...ink.line([[720, 600], [880, 520], [960, 360], [1100, 300]], 4.4)]} /><Chip x={960} y={170} text="ROUTE CHANGED" size={38} k={a.pk(4)} /></>, nar: { arm: 'point' } },
    { at: 'nobody', draw: (a) => <><InkG seed={123} draw={(ink, t) => [...drawCar(ink, 960, 920, 1.2, t, {}), ...drawPerson(ink, { seed: 'driver-1914', x: 1030, y: 800, k: 0.55, hat: 'cap', hatCol: '#4A4A3A', coat: '#4A4A3A', pose: 'stand', mouth: 'grin', look: [1, 0] }, t)]} /><Chip x={1220} y={330} text="THE DRIVER: NOT TOLD" size={38} k={a.pk(6)} rot={4} /></>, nar: { arm: 'shrug', expr: 'grin' } },
    { at: 'Latin', draw: (a) => <><Bridge /><Chip x={960} y={560} text="LATIN BRIDGE" size={40} k={a.pk(4)} /></>, nar: { arm: 'point' } }],
  51: [{ at: 0, draw: (a) => <TurnCar a={a} turn={Math.max(6, a.w('right'))} />, nar: { arm: 'shrug', expr: 'shock' } }],
  52: [{ at: 0, draw: (a) => <><Street a={a} carX={() => 900} /><InkG seed={127} draw={(ink, t) => drawPerson(ink, { seed: 'shouter', x: 1560, y: 960, k: 0.75, coat: '#6B5B48', hat: 'flatcap', pose: 'point', mouth: 'open', flip: true }, t)} /><Chip x={1480} y={330} text="WRONG WAY!" size={42} k={a.pk(W(a, 'wrong', 6))} bg="#F3D9C2" /></>, nar: false }],
  53: [{ at: 0, draw: (a) => <><Street a={a} carX={(t) => 900 - Math.max(0, Math.min(t - W(a, 'reverse.', 20), 30)) * 3} /><Chip x={1300} y={330} text="REVERSE…" size={40} k={a.pk(W(a, 'reverse.', 20))} /></>, nar: { arm: 'chin', expr: 'worried' } }],
  54: [{ at: 0, draw: (a) => <><Street a={a} carX={() => 810} stall /><InkG seed={128} draw={(ink, t) => drawSmoke(ink, 520, 880, 0.5, t, '#C9C2B6')} /><Chip x={810} y={330} text="STALLED" size={42} k={a.pk(W(a, 'stalls,', 6))} rot={-5} /></>, nar: { arm: 'chin', expr: 'worried' } },
    { at: 'standing', draw: (a) => <><Street a={a} carX={() => 810} stall /><InkG seed={129} draw={(ink, t) => PrincipSil(1340, 1000, 0.95, 'stand', true)(ink, t)} /><Chip x={1340} y={360} text="PRINCIP" size={38} k={a.pk(W(a, 'Princip.', 30))} /></>, nar: false }],
  55: [{ at: 0, bg: 'dark', draw: (a) => <>{[0, 1].map((i) => a.t > 8 + i * 12 && <rect key={i} x={0} y={0} width={1920} height={1080} fill="#FFF6E0" opacity={Math.max(0, 0.45 - (a.t - 8 - i * 12) / 12)} />)}</>, nar: false }],
  56: [{ at: 0, bg: 'dark', draw: (a) => <><InkG seed={130} draw={(ink, t) => drawCar(ink, 960, 700, 1.1, t, { col: '#3A3438' })} /><Chip x={960} y={300} text="SARAJEVO, 28 JUNE 1914" size={36} k={a.pk(6)} bg="#2E2A30" c="#F2E6CF" /></>, nar: { arm: 'idle', expr: 'worried' } },
    { at: 'One', bg: 'dark', draw: (a) => <><Chip x={720} y={460} text="1 WRONG TURN" size={44} k={a.pk(2)} bg="#2E2A30" c="#F2E6CF" /><Chip x={1200} y={460} text="2 SHOTS" size={44} k={a.pk(W(a, 'shots.', 20))} bg="#2E2A30" c="#F2E6CF" /></>, nar: { arm: 'idle', expr: 'worried' } }],
};

export const PILOT: Record<string, React.FC<SP>> = Object.fromEntries(Object.entries(SC).map(([n, parts]) => [`k${String(n).padStart(3, '0')}`, cuts(parts)]));
