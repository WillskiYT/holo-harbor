// Models for every entry in data/furniture.js. Local space matches the catalogue: origin at floor centre, front +z.
// Shelves, racks and card stands read their slot positions from the catalogue, so stock always lands on a surface.
import {Geo, PAL as P, smooth} from './build.js';
import {FURN, CARD_SIZE} from '../data/furniture.js';
import {DECAL} from './art.js';

const PI = Math.PI, H = PI / 2;
const uniq = (a) => [...new Set(a.map((v) => +v.toFixed(3)))].sort((x, y) => x - y);
const flat = (g, w, d, o) => g.quad(w, d, {...o, rx: -H});           // textured rectangle lying on a surface

function shelf(g, t, {side = P.cream, lip = P.tangerine, back = P.teal, board = '#efe3cc', crown = 0.1, knob = null} = {}) {
  const [w, h, d] = t.size, tiers = uniq(t.slots.map((s) => s.y)), cols = uniq(t.slots.map((s) => s.x)), both = t.slots.some((s) => s.face < 0), sh = t.slots[0].h;
  g.box(w - 0.14, tiers[0] - 0.04, d - 0.1, {c: P.night, r: 0.02});
  for (const s of [-1, 1]) g.slab(d, h, 0.05, {x: s * (w / 2 - 0.025), ry: H, rad: [crown, crown, 0.03, 0.03], r: 0.014, c: side});
  g.box(w - 0.08, h - 0.1, 0.03, {y: 0.06, z: both ? 0 : -d / 2 + 0.022, r: 0.004, c: back});
  const levels = [...tiers, tiers.at(-1) + sh + 0.04];
  levels.forEach((y, i) => {
    const top = i === levels.length - 1, th = top ? 0.05 : 0.045;
    g.box(w - 0.09, th, d - 0.03, {y: top ? y : y - th, r: 0.008, c: board});
    for (const s of both ? [1, -1] : [1]) {
      g.box(w - 0.085, 0.058, 0.026, {y: top ? y : y - 0.053, z: s * (d / 2 - 0.013), r: 0.01, c: lip});
      if (i) g.box(w - 0.2, 0.012, 0.02, {y: (top ? y : y - th) - 0.012, z: s * (d / 2 - 0.06), r: 0, c: '#fff1cf', glow: 1.05});
    }
  });
  if (cols.length > 1) tiers.forEach((y) => { for (const s of both ? [1, -1] : [1]) g.box(0.024, sh - 0.02, both ? d / 2 - 0.06 : d - 0.1, {y, z: both ? s * (d / 4) : 0, r: 0, c: board}); });
  // Strip lights brighten the top of each bay; the depth of the shelf falls off to shade.
  g.shade((x, y, z, nx, ny, nz) => { const f = Math.abs(x) < w / 2 - 0.05, deep = both ? smooth(0, d / 2, Math.abs(z)) : smooth(-d / 2, d / 2, z); return f && (Math.abs(nz) < 0.5 || Math.abs(z) < d / 2 - 0.05) ? 0.62 + 0.38 * deep : 1; });
  if (knob) knob(w, h, d);
}
function rack(g, t, {post, beam, cap}) {
  const [w, h, d] = t.size, tiers = uniq(t.rackSlots.map((s) => s.y)), xs = t.rackSlots.length > 6 ? [-1, 0, 1] : [-1, 1];
  for (const sx of xs) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - 0.03), z = sz * (d / 2 - 0.03);
    g.box(0.06, h - 0.03, 0.06, {x, z, y: 0.02, r: 0.014, c: post}); g.cyl(0.05, 0.05, 0.03, {x, z, seg: 8, r: 0, c: P.ink}); g.ball(0.042, {x, z, y: h - 0.012, a0: 0.35, seg: 8, rows: 3, c: cap});
  }
  for (const y of [...tiers, h - 0.09]) {
    const top = y === h - 0.09;
    for (const s of [-1, 1]) g.box(w - 0.06, 0.055, 0.04, {y: y - 0.062, z: s * (d / 2 - 0.03), r: 0.012, c: beam});
    for (const x of xs) if (Math.abs(x)) g.box(0.04, 0.045, d - 0.08, {x: x * (w / 2 - 0.03), y: y - 0.058, r: 0, c: beam});
    if (!top) { const n = Math.round((w - 0.12) / 0.1); for (let i = 0; i < n; i++) g.box(0.058, 0.014, d - 0.06, {x: -w / 2 + 0.06 + (i + 0.5) * (w - 0.12) / n, y: y - 0.016, r: 0, skip: ['bottom', 'front', 'back'], c: i % 2 ? '#c5cfd5' : '#b4c0c8'}); }
  }
  g.quad(w * 0.4, 0.05, {y: h - 0.122, z: d / 2 - 0.0095, uv: DECAL.crate});
  for (const s of [-1, 1]) g.tube([[s * (w / 2 - 0.06), 0.1, -d / 2 + 0.03], [-s * (w / 2 - 0.06), h - 0.16, -d / 2 + 0.03]], 0.012, {seg: 1, tubeSeg: 5, c: P.steel});
}
const stool = (g, x, z, c) => { g.lathe([[0.15, 0], [0.165, 0.02], [0.14, 0.05], [0.055, 0.09], [0.045, 0.3], [0.12, 0.35]], 12, {x, z, c: P.steel}); g.lathe([[0.12, 0.33], [0.19, 0.35], [0.205, 0.385], [0.19, 0.425], [0.1, 0.44], [0, 0.44]], 14, {x, z, c, crease: 1.2}); };
const legs = (g, w, d, h, o = {}) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.cyl(o.r0 || 0.026, o.r1 || 0.04, h, {x: sx * w / 2, z: sz * d / 2, seg: 9, c: o.c || P.caramel}); };

