/**
 * Sarov: every shot of the film, driven by src/vis.json (written by tools/make_beats.py from tools/plan.py).
 *   clip shots   a History Map clip or a real news page (build/maps/<clip>/fNNNN.jpg), the narrator small in front,
 *                pointing his staff at the pin as it lands or at the highlighted line as the swipe starts
 *   scene shots  teaching parts on the grey stage (sign, icon, counter, list, labelled silhouette, drawn scene),
 *                each starting on its spoken word; the framing changes every 1.8 s in the first minute, 2.5 s after
 * Times are absolute frames (the voiceover starts at frame 0, so frame = voiceover seconds × 30).
 */
import React from 'react';
import { useCurrentFrame, interpolate, Easing, Sequence, random } from '@engine/lib/core';
import { springPop } from '@engine/lib/physics';
import { CameraRig, Layer } from '@engine/fx/Camera';
import { GreyStage } from '@engine/scenes/Backgrounds';
import { Host } from '@engine/characters/Host';
import { Chibi } from '@engine/characters/Chibi';
import { Teach } from '@engine/moves';
import { Silhouette } from '@engine/cast/Silhouette';
import { W, dress, SKIN } from '@engine/cast/Wardrobe';
import { OL, Pine, Hills, Cloud } from '@engine/scenes/Parts';
import { OnionChurch } from '@engine/scenes/Russia';
import type { Shot } from '@engine/types';
import timeline from '@project/build/timeline.json';
import VIS from './vis.json';
import CLIPS from './clips.json';
import { INK as INKPLAN } from './InkPlan';
import { makeNarratorDirector, type NarratorCall } from '@engine/narrator';
import { Grain } from '../../world-war-1/src/Ink';

export const PAPER = '#F4ECD8', RED = '#B3261E', GOLD = '#FFD84A', INK = '#1A1410', DARK = '#26343A', NIGHT = '#1B1F26';
const ALL = (timeline as any).shots as Shot[];
/* Narrator direction, decided once for the whole film (deterministic, order-independent at render time).
   KEY = parts that introduce a number, document, name or pin: the only places he taps with the staff. */
const KEY = new Set(['p031:0', 'p031:1', 'p040:0', 'p054:0', 'p058:0', 'p063:1', 'p068:0', 'p071:1', 'p072:0', 'p074:0', 'p085:0', 'p091:0', 'p103:1', 'p107:1', 'p112:0', 'p129:0', 'p129:1', 'p131:0', 'p143:0']);
const QUESTION = new Set(['p022', 'p131', 'p132', 'p133']);
const WIDE = new Set(['p023', 'p024', 'p025', 'p030', 'p035', 'p045', 'p048', 'p055', 'p077', 'p078', 'p082', 'p083', 'p084', 'p086', 'p142', 'p143', 'p146']);
const NARR: Record<string, NarratorCall> = (() => {
  const dir = makeNarratorDirector(); const out: Record<string, NarratorCall> = {}; let n = 0;
  for (const [sid, v] of Object.entries(VIS as any)) {
    const plan = (INKPLAN as any)[sid]; if (!plan || (v as any).host) continue;
    plan.forEach((sc: any, i: number) => {
      const q = !!(v as any).quiet;
      const r = sc({ t: 0, pk: () => 0, quiet: q });
      out[sid + ':' + i] = dir({ n: n++, target: r.tg, key: KEY.has(sid + ':' + i), quiet: q, question: QUESTION.has(sid), wide: WIDE.has(sid) });
    });
  }
  return out;
})();
const ALWAYS: [number, number][] = [[-1e6, 1e6]];   // mouth follows the recording's loudness envelope (window.__voEnv)

/* ------------------------------------------------------------------ small parts */
export const Pop: React.FC<{ k: number; x: number; y: number; rot?: number; children: React.ReactNode }> = ({ k, x, y, rot = 0, children }) => (k > 0 ? <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>{children}</g> : null);
export const Txt: React.FC<{ x?: number; y?: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end'; o?: number }> = ({ x = 0, y = 0, t, size = 40, c = INK, anchor = 'middle', o = 1 }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily="TagBold" fontSize={size} fill={c} opacity={o}>{t}</text>
);
const Sign: React.FC<{ x: number; y: number; k: number; text: string; sub?: string | null; size?: number; bg?: string; c?: string; rot?: number }> = ({ x, y, k, text, sub, size = 56, bg = PAPER, c = INK, rot = 0 }) => {
  const w = Math.max(text.length * size * 0.62, (sub?.length ?? 0) * size * 0.36) + 56;
  const h = size * 1.7 + (sub ? size * 0.8 : 0);
  return (
    <Pop k={k} x={x} y={y} rot={rot}>
      <rect x={-w / 2 + 6} y={-size * 0.95 + 8} width={w} height={h} rx={12} fill="rgba(0,0,0,0.18)" />
      <rect x={-w / 2} y={-size * 0.95} width={w} height={h} rx={12} fill={bg} stroke={OL} strokeWidth={5} />
      <Txt y={size * 0.36} t={text} size={size} c={c} />
      {sub && <Txt y={size * 1.2} t={sub} size={size * 0.56} c={bg === PAPER ? '#5A4A3A' : '#CFC6B2'} />}
    </Pop>
  );
};
/** Sign text sized to fit, split into two lines when long. */
const FitSign: React.FC<{ x: number; y: number; k: (i: number) => number; text: string; sub?: string | null; maxW: number; size?: number; bg?: string; c?: string }> = ({ x, y, k, text, sub, maxW, size = 64, bg, c }) => {
  const fit = (t: string, sz: number) => Math.min(sz, Math.floor((maxW - 56) / (t.length * 0.62)));
  let lines = [text];
  if (fit(text, size) < size * 0.7 && text.includes(' ')) {
    const w = text.split(' '); let best = 1, bd = 1e9;
    for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } }
    lines = [w.slice(0, best).join(' '), w.slice(best).join(' ')];
  }
  const sz = Math.max(30, Math.min(...lines.map((l) => fit(l, size))));
  return <>{lines.map((l, i) => <Sign key={i} x={x} y={y + i * sz * 1.75} k={k(i)} text={l} sub={i === lines.length - 1 ? sub : undefined} size={sz} bg={bg} c={c} />)}</>;
};
const Panel: React.FC<{ x: number; y: number; w: number; h: number; k?: number; children?: React.ReactNode }> = ({ x, y, w, h, k = 1, children }) => (
  <Pop k={k} x={x} y={y}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={DARK} stroke={OL} strokeWidth={6} />
    <rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} rx={9} fill="none" stroke="#8A6A44" strokeWidth={3.5} />
    {children}
  </Pop>
);
/** Dated source credit (HTML, top right, clear of the date tag). */
const Credit: React.FC<{ text: string; t: number }> = ({ text, t }) => (
  <div style={{ position: 'absolute', right: 34, top: 30, opacity: interpolate(t, [4, 14], [0, 1]), background: 'rgba(20,18,16,0.82)', color: '#F4ECD8', fontFamily: 'TagBold', fontSize: 24, letterSpacing: 1, padding: '8px 16px', borderRadius: 6, border: '2px solid #8A6A44' }}>{text}</div>
);

