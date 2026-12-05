/**
 * World War One hook sample (first ~10 s). Every prop is drawn through the hand-drawn ink engine
 * (engine/lib/inkline.js, skill: hand-drawn-toon): wobble, pressure, overshoot, double pass,
 * line boil every 2 frames, off-register fills, warm ink. Poses move on twos.
 */
import React from 'react';
import '@engine/lib/inkline.js';
import { useCurrentFrame, onTwos, spring, followThrough, projectile } from '@engine/lib/core';
import { CameraRig, Layer } from '@engine/fx/Camera';
import { GreyStage } from '@engine/scenes/Backgrounds';
import { Host } from '@engine/characters/Host';
import { wordAt, talk, type SP } from '@engine/kit';

const IL: any = (globalThis as any).Inkline;
type Pt = [number, number];
type Ink = any;

/** Draw with the ink engine; `draw` gets the ink api and the on-twos frame and returns path specs. */
const InkG: React.FC<{ seed: number; draw: (ink: Ink, f: number) => any[]; scale?: number }> = ({ seed, draw, scale = 2.4 }) => {
  const f = useCurrentFrame();
  const ink = IL.svg({ seed, boilEvery: 2, scale });
  ink.frame(f);
  const specs = draw(ink, onTwos(f));
  return <g>{specs.map((p: any, i: number) => <path key={i} d={p.d} fill={p.fill} fillOpacity={p.opacity} fillRule={p.fillRule} />)}</g>;
};

/** Paper grain over the whole frame (rule 8). */
const Grain: React.FC = () => (
  <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <filter id="ww1grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={4} /><feColorMatrix values="0 0 0 0 0.31  0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0.55 0" /></filter>
    <rect width={1920} height={1080} filter="url(#ww1grain)" opacity={0.35} />
  </svg>
);

const SKIN = '#E8B48A', SKIN_D = '#C98E64', KHAKI = '#9C8A55', KHAKI_D = '#7A6A3E', COAT = '#B89A62', COAT_D = '#8E7446', PAPER = '#F6F1E4', BRASS = '#D9A93C', MUD = '#7B5B3A', MUD_D = '#5E4329';
const ell = (cx: number, cy: number, rx: number, ry: number, n = 12): Pt[] => IL.ell(cx, cy, rx, ry, n);
const rot = (c: Pt, p: Pt, a: number): Pt => [c[0] + (p[0] - c[0]) * Math.cos(a) - (p[1] - c[1]) * Math.sin(a), c[1] + (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)];
const hand = (c: Pt, len: number, a: number): Pt[] => [c, [c[0] + Math.sin(a) * len, c[1] - Math.cos(a) * len]];

/** Watch face (used on the wrist and on the soldier). */
const watchFace = (ink: Ink, c: Pt, r: number, f: number, minA = 0.2) => [
  ...ink.shape(ell(c[0], c[1], r * 1.12, r * 1.12), BRASS, 2.4),
  ...ink.shape(ell(c[0], c[1], r * 0.9, r * 0.9), PAPER, 1.6),
  ...[0, 1, 2, 3].flatMap((i) => { const a = (i * Math.PI) / 2; return ink.line([[c[0] + Math.sin(a) * r * 0.62, c[1] - Math.cos(a) * r * 0.62], [c[0] + Math.sin(a) * r * 0.8, c[1] - Math.cos(a) * r * 0.8]], 1.4); }),
  ...ink.line(hand(c, r * 0.5, minA * 0.25 + 2.1), 2.2),
  ...ink.line(hand(c, r * 0.72, minA), 1.6),
  ...ink.line(hand(c, r * 0.78, (Math.floor(f / 15) * Math.PI) / 30 * 6), 0.9, { alpha: 0.9 }),
  ...ink.dot(c[0], c[1], r * 0.07, r * 0.07),
];

