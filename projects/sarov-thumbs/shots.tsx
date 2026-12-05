import React from 'react';
(globalThis as any).__SMOOTH__ = true;
import { makeOpening, makeEnd, type ShotMap } from '@engine/kit';
import * as K from '../sarov-2026/src/InkKit';
import { Grain } from '../world-war-1/src/Ink';
const { InkG, Sky } = K;
const G: React.FC<{ s: number; d: (ink: any, t: number) => any[] }> = ({ s, d }) => <InkG seed={s} draw={d} />;
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{children}</svg>;
const Big: React.FC<{ x: number; y: number; text: string; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end' }> = ({ x, y, text, size, fill = '#FFD400', anchor = 'start' }) => (
  <g transform={`translate(${x} ${y})`}>
    <text x={8} y={10} textAnchor={anchor} fontFamily="TagBold" fontSize={size} fill="#000" fillOpacity={0.5} letterSpacing={-2}>{text}</text>
    <text textAnchor={anchor} fontFamily="TagBold" fontSize={size} fill={fill} stroke="#0E0A08" strokeWidth={size * 0.12} paintOrder="stroke" strokeLinejoin="round" letterSpacing={-2}>{text}</text>
  </g>
);

/* B — the closed town at night: fence, watchtower with searchlight, lit blocks, a thin smoke column. Accurate question. */
const Night = () => (<>
  <Svg>
    <Sky kind="night" />
    <G s={1} d={(ink) => [...K.ink_moon(ink, 1720, 140), ...K.hills(ink, 560, '#22364A', 36, 2), ...K.forestRow(ink, 600, 16, 0.75, '#152A1C', 2)]} />
    <G s={2} d={(ink, f) => [...K.block(ink, 700, 800, 300, 380, '#5A5448', f, { lit: 7, seed: 1 }), ...K.block(ink, 1040, 800, 360, 300, '#4E4A40', f, { lit: 6, seed: 4 }), ...K.block(ink, 1440, 800, 260, 420, '#5A5448', f, { lit: 8, seed: 7 })]} />
    <G s={3} d={(ink) => [...[0, 1, 2, 3, 4].flatMap((i) => ink.shape(K.ell(1260 + Math.sin(i * 1.7) * 40 + i * 30, 380 - i * 70, 50 + i * 22, 36 + i * 14, 12), '#8A8E96', 1.0))]} />
    <polygon points="250,470 -200,1080 520,1080" fill="#FFF3B8" opacity={0.16} />
    <G s={4} d={(ink) => [...K.ground(ink, 860, '#141E18'), ...K.fence(ink, 980, -200, 2120), ...K.tower(ink, 250, 980, 1.25, true)]} />
  </Svg>
  <Grain />
  <Svg>
    <Big x={960} y={250} text="WHAT HAPPENED" size={150} anchor="middle" />
    <Big x={960} y={420} text="HERE?" size={170} anchor="middle" fill="#FFFFFF" />
  </Svg>
</>);

/* C — same forest: golden monastery (left) / the Tsar Bomba in its hangar (right). Straight from the film's "Same forest." */
const Forest = () => (<>
  <Svg>
    <Sky kind="dusk" />
    <G s={11} d={(ink) => [...K.hills(ink, 640, '#9DBE8A', 40, 3), ...K.forestRow(ink, 700, 16, 0.85, '#4E7A4A', 3), ...K.ground(ink, 860, '#7FA868')]} />
    <G s={12} d={(ink) => K.monastery(ink, 470, 900, 0.62, {})} />
    <rect x={960} y={0} width={960} height={1080} fill="#6A6E78" />
    <G s={13} d={(ink) => [...ink.shape([[960, 300], [1440, 160], [1940, 300], [1940, 330], [1440, 190], [960, 330]], '#5A5E66', 1.6), ...ink.shape(K.box(960, 860, 1940, 1100), '#1E2128', 1.2), ...((): any[] => { const cx = 1440, cy = 600; return [
      ...ink.shape(K.box(1180, 760, 1700, 800), '#3A3E46', 1.6), ...[1240, 1640].flatMap((x) => ink.shape(K.ell(x, 820, 34, 34, 12), '#2A2A30', 1.6)),
      ...ink.shape([[cx - 300, cy - 70], [cx - 340, cy - 200], [cx - 250, cy - 200], [cx - 200, cy - 90]], '#5A6648', 2.0),
      ...ink.shape([[cx - 300, cy + 70], [cx - 340, cy + 200], [cx - 250, cy + 200], [cx - 200, cy + 90]], '#5A6648', 2.0),
      ...ink.shape(K.sq([[cx - 320, cy - 60], [cx + 120, cy - 120], [cx + 260, cy - 90], [cx + 330, cy], [cx + 260, cy + 90], [cx + 120, cy + 120], [cx - 320, cy + 60]], 0.1), '#7E8C62', 2.6),
      ...ink.shape([[cx - 330, cy - 40], [cx - 400, cy - 120], [cx - 370, cy], [cx - 400, cy + 120], [cx - 330, cy + 40]], '#5A6648', 2.0),
      ...ink.shape([[cx + 40, cy - 112], [cx + 80, cy - 116], [cx + 80, cy + 116], [cx + 40, cy + 112]], '#B3261E', 1.4),
    ]; })()]} />
    <G s={14} d={(ink) => ink.shape(K.box(948, -20, 972, 1100), '#F4ECD8', 1.6)} />
  </Svg>
  <Grain />
  <Svg>
    <Big x={480} y={190} text="MONKS" size={150} anchor="middle" fill="#FFFFFF" />
    <Big x={1440} y={190} text="NUKES" size={150} anchor="middle" />
    <Big x={960} y={1010} text="SAME FOREST" size={130} anchor="middle" />
  </Svg>
</>);

export const SHOTS: ShotMap = { opening: makeOpening('', ''), end: makeEnd(''), erased: () => <div />, night: Night, forest: Forest };
