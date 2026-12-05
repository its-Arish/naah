/**
 * Narrator director: decides what the narrator does in each story/insert part so he never becomes a pointing machine.
 *
 * Creator's rule (Dec 2026, after the Sarov film): pointing on every shot is "monotonous and annoying".
 *   - Point (Teach) only on KEY parts: a number, a document, a name or a map pin being introduced. Never two key points in a row
 *     closer than MIN_GAP parts; overall about one part in five.
 *   - Everything else rotates through a repertoire, never repeating the previous choice: listening, thinking, hands on hips,
 *     open-hand "present" (no staff), shrug on questions, step out of frame on wide scenes.
 *   - Quiet beats (deaths, tragedy): no pointing, no gestures. Still and calm, or not on screen at all.
 * Deterministic: the same inputs always give the same answer (no Math.random), so re-renders and spliced shots match.
 */
export type NarratorMode = 'teach' | 'pose' | 'off';
export type NarratorCall = { mode: NarratorMode; arm: string; expr: string; side: 'right' | 'left'; look?: 'scene' | 'camera' };
export type NarratorInput = {
  /** running index of the part in the film (0,1,2…) */
  n: number;
  /** a place the staff could tap; absent = nothing worth pointing at */
  target?: [number, number];
  /** this part introduces a number, document, name or pin (worth a real point) */
  key?: boolean;
  quiet?: boolean;
  /** the beat asks a question ("what don't we know?", "maybe there's more") */
  question?: boolean;
  /** the scene is a wide landscape that reads better without him */
  wide?: boolean;
};

const MIN_GAP = 3;
const REPERTOIRE: { arm: string; expr: string; look?: 'scene' | 'camera' }[] = [
  { arm: 'idle', expr: 'normal', look: 'scene' },   // listening, watching the scene
  { arm: 'chin', expr: 'normal', look: 'scene' },   // thinking
  { arm: 'hip', expr: 'smile', look: 'camera' },    // hands on hips, to camera
  { arm: 'present', expr: 'smile', look: 'scene' }, // open hand towards the scene, no staff tap
  { arm: 'idle', expr: 'proud', look: 'camera' },   // leaning on the staff, storyteller
];
const h = (n: number) => { let x = (n + 1) * 2654435761; x ^= x >>> 13; x = Math.imul(x, 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

/** Create one director per film and call it once per part, in order. */
export function makeNarratorDirector() {
  let lastTeach = -99, lastPick = -1;
  return (p: NarratorInput): NarratorCall => {
    if (p.quiet) return h(p.n) < 0.5 ? { mode: 'off', arm: 'idle', expr: 'calm', side: 'right' } : { mode: 'pose', arm: 'idle', expr: 'calm', side: 'right', look: 'scene' };
    if (p.key && p.target && p.n - lastTeach >= MIN_GAP) { lastTeach = p.n; return { mode: 'teach', arm: 'idle', expr: 'smile', side: 'right' }; }
    if (p.wide && h(p.n * 7) < 0.45) return { mode: 'off', arm: 'idle', expr: 'normal', side: 'right' };
    if (p.question) { lastPick = -1; return { mode: 'pose', arm: 'shrug', expr: 'worried', side: 'right', look: 'camera' }; }
    let pick = Math.floor(h(p.n * 13) * REPERTOIRE.length);
    if (pick === lastPick) pick = (pick + 1 + Math.floor(h(p.n * 29) * (REPERTOIRE.length - 1))) % REPERTOIRE.length;
    lastPick = pick;
    const r = REPERTOIRE[pick];
    return { mode: 'pose', arm: r.arm, expr: r.expr, side: h(p.n * 31) < 0.2 ? 'left' : 'right', look: r.look };
  };
}