const Narrator: React.FC<{ s: any; arm?: string; x?: number }> = ({ s, arm = 'point', x = 1690 }) => (
  <Host x={x} y={1010} scale={0.5} keys={[{ at: 0, arm, expr: 'smile' }]} talking={talk(s)} />
);

// 1. "The watch on your wrist."  A forearm slides in, the watch ticks, camera pushes in.
const Watch: React.FC<SP> = ({ s }) => {
  const f = useCurrentFrame();
  const slide = 1 - spring(f, { damping: 14, stiffness: 160, mass: 0.8 });
  const dx = -700 * slide;
  return (
    <>
      <CameraRig move={{ zoomFrom: 1, zoomTo: 1.12, focus: [820, 470] }} seed="w1">
        <GreyStage />
        <Layer depth={1}>
          <g transform={`translate(${dx} 0)`}>
            <InkG seed={11} draw={(ink, t) => {
              const wob = Math.sin(t / 9) * 6;
              const elbow: Pt = [-60, 650 + wob], wrist: Pt = [880, 470 + wob * 0.4], knuckle: Pt = [1080, 430];
              return [
                ...ink.limb([elbow, [400, 560 + wob * 0.7], wrist], [74, 66, 54], SKIN, { lw: 2.4 }),
                // hand: palm contour with thumb and knuckles (not a circle)
                ...ink.shape([[860, 420], [960, 392], [1060, 398], [1120, 420], [1126, 452], [1090, 478], [1000, 500], [900, 520], [862, 500]], SKIN, 2.4),
                ...ink.shape([[960, 500], [1010, 520], [1050, 540], [1040, 560], [990, 552], [946, 528]], SKIN, 2.2),
                ...ink.line([[1040, 410], [1060, 440], [1052, 466]], 1.2, { alpha: 0.6 }),
                ...ink.hatch([[300, 600], [340, 596], [380, 588], [420, 580]], 7, -1.2, 0.35),
                // leather strap around the wrist
                ...ink.shape([[760, 400], [830, 384], [858, 548], [790, 566]], '#6B3F22', 2.2),
                ...watchFace(ink, [806, 474], 74, t, 0.35 + t * 0.002),
              ].concat(ink.line([[700, 560], [740, 590]], 0.9, { alpha: 0.4 }));
            }} />
          </g>
        </Layer>
      </CameraRig>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><Narrator s={s} /></svg>
    </>
  );
};

// 2. "The tissue in your pocket."  A box sits on the stage; a tissue springs up and flutters.
const Tissue: React.FC<SP> = ({ s }) => {
  const f = useCurrentFrame();
  const up = spring(Math.max(0, f - 10), { damping: 8, stiffness: 240, mass: 0.6 });
  const flap = followThrough(Math.max(0, f - 10), 22, 10, 14);
  return (
    <>
      <CameraRig move={{ zoomFrom: 1.1, zoomTo: 1, focus: [900, 560] }} seed="w2">
        <GreyStage />
        <Layer depth={1}>
          <InkG seed={23} draw={(ink, t) => {
            const top = 560 - 230 * up, sway = flap + Math.sin(t / 6) * 5;
            return [
              // the tissue: soft folded sheet with a crumpled top
              ...ink.shape([[880, 590], [870 + sway * 0.3, top + 90], [850 + sway, top + 20], [900 + sway, top - 10], [930 + sway * 0.8, top + 30], [990 + sway, top + 4], [1010 + sway * 0.6, top + 70], [1000, 590]], '#FFFFFF', 2.0),
              ...ink.line([[920 + sway * 0.6, top + 40], [930 + sway * 0.4, top + 140]], 0.9, { alpha: 0.45 }),
              ...ink.line([[965 + sway * 0.6, top + 30], [960 + sway * 0.3, top + 150]], 0.9, { alpha: 0.45 }),
              // box body with a slanted top and a slot
              ...ink.shape([[700, 600], [1180, 590], [1190, 820], [690, 830]], '#5C8FC7', 2.4),
              ...ink.shape([[700, 600], [780, 540], [1240, 532], [1180, 590]], '#7DAAD8', 2.4),
              ...ink.shape([[860, 576], [900, 556], [1030, 552], [1000, 574]], '#2F4F78', 1.6),
              ...ink.shape([[1180, 590], [1240, 532], [1250, 760], [1190, 820]], '#43709F', 2.4),
              // a little flower pattern on the box side
              ...ink.line([[780, 700], [820, 680], [850, 710], [890, 690]], 1.2, { alpha: 0.6 }),
              ...ink.hatch([[1200, 640], [1210, 680], [1214, 720], [1220, 760]], 10, -0.6, 0.35),
            ];
          }} />
        </Layer>
      </CameraRig>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><Narrator s={s} arm="present" /></svg>
    </>
  );
};

