import React from 'react';
(globalThis as any).__SMOOTH__ = true;
import { makeOpening, makeEnd, type ShotMap } from '@engine/kit';
import { WorldMap, QC, camAt, P } from '@engine/qgis/QgisMap';
import { InkG, Grain, drawCar, drawStreet, drawSmoke, sq, ell, type Pt } from '../world-war-1/src/Ink';
import { drawPlane } from '../world-war-1/src/Props';
import { D } from '../world-war-1/src/Pilot';

/** Thumbnail headline: heavy sans, thick dark outline + drop shadow, readable at phone size. */
const Big: React.FC<{ x: number; y: number; text: string; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; rot?: number }> = ({ x, y, text, size, fill = '#FFFFFF', anchor = 'start', rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <text x={8} y={10} textAnchor={anchor} fontFamily="TagBold" fontSize={size} fill="#000" fillOpacity={0.55} letterSpacing={-2}>{text}</text>
    <text textAnchor={anchor} fontFamily="TagBold" fontSize={size} fill={fill} stroke="#150F0B" strokeWidth={size * 0.13} paintOrder="stroke" strokeLinejoin="round" letterSpacing={-2}>{text}</text>
  </g>
);
/** Fat hand-drawn arrow along a polyline (filled ribbon + head). */
const arrow = (ink: any, pts: Pt[], w: number, col: string) => {
  const L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ww = w * (0.75 + 0.25 * i / (pts.length - 1));
    L.push([pts[i][0] - dy / n * ww, pts[i][1] + dx / n * ww]); R.push([pts[i][0] + dy / n * ww, pts[i][1] - dx / n * ww]);
  }
  const e = pts[pts.length - 1], p = pts[pts.length - 2], dx = e[0] - p[0], dy = e[1] - p[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  const head: Pt[] = [[e[0] - uy * w * 2.2, e[1] + ux * w * 2.2], [e[0] + ux * w * 2.6, e[1] + uy * w * 2.6], [e[0] + uy * w * 2.2, e[1] - ux * w * 2.2]];
  return [...ink.shape([...L, ...R.reverse()], col, 3), ...ink.shape(head, col, 3)];
};
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{children}</svg>;

/* A — ONE WRONG TURN (the hook's first scene, 0:12) */
const WrongTurn = () => (<>
  <Svg>
    <rect width={1920} height={1080} fill="#E9D7B4" />
    <g transform="translate(0 40)"><InkG seed={21} draw={(ink, t) => drawStreet(ink, 640, t, 3)} /></g>
    
    {/* the wrong turn: a big red ink arrow swinging off the main road */}
    <InkG seed={9} draw={(ink) => [
      ...arrow(ink, [[1900, 700], [1640, 700], [1420, 680], [1260, 620], [1170, 520]] as Pt[], 34, '#E8241A'),
    ]} />
    <InkG seed={33} draw={(ink, t) => drawCar(ink, 1380, 1030, 1.45, t, { wheelRot: 0.4 })} />
    <g transform="translate(1330 330) rotate(-5)">
      <InkG seed={5} draw={(ink) => ink.shape(sq([[-250, -56], [250, -60], [254, 56], [-246, 60]] as Pt[], 0.1), '#FFF6E0', 3)} />
      <text y={22} textAnchor="middle" fontFamily="TagBold" fontSize={66} fill="#E8241A">WRONG WAY!</text>
    </g>
  </Svg>
  <Grain />
  <Svg>
    <Big x={70} y={230} text="ONE" size={210} />
    <Big x={70} y={430} text="WRONG" size={210} />
    <Big x={70} y={630} text="TURN" size={210} />
    <Big x={78} y={790} text="20,000,000 DEAD?" size={104} fill="#FFD400" />
  </Svg>
</>);

/* B — 2 SHOTS → 4 EMPIRES GONE (3:06 and 16:09) */
const EMP: Record<string, string[]> = { de: ['DEU'], ah: ['AUT', 'HUN', 'CZE', 'SVK', 'SVN', 'HRV', 'BIH'], ru: ['RUS', 'UKR', 'BLR', 'FIN', 'EST', 'LVA', 'LTU', 'POL'], ot: ['TUR', 'SYR', 'IRQ', 'JOR', 'ISR', 'PSE', 'LBN', 'SAU'] };
const ECOL: Record<string, string> = { de: '#F2A900', ah: '#FFD54A', ru: '#5E9BE6', ot: '#E8743B' };
const empFill = (iso: string) => { for (const [k, v] of Object.entries(EMP)) if (v.includes(iso)) return ECOL[k]; return '#CFC4AE'; };
const cracks: [number, number][][] = [[[8, 54], [12, 51], [10, 48], [15, 46]], [[17, 50], [20, 47], [18, 45], [22, 44]], [[30, 60], [36, 56], [33, 52], [40, 50], [44, 54]], [[32, 40], [36, 37], [34, 34], [40, 31], [43, 33]]];
const Empires = () => {
  const cam = camAt(35, 50, 1.95);
  return (<>
    <div style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 0 0 45%)' }}>
      <div style={{ position: 'absolute', inset: 0, transform: 'translateX(380px)' }}>
        <WorldMap data={D} cam={cam} fill={(c) => empFill(c.iso)} sea="#2E5D86" grid={false} sw={1.6}>
          <InkG seed={41} draw={(ink) => cracks.flatMap((cr) => ink.line(cr.map(([lo, la]) => P(lo, la)) as Pt[], 5))} />
        </WorldMap>
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 75% 55%, rgba(255,120,40,0.18), rgba(0,0,0,0.35))' }} />
    </div>
    <Svg>
      <rect width={864} height={1080} fill="#14171C" />
      <circle cx={430} cy={600} r={420} fill="#4A3E2C" opacity={0.75} />
      <InkG seed={33} draw={(ink, t) => drawCar(ink, 440, 760, 0.95, t, { col: '#3E3A33' })} />
      {/* two muzzle flashes = two shots */}
      <InkG seed={8} draw={(ink) => [...ink.burst(250, 420, 34, 100, '#FFD400', 9, 2), ...ink.burst(620, 380, 34, 100, '#FFD400', 9, 2)]} />
      <rect x={856} y={0} width={14} height={1080} fill="#F4ECD8" />
    </Svg>
    <Grain />
    <Svg>
      <Big x={432} y={230} text="2 SHOTS" size={150} anchor="middle" />
      <Big x={1960 - 560} y={200} text="4 EMPIRES" size={150} anchor="middle" fill="#FFD400" />
      <Big x={1960 - 560} y={1020} text="GONE" size={190} anchor="middle" fill="#FF3B2F" />
      <InkG seed={3} draw={(ink) => arrow(ink, [[700, 580], [800, 560], [900, 560]] as Pt[], 26, '#FFFFFF')} />
    </Svg>
  </>);
};

