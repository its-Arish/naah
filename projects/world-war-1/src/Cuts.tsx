/**
 * cuts(): one beat made of several shots, so the picture changes every 1.8 s in the hook and every 2.5 s after it.
 * Each part starts at a frame or on a spoken word, runs until the next part starts, and gets its own camera move
 * (zoom in, zoom out or pan, alternating) and, unless switched off, the narrator.
 *   part.draw  : drawn in the grey stage (inside the camera rig), as a React component body
 *   part.full  : a full-screen background (GIS map) with `draw` drawn on top, no camera rig
 */
import React from 'react';
import { Sequence, useCurrentFrame, springPop } from '@engine/lib/core';
import { CameraRig, Layer } from '@engine/fx/Camera';
import { GreyStage } from '@engine/scenes/Backgrounds';
import { Host } from '@engine/characters/Host';
import { wordAt, talk, type SP } from '@engine/kit';
import type { Shot } from '@engine/types';

export type PartArgs = { s: Shot; t: number; w: (word: string) => number; pk: (at: number) => number };
export type NarOpt = false | { x?: number; y?: number; scale?: number; arm?: string; expr?: string };
export type Part = {
  at: number | string;
  draw?: (a: PartArgs) => React.ReactNode;
  full?: (a: PartArgs) => React.ReactNode;
  z?: [number, number]; focus?: [number, number]; pan?: [[number, number], [number, number]];
  bg?: 'grey' | 'dark';
  nar?: NarOpt;
  narNode?: (a: PartArgs) => React.ReactNode;
};

const Body: React.FC<{ p: Part; s: Shot; st: number; i: number; off?: number; rf?: number }> = ({ p, s, st, i, off = 0, rf = -1 }) => {
  const t = useCurrentFrame() + off;
  const quiet = !!(s as any).quiet;
  const a: PartArgs = { s, t, w: (word) => wordAt(s, word) - st, pk: (at) => quiet ? Math.min(1, Math.max(0, (t - at) / 12)) : Math.max(0, springPop(t, at)) };
  const host = s.kind === 'HOST';
  const n = p.narNode ? p.narNode(a) : p.nar === false ? null : (
    <Host x={p.nar?.x ?? (host ? 1500 : 1690)} y={p.nar?.y ?? (host ? 960 : 1010)} scale={p.nar?.scale ?? (host ? 1 : 0.5)}
      keys={[{ at: 0, arm: p.nar?.arm ?? (host ? 'present' : 'idle'), expr: p.nar?.expr ?? 'smile' }]} talking={talk(s)} />
  );
  const RF: [number, number, [number, number]][] = [[1, 1.1, [960, 520]], [1.14, 1.04, [700, 480]], [1.04, 1.16, [1220, 500]], [1.16, 1.06, [960, 420]]];
  if (p.full) {
    const r = rf >= 0 ? RF[rf % RF.length] : null;
    const lt = useCurrentFrame();
    const zz = r ? r[0] + (r[1] - r[0]) * Math.min(1, lt / 75) : 1;
    return (
      <>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}><div style={{ position: 'absolute', inset: 0, transform: r ? `scale(${zz})` : undefined, transformOrigin: r ? `${r[2][0]}px ${r[2][1]}px` : undefined }}>{p.full(a)}</div></div>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>{p.draw?.(a)}{n}</svg>
      </>
    );
  }
  const zin = i % 2 === 0;
  const rr = rf >= 0 ? RF[rf % RF.length] : null;
  const [z0, z1] = rr ? (quiet ? [rr[0] * 0.98, rr[0]] : [rr[0], rr[1]]) : p.z ?? (quiet ? [1, 1] : zin ? [1, 1.1] : [1.1, 1]);
  return (
    <CameraRig move={{ zoomFrom: z0, zoomTo: z1, focus: rr ? rr[2] : p.focus ?? [960, 520], panFrom: p.pan?.[0], panTo: p.pan?.[1] }} seed={s.id + i}>
      {(p.bg === 'dark' || (quiet && p.bg !== 'grey')) ? <rect x={-300} y={-300} width={2600} height={1700} fill="#1B1F26" /> : <GreyStage />}
      <Layer depth={1}>{p.draw?.(a)}{n}</Layer>
    </CameraRig>
  );
};

export const cuts = (parts: Part[]): React.FC<SP> => ({ s }) => {
  const starts = parts.map((p) => (typeof p.at === 'string' ? wordAt(s, p.at) : p.at));
  // keep the order monotonic even if a word is missing or out of order
  const st = starts.map((x, i) => (i === 0 ? 0 : Math.max(x, 8)));
  for (let i = 1; i < st.length; i++) if (st[i] <= st[i - 1] + 6) st[i] = st[i - 1] + 6;
  // long stretches get a new framing every ~2.5 s (75 frames) so the picture keeps changing; the part's own clock keeps running
  const pieces: { p: Part; i: number; from: number; to: number; st: number; off: number; rf: number }[] = [];
  parts.forEach((p, i) => {
    const from = st[i], to = i + 1 < parts.length ? st[i + 1] : s.dur, len = to - from;
    const n = len > 100 ? Math.round(len / 75) : 1;
    for (let k = 0; k < n; k++) { const a = from + Math.round((len * k) / n), b = from + Math.round((len * (k + 1)) / n); pieces.push({ p, i, from: a, to: b, st: from, off: a - from, rf: n > 1 && k > 0 ? (i + k) : -1 }); }
  });
  return (
    <>
      {pieces.map((q, j) => <Sequence key={j} from={q.from} duration={Math.max(1, q.to - q.from)}><Body p={q.p} s={s} st={q.st} i={q.i} off={q.off} rf={q.rf} /></Sequence>)}
    </>
  );
};