// 3. "The clock that jumps forward an hour every spring."  On "jumps" the clock hops (projectile with a bounce) and the hour hand jumps one hour.
const Clock: React.FC<SP> = ({ s }) => {
  const f = useCurrentFrame();
  const hit = wordAt(s, 'jumps');
  const hop = projectile(f, hit, [0, 0], [0, -22], 2.2, { y: 0, e: 0.35, maxBounces: 3 });
  const squash = hop.landed || f < hit ? 1 + followThrough(f - hit - 20, 0.12, 6, 6) : 1;
  const hourA = f < hit ? (2 / 12) * Math.PI * 2 : (2 / 12 + (1 / 12) * Math.min(1, spring(f - hit, { damping: 10, stiffness: 300, mass: 0.6 }))) * Math.PI * 2;
  return (
    <>
      <CameraRig move={{ zoomFrom: 1, zoomTo: 1.1, focus: [900, 480], shakes: [{ at: hit + 18, amp: 6, len: 6 }] }} seed="w3">
        <GreyStage />
        <Layer depth={1}>
          <g transform={`translate(0 ${hop.y}) translate(900 760) scale(${1 / squash} ${squash}) translate(-900 -760)`}>
            <InkG seed={37} draw={(ink, t) => {
              const c: Pt = [900, 480];
              return [
                // two bells and a hammer on top, little feet below (alarm clock contour)
                ...ink.shape(ell(780, 290, 62, 52), BRASS, 2.4),
                ...ink.shape(ell(1020, 290, 62, 52), BRASS, 2.4),
                ...ink.line([[900, 250], [900, 300]], 2.2),
                ...ink.limb([[760, 700], [730, 760]], [26, 20], '#B5462F'),
                ...ink.limb([[1040, 700], [1070, 760]], [26, 20], '#B5462F'),
                ...ink.shape(ell(900, 480, 250, 240, 16), '#D8573E', 2.6),
                ...ink.shape(ell(900, 480, 200, 192, 16), PAPER, 2.0),
                ...[...Array(12)].flatMap((_, i) => { const a = (i / 12) * Math.PI * 2; return ink.line([[c[0] + Math.sin(a) * 170, c[1] - Math.cos(a) * 164], [c[0] + Math.sin(a) * (i % 3 ? 150 : 132), c[1] - Math.cos(a) * (i % 3 ? 146 : 128)]], i % 3 ? 1.2 : 2.2); }),
                ...ink.limb([c, [c[0] + Math.sin(hourA) * 100, c[1] - Math.cos(hourA) * 100]], [16, 6], '#261C16', { lw: 1.4 }),
                ...ink.limb([c, [c[0], c[1] - 150]], [10, 4], '#261C16', { lw: 1.2 }),
                ...ink.dot(c[0], c[1], 12, 12),
                ...ink.hatch([[1080, 420], [1090, 470], [1088, 520], [1074, 570]], 12, -2.4, 0.35),
              ];
            }} />
          </g>
          {f >= hit && f < hit + 40 && (
            <g opacity={Math.max(0, 1 - (f - hit) / 40)}>
              <InkG seed={41} draw={(ink) => ink.burst(1180, 260, 30, 70, '#FFD54A', 9)} />
              <text x={1230} y={470} textAnchor="middle" fontFamily="Patrick Hand, Comic Sans MS, cursive" fontSize={64} fill="#261C16" transform="rotate(-8 1230 470)">+1 HOUR!</text>
            </g>
          )}
        </Layer>
      </CameraRig>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><Narrator s={s} arm="wave" /></svg>
    </>
  );
};