/* C — WW1 IN 19 MINUTES (film is 19:25) */
const Minutes = () => (<>
  <Svg>
    <defs><radialGradient id="sky" cx="0.35" cy="0.45" r="0.8"><stop offset="0" stopColor="#3B4B78" /><stop offset="1" stopColor="#0E1326" /></radialGradient></defs>
    <rect width={1920} height={1080} fill="url(#sky)" />
    {[...Array(60)].map((_, i) => <circle key={i} cx={(i * 337) % 1920} cy={(i * 191) % 700} r={(i % 3) + 1.2} fill="#FFF" opacity={0.6} />)}
    <InkG seed={61} draw={(ink) => [...ink.shape(ell(620, 470, 330, 330, 40), '#F4EED8', 3), ...ink.shape(ell(520, 400, 60, 50, 12), '#DDD5BA', 1.4), ...ink.shape(ell(720, 560, 80, 60, 12), '#DDD5BA', 1.4), ...ink.shape(ell(560, 620, 40, 34, 10), '#DDD5BA', 1.4)]} />
    <g style={{ filter: 'brightness(0.22)' }}>
      <InkG seed={62} draw={(ink, t) => [...drawPlane(ink, 640, 420, 1.0, t), ...drawPlane(ink, 300, 260, 0.6, t + 1), ...drawPlane(ink, 360, 650, 0.55, t + 2), ...drawPlane(ink, 930, 300, 0.45, t + 3)]} />
    </g>
    <InkG seed={63} draw={(ink) => ink.shape(sq([[-20, 960], [300, 930], [620, 965], [980, 920], [1400, 960], [1940, 930], [1940, 1100], [-20, 1100]] as Pt[], 0.04), '#0A0C14', 2)} />
  </Svg>
  <Grain />
  <Svg>
    <Big x={1840} y={370} text="WW1" size={290} anchor="end" fill="#FF3B2F" />
    <Big x={1840} y={600} text="IN 19" size={190} anchor="end" />
    <Big x={1840} y={800} text="MINUTES" size={190} anchor="end" />
  </Svg>
</>);

export const SHOTS: ShotMap = { opening: makeOpening('', ''), end: makeEnd(''), wrongturn: WrongTurn, empires: Empires, minutes: Minutes };
