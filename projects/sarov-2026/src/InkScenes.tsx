/** Reusable full-frame ink scenes for Sarov. Each takes the local frame t and options; all hand-drawn. */
import React from 'react';
import { interpolate, Easing } from '@engine/lib/core';
import { springPop } from '@engine/lib/physics';
import * as K from './InkKit';
const { InkG, Chip, Sky, Room, Dim } = K;

export type A = { t: number; pk: (at: number) => number; quiet: boolean };
export const G: React.FC<{ s: number; d: (ink: any, t: number) => any[] }> = ({ s, d }) => <InkG seed={s} draw={d} />;
const ease = (t: number, a: number, b: number, x0: number, x1: number) => interpolate(t, [a, b], [x0, x1], Easing.inOut);

/** Paper chip at the top of the frame (the only text on a story beat). */
export const Top: React.FC<{ a: A; text: string; at?: number; y?: number; size?: number; dark?: boolean; x?: number }> = ({ a, text, at = 6, y = 150, size, dark, x = 960 }) => {
  const sz = size ?? Math.max(30, Math.min(56, Math.floor(1500 / (text.length * 0.6))));
  return <Chip x={x} y={y} text={text} size={sz} k={a.pk(at)} bg={dark ? '#26343A' : K.PAPER} c={dark ? K.GOLD : K.INK} rot={-1.5} />;
};
/** Big counter chip. */
export const Num: React.FC<{ a: A; value: number; label: string; prefix?: string; suffix?: string; x?: number; y?: number; at?: number; dark?: boolean }> = ({ a, value, label, prefix, suffix = '', x = 960, y = 420, at = 4, dark }) => {
  const v = Math.round(interpolate(a.t, [at, at + 24], [0, value], Easing.out));
  const k = a.pk(at);
  if (k <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <G s={value % 97 + 5} d={(ink) => ink.shape(K.sq([[-330, -150], [330, -156], [336, 140], [-326, 146]], 0.05), dark ? '#26343A' : '#F6F1E4', 2.4)} />
      {prefix && <text y={-88} textAnchor="middle" fontFamily="TagBold" fontSize={34} fill={dark ? '#CFC6B2' : '#6A5A4A'}>{prefix}</text>}
      <text y={40} textAnchor="middle" fontFamily="TagBold" fontSize={140} fill={dark ? K.GOLD : K.RED}>{v.toLocaleString('en-US')}{suffix}</text>
      <text y={110} textAnchor="middle" fontFamily="Patrick Hand, TagBold" fontSize={40} fill={dark ? '#E8E0CC' : K.INK}>{label}</text>
    </g>
  );
};