export const MODELS = {
  counter(g, t, glass, glows) {
    g.plate(1.66, 0.66, 0.07, {rad: 0.13, c: P.ink, r: 0.01});
    g.plate(1.74, 0.74, 0.85, {y: 0.06, rad: 0.17, c: P.cream, r: 0.03, seg: 5});
    g.plate(1.752, 0.752, 0.09, {y: 0.72, rad: 0.175, c: P.tangerine, r: 0.012, seg: 5});
    g.plate(1.8, 0.8, 0.075, {y: 0.925, rad: 0.19, c: P.caramel, r: 0.022, seg: 5});
    for (let i = 0; i < 9; i++) g.box(0.03, 0.46, 0.022, {x: -0.6 + i * 0.15, y: 0.17, z: 0.372, r: 0.01, c: i % 4 === 0 ? P.tangerine : '#e4d5b8'});
    g.box(1.2, 0.022, 0.02, {y: 0.1, z: 0.372, r: 0, c: '#ffe2b0', glow: 1});
    g.slab(1.36, 0.6, 0.03, {y: 0.1, z: -0.36, rad: 0.06, c: P.cocoa, face: '#3d2a20', r: 0.01});                     // crew side: open shelves
    g.box(1.3, 0.025, 0.05, {y: 0.4, z: -0.36, r: 0.006, c: P.caramel});
    g.plate(0.62, 0.62, 0.014, {x: 0.52, y: 1.0, rad: 0.08, c: P.night, r: 0.005}); for (let i = 0; i < 6; i++) g.box(0.012, 0.004, 0.56, {x: 0.27 + i * 0.1, y: 1.0135, r: 0, c: '#35506a'});
    g.plate(0.4, 0.34, 0.02, {x: 0, y: 1.0, rad: 0.05, c: P.cream, r: 0.006}); flat(g, 0.34, 0.27, {x: 0, y: 1.0215, uv: DECAL.pad, glow: 0.9});
    g.plate(0.44, 0.5, 0.014, {x: -0.42, y: 1.0, rad: 0.06, c: P.mint, r: 0.005}); flat(g, 0.38, 0.44, {x: -0.42, y: 1.0148, c: '#2f8f7a'});
    g.cyl(0.075, 0.05, 0.05, {x: -0.75, y: 1.0, z: 0.16, c: P.ink, seg: 12}); g.cyl(0.02, 0.02, 0.14, {x: -0.75, y: 1.04, z: 0.16, c: P.steel, seg: 8, r: 0});
    g.within({x: -0.75, y: 1.26, z: 0.16, ry: PI - 0.35, rx: 0.0}, () => { g.slab(0.3, 0.22, 0.045, {mid: true, rad: 0.035, c: P.cream, r: 0.012, rx: -0.25}); g.quad(0.255, 0.175, {z: 0.024, y: 0.006, rx: -0.25, uv: DECAL.register, glow: 0.85}); });
    g.slab(0.17, 0.09, 0.02, {x: -0.75, y: 1.22, z: 0.2, rad: 0.02, c: P.ink, r: 0.005}); g.quad(0.13, 0.05, {x: -0.75, y: 1.265, z: 0.2115, c: P.mint, glow: 1});
    glows.push({x: 0, y: 1.05, z: 0, size: 0.5, color: P.mint, a: 0.16});
  },
  shelf_wall: (g, t) => shelf(g, t),
  shelf_double: (g, t) => shelf(g, t, {lip: P.mint, back: '#27506a', side: P.cream}),
  shelf_tall: (g, t) => shelf(g, t, {lip: P.sun, back: P.plum, side: '#f3e4cd', crown: 0.2}),
  pod_stand: (g, t) => shelf(g, t, {lip: P.berry, back: '#2f6d8c', side: '#cfeadd', crown: 0.22, knob: (w, h) => { g.ball(0.05, {y: h + 0.02, seg: 10, rows: 6, c: P.berry}); }}),
  rack_small: (g, t) => rack(g, t, {post: P.teal, beam: P.tangerine, cap: P.sun}),
  rack_large: (g, t) => rack(g, t, {post: P.slate, beam: P.sun, cap: P.tangerine}),

  case_table(g, t) {
    const a = 0.2054, [cw, ch] = CARD_SIZE;
    legs(g, 1.2, 0.46, 0.8, {c: P.cocoa, r0: 0.024, r1: 0.045});
    g.plate(1.24, 0.5, 0.03, {y: 0.26, rad: 0.06, c: P.caramel, r: 0.01});
    g.box(1.3, 0.13, 0.56, {y: 0.74, r: 0.03, c: P.tangerine}); for (const x of [-0.42, 0, 0.42]) { g.slab(0.36, 0.085, 0.02, {x, y: 0.762, z: 0.28, rad: 0.02, c: '#ff9661', r: 0.006}); g.ball(0.018, {x, y: 0.805, z: 0.296, seg: 7, rows: 5, c: P.cream}); }
    g.within({y: 0.958, z: 0, rx: a}, () => {
      g.plate(1.4, 0.715, 0.055, {y: -0.055, rad: 0.07, c: P.cream, r: 0.016});
      g.plate(1.3, 0.62, 0.006, {y: -0.001, rad: 0.04, c: '#24485c', r: 0.002});
    });
    for (const s of t.cardSlots) g.within({x: s.x, y: s.y, z: s.z, rx: -s.tilt}, () => g.slab(cw + 0.028, ch + 0.028, 0.002, {y: -0.014, z: -0.0006, rad: 0.014, c: '#3f7088', r: 0, seg: 2}));
  },
  case_glass(g, t, glass, glows) {
    const ch = CARD_SIZE[1];
    g.plate(1.58, 0.53, 0.06, {rad: 0.08, c: P.ink, r: 0.01}); g.plate(1.7, 0.65, 0.4, {y: 0.05, rad: 0.1, c: P.teal, r: 0.025}); g.plate(1.7, 0.65, 0.05, {y: 0.43, rad: 0.1, c: P.sun, r: 0.014});
    for (let i = 0; i < 5; i++) g.slab(0.27, 0.24, 0.016, {x: -0.62 + i * 0.31, y: 0.12, z: 0.324, rad: 0.05, c: '#2c6b7c', r: 0.006});
    g.box(1.56, 0.02, 0.54, {y: 0.476, r: 0, c: '#1b3b4a'});
    const rows = uniq(t.cardSlots.map((s) => s.y));
    // Each row leans on its own sloped panel; the ledge reaches back over the row in front.
    for (const y of rows) {
      const s = t.cardSlots.find((c) => Math.abs(c.y - y) < 0.01);
      if (y > rows[0]) { g.box(1.56, y - 0.5, 0.012, {y: 0.48, z: s.z - 0.075, r: 0, c: '#1f4a5c'}); g.box(1.56, 0.016, 0.1, {y: y - 0.024, z: s.z - 0.03, r: 0.004, c: '#25566a'}); }
      else g.box(1.56, y - 0.5, 0.11, {y: 0.48, z: s.z - 0.03, r: 0.004, c: '#25566a'});
      g.within({y: s.y, z: s.z, rx: -s.tilt}, () => { g.box(1.56, ch + 0.05, 0.01, {y: -0.01, z: -0.011, r: 0.003, c: '#2f6d8c'}); g.box(1.56, 0.014, 0.022, {y: -0.016, z: 0.002, r: 0.005, c: P.cream}); });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.cyl(0.016, 0.016, 0.62, {x: sx * 0.815, z: sz * 0.29, y: 0.47, seg: 8, r: 0, c: P.cream});
    for (const s of [-1, 1]) { g.box(1.68, 0.04, 0.04, {y: 1.09, z: s * 0.29, r: 0.012, c: P.cream}); g.box(0.04, 0.04, 0.6, {x: s * 0.815, y: 1.09, r: 0.012, c: P.cream}); }
    g.box(1.55, 0.012, 0.02, {y: 1.076, z: 0.265, r: 0, c: '#fff3d6', glow: 1.1});
    glass.box(1.62, 0.6, 0.57, {y: 0.485, r: 0.012, c: '#cfeef5', skip: ['bottom']});
    glows.push({x: 0, y: 0.98, z: 0.2, size: 1.2, color: '#fff0c8', a: 0.1});
  },
  case_wall(g, t) {
    g.slab(1.6, 1.0, 0.09, {z: -0.005, rad: 0.09, c: P.caramel, r: 0.02}); g.slab(1.49, 0.89, 0.012, {y: 0.055, z: 0.042, rad: 0.05, c: '#24485c', r: 0.003});
    for (const y of uniq(t.cardSlots.map((s) => s.y))) { g.box(1.46, 0.022, 0.045, {y: y - 0.024, z: 0.068, r: 0.007, c: P.cream}); g.box(1.46, 0.012, 0.012, {y: y + 0.2, z: 0.052, r: 0, c: '#fff0cc', glow: 0.95}); }
  },
  case_vault(g, t, glass, glows) {
    const n = '#2a4260', e = P.sun;
    g.plate(1.02, 0.52, 0.07, {rad: 0.06, c: P.ink}); g.slab(1.1, 1.83, 0.34, {y: 0.07, z: -0.13, rad: 0.12, c: n, r: 0.03});
    for (const s of [-1, 1]) g.box(0.1, 1.83, 0.26, {x: s * 0.5, y: 0.07, z: 0.17, r: 0.03, c: n});
    g.box(1.1, 0.37, 0.27, {y: 0.07, z: 0.165, r: 0.03, c: n}); g.box(1.1, 0.13, 0.27, {y: 1.77, z: 0.165, r: 0.03, c: n});
    g.box(0.9, 1.34, 0.01, {y: 0.44, z: 0.045, r: 0, c: '#5b3f66'});
    for (const y of uniq(t.cardSlots.map((s) => s.y))) { g.box(0.9, 0.02, 0.2, {y: y - 0.022, z: 0.145, r: 0.005, c: '#7a5a86'}); g.box(0.9, 0.022, 0.016, {y: y - 0.024, z: 0.247, r: 0.004, c: e}); g.box(0.86, 0.01, 0.014, {y: y + 0.293, z: 0.2, r: 0, c: '#ffeab8', glow: 1.1}); }
    g.disc(0.13, 0.13, {x: -0.18, y: 0.255, z: 0.3012, uv: DECAL.dial, seg: 20}); g.torus(0.135, 0.014, {x: -0.18, y: 0.255, z: 0.3, c: e, seg: 20, tubeSeg: 6});
    g.torus(0.09, 0.014, {x: 0.2, y: 0.255, z: 0.33, c: e, seg: 16, tubeSeg: 6}); for (let i = 0; i < 3; i++) g.box(0.17, 0.016, 0.014, {mid: true, x: 0.2, y: 0.255, z: 0.33, rz: i * PI / 3, r: 0.004, c: e}); g.cyl(0.025, 0.02, 0.05, {x: 0.2, y: 0.255, z: 0.295, rx: H, seg: 10, c: P.cream});
    for (const s of [-1, 1]) for (const y of [0.13, 0.95, 1.83]) g.ball(0.024, {x: s * 0.5, y, z: 0.298, sz: 0.5, seg: 8, rows: 4, c: e});
    glass.box(0.9, 1.33, 0.012, {y: 0.44, z: 0.272, r: 0.002, c: '#d8ecff'});
    glows.push({x: 0, y: 1.1, z: 0.3, size: 1.6, color: '#ffe2a0', a: 0.12});
  },
  showcase(g, t, glass, glows) {
    g.lathe([[0.28, 0], [0.3, 0.02], [0.3, 0.07], [0.22, 0.13], [0.165, 0.3], [0.15, 0.6], [0.18, 0.84], [0.26, 0.95], [0.27, 0.99], [0.255, 1.02], [0, 1.02]], 20, {c: P.cream, crease: 0.8});
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; g.box(0.026, 0.52, 0.02, {x: Math.sin(a) * 0.158, z: Math.cos(a) * 0.158, y: 0.25, ry: a, r: 0.008, c: '#e3d2b2'}); }
    g.torus(0.272, 0.018, {rx: H, y: 0.965, c: P.sun, seg: 24, tubeSeg: 6}); g.torus(0.3, 0.014, {rx: H, y: 0.05, c: P.sun, seg: 24, tubeSeg: 6});
    g.cyl(0.19, 0.17, 0.04, {y: 1.02, c: P.plum, seg: 18}); g.box(0.15, 0.022, 0.05, {y: 1.058, z: 0.006, r: 0.007, c: P.sun});
    g.torus(0.165, 0.011, {y: 1.185, z: -0.055, c: '#ffe09a', glow: 1.15, seg: 28, tubeSeg: 6}); g.cyl(0.012, 0.012, 0.05, {y: 1.03, z: -0.055, seg: 6, r: 0, c: P.sun});
    glows.push({x: 0, y: 1.18, z: -0.06, size: 0.95, color: '#ffd98a', a: 0.32});
  },
  play_small(g, t) {
    g.lathe([[0.3, 0], [0.32, 0.02], [0.28, 0.06], [0.09, 0.12], [0.07, 0.5], [0.2, 0.66], [0.3, 0.69]], 16, {c: P.slate});
    g.plate(1, 1, 0.07, {y: 0.678, rad: 0.24, c: P.caramel, r: 0.02, seg: 6}); g.plate(0.84, 0.84, 0.004, {y: 0.748, rad: 0.16, c: P.cream, r: 0.001, seg: 5}); flat(g, 0.7, 0.7, {y: 0.7535, uv: DECAL.mat});
    for (const s of t.seats) stool(g, s.x, s.z, P.tangerine);
  },
  play_big(g, t) {
    for (const x of [-0.58, 0.58]) g.lathe([[0.26, 0], [0.28, 0.02], [0.24, 0.06], [0.08, 0.12], [0.07, 0.5], [0.2, 0.66], [0.3, 0.69]], 14, {x, c: P.slate});
    g.plate(2, 1, 0.07, {y: 0.678, rad: 0.2, c: P.cream, r: 0.02, seg: 5}); g.plate(1.9, 0.9, 0.004, {y: 0.748, rad: 0.15, c: P.plum, r: 0.001, seg: 5});
    for (const x of [-0.5, 0.5]) flat(g, 0.74, 0.74, {x, y: 0.7535, uv: DECAL.mat});
    g.box(0.04, 0.04, 0.8, {y: 0.752, r: 0.012, c: P.sun}); g.cyl(0.02, 0.02, 0.14, {y: 0.79, seg: 8, c: P.steel, r: 0}); g.ball(0.045, {y: 0.96, seg: 10, rows: 6, c: '#ffe09a', glow: 1});
    for (const s of t.seats) stool(g, s.x, s.z, s.x < 0 ? P.mint : P.berry);
  },
  bench(g) {
    legs(g, 1.32, 0.52, 0.74, {c: P.slate, r0: 0.03, r1: 0.045}); g.plate(1.36, 0.54, 0.03, {y: 0.18, rad: 0.05, c: P.steel});
    for (const s of [-1, 1]) { g.box(0.36, 0.42, 0.52, {x: s * 0.5, y: 0.32, r: 0.03, c: P.cream}); for (const y of [0.36, 0.55]) { g.slab(0.29, 0.15, 0.02, {x: s * 0.5, y, z: 0.26, rad: 0.03, c: s < 0 ? P.mint : P.tangerine, r: 0.006}); g.box(0.1, 0.02, 0.025, {x: s * 0.5, y: y + 0.09, z: 0.275, r: 0.008, c: P.cream}); } }
    g.plate(1.5, 0.7, 0.06, {y: 0.735, rad: 0.08, c: P.caramel, r: 0.018}); g.plate(0.62, 0.32, 0.01, {x: -0.32, y: 0.794, z: 0.08, rad: 0.03, c: P.night, r: 0.002}); flat(g, 0.56, 0.26, {x: -0.32, y: 0.8055, z: 0.08, uv: DECAL.bench});
    g.box(1.4, 0.18, 0.05, {y: 0.79, z: -0.31, r: 0.02, c: P.teal});
    for (let i = 0; i < 4; i++) { const x = 0.2 + i * 0.14; g.box(0.12, 0.1, 0.17, {x, y: 0.794, z: -0.19, r: 0.012, c: [P.tangerine, P.mint, P.sun, P.berry][i]}); g.box(0.09, 0.05, 0.12, {x, y: 0.86, z: -0.19, r: 0.003, c: P.cream}); }
    g.tube([[0.6, 0.79, 0.1], [0.64, 1.06, 0.06], [0.5, 1.2, 0.08], [0.32, 1.12, 0.1]], 0.014, {seg: 10, tubeSeg: 6, c: P.steel}); g.cyl(0.06, 0.06, 0.02, {x: 0.6, y: 0.79, z: 0.1, seg: 10, c: P.ink});
    g.torus(0.1, 0.017, {x: 0.24, y: 1.07, z: 0.1, rx: H - 0.35, c: P.tangerine, seg: 18, tubeSeg: 6}); g.disc(0.09, 0.09, {x: 0.24, y: 1.068, z: 0.1, rx: H - 0.35, c: '#fff2cf', glow: 0.9, seg: 14}); g.disc(0.09, 0.09, {x: 0.24, y: 1.072, z: 0.1, rx: -H - 0.35, c: '#cfe8ee', seg: 14});
  },
  packbot(g, t, glass, glows) {
    g.plate(0.8, 0.6, 0.08, {rad: 0.1, c: P.ink}); g.box(0.9, 0.94, 0.68, {y: 0.07, r: 0.09, c: P.plum});
    g.cyl(0.24, 0.23, 0.05, {x: 0, y: 0.62, z: 0.325, rx: H, seg: 22, c: P.sun}); g.disc(0.195, 0.195, {y: 0.62, z: 0.377, c: '#24123a', seg: 20});
    for (const [x, y, c] of [[-0.07, 0.68, P.tangerine], [0.075, 0.56, P.mint]]) { g.cyl(0.062, 0.062, 0.03, {x, y, z: 0.375, rx: H, seg: 14, c}); for (let i = 0; i < 6; i++) g.box(0.02, 0.15, 0.022, {mid: true, x, y, z: 0.382, rz: i * PI / 6, r: 0.004, c}); }
    g.box(0.62, 0.05, 0.16, {y: 0.17, z: 0.29, r: 0.016, c: P.sun}); g.box(0.52, 0.1, 0.04, {y: 0.22, z: 0.325, r: 0.01, c: '#24123a'});
    g.slab(0.6, 0.15, 0.03, {y: 0.87, z: 0.34, rad: 0.05, c: P.sun, r: 0.01}); g.quad(0.54, 0.11, {y: 0.945, z: 0.3565, uv: DECAL.bot});
    for (const s of [-1, 1]) { g.cyl(0.1, 0.1, 0.05, {x: s * 0.44, y: 0.62, rz: -s * H, seg: 16, c: P.tangerine}); g.box(0.03, 0.1, 0.03, {mid: true, x: s * 0.497, y: 0.65, r: 0.01, c: P.cream}); }
    g.cyl(0.13, 0.11, 0.06, {y: 1.0, seg: 16, c: P.steel}); g.lathe([[0.1, 1.05], [0.12, 1.07], [0.3, 1.34], [0.325, 1.36], [0.325, 1.41], [0.295, 1.41], [0.28, 1.36], [0.09, 1.09], [0, 1.09]], 18, {c: P.cream, crease: 0.5});
    g.ball(0.045, {x: 0.34, y: 1.04, seg: 10, rows: 6, c: P.mint, glow: 1.1});
    glass.ball(0.2, {y: 0.62, z: 0.36, sz: 0.4, seg: 16, rows: 6, c: '#e4d8ff'}); glows.push({x: 0.34, y: 1.06, z: 0, size: 0.35, color: P.mint, a: 0.5});
  },
  purifier(g, t, glass, glows) {
    g.cyl(0.2, 0.17, 0.05, {seg: 18, c: P.ink}); g.lathe([[0.17, 0.04], [0.205, 0.09], [0.215, 0.5], [0.2, 0.9], [0.17, 1.05]], 20, {c: P.cream, crease: 1.2});
    for (let i = 0; i < 7; i++) g.torus(0.212 - Math.abs(i - 2) * 0.0012, 0.012, {rx: H, y: 0.17 + i * 0.06, c: '#b9cfd6', seg: 20, tubeSeg: 5});
    g.torus(0.196, 0.018, {rx: H, y: 0.76, c: P.mint, glow: 1.15, seg: 24, tubeSeg: 6}); g.lathe([[0.17, 1.04], [0.225, 1.08], [0.225, 1.13], [0.13, 1.17], [0.1, 1.17]], 20, {c: P.mint});
    for (let i = 0; i < 6; i++) g.box(0.05, 0.012, 0.17, {mid: true, x: Math.sin(i * PI / 3) * 0.07, z: Math.cos(i * PI / 3) * 0.07, y: 1.165, ry: i * PI / 3, rz: 0.35, r: 0.004, c: '#2f8f7a'});
    g.lathe([[0.14, 1.16], [0.15, 1.19], [0.06, 1.27], [0, 1.28]], 16, {c: P.cream, crease: 1.2}); glows.push({x: 0, y: 0.76, z: 0, size: 0.8, color: P.mint, a: 0.24});
  },
  recycler(g) {
    g.plate(0.4, 0.4, 0.05, {rad: 0.06, c: P.ink}); g.plate(0.48, 0.48, 0.62, {y: 0.04, rad: 0.1, c: '#3a9279', r: 0.02}); g.plate(0.5, 0.5, 0.05, {y: 0.62, rad: 0.11, c: P.cream, r: 0.014});
    g.slab(0.27, 0.27, 0.02, {y: 0.21, z: 0.238, rad: 0.05, c: P.cream, r: 0.006}); g.quad(0.21, 0.21, {y: 0.345, z: 0.2495, uv: DECAL.recycle});
    g.within({y: 0.66, rx: 0}, () => { g.lathe([[0.235, 0], [0.235, 0.06], [0.19, 0.16], [0.09, 0.215], [0, 0.22]], 4, {from: PI / 4, c: '#58b394', crease: 0.4, s: 1.02}); g.slab(0.24, 0.085, 0.02, {y: 0.05, z: 0.165, rad: 0.03, rx: -0.42, c: P.ink, r: 0.004}); });
  },

  plant_fern(g, t, glass) {
    g.lathe([[0.12, 0], [0.17, 0.03], [0.19, 0.14], [0.17, 0.26], [0.15, 0.28]], 16, {c: P.cream}); g.torus(0.158, 0.018, {rx: H, y: 0.275, c: P.tangerine, seg: 20, tubeSeg: 6}); g.disc(0.15, 0.15, {y: 0.265, rx: -H, c: '#4a3a2c', seg: 14});
    for (let i = 0; i < 13; i++) { const a = i * 2.4, k = i / 13, r = 0.2 - k * 0.12, h = 0.42 + k * 0.45; g.ribbon([[Math.sin(a) * 0.03, 0.26, Math.cos(a) * 0.03], [Math.sin(a) * r * 0.55, 0.28 + h * 0.7, Math.cos(a) * r * 0.55], [Math.sin(a) * r * 1.05, 0.27 + h, Math.cos(a) * r * 1.05], [Math.sin(a) * (r + 0.05), 0.24 + h * 0.84, Math.cos(a) * (r + 0.05)]], 0.085, {seg: 6, c: ['#4fae78', '#3d9468', '#74c78b'][i % 3]}); }
    g.shade((x, y) => 0.62 + 0.38 * smooth(0.25, 0.8, y + (y < 0.29 ? 0.6 : 0)));
  },
  plant_coil(g) {
    g.lathe([[0.1, 0], [0.13, 0.02], [0.17, 0.2], [0.175, 0.24], [0.15, 0.24], [0.145, 0.21], [0, 0.21]], 14, {c: P.berry}); g.torus(0.168, 0.012, {rx: H, y: 0.17, c: P.sun, seg: 16, tubeSeg: 5});
    const pts = []; for (let i = 0; i <= 22; i++) { const a = i * 0.72, r = 0.088 * (1 - i / 27); pts.push([Math.sin(a) * r, 0.22 + i * 0.021, Math.cos(a) * r]); }
    g.tube(pts, (t) => 0.052 - t * 0.03, {seg: 44, tubeSeg: 6, c: '#5fb083'});
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; g.ball(0.026, {x: Math.sin(a) * 0.028, z: Math.cos(a) * 0.028, y: 0.735, sy: 0.6, seg: 6, rows: 4, c: '#ff9ab8'}); } g.ball(0.018, {y: 0.745, seg: 6, rows: 4, c: P.sun});
  },
  lamp_orb(g, t, glass, glows) {
    g.lathe([[0.18, 0], [0.195, 0.02], [0.18, 0.06], [0.05, 0.1], [0.028, 0.14]], 18, {c: P.plum}); g.tube([[0, 0.1, 0], [0.09, 0.5, 0], [0.12, 0.95, 0], [0.06, 1.28, 0], [0, 1.36, 0]], 0.02, {seg: 14, tubeSeg: 7, c: P.sun});
    g.cyl(0.05, 0.07, 0.04, {y: 1.34, seg: 12, c: P.sun}); g.ball(0.16, {y: 1.53, seg: 18, rows: 12, c: '#ffdcae', glow: 1.12}); g.torus(0.19, 0.012, {y: 1.53, rx: H - 0.35, rz: 0.25, c: P.sun, seg: 26, tubeSeg: 5});
    glows.push({x: 0, y: 1.53, z: 0, size: 1.5, color: '#ffc98a', a: 0.55}, {x: 0, y: 0.02, z: 0, size: 3.6, color: '#ffb870', a: 0.2, flat: true});
  },
  rug_orbit(g) { g.disc(1, 0.7, {y: 0.008, rx: -H, c: '#c9ba9c', seg: 40}); g.disc(0.985, 0.685, {y: 0.014, rx: -H, uv: DECAL.rug, seg: 40}); },
  sign_neon(g, t, glass, glows) {
    g.slab(1.4, 0.5, 0.04, {z: -0.02, rad: 0.2, c: '#2a2348', r: 0.012, seg: 6}); g.torus(0.13, 0.0001, {c: P.ink, seg: 3, tubeSeg: 3});
    const T = {tubeSeg: 6, z: 0.022};
    g.torus(0.115, 0.014, {...T, x: -0.46, y: 0.25, c: '#ff9a5c', glow: 1.3, seg: 24}); g.tube([[-0.66, 0.17, 0], [-0.46, 0.215, 0.012], [-0.26, 0.33, 0]], 0.012, {...T, seg: 10, c: '#ffd873', glow: 1.3});
    const w = []; for (let i = 0; i <= 12; i++) w.push([-0.22 + i * 0.045, 0.25 + Math.sin(i * 1.05) * 0.075, 0]); g.tube(w, 0.014, {...T, seg: 34, c: '#58ffd0', glow: 1.25});
    const s = []; for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 0.06 : 0.135; s.push([0.5 + Math.sin(a) * r, 0.245 + Math.cos(a) * r, 0]); } g.tube(s, 0.012, {...T, closed: true, seg: 40, tubeSeg: 5, c: '#ff8fc0', glow: 1.25});
    glows.push({x: 0, y: 0.25, z: 0.06, size: 1.15, aspect: 1.9, color: '#8affd8', a: 0.3});
  },
  tank_jelly(g, t, glass, glows) {
    g.plate(1.1, 0.4, 0.06, {rad: 0.05, c: P.ink}); g.box(1.2, 0.46, 0.5, {y: 0.05, r: 0.05, c: P.cream}); for (const x of [-0.36, 0, 0.36]) g.slab(0.3, 0.3, 0.02, {x, y: 0.12, z: 0.248, rad: 0.05, c: '#7fc4e0', r: 0.006});
    g.box(1.2, 0.05, 0.5, {y: 0.5, r: 0.016, c: P.tangerine}); g.box(1.14, 0.72, 0.012, {y: 0.55, z: -0.22, r: 0, c: '#2b6fa8', glow: 0.75}); g.box(1.12, 0.05, 0.42, {y: 0.55, r: 0.01, c: '#f2d9a8'});
    for (const [x, h, c] of [[-0.42, 0.26, '#ff8f6b'], [-0.34, 0.16, '#ffc845'], [0.4, 0.3, '#d6548c'], [0.3, 0.17, '#58d6b0']]) g.tube([[x, 0.58, -0.08], [x + 0.03, 0.58 + h * 0.5, -0.06], [x - 0.02, 0.58 + h, -0.08]], (k) => 0.028 - k * 0.012, {seg: 6, tubeSeg: 6, c});
    g.box(1.2, 0.07, 0.5, {y: 1.3, r: 0.025, c: P.cream}); g.box(1.0, 0.012, 0.03, {y: 1.29, z: 0.1, r: 0, c: '#e6fbff', glow: 1.1});
    glass.box(1.15, 0.76, 0.46, {y: 0.545, r: 0.02, c: '#8fd8ff', skip: ['bottom', 'top']}); glows.push({x: 0, y: 0.93, z: 0.1, size: 1.5, aspect: 1.3, color: '#7fd4ff', a: 0.26});
  },
  statue_drift(g) {
    const m = '#7cc4b2', d = '#5aa593';
    g.plate(0.9, 0.9, 0.14, {rad: 0.14, c: P.slate, r: 0.03}); g.plate(0.74, 0.74, 0.3, {y: 0.13, rad: 0.12, c: P.cream, r: 0.03}); g.slab(0.42, 0.12, 0.02, {y: 0.22, z: 0.372, rad: 0.03, c: P.sun, r: 0.006});
    for (const [x, z, r, h] of [[-0.18, 0.1, 0.16, 0.5], [0.16, 0.12, 0.13, 0.46], [0.02, -0.14, 0.18, 0.58]]) g.ball(r, {x, z, y: h, sy: 0.7, seg: 12, rows: 7, c: '#cfe8e0'});
    g.within({y: 1.12, rx: -0.12, rz: 0.1}, () => {
      g.ball(0.36, {sx: 0.86, sy: 0.95, sz: 0.9, c: m, seg: 20, rows: 14}); g.ball(0.25, {y: -0.04, z: 0.135, sy: 1.02, sz: 0.85, c: '#c8efe2', seg: 16, rows: 10});
      for (const s of [-1, 1]) { g.ball(0.18, {x: s * 0.35, y: 0.02, z: 0, sx: 1.05, sy: 0.32, sz: 0.62, rz: s * 0.6, c: m, seg: 12, rows: 8}); g.ball(0.03, {x: s * 0.11, y: 0.13, z: 0.295, seg: 9, rows: 6, c: P.ink}); }
      g.tube([[0, 0.3, 0], [0.02, 0.5, 0], [0.13, 0.6, 0], [0.21, 0.52, 0], [0.16, 0.44, 0]], (t) => 0.075 - t * 0.045, {seg: 16, tubeSeg: 8, c: m});
      g.tube([[0, -0.2, -0.16], [-0.04, -0.42, -0.2], [-0.2, -0.52, -0.1], [-0.3, -0.42, 0]], (t) => 0.13 - t * 0.09, {seg: 14, tubeSeg: 8, c: d}); g.disc(0.05, 0.05, {y: -0.02, z: 0.352, c: P.sun, seg: 5, glow: 0.5});
    });
  },
  arcade_pod(g, t, glass, glows) {
    g.plate(0.66, 0.66, 0.06, {rad: 0.1, c: P.ink}); g.box(0.75, 0.74, 0.7, {y: 0.05, r: 0.08, z: -0.03, c: P.tangerine}); g.slab(0.5, 0.42, 0.02, {y: 0.2, z: 0.32, rad: 0.12, c: P.cream, r: 0.006}); g.disc(0.13, 0.13, {y: 0.41, z: 0.332, c: P.berry, seg: 20}); g.disc(0.075, 0.075, {y: 0.41, z: 0.3325, c: P.sun, seg: 16});
    g.within({y: 0.84, z: 0.2, rx: 0.24}, () => { g.plate(0.72, 0.36, 0.06, {y: -0.03, rad: 0.07, c: P.cream, r: 0.016}); g.cyl(0.016, 0.016, 0.1, {x: -0.2, y: 0.03, seg: 7, r: 0, c: P.steel}); g.ball(0.04, {x: -0.2, y: 0.14, seg: 10, rows: 7, c: P.berry}); for (const [x, z, c] of [[0.06, 0.03, P.mint], [0.17, 0.0, P.sun], [0.27, 0.03, P.berry]]) g.cyl(0.036, 0.032, 0.022, {x, z, y: 0.028, seg: 10, c, glow: 0.35}); });
    g.slab(0.75, 0.88, 0.34, {y: 0.76, z: -0.21, rad: 0.2, c: P.tangerine, r: 0.04, seg: 6}); g.torus(0.29, 0.045, {y: 1.2, z: -0.03, sy: 0.92, c: P.cream, seg: 28, tubeSeg: 8}); g.disc(0.275, 0.25, {y: 1.2, z: -0.025, uv: DECAL.arcade, glow: 1.02, seg: 28});
    g.slab(0.5, 0.13, 0.05, {y: 1.55, z: -0.1, rad: 0.05, c: P.sun, glow: 1.0, r: 0.012}); for (const s of [-1, 1]) g.slab(0.4, 0.5, 0.02, {x: s * 0.376, y: 0.16, z: -0.03, ry: H, rad: 0.14, c: P.cream, r: 0.006});
    glows.push({x: 0, y: 1.2, z: 0.1, size: 1.1, color: '#ff9a6b', a: 0.22});
  },
};
for (const s of ['dawn', 'rings', 'abyss', 'fall']) MODELS[`poster_${s}`] = (g) => { g.slab(0.8, 1.1, 0.032, {z: -0.003, rad: 0.04, c: {dawn: P.caramel, rings: P.teal, abyss: P.night, fall: P.plum}[s], r: 0.008}); g.quad(0.735, 1.035, {y: 0.55, z: 0.0145, uv: DECAL[`poster_${s}`]}); };