/* ------------------------------------------------------------------ icons (centred, about 300 wide) */
const ST = { stroke: OL, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const flick = (f: number, i: number) => Math.sin(f / 3 + i * 2) * 6;
const ICON: Record<string, (f: number) => React.ReactNode> = {
  fire: (f) => <g><path d={`M-110 110 Q-150 10 -70 -60 Q-60 -10 -30 0 Q-40 -90 20 -${150 + flick(f, 0)} Q30 -60 80 -40 Q90 -80 80 -110 Q170 0 110 110 Z`} fill="#F08A2E" {...ST} /><path d={`M-60 110 Q-80 40 -20 -10 Q-10 30 20 30 Q20 -30 50 -${60 + flick(f, 1)} Q110 30 70 110 Z`} fill="#FFD84A" {...ST} strokeWidth={4} /><rect x={-150} y={104} width={300} height={22} rx={8} fill="#6B4A2B" {...ST} strokeWidth={5} /></g>,
  atom: (f) => <g>{[0, 60, 120].map((r) => <ellipse key={r} rx={150} ry={52} fill="none" stroke="#2F6A9A" strokeWidth={10} transform={`rotate(${r + f * 0.4})`} />)}<circle r={34} fill={RED} {...ST} strokeWidth={5} /></g>,
  clock: (f) => <g><circle r={130} fill={PAPER} {...ST} /><line y2={-80} stroke={INK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${f * 2})`} /><line y2={-50} stroke={INK} strokeWidth={12} strokeLinecap="round" transform="rotate(120)" /><circle r={10} fill={INK} /></g>,
  doc: () => <g><path d="M-110 -150 H60 L110 -100 V150 H-110 Z" fill="#FBF6EA" {...ST} /><path d="M60 -150 V-100 H110" fill="none" {...ST} />{[-90, -50, -10, 30, 70].map((y) => <line key={y} x1={-75} x2={y < -60 ? 30 : 75} y1={y} y2={y} stroke="#8A7A5A" strokeWidth={8} strokeLinecap="round" />)}<circle cx={50} cy={115} r={24} fill="none" stroke={RED} strokeWidth={6} /></g>,
  pass: () => <g><rect x={-150} y={-100} width={300} height={200} rx={14} fill="#C9D9C2" {...ST} /><rect x={-120} y={-70} width={90} height={110} fill="#9AA0A6" stroke={OL} strokeWidth={4} /><circle cx={-75} cy={-35} r={22} fill="#6E747A" />{[-50, -10, 30].map((y) => <line key={y} x1={-10} x2={110} y1={y} y2={y} stroke="#5A6A5A" strokeWidth={8} strokeLinecap="round" />)}<rect x={-10} y={55} width={120} height={26} fill={RED} stroke={OL} strokeWidth={3} /></g>,
  spy: () => <g><path d="M-150 -20 H150 L110 -40 H-110 Z" fill="#3A3A44" {...ST} /><path d="M-90 -40 Q-90 -130 0 -130 Q90 -130 90 -40 Z" fill="#3A3A44" {...ST} /><rect x={-80} y={-10} width={160} height={70} rx={30} fill="#F2C9A0" {...ST} /><rect x={-70} y={4} width={60} height={30} rx={10} fill={INK} /><rect x={10} y={4} width={60} height={30} rx={10} fill={INK} /><path d="M-130 60 L-90 160 H90 L130 60 Q0 100 -130 60 Z" fill="#8A7A5A" {...ST} /></g>,
  shh: () => <g><circle r={120} fill="#F2C9A0" {...ST} /><circle cx={-42} cy={-25} r={10} fill={INK} /><circle cx={42} cy={-25} r={10} fill={INK} /><line x1={-30} x2={30} y1={45} y2={45} stroke={INK} strokeWidth={8} strokeLinecap="round" /><rect x={-14} y={-10} width={28} height={110} rx={14} fill="#E8B08A" {...ST} strokeWidth={5} /></g>,
  plane: () => <g><path d="M-190 10 L120 -20 Q190 -20 190 0 Q190 20 120 22 L-190 30 Z" fill="#E8EDF2" {...ST} /><path d="M-30 6 L-100 -120 H-60 L40 0 Z M-30 22 L-100 140 H-60 L40 24 Z" fill="#CFD6DC" {...ST} strokeWidth={5} /><path d="M-180 12 L-210 -60 H-180 L-140 10 Z" fill="#CFD6DC" {...ST} strokeWidth={5} /></g>,
  medal: () => <g><path d="M-70 -160 L-20 -20 H20 L70 -160 Z" fill="#2F6A9A" {...ST} /><circle cy={40} r={90} fill={GOLD} {...ST} /><circle cy={40} r={62} fill="none" stroke="#B8902A" strokeWidth={6} /></g>,
  hospital: () => <g><rect x={-170} y={-90} width={340} height={210} fill="#F4F2EC" {...ST} /><path d="M-190 -90 H190 L150 -140 H-150 Z" fill="#C9C4B8" {...ST} /><path d="M-24 -70 h48 v34 h34 v48 h-34 v34 h-48 v-34 h-34 v-48 h34 Z" fill={RED} {...ST} strokeWidth={4} />{[-120, 120].map((x) => <rect key={x} x={x - 30} y={-50} width={60} height={60} fill="#9CC3DA" stroke={OL} strokeWidth={4} />)}<rect x={-30} y={50} width={60} height={70} fill="#6B4A2B" {...ST} strokeWidth={4} /></g>,
  shoe: () => <g><path d="M-170 40 Q-170 -40 -110 -60 L-60 -60 Q-40 -10 20 0 Q130 10 170 50 V90 H-170 Z" fill="#6B4A2B" {...ST} /><rect x={-175} y={80} width={350} height={22} rx={8} fill="#2A1B12" />{[-90, -60, -30].map((x) => <line key={x} x1={x} y1={-40} x2={x + 20} y2={-30} stroke="#F4ECD8" strokeWidth={5} />)}</g>,
  sensor: (f) => <g><line y1={-30} y2={130} stroke="#6A7078" strokeWidth={14} /><rect x={-70} y={-110} width={140} height={90} rx={12} fill="#DDE3E8" {...ST} /><circle cy={-65} r={22} fill={(Math.floor(f / 15) % 2) ? '#5FCF6A' : '#2E7A3A'} stroke={OL} strokeWidth={4} />{[1, 2, 3].map((i) => <path key={i} d={`M${-40 - i * 26} ${-140 - i * 10} Q0 ${-180 - i * 26} ${40 + i * 26} ${-140 - i * 10}`} fill="none" stroke="#2F6A9A" strokeWidth={6} strokeLinecap="round" opacity={0.3 + 0.7 * (((f / 10 + i) % 3) / 3)} />)}<rect x={-60} y={124} width={120} height={20} rx={6} fill="#6A7078" {...ST} strokeWidth={4} /></g>,
  rocket: () => <g transform="rotate(-30)"><path d="M-30 120 V-60 Q0 -160 30 -60 V120 Z" fill="#DDE3E8" {...ST} /><path d="M-30 60 L-80 130 H-30 Z M30 60 L80 130 H30 Z" fill={RED} {...ST} strokeWidth={5} /><circle cy={-30} r={14} fill="#9CC3DA" stroke={OL} strokeWidth={4} /></g>,
  factory: (f) => <g><path d="M-190 120 V-10 L-110 -60 V-10 L-30 -60 V-10 L50 -60 V120 Z" fill="#C9B07A" {...ST} /><rect x={70} y={-140} width={50} height={260} fill="#8A8F96" {...ST} /><rect x={50} y={20} width={140} height={100} fill="#A89878" {...ST} />{[0, 1, 2].map((i) => <circle key={i} cx={95 + Math.sin(f / 9 + i) * 10} cy={-170 - i * 40 - (f % 40)} r={20 + i * 8} fill="#C9CDD2" opacity={0.7} />)}</g>,
};

/* ------------------------------------------------------------------ costumes */
const MONK = { outfit: { top: '#24242C', robe: true, sash: '#3A3A44' }, hat: 'skullcap', hatColor: '#1A1A20', beard: true, beardColor: '#E8E4DA', hair: '#E8E4DA', skin: SKIN.light };
const YOUNG = { outfit: { top: '#8A6A4A', bottom: '#5A4A3A', belt: '#3A2A22' }, hat: 'hair', hair: '#6B4A2B', hatColor: '#6B4A2B', skin: SKIN.light };
const SOLDIER = (i = 0) => dress(W.GI(i), { outfit: { top: '#5E6B45', bottom: '#4E5A3A', belt: '#3A2A1A' }, hat: 'helmet', hatColor: '#4E5A3A', skin: SKIN.light });
const SCI = { outfit: { top: '#F4F7FA', bottom: '#3A3A48', trim: '#C9CDD2' }, hat: 'hair', hair: '#5A4A3A', hatColor: '#5A4A3A', glasses: true, skin: SKIN.light };
const SCI2 = { outfit: { top: '#F4F7FA', bottom: '#5A4A6A', trim: '#C9CDD2' }, hat: 'bun', hair: '#7A4A2A', hatColor: '#7A4A2A', skin: SKIN.light };
const GRANNY = { outfit: { top: '#8A4A5A', robe: true }, hat: 'bun', hair: '#D8D4CC', hatColor: '#D8D4CC', skin: SKIN.light };
const FIGS: Record<string, any> = { scientist: SCI, scientist2: SCI2, granny: GRANNY, monk: MONK };
const COSTUME: Record<string, any> = {
  monk: MONK, tsar: { outfit: { top: '#5E6B45', bottom: '#2A2E3A', belt: '#8A6A2A', trim: GOLD }, hat: 'hair', hair: '#6B4A2B', hatColor: '#6B4A2B', beard: true, beardColor: '#6B4A2B' },
  leader: W.LEADER, beria: { ...W.SUIT('#2A2E3A', '#2A2A2A'), hat: 'bald', glasses: true }, scientist: W.SUIT('#3A3A48', '#5A5A5A'), suit: W.SUIT(),
};
const SIL_C: Record<string, string> = { monk: '#4A3A5A', tsar: '#2E4A6A', leader: '#5A2A2A', beria: '#4A2A2A', scientist: '#2A4A4A', suit: '#3A3A48' };

/* ------------------------------------------------------------------ drawn scenes */
const Sky: React.FC<{ night?: boolean; dusk?: boolean }> = ({ night, dusk }) => (
  <Layer depth={0}>
    <defs><linearGradient id={night ? 'skN' : dusk ? 'skD' : 'skF'} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={night ? '#121A2E' : dusk ? '#F2B880' : '#9CCBE8'} /><stop offset="1" stopColor={night ? '#2A3550' : dusk ? '#F6DDB0' : '#E4F1F7'} />
    </linearGradient></defs>
    <rect x={-300} y={-300} width={2600} height={1700} fill={`url(#${night ? 'skN' : dusk ? 'skD' : 'skF'})`} />
    {night && [...Array(60)].map((_, i) => <circle key={i} cx={random('sx' + i) * 1920} cy={random('sy' + i) * 520} r={1.5 + random('sr' + i) * 2.2} fill="#F4F2E0" opacity={0.5 + 0.5 * random('so' + i)} />)}
    {night && <g><circle cx={1500} cy={170} r={62} fill="#F4EFCF" /><circle cx={1528} cy={152} r={56} fill="#2A3550" opacity={0.0} /></g>}
  </Layer>
);
const Forest: React.FC<{ night?: boolean; ground?: number; dim?: boolean }> = ({ night, ground = 760, dim }) => {
  const c = night ? ['#1E3A2A', '#17301F', '#10261A'] : ['#5E8A5A', '#3F6E44', '#2F5E3A'];
  return (
    <>
      <Layer depth={0.2}><Hills y={ground - 170} fill={night ? '#22364A' : '#9DBE8A'} amp={50} seed="fh1" /></Layer>
      <Layer depth={0.4}>{[...Array(16)].map((_, i) => <Pine key={i} x={-100 + i * 140 + random('fa' + i) * 60} y={ground - 60} s={0.8 + random('fs' + i) * 0.3} c={c[0]} />)}</Layer>
      <Layer depth={0.7}><rect x={-300} y={ground - 20} width={2600} height={900} fill={night ? '#1A2A22' : '#7FA868'} /><path d={`M-300 ${ground - 20} q200 -18 400 0 t400 0 t400 0 t400 0 t400 0 t400 0 t400 0`} fill={night ? '#1A2A22' : '#7FA868'} stroke={OL} strokeWidth={3} /></Layer>
      {dim && <rect x={-300} y={-300} width={2600} height={1700} fill="#1B1F26" opacity={0.35} />}
    </>
  );
};
const FrontPines: React.FC<{ night?: boolean }> = ({ night }) => (
  <Layer depth={1.25}>{[-60, 120, 1760, 1960].map((x, i) => <Pine key={i} x={x} y={1100} s={1.9} c={night ? '#0E2016' : '#2A5032'} />)}</Layer>
);
const River: React.FC<{ y?: number }> = ({ y = 800 }) => (
  <path d={`M-300 ${y + 120} C300 ${y + 40} 600 ${y + 160} 1000 ${y + 70} S1700 ${y + 10} 2300 ${y + 60} L2300 ${y + 130} C1700 ${y + 90} 1400 ${y + 150} 1000 ${y + 150} S300 ${y + 130} -300 ${y + 200} Z`} fill="#6FA8C8" stroke={OL} strokeWidth={4} />
);
const Wall: React.FC<{ x0: number; x1: number; y: number; c?: string }> = ({ x0, x1, y, c = '#F2EEE4' }) => (
  <g><rect x={x0} y={y - 90} width={x1 - x0} height={90} fill={c} stroke={OL} strokeWidth={5} />{[...Array(Math.floor((x1 - x0) / 60))].map((_, i) => <rect key={i} x={x0 + i * 60 + 8} y={y - 108} width={40} height={20} fill={c} stroke={OL} strokeWidth={4} />)}</g>
);
const Bear: React.FC<{ x: number; y: number; s?: number; flip?: boolean; f: number }> = ({ x, y, s = 1, flip, f }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <ellipse cx={0} cy={-90} rx={130} ry={85} fill="#7A5230" {...ST} />
    {[-80, -30, 40, 90].map((lx, i) => <rect key={i} x={lx - 20} y={-40 + Math.sin(f / 6 + i) * 3} width={40} height={50} rx={14} fill="#6A4628" {...ST} strokeWidth={5} />)}
    <g transform={`translate(110 ${-150 + Math.sin(f / 10) * 4})`}><circle r={58} fill="#7A5230" {...ST} /><circle cx={-30} cy={-50} r={18} fill="#7A5230" {...ST} strokeWidth={5} /><circle cx={30} cy={-50} r={18} fill="#7A5230" {...ST} strokeWidth={5} /><ellipse cx={36} cy={14} rx={30} ry={22} fill="#C9A27A" {...ST} strokeWidth={4} /><circle cx={56} cy={6} r={8} fill={INK} /><circle cx={12} cy={-14} r={6} fill={INK} /></g>
  </g>
);
const Bread: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}><ellipse rx={40} ry={24} fill="#D9A050" {...ST} strokeWidth={4} /><path d="M-20 -10 l10 14 M0 -14 l10 14 M20 -10 l8 12" stroke="#8A5A2A" strokeWidth={4} /></g>;
const Barbed: React.FC<{ x0: number; x1: number; y: number }> = ({ x0, x1, y }) => (
  <g><line x1={x0} x2={x1} y1={y} y2={y} stroke="#4A4E54" strokeWidth={4} />{[...Array(Math.floor((x1 - x0) / 30))].map((_, i) => <path key={i} d={`M${x0 + i * 30} ${y - 8} l10 16 M${x0 + i * 30 + 10} ${y - 8} l-10 16`} stroke="#4A4E54" strokeWidth={3} />)}</g>
);
const Tower: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-60 0 L-30 -300 M60 0 L30 -300 M-50 -100 L50 -100 M-40 -200 L40 -200 M-50 -100 L40 -200 M50 -100 L-40 -200" stroke="#5A4A3A" strokeWidth={10} strokeLinecap="round" />
    <rect x={-70} y={-380} width={140} height={90} fill="#8A6A4A" {...ST} /><rect x={-50} y={-365} width={100} height={40} fill="#2A2A30" stroke={OL} strokeWidth={4} /><path d="M-90 -380 L0 -440 L90 -380 Z" fill="#5A4A3A" {...ST} />
  </g>
);