// 4. "Even the coat you call a trench coat."  A trench coat swings on a hanger (pendulum, decaying), narrator vaults in.
const Coat: React.FC<SP> = ({ s }) => {
  const f = useCurrentFrame();
  const swing = followThrough(f, 0.22, 26, 30); // radians
  return (
    <>
      <CameraRig move={{ zoomFrom: 1.08, zoomTo: 1, focus: [900, 480], panFrom: [40, 0], panTo: [0, 0] }} seed="w4">
        <GreyStage />
        <Layer depth={1}>
          <InkG seed={53} draw={(ink, t) => {
            const piv: Pt = [900, 150];
            const R = (p: Pt) => rot(piv, p, swing + Math.sin(t / 11) * 0.01);
            const P = (pts: Pt[]) => pts.map(R);
            return [
              ...ink.line([[900, 90], [900, 150]], 1.6),
              ...ink.line(P([[900, 150], [920, 128], [904, 112], [886, 124]]), 1.6),
              ...ink.line(P([[740, 220], [900, 160], [1060, 220]]), 2.4),
              // coat body: shoulders, flared skirt, wide lapels
              ...ink.shape(P([[760, 230], [900, 190], [1040, 230], [1080, 330], [1070, 520], [1120, 820], [680, 820], [730, 520], [720, 330]]), COAT, 2.6),
              ...ink.shape(P([[800, 226], [900, 205], [960, 340], [900, 420]]), COAT_D, 2.0),
              ...ink.shape(P([[1000, 226], [900, 205], [840, 340], [900, 420]]), '#C9AB72', 2.0),
              // belt and buckle, epaulettes, buttons
              ...ink.shape(P([[722, 520], [1078, 516], [1082, 560], [718, 566]]), COAT_D, 2.0),
              ...ink.shape(P([[880, 510], [924, 510], [926, 568], [878, 570]]), BRASS, 1.6),
              ...ink.shape(P([[740, 236], [800, 220], [806, 246], [748, 262]]), COAT_D, 1.6),
              ...ink.shape(P([[1060, 236], [1000, 220], [994, 246], [1052, 262]]), COAT_D, 1.6),
              ...[[860, 460], [940, 460], [860, 640], [940, 640]].flatMap(([x, y]) => ink.dot(R([x, y])[0], R([x, y])[1], 9, 9, '#4A3A22')),
              ...ink.line(P([[790, 600], [770, 800]]), 1.0, { alpha: 0.5 }),
              ...ink.line(P([[1010, 600], [1030, 800]]), 1.0, { alpha: 0.5 }),
              ...ink.hatch(P([[1050, 600], [1062, 650], [1072, 700], [1084, 750]]), 12, -2.3, 0.35),
            ];
          }} />
        </Layer>
      </CameraRig>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}><Narrator s={s} arm="present" /></svg>
    </>
  );
};

