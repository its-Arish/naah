/**
 * inkface.ts: draws a different, hand-drawn face for every character (creator's rule, Dec 2026):
 * "instead of drawing with circle, oval and stuff, draw a unique character each time, like hair, like an artist".
 *
 * Nothing here is an ellipse. Faces are contour shapes (temple, cheekbone, jaw, chin), eyes are almond
 * lids with a lash line, brows are tapered strokes or tufts, hair is many separate seeded strands,
 * noses, ears, moustaches, stubble, wrinkles and freckles come from a per-character seed. Same seed,
 * same face; new seed, new person. Everything goes through the ink engine (hand-drawn-toon skill).
 *
 *   const t = faceTraits('tommy-3');                       // or override: { ...faceTraits('x'), hair: 'curly' }
 *   specs.push(...drawHead(ink, [x, y], 1, t, { look: [1, 0.4], helmet: true, mouth: 'open' }));
 */
type Pt = [number, number];
const IL: any = (globalThis as any).Inkline;

export type Hair = 'scruffy' | 'slick' | 'curly' | 'crop' | 'wavy' | 'bald';
export type Nose = 'hook' | 'bulb' | 'button' | 'long' | 'broken';
export type Tache = 'none' | 'walrus' | 'handlebar' | 'pencil' | 'stubble' | 'beard';
export type Traits = {
  seed: string; wS: number; hS: number; skin: string; skinD: string; hairCol: string;
  hair: Hair; nose: Nose; tache: Tache;
  jaw: number; chin: number; cheek: number; brow: number; browTilt: number;
  eyeSize: number; eyeDroop: number; earSize: number; freckles: boolean; wrinkles: number; gap: number;
};

const SKINS: [string, string][] = [['#F1C7A0', '#D39E77'], ['#E8B48A', '#C98E64'], ['#D79A6C', '#B07650'], ['#B97B4E', '#94603A'], ['#8C5A3A', '#6E4429'], ['#F3D2B5', '#D8AE8C']];
const HAIRS = ['#2A1B12', '#5A3A22', '#8A5A2B', '#C08A3E', '#B5482A', '#3B3530', '#9A9188'];

const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

/** Seeded traits: every seed is a new person. */
export function faceTraits(seed: string): Traits {
  const r = IL.rng(hash(seed));
  const [skin, skinD] = pick(r, SKINS);
  return {
    seed, skin, skinD, hairCol: pick(r, HAIRS), wS: 0.86 + r() * 0.26, hS: 0.92 + r() * 0.2,
    hair: pick(r, ['scruffy', 'slick', 'curly', 'crop', 'wavy', 'bald'] as const),
    nose: pick(r, ['hook', 'bulb', 'button', 'long', 'broken'] as const),
    tache: pick(r, ['none', 'none', 'walrus', 'handlebar', 'pencil', 'stubble', 'beard'] as const),
    jaw: (r() * 2 - 1) * 2.2, chin: (r() * 2 - 1) * 1.8, cheek: (r() * 2 - 1) * 1.6, brow: 0.6 + r() * 1.2, browTilt: r() * 2 - 1,
    eyeSize: 0.8 + r() * 0.5, eyeDroop: r() * 2 - 1, earSize: 0.8 + r() * 0.5, freckles: r() < 0.3, wrinkles: Math.floor(r() * 3), gap: r(),
  };
}

/** Quadratic-ish curve through a, control c, b, sampled (gives soft organic lines, not arcs). */
const curve = (a: Pt, c: Pt, b: Pt, n = 7): Pt[] => [...Array(n)].map((_, i) => { const t = i / (n - 1), u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });

/**
 * Draw a 3/4 head facing right (mirror with flip). Origin = middle of the face, k = scale (1 ≈ 220 px tall).
 * look: pupil direction (-1..1, -1..1). mouth: 'shut' | 'open' | 'grin' | 'worried'.
 */