type XP = { scene: string; label?: string; labelAt?: number; [k: string]: any };
const Scene: React.FC<{ p: XP; t: number; quiet: boolean }> = ({ p, t, quiet }) => {
  const f = t, sc = p.scene;
  const night = sc === 'hermit' || sc === 'stack';
  const walk = (x0: number, x1: number, len = 120) => interpolate(f, [0, len], [x0, x1], Easing.inOut);
  let body: React.ReactNode = null;
  if (sc === 'forest') {
    body = <>
      <Sky dusk={!!p.church && !p.river} /><Forest />
      {p.river && <Layer depth={0.8}><River y={790} /></Layer>}
      {p.church && <Layer depth={0.6}><OnionChurch x={1100} y={720} s={0.55} /><OnionChurch x={1250} y={730} s={0.4} /></Layer>}
      {p.monk && <Layer depth={1}><Chibi x={p.monk === 'walk' ? walk(250, 760, 150) : 820} y={900} s={1.1} {...MONK} pose={p.monk === 'stay' ? 'pray' : 'idle'} legs={p.monk === 'walk' && f < 150 ? 'walk' : 'stand'} expr="calm" talking={[]} seed="theod" /></Layer>}
      <FrontPines />
    </>;
  } else if (sc === 'monastery') {
    const grow = (i: number) => p.grow ? Math.max(0, springPop(f, 6 + i * 14)) : 1;
    const dome = p.empty || p.closed ? '#9A9488' : undefined;
    body = <>
      <Sky dusk={!!p.empty} /><Forest dim={!!p.empty} />
      <Layer depth={0.75}>
        {[[760, 0.75], [1000, 1.0], [1240, 0.7], [600, 0.5], [1400, 0.5]].map(([x, s], i) => grow(i) > 0 && <g key={i} transform={`translate(${x} 760) scale(${grow(i)}) translate(${-x} -760)`}><OnionChurch x={x} y={760} s={s} dome={dome} /></g>)}
        <Wall x0={420} x1={1560} y={840} c={p.empty ? '#D8D4CA' : '#F2EEE4'} />
        <rect x={930} y={760} width={90} height={80} rx={40} fill="#3A2A22" stroke={OL} strokeWidth={5} />
        {p.closed && <g><path d="M925 770 L1025 835 M1025 770 L925 835" stroke="#8A5A34" strokeWidth={16} strokeLinecap="round" /><path d="M925 770 L1025 835 M1025 770 L925 835" stroke={OL} strokeWidth={3} strokeLinecap="round" opacity={0.5} /></g>}
      </Layer>
      {p.walker && <Layer depth={1}><Chibi x={walk(200, 900, 160)} y={950} s={1.0} {...YOUNG} pose="idle" legs={f < 160 ? 'walk' : 'stand'} expr="happy" talking={[]} seed="prokhor" /></Layer>}
      {p.stamp && <Pop k={Math.max(0, springPop(f, 20))} x={1000} y={420} rot={-8}><rect x={-170} y={-60} width={340} height={110} rx={10} fill="none" stroke={RED} strokeWidth={10} /><Txt y={22} t={p.stamp} size={76} c={RED} /></Pop>}
      <FrontPines />
    </>;
  } else if (sc === 'hermit') {
    body = <><Sky night /><Forest night /><Layer depth={1}><path d="M700 930 Q720 820 860 800 Q1010 790 1060 860 Q1090 920 1080 940 Z" fill="#7A7F8C" {...ST} /><Chibi x={890} y={830} s={1.0} {...MONK} pose="pray" legs="kneel" expr="calm" talking={[]} seed="seraph" /></Layer><FrontPines night /></>;
  } else if (sc === 'bear') {
    body = <><Sky /><Forest /><Layer depth={1}><Chibi x={700} y={930} s={1.15} {...MONK} pose="present" expr="calm" talking={[]} seed="seraph2" /><Bread x={812} y={760} s={0.7} /><Bear x={walk(1500, 1080, 90)} y={940} s={0.95} flip f={f} /></Layer><FrontPines /></>;
  } else if (sc === 'pilgrims') {
    body = <><Sky /><Forest />
      <Layer depth={0.7}><OnionChurch x={1500} y={760} s={0.8} /><OnionChurch x={1700} y={770} s={0.55} /><Wall x0={1300} x1={1900} y={840} /></Layer>
      <Layer depth={1}>{[...Array(7)].map((_, i) => <Chibi key={i} x={-120 + i * 170 + f * 1.6} y={960 + (i % 2) * 20} s={0.95} {...W.PEASANT(['#8A6A4A', '#5A6A8A', '#8A4A3A', '#6A7A4A'][i % 4], i)} pose="idle" legs="walk" delay={i * 7} expr="happy" talking={[]} seed={'pil' + i} />)}</Layer>
      <FrontPines /></>;
  } else if (sc === 'lab') {
    body = <><Sky dusk /><Forest />
      <Layer depth={0.85}><rect x={560} y={600} width={800} height={260} fill="#B89A74" {...ST} /><path d="M530 600 L960 480 L1390 600 Z" fill="#6B4A2B" {...ST} />{[620, 760, 900, 1040, 1180].map((x) => <rect key={x} x={x} y={660} width={90} height={80} fill={Math.floor((f + x) / 40) % 3 ? '#FFE08A' : '#E8C860'} stroke={OL} strokeWidth={4} />)}<rect x={1290} y={420} width={50} height={190} fill="#8A8F96" {...ST} />{[0, 1, 2].map((i) => <circle key={i} cx={1315 + Math.sin(f / 9 + i) * 10} cy={380 - i * 50 - (f % 50)} r={22 + i * 8} fill="#C9CDD2" opacity={0.6} />)}</Layer>
      <FrontPines /></>;
  } else if (sc === 'fence') {
    const open = p.open ? interpolate(f, [10, 40], [0, -70], Easing.out) : 0;
    body = <><Sky /><Forest />
      {p.crowd && <Layer depth={0.85}>{[...Array(6)].map((_, i) => <Chibi key={i} x={520 + i * 170} y={820} s={0.8} {...W.MODERN(['#3A5A8A', '#8A4A3A', '#4A7A5A', '#7A6A3A'][i % 4], i)} pose={i % 2 ? 'wave' : 'idle'} expr="happy" talking={[]} seed={'cr' + i} />)}</Layer>}
      <Layer depth={0.95}>
        {[...Array(26)].map((_, i) => <rect key={i} x={-100 + i * 90} y={640} width={16} height={260} fill="#6A7078" stroke={OL} strokeWidth={3} />)}
        <path d={`M-100 660 ${[...Array(26)].map((_, i) => `L${-100 + i * 90} ${660 + (i % 2) * 30} L${-100 + i * 90} 900`).join(' ')}`} fill="none" stroke="#8A8F96" strokeWidth={2} opacity={0.0} />
        {[...Array(13)].map((_, i) => <g key={i}>{[0, 1, 2, 3].map((r) => <line key={r} x1={-100 + i * 180} y1={680 + r * 55} x2={-10 + i * 180} y2={680 + r * 55 + 30} stroke="#8A8F96" strokeWidth={3} />)}</g>)}
        <Barbed x0={-100} x1={2100} y={650} /><Barbed x0={-100} x1={2100} y={670} />
        <Tower x={260} y={900} s={0.9} />
        {p.gate && <g><rect x={1240} y={760} width={30} height={140} fill="#C9C4B8" {...ST} /><g transform={`rotate(${open} 1255 790)`}><rect x={1255} y={778} width={380} height={24} fill="#F4F2EC" stroke={OL} strokeWidth={4} />{[0, 1, 2, 3].map((i) => <rect key={i} x={1285 + i * 90} y={778} width={45} height={24} fill={RED} />)}</g><rect x={1660} y={700} width={150} height={200} fill="#C9B07A" {...ST} /><rect x={1680} y={730} width={110} height={60} fill="#9CC3DA" stroke={OL} strokeWidth={4} /></g>}
      </Layer>
      {p.soldiers && <Layer depth={1}>{[0, 1].map((i) => <Chibi key={i} x={(700 + i * 560 + f * (i ? -1.2 : 1.2) + 2400) % 2000} y={990} s={1.0} {...SOLDIER(i)} pose="hold" legs="march" flip={!!i} delay={i * 9} expr="normal" talking={[]} seed={'sol' + i} />)}</Layer>}
    </>;
  } else if (sc === 'shop') {
    const items = [(x: number, y: number) => <Bread x={x} y={y} s={0.8} />, (x: number, y: number) => <g><rect x={x - 22} y={y - 34} width={44} height={60} rx={6} fill="#C0392B" {...ST} strokeWidth={4} /><rect x={x - 22} y={y - 12} width={44} height={18} fill="#F4ECD8" /></g>, (x: number, y: number) => <path d={`M${x - 40} ${y} Q${x} ${y - 30} ${x + 40} ${y} Q${x} ${y + 16} ${x - 40} ${y} Z`} fill="#A0442A" {...ST} strokeWidth={4} />, (x: number, y: number) => <g><rect x={x - 16} y={y - 50} width={32} height={76} rx={10} fill="#4A8A5A" {...ST} strokeWidth={4} /></g>];
    body = <><rect x={-300} y={-300} width={2600} height={1700} fill="#E8D9B8" /><Layer depth={0.9}>
      {[300, 480, 660].map((y, r) => <g key={r}><rect x={380} y={y + 30} width={1160} height={20} fill="#8A5A34" {...ST} strokeWidth={4} />{[...Array(10)].map((_, i) => Math.max(0, springPop(f, 4 + r * 6 + i * 2)) > 0 && <g key={i}>{items[(i + r) % 4](440 + i * 115, y)}</g>)}</g>)}
      <rect x={300} y={800} width={1320} height={160} fill="#B5653A" {...ST} /></Layer>
      <Layer depth={1}><Chibi x={960} y={820} s={0.9} {...dress(W.PEASANT('#F4F2EC'), { hat: 'bun', hair: '#6B4A2B', hatColor: '#6B4A2B' })} pose="present" expr="happy" talking={[]} seed="shop" /></Layer></>;
  } else if (sc === 'postbox') {
    const fly = interpolate(f, [16, 50], [0, 1], Easing.inOut);
    body = <><Sky /><Layer depth={0.5}><rect x={-300} y={820} width={2600} height={600} fill="#B8B2A4" /></Layer>
      <Layer depth={1}><rect x={860} y={420} width={260} height={420} rx={40} fill="#2F5A9A" {...ST} /><rect x={900} y={500} width={180} height={20} rx={8} fill={INK} /><rect x={890} y={560} width={200} height={90} rx={8} fill={PAPER} stroke={OL} strokeWidth={4} /><Txt x={990} y={600} t="P.O. BOX" size={34} /><Txt x={990} y={636} t="• • • •" size={30} c={RED} />
        {fly < 1 && <g transform={`translate(${interpolate(fly, [0, 1], [400, 990])} ${interpolate(fly, [0, 0.6, 1], [700, 380, 505])}) rotate(${interpolate(fly, [0, 1], [-20, 0])})`}><rect x={-80} y={-50} width={160} height={100} fill="#FBF6EA" {...ST} strokeWidth={4} /><path d="M-80 -50 L0 10 L80 -50" fill="none" {...ST} strokeWidth={4} /></g>}
        <Chibi x={360} y={1000} s={1.0} {...GRANNY} pose={fly < 0.2 ? 'pass' : 'idle'} expr="normal" talking={[]} seed="gran" /></Layer></>;
  } else if (sc === 'stack') {
    const n = Math.min(9, Math.floor(f / 10) + 1);
    body = <><rect x={-300} y={-300} width={2600} height={1700} fill={NIGHT} /><Layer depth={1}><rect x={620} y={720} width={680} height={40} fill="#5A5A64" {...ST} /><rect x={660} y={760} width={30} height={200} fill="#4A4A54" /><rect x={1230} y={760} width={30} height={200} fill="#4A4A54" />
      {[...Array(n)].map((_, i) => <ellipse key={i} cx={960} cy={700 - i * 22} rx={150 - i * 3} ry={20} fill={i % 2 ? '#8A8F96' : '#9AA0A6'} stroke={OL} strokeWidth={3} />)}</Layer></>;
  }
  const lk = p.label ? Math.max(0, (quiet ? Math.min(1, (f - (p.labelAt ?? 10)) / 12) : springPop(f, p.labelAt ?? 10))) : 0;
  return <>{body}{p.label && lk > 0 && <Sign x={960} y={170} k={lk} text={p.label} size={Math.min(56, Math.floor(1500 / (p.label.length * 0.62)))} bg={night ? DARK : PAPER} c={night ? GOLD : INK} />}</>;
};