/* ------------------------------------------------------------------ landscapes */
export const Forest: React.FC<{ t: number; river?: boolean; church?: boolean | 'empty'; sky?: any; monk?: 'walk' | 'stay' | null; dusk?: boolean; dim?: number }> = ({ t, river, church, sky, monk, dusk, dim }) => (
  <>
    <Sky kind={sky ?? (dusk ? 'dusk' : 'day')} />
    <G s={11} d={(ink) => [...K.hills(ink, 640, '#9DBE8A', 46, 1), ...K.forestRow(ink, 700, 15, 0.9, '#4E7A4A', 1)]} />
    {church && <G s={12} d={(ink) => K.monastery(ink, 1240, 760, 0.42, church === 'empty' ? { dome: '#9A9488', wall: '#D8D2C4' } : {})} />}
    <G s={13} d={(ink) => [...K.ground(ink, 760, '#7FA868'), ...(river ? K.river(ink, 780) : [])]} />
    {monk && <G s={14} d={(ink, f) => K.sil(ink, 'theodosius', monk === 'walk' ? ease(t, 0, 150, 260, 820) : 840, 960, 0.62, f, monk === 'walk' && t < 150 ? 'walk' : 'think', false, '#3A3448')} />}
    <G s={15} d={(ink) => [...K.pine(ink, -40, 1120, 2.2, '#2E5A34'), ...K.pine(ink, 1960, 1120, 2.3, '#2E5A34')]} />
    {dim ? <Dim o={dim} /> : null}
  </>
);
export const Monastery: React.FC<{ t: number; grow?: boolean; walker?: boolean; closed?: boolean; empty?: boolean; dusk?: boolean; pilgrims?: boolean; monks?: number; stamp?: string; a?: A; car?: boolean }> = ({ t, grow, walker, closed, empty, dusk, pilgrims, monks = 0, stamp, a, car }) => {
  const n = grow ? Math.max(1, Math.min(5, Math.floor(t / 14) + 1)) : 5;
  return (
    <>
      <Sky kind={dusk || empty ? 'dusk' : 'day'} />
      <G s={21} d={(ink) => [...K.hills(ink, 620, '#9DBE8A', 40, 3), ...K.forestRow(ink, 690, 15, 0.8, '#4E7A4A', 3)]} />
      <G s={22 + n} d={(ink) => K.monastery(ink, 960, 820, 0.78, { n, closed, ...(empty || closed ? { dome: '#9A9488', wall: '#D8D2C4' } : {}) })} />
      <G s={27} d={(ink) => K.ground(ink, 820, empty ? '#8E9A6E' : '#7FA868')} />
      {walker && <G s={28} d={(ink, f) => K.sil(ink, 'prokhor', ease(t, 0, 150, 160, 860), 1010, 0.6, f, t < 150 ? 'walk' : 'wave', false, '#3A3448')} />}
      {monks > 0 && <G s={29} d={(ink, f) => [...Array(monks)].flatMap((_, i) => K.P(ink, K.MONK('monk' + i), 330 + i * 190, 1000 + (i % 2) * 16, 0.5, f + i * 7, { pose: 'stand' }))} />}
      {pilgrims && <G s={30} d={(ink, f) => [...Array(8)].flatMap((_, i) => K.P(ink, K.PEASANT('pil' + i, i), -140 + i * 170 + t * 1.5, 1010 + (i % 2) * 18, 0.52, f + i * 5, { pose: 'walk' }))} />}
      {car && <G s={31} d={(ink, f) => [...K.car40s(ink, ease(t, 0, 70, -300, 520), 1010, 0.9, f), ...(t > 70 ? [...K.P(ink, K.OFFICER('nkvd1'), 760, 1010, 0.55, f, { pose: 'point' }), ...K.P(ink, K.OFFICER('nkvd2'), 640, 1014, 0.52, f, { pose: 'watch' })] : [])]} />}
      {stamp && a && <g transform={`translate(1000 430) rotate(-9) scale(${a.pk(26)})`}><G s={32} d={(ink) => ink.shape(K.sq([[-200, -70], [200, -74], [204, 66], [-196, 70]], 0.04), '#F6F1E400', 3.2)} /><text y={30} textAnchor="middle" fontFamily="TagBold" fontSize={92} fill={K.RED}>{stamp}</text></g>}
      <G s={33} d={(ink) => [...K.pine(ink, -60, 1130, 2.1, '#2E5A34'), ...K.pine(ink, 1990, 1130, 2.2, '#2E5A34')]} />
    </>
  );
};
export const Hermit: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sky kind="night" />
    <G s={41} d={(ink) => [...K.ink_moon(ink), ...K.hills(ink, 640, '#22364A', 40, 5), ...K.forestRow(ink, 700, 16, 0.9, '#183020', 5), ...K.ground(ink, 820, '#1A2A22'), ...K.rock(ink, 960, 880, 1.1)]} />
    <G s={42} d={(ink, f) => K.sil(ink, 'seraphim', 960, 760, 0.62, f, 'think', false, '#3A3448')} />
    <G s={43} d={(ink) => [...K.pine(ink, -60, 1130, 2.1, '#0E2016'), ...K.pine(ink, 1990, 1130, 2.2, '#0E2016')]} />
  </>
);
export const BearScene: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sky kind="dawn" />
    <G s={51} d={(ink) => [...K.hills(ink, 640, '#9DBE8A', 46, 7), ...K.forestRow(ink, 700, 15, 0.9, '#4E7A4A', 7), ...K.ground(ink, 800, '#7FA868')]} />
    <G s={52} d={(ink, f) => [...K.sil(ink, 'seraphim', 720, 1010, 0.62, f, 'point', false, '#3A3448'), ...K.bread(ink, 870, 700 + Math.sin(f / 9) * 3, 0.8)]} />
    <G s={53} d={(ink, f) => K.bear(ink, ease(t, 0, 90, 1700, 1180), 1010, 1.0, f, true)} />
    <G s={54} d={(ink) => [...K.pine(ink, -60, 1130, 2.1, '#2E5A34'), ...K.pine(ink, 1990, 1130, 2.2, '#2E5A34')]} />
  </>
);
export const FenceScene: React.FC<{ t: number; soldiers?: boolean; gate?: boolean; open?: boolean; crowd?: boolean; night?: boolean; dusk?: boolean; sign?: string; buildings?: boolean; a?: A }> = ({ t, soldiers, gate, open, crowd, night, dusk, sign, buildings }) => {
  const op = open ? ease(t, 10, 50, 0, 1) : 0;
  return (
    <>
      <Sky kind={night ? 'night' : dusk ? 'dusk' : 'day'} />
      <G s={61} d={(ink) => [...K.hills(ink, 600, night ? '#22364A' : '#9DBE8A', 40, 9), ...K.forestRow(ink, 650, 16, 0.75, night ? '#183020' : '#4E7A4A', 9)]} />
      {buildings && <G s={62} d={(ink, f) => [...K.block(ink, 560, 760, 260, 300, '#C9B89A', f, { lit: night ? 7 : 3, seed: 1 }), ...K.block(ink, 860, 760, 320, 380, '#BBA98A', f, { lit: night ? 6 : 2, seed: 4 }), ...K.block(ink, 1220, 760, 240, 260, '#C9B89A', f, { lit: night ? 8 : 3, seed: 7 }), ...K.chimney(ink, 1500, 760, 300, f)]} />}
      {crowd && <G s={63} d={(ink, f) => [...Array(7)].flatMap((_, i) => K.P(ink, K.TOWNS('cr' + i, i), 420 + i * 170, 850, 0.42, f + i * 9, { pose: i % 3 === 0 ? 'wave' : 'stand' }))} />}
      <G s={64} d={(ink) => [...K.ground(ink, 860, night ? '#1A2A22' : '#7FA868'), ...K.fence(ink, 900, -200, 2120, op), ...K.tower(ink, 230, 900, 0.95, !!night)]} />
      {gate && <G s={65} d={(ink) => { const a = -op * 1.2; const R = (x: number, y: number): K.Pt => [1190 + (x - 1190) * Math.cos(a) - (y - 790) * Math.sin(a), 790 + (x - 1190) * Math.sin(a) + (y - 790) * Math.cos(a)]; return [...ink.shape(K.box(1170, 740, 1200, 900), '#C9C4B8', 1.6), ...ink.shape([R(1190, 778), R(1580, 778), R(1580, 802), R(1190, 802)], '#F4F2EC', 1.6), ...[0, 1, 2, 3].flatMap((i) => ink.shape([R(1220 + i * 90, 778), R(1265 + i * 90, 778), R(1265 + i * 90, 802), R(1220 + i * 90, 802)], K.RED, 0.6)), ...K.block(ink, 1620, 900, 180, 200, '#C9B07A', 0, { lit: 3 })]; }} />}
      {sign && <><G s={66} d={(ink) => K.gateSign(ink, 760, 980, 400)} /><text x={960} y={762} textAnchor="middle" fontFamily="TagBold" fontSize={42} fill={K.INK}>{sign}</text></>}
      {soldiers && <G s={67} d={(ink, f) => [0, 1].flatMap((i) => K.P(ink, K.SOLDIER('sol' + i), ((i ? 1500 : 500) + (i ? -1 : 1) * t * 1.2 + 2600) % 2200 - 100, 1010, 0.55, f + i * 9, { pose: 'march', flip: !!i }))} />}
      {night && <Dim o={0.15} />}
    </>
  );
};
export const Town: React.FC<{ t: number; night?: boolean; kids?: boolean; families?: boolean; fence?: boolean; fireGone?: boolean; dim?: number }> = ({ t, night, kids, families, fence = true, dim }) => (
  <>
    <Sky kind={night ? 'night' : 'day'} />
    <G s={71} d={(ink) => [...K.hills(ink, 560, night ? '#22364A' : '#9DBE8A', 30, 11), ...K.forestRow(ink, 600, 18, 0.6, night ? '#183020' : '#4E7A4A', 11)]} />
    <G s={72} d={(ink, f) => [...K.block(ink, 300, 780, 300, 360, '#D8C8A8', f, { lit: night ? 6 : 2, seed: 2 }), ...K.block(ink, 640, 780, 360, 440, '#C8B898', f, { lit: night ? 5 : 2, seed: 5 }), ...K.block(ink, 1060, 780, 300, 320, '#D8C8A8', f, { lit: night ? 7 : 2, seed: 8 }), ...K.block(ink, 1400, 780, 380, 400, '#C0B090', f, { lit: night ? 6 : 2, seed: 9 })]} />
    <G s={73} d={(ink) => [...K.ground(ink, 800, night ? '#1E2A24' : '#8FB070'), ...(fence ? K.fence(ink, 1100, -200, 2120) : [])]} />
    {kids && <G s={74} d={(ink, f) => [...[0, 1, 2, 3].flatMap((i) => K.P(ink, K.TOWNS('kid' + i, i), 560 + i * 200 + Math.sin(f / 10 + i) * 40, 1000, 0.36, f + i * 4, { pose: 'run', flip: i % 2 === 1 })), ...ink.shape(K.ell(860 + Math.sin(f / 7) * 120, 980 - Math.abs(Math.sin(f / 7)) * 60, 22, 22, 10), '#F4F2EC', 1.4)]} />}
    {families && <G s={75} d={(ink, f) => [...[0, 1, 2].flatMap((i) => K.P(ink, K.TOWNS('fam' + i, i), 1240 + i * 120, 1010, i === 2 ? 0.36 : 0.5, f + i * 7, { pose: i === 2 ? 'wave' : 'walk' }))]} />}
    {dim ? <Dim o={dim} /> : null}
  </>
);
export const LabBuilding: React.FC<{ t: number; dusk?: boolean; night?: boolean; sign?: string; workers?: boolean }> = ({ t, dusk = true, night, sign, workers }) => (
  <>
    <Sky kind={night ? 'night' : dusk ? 'dusk' : 'day'} />
    <G s={81} d={(ink) => [...K.hills(ink, 600, night ? '#22364A' : '#9DBE8A', 40, 13), ...K.forestRow(ink, 650, 16, 0.75, night ? '#183020' : '#4E7A4A', 13)]} />
    <G s={82} d={(ink, f) => [...K.block(ink, 480, 820, 900, 300, '#B89A74', f, { lit: night ? 8 : 5, seed: 6, roof: '#6B4A2B' }), ...K.chimney(ink, 1300, 520, 140, f)]} />
    <G s={83} d={(ink) => [...K.ground(ink, 820, night ? '#1A2A22' : '#7FA868'), ...K.pine(ink, -40, 1120, 2.0, night ? '#0E2016' : '#2E5A34'), ...K.pine(ink, 1960, 1120, 2.2, night ? '#0E2016' : '#2E5A34')]} />
    {sign && <><G s={84} d={(ink) => K.gateSign(ink, 760, 1000, 400)} /><text x={960} y={782} textAnchor="middle" fontFamily="TagBold" fontSize={46} fill={K.INK}>{sign}</text></>}
    {workers && <G s={85} d={(ink, f) => [...K.P(ink, K.SCI('w1'), 380, 1010, 0.52, f, { pose: 'walk' }), ...K.P(ink, K.SCI('w2', true), 1560, 1010, 0.5, f, { pose: 'walk', flip: true })]} />}
  </>
);
/** Interior of an office / lab, with optional people and props. */
export const Interior: React.FC<{ t: number; dark?: boolean; wall?: string; window?: 'night' | 'day' | null; children?: React.ReactNode }> = ({ t, dark, wall, window = 'night', children }) => (
  <>
    <Room dark={dark} wall={wall} />
    {window && <G s={91} d={(ink) => [...ink.shape(K.box(240, 210, 560, 560), window === 'night' ? '#1E2A44' : '#BFE0F2', 2.4), ...ink.line([[400, 210], [400, 560]], 2.0), ...ink.line([[240, 385], [560, 385]], 2.0)]} />}
    {children}
  </>
);
export const Candles: React.FC<{ t: number; n?: number; sill?: boolean }> = ({ t, n = 5, sill = true }) => (
  <>
    <rect x={-400} y={-400} width={2800} height={1900} fill="#12151C" />
    <G s={101} d={(ink, f) => [...(sill ? ink.shape(K.box(420, 760, 1500, 800), '#3A3026', 1.6) : []), ...[...Array(n)].flatMap((_, i) => K.candle(ink, 960 + (i - (n - 1) / 2) * 150, 760, f + i * 5, 1.3))]} />
    <radialGradient id="cg"><stop offset="0" stopColor="#FFD98A" stopOpacity={0.28} /><stop offset="1" stopColor="#FFD98A" stopOpacity={0} /></radialGradient>
    <ellipse cx={960} cy={680} rx={640} ry={300} fill="url(#cg)" />
  </>
);
export const Corkboard: React.FC<{ a: A; title: string; items: string[]; red?: boolean; q?: boolean }> = ({ a, title, items, q }) => (
  <>
    <Room wall="#C9B58E" />
    <G s={111} d={(ink) => K.board(ink, 960, 470, 1320, 640)} />
    <Chip x={960} y={210} text={title} size={52} k={a.pk(2)} rot={-1} />
    {items.map((it, i) => <g key={i}><Chip x={560 + (i % 2) * 760} y={360 + Math.floor(i / 2) * 170 + (i % 2) * 30} text={it} size={Math.min(40, Math.floor(620 / (it.length * 0.56)))} k={a.pk(12 + i * 12)} rot={i % 2 ? 2 : -2} /><G s={112 + i} d={(ink) => a.pk(12 + i * 12) > 0 ? ink.dot(560 + (i % 2) * 760, 326 + Math.floor(i / 2) * 170 + (i % 2) * 30, 10, 10, K.RED) : []} /></g>)}
    {q && <text x={960} y={760} textAnchor="middle" fontFamily="TagBold" fontSize={150} fill={K.RED} opacity={a.pk(30)}>?</text>}
  </>
);
export const DeskDoc: React.FC<{ a: A; dark?: boolean; stamp?: boolean; phone?: boolean; who?: any; lampOn?: boolean }> = ({ a, dark, stamp, phone, who, lampOn = true }) => (
  <Interior t={a.t} dark={dark} window="night">
    <G s={121} d={(ink) => [...K.desk(ink, 960, 820, 900), ...K.lamp(ink, 1320, 794, lampOn), ...(phone ? K.phone(ink, 620, 794) : [])]} />
    <G s={122} d={(ink) => K.paper(ink, 960, 740 - 30 * a.pk(2), 300, 190, -0.06, 6, '#F3EAD2', stamp)} />
    {who && <G s={123} d={(ink, f) => K.P(ink, who, 1500, 1060, 0.62, f, { pose: 'think' })} />}
  </Interior>
);
export const Podium: React.FC<{ t: number; who?: string; person?: any; dark?: boolean; label?: string }> = ({ t, who, person, dark }) => (
  <>
    <Room dark={dark} wall="#5A6A7A" />
    <G s={131} d={(ink, f) => [...(who ? K.sil(ink, who, 960, 980, 0.72, f, 'stand') : K.P(ink, person, 960, 980, 0.72, f, { pose: 'stand' })), ...ink.shape(K.sq([[850, 1010], [1070, 1010], [1050, 830], [870, 830]], 0.04), '#6B4A2B', 2.2), ...[910, 960, 1010].flatMap((x, i) => [...ink.line([[x, 830], [x + (i - 1) * 24, 750]], 1.4), ...ink.shape(K.ell(x + (i - 1) * 24, 740, 14, 18, 8), '#2A2A30', 1.0)])]} />
  </>
);
export const Steppe: React.FC<{ t: number; flash?: number }> = ({ t, flash = 0 }) => (
  <>
    <Sky kind="dawn" />
    <G s={141} d={(ink) => [...K.ground(ink, 700, '#C9B27A'), ...ink.line([[1180, 700], [1180, 520]], 1.6), ...ink.shape(K.box(1160, 500, 1200, 520), '#6A6E74', 1.2), ...ink.shape(K.box(300, 760, 620, 860), '#8A8070', 2.0), ...ink.shape(K.box(360, 790, 560, 812), '#1E1E22', 1.0)]} />
    <G s={142} d={(ink, f) => [0, 1, 2].flatMap((i) => K.P(ink, K.SCI('obs' + i, i === 1), 720 + i * 150, 1010, 0.5, f, { pose: 'watch', look: [1, -0.3] }))} />
    {flash > 0 && <><rect x={-400} y={-400} width={2800} height={1900} fill="#FFF6DA" opacity={flash * 0.55} /><ellipse cx={1180} cy={600} rx={260 * flash + 60} ry={160 * flash + 40} fill="#FFF3C4" opacity={flash * 0.8} /></>}
  </>
);
export const SkyPlane: React.FC<{ t: number; kind?: any; bomber?: boolean; dust?: boolean; chute?: boolean }> = ({ t, kind = 'day', bomber, dust, chute }) => (
  <>
    <Sky kind={kind} />
    <G s={151} d={(ink) => [...ink.shape(K.ell(400, 300, 220, 60, 12), '#FFFFFFAA', 0.4), ...ink.shape(K.ell(1500, 220, 260, 70, 12), '#FFFFFF99', 0.4)]} />
    {dust && <G s={152} d={(ink, f) => [...Array(9)].flatMap((_, i) => ink.shape(K.ell(300 + i * 170 + Math.sin(f / 20 + i) * 30, 560 + Math.sin(i * 2) * 60, 90, 40, 10), '#C8B89A66', 0.3))} />}
    <G s={153} d={(ink, f) => K.plane(ink, ease(t, 0, 200, 300, 1300), 440, bomber ? 1.25 : 1.0, f, bomber ? '#B8BEC4' : '#C9CED3')} />
    {chute && t > 40 && <G s={154} d={(ink) => { const y = ease(t, 40, 160, 520, 760); return [...ink.shape([[880, y - 200], [1060, y - 200], [1100, y - 150], [840, y - 150]], '#F2F2EE', 1.8), ...ink.line([[860, y - 150], [930, y - 20]], 0.8), ...ink.line([[1080, y - 150], [1010, y - 20]], 0.8), ...K.bomb(ink, 970, y, 0.3)]; }} />}
  </>
);
export const SeaPlatform: React.FC<{ t: number; night?: boolean; dim?: number; missile?: number }> = ({ t, night, dim, missile }) => (
  <>
    <Sky kind={night ? 'night' : 'grey'} />
    <G s={161} d={(ink, f) => [...ink.shape([[-300, 560], [500, 540], [900, 556], [2300, 548], [2300, 600], [-300, 600]], '#5A6A6A', 1.0), ...K.sea(ink, 600, f, night ? '#1E3448' : '#3E6E8E')]} />
    <G s={162} d={(ink) => K.platform(ink, 1000, 640, 1.0)} />
    <G s={163} d={(ink, f) => [...K.P(ink, K.SCI('nyo1'), 880, 640, 0.3, f, { pose: 'watch' }), ...K.P(ink, K.SCI('nyo2'), 960, 640, 0.3, f, { pose: 'point' })]} />
    {missile !== undefined && <G s={164} d={(ink) => K.missile(ink, 1180, 520, 0.6, -0.5)} />}
    {dim ? <Dim o={dim} /> : null}
  </>
);
export const Ward: React.FC<{ t: number; dark?: boolean }> = ({ t, dark }) => (
  <Interior t={t} dark={dark} wall="#DDE6E4" window="day">
    <G s={171} d={(ink) => [0, 1].flatMap((i) => [...ink.shape(K.box(700 + i * 520, 760, 1100 + i * 520, 820), '#F4F6F6', 1.8), ...ink.shape(K.box(700 + i * 520, 740, 800 + i * 520, 770), '#FFFFFF', 1.2), ...ink.line([[710 + i * 520, 820], [710 + i * 520, 920]], 2), ...ink.line([[1090 + i * 520, 820], [1090 + i * 520, 920]], 2)])} />
    <G s={172} d={(ink, f) => [...K.P(ink, K.DOCTOR('doc1'), 600, 1010, 0.6, f, { pose: 'think' }), ...K.P(ink, K.DOCTOR('nurse1', true), 1180, 1010, 0.56, f, { pose: 'stand' })]} />
  </Interior>
);
export const FireSite: React.FC<{ t: number; out?: boolean; hose?: boolean }> = ({ t, out, hose = true }) => (
  <>
    <Sky kind="night" />
    <G s={181} d={(ink) => [...K.forestRow(ink, 640, 16, 0.75, '#183020', 15), ...K.ground(ink, 820, '#1A2A22')]} />
    <G s={182} d={(ink, f) => [...K.block(ink, 560, 820, 760, 300, '#8A8070', f, { lit: 1, seed: 2 }), ...(out ? K.chimney(ink, 1100, 520, 0, f) : [])]} />
    {!out && <G s={183} d={(ink, f) => [0, 1, 2].flatMap((i) => ink.shape([[760 + i * 160, 520], [800 + i * 160, 380 - Math.sin(f / 3 + i) * 30], [840 + i * 160, 520]], i % 2 ? '#F5B640' : '#E8742E', 1.2))} />}
    {hose && <G s={184} d={(ink, f) => [...K.P(ink, K.FIRE('ff1'), 380, 1010, 0.55, f, { pose: 'aim' }), ...ink.limb([[470, 830], [700, 600], [800, 520]], [6, 6, 6], '#9CC3DA80')]} />}
    <G s={185} d={(ink) => K.fence(ink, 1080, -200, 2120)} />
  </>
);
export const Hangar: React.FC<{ t: number; big?: boolean; cut?: number; workers?: boolean }> = ({ t, big = true, cut = 0, workers = true }) => (
  <Interior t={t} wall="#B8B0A0" window={null}>
    <G s={191} d={(ink) => [...ink.shape([[-200, 300], [960, 120], [2120, 300], [2120, 330], [960, 150], [-200, 330]], '#8A8070', 1.6), ...[0, 1, 2, 3, 4].flatMap((i) => ink.line([[100 + i * 430, 280 - (i < 3 ? i : 4 - i) * 50], [100 + i * 430, 760]], 1.4))]} />
    <G s={192} d={(ink) => cut > 0 ? [...K.bomb(ink, 900 - cut * 120, 600, big ? 1.4 : 1)] : K.bomb(ink, 960, 600, big ? 1.4 : 1)} />
    {cut > 0 && <G s={193} d={(ink) => ink.line([[960 + cut * 60, 440], [960 + cut * 60, 760]], 3)} />}
    {workers && <G s={194} d={(ink, f) => [...K.P(ink, K.SCI('h1'), 360, 1010, 0.5, f, { pose: 'point' }), ...K.P(ink, { seed: 'h2', x: 0, y: 0, coat: '#5A6A7A', trousers: '#3A3A44', hat: 'flatcap' }, 1580, 1010, 0.5, f, { pose: 'think', flip: true })]} />}
  </Interior>
);