// 5. "All of it was pushed into your life by one war."  An original toon soldier in a trench, in his trench coat, checks his wristwatch; distant shells flash.
const Trench: React.FC<SP> = ({ s }) => {
  const f = useCurrentFrame();
  const hit = wordAt(s, 'war');
  const lift = spring(Math.max(0, f - 8), { damping: 12, stiffness: 200, mass: 0.7 }); // arm comes up to look at the watch
  const look = f > hit - 4 ? 1 : 0;
  return (
    <>
      <CameraRig move={{ zoomFrom: 1, zoomTo: 1.1, focus: [860, 520], shakes: [{ at: hit, amp: 10, len: 10 }] }} seed="w5">
        <rect x={-300} y={-300} width={2600} height={1700} fill="#C9B79A" />
        <Layer depth={0.3}>
          <InkG seed={61} draw={(ink, t) => [
            // sky haze and far shell flashes
            ...(t > 20 ? ink.burst(1500, 260, 20, 46, '#F2C14E', 8, 1.4) : []),
            ...(t > hit ? ink.burst(420, 230, 26, 60, '#F09A3E', 9, 1.6) : []),
            ...ink.line([[1500, 300], [1480, 160], [1520, 90]], 2.0, { alpha: 0.35 }),
          ]} />
        </Layer>
        <Layer depth={0.7}>
          <InkG seed={67} draw={(ink) => [
            // the far trench wall: earth lip with sandbags and barbed wire
            ...ink.shape([[-200, 520], [300, 480], [800, 505], [1300, 470], [2100, 500], [2100, 1300], [-200, 1300]], MUD, 2.4),
            ...[...Array(11)].flatMap((_, i) => ink.shape(ell(-80 + i * 210, 480 + (i % 2) * 18, 100, 40, 10), '#C2A36E', 2.2)),
            ...ink.line([[-100, 400], [200, 420], [500, 396], [800, 426], [1100, 400], [1400, 424], [1700, 398], [2000, 420]], 1.4),
            ...[...Array(14)].flatMap((_, i) => ink.line([[-60 + i * 150, 395], [-40 + i * 150, 430]], 1.2)),
            ...ink.hatch([[200, 640], [260, 700], [600, 660], [1400, 680], [1700, 640]], 22, -1.0, 0.3, 1.2),
          ]} />
        </Layer>
        <Layer depth={1}>
          <InkG seed={71} draw={(ink, t) => {
            const bx = 860, by = 1000; // feet
            const breath = Math.sin(t / 10) * 3;
            const sh: Pt = [bx + 70, by - 380 + breath];
            const elbow: Pt = [bx + 170, by - 300 + (1 - lift) * 120];
            const wrist: Pt = [bx + 110, by - 390 + (1 - lift) * 260];
            const head: Pt = [bx + 10, by - 560 + breath];
            const eyeDX = look ? 22 : 6, eyeDY = look ? 12 : 0;
            return [
              // far arm (darker) and legs drawn first
              ...ink.limb([[bx - 70, by - 380 + breath], [bx - 140, by - 260], [bx - 120, by - 170]], [40, 34, 30], COAT_D),
              ...ink.limb([[bx - 40, by - 200], [bx - 60, by - 100], [bx - 70, by - 20]], [44, 38, 34], KHAKI_D),
              ...ink.limb([[bx + 40, by - 200], [bx + 50, by - 100], [bx + 60, by - 20]], [44, 38, 34], KHAKI),
              // puttees and chunky boots
              ...ink.line([[bx + 34, by - 80], [bx + 80, by - 90]], 1.2, { alpha: 0.6 }),
              ...ink.line([[bx + 36, by - 56], [bx + 82, by - 64]], 1.2, { alpha: 0.6 }),
              ...ink.shape([[bx - 110, by - 30], [bx - 40, by - 34], [bx - 20, by + 6], [bx - 120, by + 10]], '#3E2C1C', 2.2),
              ...ink.shape([[bx + 30, by - 30], [bx + 100, by - 34], [bx + 130, by + 6], [bx + 24, by + 10]], '#3E2C1C', 2.2),
              // trench coat torso, tapering, with belt
              ...ink.shape([[bx - 90, by - 400 + breath], [bx + 90, by - 400 + breath], [bx + 120, by - 260], [bx + 140, by - 130], [bx - 140, by - 130], [bx - 120, by - 260]], COAT, 2.6),
              ...ink.shape([[bx - 128, by - 270], [bx + 126, by - 272], [bx + 128, by - 240], [bx - 130, by - 238]], COAT_D, 1.8),
              ...ink.shape([[bx - 12, by - 272], [bx + 22, by - 272], [bx + 22, by - 238], [bx - 12, by - 238]], BRASS, 1.4),
              ...ink.line([[bx, by - 400], [bx - 20, by - 300], [bx - 10, by - 140]], 1.2, { alpha: 0.6 }),
              // head: contour with jaw, cheek, chin, big nose, ear
              ...ink.shape([[head[0] - 105, head[1] - 20], [head[0] - 60, head[1] - 95], [head[0] + 40, head[1] - 100], [head[0] + 100, head[1] - 40], [head[0] + 110, head[1] + 40], [head[0] + 80, head[1] + 110], [head[0] + 20, head[1] + 140], [head[0] - 50, head[1] + 120], [head[0] - 95, head[1] + 60]], SKIN, 2.4),
              ...ink.shape(ell(head[0] - 98, head[1] + 30, 22, 30, 10), SKIN_D, 2.0),
              ...ink.shape([[head[0] + 40, head[1] + 20], [head[0] + 100, head[1] + 44], [head[0] + 106, head[1] + 76], [head[0] + 60, head[1] + 82]], SKIN, 2.2),
              // helmet: wide shallow brim (generic WWI soup-bowl shape)
              ...ink.shape([[head[0] - 160, head[1] - 50], [head[0] - 80, head[1] - 150], [head[0] + 60, head[1] - 165], [head[0] + 150, head[1] - 90], [head[0] + 170, head[1] - 52], [head[0] + 20, head[1] - 34]], '#6E7552', 2.6),
              ...ink.hatch([[head[0] - 60, head[1] - 120], [head[0] - 20, head[1] - 130], [head[0] + 20, head[1] - 134]], 14, -2.2, 0.35),
              // big white eyes, pupils on the watch, worried brows, small open mouth
              ...ink.shape(ell(head[0] - 6, head[1] + 4, 26, 30, 10), '#FFFFFF', 1.8),
              ...ink.shape(ell(head[0] + 52, head[1] + 2, 24, 28, 10), '#FFFFFF', 1.8),
              ...ink.dot(head[0] - 6 + eyeDX * 0.5, head[1] + 8 + eyeDY, 9, 11),
              ...ink.dot(head[0] + 52 + eyeDX * 0.5, head[1] + 6 + eyeDY, 9, 11),
              ...ink.line([[head[0] - 34, head[1] - 34], [head[0] + 14, head[1] - 26 - look * 8]], 3.0),
              ...ink.line([[head[0] + 36, head[1] - 30 - look * 8], [head[0] + 80, head[1] - 34]], 3.0),
              ...ink.shape([[head[0] + 10, head[1] + 98], [head[0] + 48, head[1] + 94], [head[0] + 40, head[1] + 112 + look * 10], [head[0] + 16, head[1] + 112 + look * 10]], '#8C2F2A', 1.6),
              // near arm raised, wristwatch on the wrist (pupils aimed here)
              ...ink.limb([sh, elbow, wrist], [42, 36, 30], COAT),
              ...ink.shape(ell(wrist[0] - 10, wrist[1] - 16, 26, 22, 10), SKIN, 2.0),
              ...watchFace(ink, [wrist[0] + 14, wrist[1] + 22], 22, t, 0.1),
            ];
          }} />
        </Layer>
      </CameraRig>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <Host x={1690} y={1010} scale={0.5} keys={[{ at: 0, arm: 'point', expr: 'smile' }, { at: hit, arm: 'present', expr: 'shock' }]} talking={talk(s)} />
      </svg>
    </>
  );
};

const withGrain = (C: React.FC<SP>): React.FC<SP> => (p) => <><C {...p} /><Grain /></>;

export const HOOK: Record<string, React.FC<SP>> = {
  watch: withGrain(Watch),
  tissue: withGrain(Tissue),
  clock: withGrain(Clock),
  coat: withGrain(Coat),
  trench: withGrain(Trench),
};