/* ------------------------------------------------------------------ one teaching part */
type Part = { k: string; abs: number; [x: string]: any };
const ARMS = new Set(['idle', 'point', 'finger', 'shrug', 'wave', 'present', 'fist', 'hip', 'chin']);
const PartView: React.FC<{ p: Part; t: number; s: Shot; host: boolean; quiet: boolean; seg: number; segT: number }> = ({ p, t, s, host, quiet, seg, segT }) => {
  const pk = (at: number) => (quiet ? Math.min(1, Math.max(0, (t - at) / 12)) : Math.max(0, springPop(t, at)));
  const dark = !!p.dark || quiet;
  const CX = host ? 1180 : 900;
  let content: React.ReactNode = null, target: [number, number] | null = null, full = false;
  const signBg = dark ? DARK : PAPER, signC = dark ? GOLD : INK;
  if (p.k === 'T') {
    content = <FitSign x={CX} y={host ? 170 : 420} k={(i) => pk(2 + i * 4)} text={p.text} sub={p.sub} maxW={host ? 760 : 1500} size={host ? 52 : 76} bg={signBg} c={signC} />;
    target = [CX - 200, host ? 170 : 420];
  } else if (p.k === 'I') {
    content = <><Pop k={pk(2)} x={CX} y={610}><g transform="scale(1.35)">{ICON[p.icon]?.(t)}</g></Pop><FitSign x={CX} y={230} k={(i) => pk(8 + i * 4)} text={p.text} sub={p.sub} maxW={1500} size={60} bg={signBg} c={signC} /></>;
    target = [CX - 120, 600];
  } else if (p.k === 'N') {
    const v = Math.round(interpolate(t, [4, 26], [0, p.value], Easing.out));
    content = <Panel x={CX} y={480} w={1000} h={360} k={pk(2)}>{p.prefix && <Txt y={-95} t={p.prefix} size={40} c="#CFC6B2" />}<Txt y={55} t={`${v.toLocaleString('en-US')}${p.suffix ?? ''}`} size={160} c={GOLD} /><Txt y={135} t={p.label.toUpperCase()} size={40} c="#CFC6B2" /></Panel>;
    target = [CX - 300, 480];
  } else if (p.k === 'L') {
    content = <><FitSign x={CX} y={220} k={(i) => pk(2 + i * 4)} text={p.title} maxW={1500} size={56} bg={signBg} c={signC} />{p.items.map((it: string, i: number) => <Sign key={i} x={CX} y={380 + i * 125} k={pk(14 + i * 12)} text={it} size={Math.min(48, Math.floor(1300 / (it.length * 0.62)))} bg={dark ? '#33424A' : '#FBF6EA'} c={dark ? '#F4ECD8' : INK} />)}</>;
    target = [CX - 300, 380 + Math.max(0, Math.min(p.items.length - 1, Math.floor((t - 14) / 12))) * 125];
  } else if (p.k === 'P') {
    content = <><Silhouette x={CX} y={500} name={p.name} role={p.role} c={SIL_C[p.costume] ?? '#3A3A48'} costume={COSTUME[p.costume] ?? W.SUIT()} k={pk(2)} s={1.25} />{p.text && <FitSign x={CX} y={160} k={(i) => pk(10 + i * 4)} text={p.text} maxW={1200} size={52} bg={signBg} c={signC} />}</>;
    target = [CX - 150, 480];
  } else if (p.k === 'F') {
    content = <>{p.figs.map((fg: any, i: number) => <g key={i} transform={`translate(${CX + (i - (p.figs.length - 1) / 2) * 380} 560) scale(${pk(2 + i * 5)})`}><Chibi x={0} y={300} s={1.45} {...(FIGS[fg.w] ?? SCI)} pose={fg.pose ?? 'idle'} expr={fg.expr ?? 'normal'} flip={i % 2 === 1} talking={[]} seed={p.text + i} /></g>)}<FitSign x={CX} y={190} k={(i) => pk(8 + i * 4)} text={p.text} sub={p.sub} maxW={1500} size={54} bg={signBg} c={signC} /></>;
    target = [CX - 380, 560];
  } else if (p.k === 'X') {
    full = true;
    content = <Scene p={p as any} t={t} quiet={quiet} />;
  } else if (p.k === 'H') {
    content = p.text ? <FitSign x={1180} y={170} k={(i) => pk(4 + i * 4)} text={p.text} sub={p.sub} maxW={760} size={52} bg={signBg} c={signC} /> : null;
  }
  // camera: alternate gentle push-in / pull-out per segment (the picture changes every 1.8 s / 2.5 s)
  const zin = seg % 2 === 0;
  const zz: [number, number] = quiet ? [1 + seg * 0.015, 1.015 + seg * 0.015] : full ? (zin ? [1, 1.07] : [1.1, 1.03]) : (zin ? [1, 1.06] : [1.09, 1.02]);
  const focus: [number, number] = full ? [960 + (seg % 3 - 1) * 180, 640] : [host ? 1100 : 900, 520];
  const narr = p.k === 'H' || host ? (
    <Host x={1500} y={960} scale={1} keys={[{ at: 0, arm: ARMS.has(p.arm) ? p.arm : 'present', expr: !ARMS.has(p.arm) ? p.arm : p.expr ?? 'smile' }]} talking={ALWAYS} />
  ) : target && !full ? (
    <Teach x={1690} y={1010} scale={0.5} keys={[{ at: 0, arm: 'idle', expr: quiet ? 'calm' : 'smile' }]} talking={ALWAYS} targets={[{ x: target[0], y: target[1], at: Math.max(-30, 14 - (t - segT)) }]} ring={!quiet} />
  ) : (
    <Host x={1700} y={1010} scale={0.5} keys={[{ at: 0, arm: quiet ? 'idle' : 'present', expr: quiet ? 'calm' : 'smile' }]} talking={ALWAYS} />
  );
  return (
    <CameraRig move={{ zoomFrom: zz[0], zoomTo: zz[1], focus }} seed={s.id + seg}>
      {full ? null : dark ? <rect x={-300} y={-300} width={2600} height={1700} fill={NIGHT} /> : <GreyStage />}
      <Layer depth={1}>{content}</Layer>
      <Layer depth={1}>{narr}</Layer>
    </CameraRig>
  );
};