// Star jellies that drift around in the tank (own bobbing material).
export function jellyGeometry() {
  const g = new Geo();
  for (const [x, y, z, r, c] of [[-0.28, 0.98, 0.02, 0.085, '#ffb3d2'], [0.06, 0.84, 0.06, 0.07, '#fff0a8'], [0.3, 1.04, 0.0, 0.075, '#b9f5e2'], [-0.05, 1.12, -0.06, 0.05, '#ffd0a0']]) {
    g.lathe([[r * 0.75, 0], [r, r * 0.25], [r * 0.8, r * 0.8], [0, r * 1.05]], 12, {x, y, z, c, glow: 0.75, crease: 1.3}); g.disc(r * 0.8, r * 0.8, {x, y: y + 0.004, z, rx: H, c, glow: 0.6, seg: 10});
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; g.tube([[x + Math.sin(a) * r * 0.6, y, z + Math.cos(a) * r * 0.6], [x + Math.sin(a) * r * 0.8, y - r, z + Math.cos(a) * r * 0.8], [x + Math.sin(a) * r * 0.5, y - r * 1.9, z + Math.cos(a) * r * 0.5]], (t) => 0.008 - t * 0.004, {seg: 3, tubeSeg: 4, c, glow: 0.8}); }
  }
  return g.build();
}
export function buildModel(id) {
  const t = FURN[id], g = new Geo(), glass = new Geo(), glows = [];
  MODELS[id](g, t, glass, glows);
  if (t.mount === 'floor' && !t.flat) g.shade((x, y) => 0.74 + 0.26 * smooth(0, 0.32, y));       // grounded look
  return {body: g.build(), glass: glass.count ? glass.build() : null, glows};
}
export const priceTagAt = (t, i) => { const s = t.slots[i]; return {x: s.x, y: s.y - 0.0245, z: s.face * (t.size[2] / 2 + 0.002), ry: s.face < 0 ? PI : 0}; };