export function drawHead(ink: any, at: Pt, k: number, t: Traits, o: { look?: Pt; helmet?: boolean | string; mouth?: 'shut' | 'open' | 'grin' | 'worried'; flip?: boolean; blink?: boolean; hatColor?: string } = {}): any[] {
  const fx = o.flip ? -1 : 1;
  const ws = t.wS ?? 1, hs = t.hS ?? 1;
  const P = (x: number, y: number): Pt => [at[0] + x * k * fx * ws, at[1] + y * k * hs];
  const L = (pts: [number, number][]) => pts.map(([x, y]) => P(x, y));
  const r = IL.rng(hash(t.seed + 'strands'));
  const [lx, ly] = o.look ?? [0.4, 0];
  const out: any[] = [];
  const jw = 10 * t.jaw, cj = 14 * t.chin, ck = 8 * t.cheek;

  // --- back hair (behind the head)
  if (t.hair === 'curly' || t.hair === 'wavy' || t.hair === 'scruffy') {
    out.push(...ink.shape(L([[-60, -118], [10, -132], [70, -112], [92, -70], [70, -86], [-80, -40], [-112, 20], [-118, -50]]), t.hairCol, 2.0));
  }
  // --- ear (contour with an inner curl)
  const es = t.earSize;
  out.push(...ink.shape(L([[-86, -14], [-104 * es - 4, -30 * es], [-124 * es, -6], [-122 * es, 26 * es], [-106 * es, 46 * es], [-88, 38]]), t.skin, 2.2));
  out.push(...ink.line(L([[-98 * es, -10], [-112 * es, 4], [-108 * es, 26 * es], [-96, 30]]), 1.2, { alpha: 0.7 }));
  // --- face contour: temple, cheekbone, jaw, chin (asymmetric, seeded)
  out.push(...ink.shape(L([[-92, -64], [-74, -108], [-10, -126], [56, -114], [94, -66], [104 + ck, -6], [96 + jw * 0.5, 44], [72 + jw, 92 + cj * 0.4], [34 + cj, 120 + cj], [-6, 124 + cj * 0.6], [-52 - jw * 0.5, 104], [-86 - jw * 0.3, 58], [-96, 4]]), t.skin, 2.4));
  // shading on the far cheek and under the jaw
  out.push(...ink.shape(L([[-90, 10], [-80, 60], [-50, 98], [-74, 52]]), t.skinD, 0, { fillAlpha: 0.55 }));
  out.push(...ink.hatch(L([[-70, 80], [-56, 92]]), 7 * k, -0.6, 0.18));
  // cheek blush strokes (two quick lines, not a circle)
  out.push(...ink.shape(L([[56, 70], [80, 64], [84, 76], [60, 80]]), '#E58C7A', 0, { fillAlpha: 0.28 }));
  if (t.freckles) [[44, 28], [60, 24], [54, 36], [70, 30], [-10, 30], [4, 36]].forEach(([x, y]) => out.push(...ink.dot(...P(x, y), 2.4 * k, 2 * k, t.skinD)));
  // wrinkles: forehead and crow's feet
  for (let i = 0; i < t.wrinkles; i++) out.push(...ink.line(curve(P(-40, -74 + i * 12), P(10, -82 + i * 12), P(50, -72 + i * 12)), 1.0, { alpha: 0.45 }));
  if (t.wrinkles > 1) out.push(...ink.line(L([[88, -16], [100, -22]]), 1, { alpha: 0.5 }), ...ink.line(L([[88, -8], [100, -6]]), 1, { alpha: 0.5 }));

  // --- eyes: almond lids, iris + pupil, heavy lash line, light lower lid
  const eye = (cx: number, cy: number, w: number, far: boolean) => {
    const h = 26 * t.eyeSize * (far ? 0.9 : 1), d = 8 * t.eyeDroop;
    if (o.blink) { out.push(...ink.line(curve(P(cx - w, cy), P(cx, cy + 8), P(cx + w, cy + d)), 2.4)); return; }
    const top = curve(P(cx - w, cy + 2), P(cx - w * 0.1, cy - h * 1.15), P(cx + w, cy + d));
    const bot = curve(P(cx + w, cy + d), P(cx + w * 0.1, cy + h * 0.95), P(cx - w, cy + 2));
    out.push(...ink.shape([...top, ...bot.slice(1)], '#FFFFFF', 0));
    const ix = cx + lx * w * 0.42, iy = cy + ly * h * 0.35 + 2;
    out.push(...ink.dot(...P(ix, iy), 10 * k * t.eyeSize, 11 * k * t.eyeSize, '#5B4632'));
    out.push(...ink.dot(...P(ix, iy), 5.5 * k * t.eyeSize, 6 * k * t.eyeSize, '#1C140F'));
    out.push(...ink.dot(...P(ix + 3, iy - 4), 2.2 * k, 2.2 * k, '#FFFFFF'));
    out.push(...ink.line(top, 2.6), ...ink.line(bot, 1.1, { alpha: 0.6 }));
    out.push(...ink.line(L([[cx + w, cy + d], [cx + w + 6, cy + d - 6]]), 1.6)); // lash flick
  };
  eye(-18, -10, 24, true);
  eye(46, -12, 27, false);
  // --- brows: tapered strokes, or tufts when bushy
  const bt = 10 * t.browTilt, bw = 2.2 + t.brow * 1.6;
  if (t.brow > 1.4) for (let i = 0; i < 6; i++) out.push(...ink.line(L([[-44 + i * 7, -44 + bt * 0.3 - (i % 2) * 3], [-38 + i * 7, -52 + bt * 0.3]]), 1.8));
  else out.push(...ink.line(curve(P(-46, -40 + bt * 0.3), P(-20, -54), P(2, -46 - bt * 0.3)), bw));
  out.push(...ink.line(curve(P(22, -48 - bt * 0.4), P(48, -60), P(80, -46 + bt * 0.6)), bw));

  // --- nose (each type a different contour)
  // nose: a bridge stroke from between the eyes down to a fleshy tip (shape per type), then a nostril curl
  // the bridge starts in the gap between the eyes (x ≈ 12) and only reaches the tip below the eye line
  const tips: Record<Nose, { bridge: [number, number][]; tip: [number, number][] }> = {
    hook: { bridge: [[16, 6], [24, 18], [44, 34]], tip: [[40, 28], [62, 26], [86, 46], [76, 66], [52, 68], [36, 54]] },
    bulb: { bridge: [[16, 6], [18, 16], [28, 28]], tip: [[24, 30], [54, 22], [84, 40], [80, 68], [50, 74], [26, 60]] },
    button: { bridge: [[16, 8], [20, 18], [34, 30]], tip: [[30, 30], [54, 26], [70, 42], [60, 58], [38, 56]] },
    long: { bridge: [[16, 6], [26, 22], [48, 46]], tip: [[42, 40], [68, 42], [82, 62], [66, 76], [44, 70]] },
    broken: { bridge: [[16, 6], [24, 12], [18, 22], [40, 34]], tip: [[34, 30], [62, 30], [80, 50], [68, 66], [44, 64]] },
  };
  const nz = tips[t.nose];
  out.push(...ink.shape(L(nz.tip), t.skin, 2.0));
  out.push(...ink.line(L(nz.bridge), 2.0));
  const tp = nz.tip;
  out.push(...ink.shape(L([[tp[4][0] + 4, tp[4][1] - 10], [tp[4][0] + 16, tp[4][1] - 12], [tp[4][0] + 14, tp[4][1] - 4], [tp[4][0] + 4, tp[4][1] - 4]]), '#5A3A2A', 0, { fillAlpha: 0.8 }));
  // --- facial hair
  if (t.tache === 'walrus') out.push(...ink.shape(L([[6, 70], [40, 62], [80, 68], [84, 90], [64, 82], [44, 90], [24, 82], [4, 90]]), t.hairCol, 1.8));
  if (t.tache === 'handlebar') out.push(...ink.shape(L([[8, 72], [42, 64], [80, 70], [100, 58], [96, 76], [72, 80], [42, 76], [16, 82], [0, 68]]), t.hairCol, 1.8));
  if (t.tache === 'pencil') out.push(...ink.line(L([[18, 72], [46, 68], [74, 72]]), 2.0));
  if (t.tache === 'stubble' || t.tache === 'beard') for (let i = 0; i < 26; i++) { const x = -40 + r() * 120, y = 60 + r() * 60; out.push(...ink.line(L([[x, y], [x + 2, y + 5]]), 0.9, { alpha: 0.55 })); }
  if (t.tache === 'beard') { out.push(...ink.shape(L([[-86, 30], [-70, 70], [-30, 74], [20, 68], [70, 66], [98, 36], [96, 70], [76, 104], [36, 126], [-8, 132], [-54, 112], [-86, 64]]), t.hairCol, 2.0)); for (let i = 0; i < 8; i++) { const x = -60 + i * 18; out.push(...ink.line(L([[x, 90 + (i % 2) * 8], [x + 4, 110 + (i % 3) * 6]]), 0.9, { alpha: 0.5 })); } }

  // --- mouth
  const m = o.mouth ?? 'shut', my = 96 + cj * 0.3;
  if (m === 'shut') out.push(...ink.line(curve(P(14, my), P(40, my + 6 - 10 * t.gap), P(66, my - 2)), 2.0));
  if (m === 'worried') out.push(...ink.line(curve(P(16, my + 2), P(40, my - 8), P(64, my + 4)), 2.0));
  if (m === 'grin') { out.push(...ink.shape([...curve(P(10, my - 4), P(40, my - 8), P(72, my - 6)), ...curve(P(72, my - 6), P(44, my + 26), P(10, my - 4)).slice(1)], '#7E2A26', 1.8)); out.push(...ink.shape(L([[16, my - 4], [66, my - 5], [62, my + 4], [20, my + 4]]), '#FFFFFF', 0)); }
  if (m === 'open') { out.push(...ink.shape([...curve(P(18, my - 6), P(42, my - 12), P(64, my - 4)), ...curve(P(64, my - 4), P(46, my + 34), P(18, my - 6)).slice(1)], '#7E2A26', 1.8)); out.push(...ink.shape(L([[28, my + 14], [50, my + 12], [44, my + 22], [32, my + 22]]), '#E0787A', 0)); }

  // --- hair on top (strands, every one a separate stroke) or a helmet with hair poking out
  const helmet = o.helmet;
  if (helmet) {
    const hc = typeof helmet === 'string' ? helmet : '#6E7552';
    // tufts and sideburn below the rim
    for (let i = 0; i < 7; i++) { const y = -70 + i * 10; out.push(...ink.line(L([[-88 + (i % 2) * 4, y], [-102 - r() * 8, y + 10 + r() * 6]]), 1.6)); }
    if (t.hair !== 'bald') out.push(...ink.shape(L([[-86, -66], [-70, -66], [-74, -10], [-90, -14]]), t.hairCol, 1.6));
    out.push(...ink.shape(L([[-170, -70], [-110, -150], [-20, -178], [80, -164], [150, -108], [176, -66], [100, -62], [20, -80], [-80, -78]]), hc, 2.6));
    out.push(...ink.line(L([[-170, -70], [-70, -56], [60, -54], [176, -66]]), 2.2));
    out.push(...ink.hatch(L([[-80, -130], [-40, -146], [0, -152], [40, -150]]), 14 * k, -2.2, 0.35));
    out.push(...ink.line(L([[-60, -60], [-30, 30], [10, 104]]), 1.2, { alpha: 0.5 })); // chin strap
  } else {
    const strands = (n: number, f: (i: number) => [Pt, Pt, Pt], w = 1.8) => { for (let i = 0; i < n; i++) { const [a, c, b] = f(i); out.push(...ink.line(curve(P(...a), P(...c), P(...b), 6), w)); } };
    if (t.hair === 'scruffy') { out.push(...ink.shape(L([[-96, -60], [-90, -112], [-40, -140], [30, -138], [90, -100], [98, -64], [60, -86], [20, -76], [-30, -90], [-70, -62]]), t.hairCol, 2.0)); strands(9, (i) => { const x = -80 + i * 20; return [[x, -110], [x + 10 + r() * 10, -150 - r() * 20], [x + 26, -128 - r() * 14]]; }); }
    if (t.hair === 'slick') { out.push(...ink.shape(L([[-96, -56], [-86, -116], [-20, -138], [60, -128], [100, -84], [96, -64], [40, -98], [-10, -96], [-60, -70]]), t.hairCol, 2.2)); strands(5, (i) => [[-60 + i * 8, -66 - i * 8], [0 + i * 4, -112 - i * 3], [70, -100 + i * 4]], 1.0); out.push(...ink.line(L([[-20, -136], [-30, -98]]), 1.2, { alpha: 0.7 })); }
    if (t.hair === 'curly') { for (let i = 0; i < 12; i++) { const a = -3.25 + i * 0.27, cx = Math.cos(a) * 100 - 6, cy = -46 + Math.sin(a) * 92; out.push(...ink.shape(L([[cx - 16, cy + 4], [cx - 12, cy - 16], [cx + 6, cy - 20], [cx + 18, cy - 4], [cx + 8, cy + 12], [cx - 6, cy + 14]]), t.hairCol, 1.6)); out.push(...ink.line(L([[cx - 6, cy - 4], [cx + 4, cy - 8], [cx + 6, cy + 2]]), 0.9, { alpha: 0.6 })); } }
    if (t.hair === 'crop') { for (let i = 0; i < 40; i++) { const a = -2.9 + r() * 2.6, rr = 96 + r() * 18, x = Math.cos(a) * rr, y = -30 + Math.sin(a) * rr; out.push(...ink.line(L([[x, y], [x + 1, y - 5]]), 1.0, { alpha: 0.8 })); } }
    if (t.hair === 'wavy') { out.push(...ink.shape(L([[-100, -40], [-104, -100], [-50, -146], [30, -146], [96, -110], [110, -60], [80, -80], [60, -64], [30, -90], [0, -70], [-30, -92], [-60, -60]]), t.hairCol, 2.2)); strands(4, (i) => [[-70 + i * 30, -132], [-50 + i * 30, -110], [-60 + i * 30, -84]], 1.0); }
    if (t.hair === 'bald') { out.push(...ink.line(curve(P(-40, -110), P(0, -120), P(30, -112)), 1.0, { alpha: 0.4 })); strands(6, (i) => [[-96, -40 + i * 8], [-108, -34 + i * 8], [-100, -26 + i * 8]], 1.4); }
  }
  return out;
}