/* ------------------------------------------------------------------ shots */
const groupSpan = (s: Shot) => {
  const i = ALL.findIndex((x) => x.id === s.id);
  let a = i; while (a > 0 && ALL[a - 1].shot === s.shot && ALL[a - 1].from + ALL[a - 1].dur === ALL[a].from) a--;
  let b = i; while (b < ALL.length - 1 && ALL[b + 1].shot === s.shot && ALL[b].from + ALL[b].dur === ALL[b + 1].from) b++;
  return [ALL[a].from, ALL[b].from + ALL[b].dur] as [number, number];
};

const SceneShot: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(); const abs = s.from + f;
  const v = (VIS as any)[s.shot!];
  const [g0, g1] = groupSpan(s);
  const parts: Part[] = v.parts;
  let idx = 0; parts.forEach((p, i) => { if (i === 0 || abs >= p.abs) idx = abs >= p.abs || i === 0 ? i : idx; });
  idx = parts.reduce((acc, p, i) => (i === 0 || abs >= p.abs ? i : acc), 0);
  const pStart = idx === 0 ? g0 : parts[idx].abs, pEnd = idx + 1 < parts.length ? parts[idx + 1].abs : g1;
  const step = abs < 1800 ? 54 : 75;
  const quiet = !!(s as any).quiet || v.quiet;
  const len = pEnd - pStart;
  const nSeg = quiet ? 1 : Math.max(1, Math.round(len / step));
  const segLen = len / nSeg;
  const seg = Math.min(nSeg - 1, Math.floor((abs - pStart) / segLen));
  const segStart = Math.round(pStart + seg * segLen), segEnd = Math.round(pStart + (seg + 1) * segLen);
  const inkSc = (INKPLAN as any)[s.shot!]?.[idx];
  if (inkSc) {
    const t = abs - pStart;
    const pk = (at: number) => (quiet ? Math.min(1, Math.max(0, (t - at) / 12)) : Math.max(0, springPop(t, at)));
    const r = inkSc({ t, pk, quiet });
    const zin = (seg + idx) % 2 === 0;
    const zz: [number, number] = quiet ? [1.0 + seg * 0.012, 1.012 + seg * 0.012] : zin ? [1, 1.06] : [1.08, 1.02];
    const focus: [number, number] = r.tg ? [960 + (r.tg[0] - 960) * 0.35, 540 + (r.tg[1] - 540) * 0.3] : [960, 540];
    const segT = segStart - pStart;
    const nc = NARR[s.shot + ':' + idx] ?? { mode: 'pose', arm: 'idle', expr: 'normal', side: 'right' };
    const nx = nc.side === 'left' ? 200 : 1720;
    const nar = nc.mode === 'off' ? null
      : nc.mode === 'teach' && r.tg
        ? <Teach x={nx} y={1030} scale={0.48} keys={[{ at: 0, arm: 'idle', expr: nc.expr }]} talking={ALWAYS} targets={[{ x: r.tg[0], y: r.tg[1], at: Math.max(-30, 14 - (t - segT)) }]} ring={!quiet} />
        : <Host x={nx} y={1030} scale={0.48} keys={[{ at: 0, arm: nc.arm, expr: nc.expr }]} talking={ALWAYS} />;
    return (
      <Sequence from={segStart - s.from} duration={Math.max(1, segEnd - segStart)}>
        <CameraRig move={{ zoomFrom: zz[0], zoomTo: zz[1], focus }} seed={s.id + seg}>
          <Layer depth={1}>{r.el}</Layer>
        </CameraRig>
        <Grain />
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{nar}</svg>
        {parts[idx].credit && !String(s.shot).match(/p107|p124/) && <Credit text={parts[idx].credit} t={t} />}
      </Sequence>
    );
  }
  return (
    <Sequence from={segStart - s.from} duration={Math.max(1, segEnd - segStart)}>
      <PartView p={parts[idx]} t={abs - pStart} segT={segStart - pStart} s={s} host={v.host} quiet={quiet} seg={seg + idx} />
      {parts[idx].credit && <Credit text={parts[idx].credit} t={abs - pStart} />}
    </Sequence>
  );
};

const ClipShot: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(); const abs = s.from + f;
  const id = (VIS as any)[s.shot!].clip as string;
  const c = (CLIPS as any)[id];
  const i = Math.max(0, Math.min(c.frames - 1, abs - c.start));
  const tg = (c.targets as { x: number; y: number; at: number }[]).map((t) => ({ x: t.x, y: t.y, at: c.start + t.at - s.from }));
  const quiet = c.quiet || !!(s as any).quiet;
  const nar = tg.length
    ? <Teach x={1745} y={1050} scale={0.42} keys={[{ at: 0, arm: 'idle', expr: quiet ? 'calm' : 'smile' }]} talking={ALWAYS} targets={tg} ring={!quiet} />
    : <Host x={1745} y={1050} scale={0.42} keys={[{ at: 0, arm: quiet ? 'idle' : 'present', expr: quiet ? 'calm' : 'smile' }]} talking={ALWAYS} />;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#101a2a' }}>
      <img src={`maps/${id}/f${String(i).padStart(4, '0')}.jpg`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {!c.map && <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 0 0 10px #2A1B12' }} />}
      {!c.map && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: 'linear-gradient(rgba(10,10,12,0), rgba(10,10,12,0.55) 35%, rgba(10,10,12,0.86))' }} />}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{nar}</svg>
      {c.credit && <Credit text={c.credit} t={abs - c.start} />}
    </div>
  );
};

export const SAROV: Record<string, React.FC<{ s: Shot }>> = Object.fromEntries(
  Object.entries(VIS as any).map(([id, v]: [string, any]) => [id, v.clip ? ClipShot : SceneShot]),
);
