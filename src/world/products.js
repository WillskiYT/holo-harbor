// One shape per product category, modelled in a unit box (x, z centred, y from 0 to 1) and scaled to the product's size.
import {Geo, PAL} from './build.js';
import {FRONT as F, SIDE as S, TOP as T} from './art.js';

const W = PAL.white, box = {front: F, back: F, left: S, right: S, top: T};
const mk = (fn) => { const g = new Geo(); fn(g); return g.build(); };
const part = ([u0, v0, u1, v1], a0, b0, a1, b1) => [u0 + (u1 - u0) * a0, v0 + (v1 - v0) * b0, u0 + (u1 - u0) * a1, v0 + (v1 - v0) * b1];

export function productGeometry() {
  return {
    // Foil pouch: flat crimps top and bottom, pillow in between.
    pack: mk((g) => {
      const ys = [0, 0.09, 0.91, 1], th = [0.05, 0.9, 0.9, 0.05];
      for (const [s, xs, bx] of [[1, [-0.5, 0, 0.5], [0.08, 1, 0.08]], [-1, [-0.5, 0.5], [0.08, 0.08]]]) {     // backs are hardly ever seen
        g._begin({c: W});
        const id = ys.map((y, j) => xs.map((x, i) => g._vert(x, y, s * 0.5 * Math.max(0.05, th[j] * bx[i]), x * 1.5, (y - 0.5) * 0.8, s, F[0] + (F[2] - F[0]) * (s > 0 ? x + 0.5 : 0.5 - x), F[1] + (F[3] - F[1]) * y)));
        for (let j = 0; j < 3; j++) for (let i = 0; i < xs.length - 1; i++) g._quad(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]);
      }
    }),
    // Display box, printed on every visible side.
    boosterbox: mk((g) => { g.box(1, 1, 1, {r: 0, c: W, tex: box, skip: ['bottom']}); }),
    // Slim carton with a sloped shoulder and hang tab.
    sleeves: mk((g) => {
      g.box(1, 0.8, 1, {r: 0, c: W, tex: {front: part(F, 0, 0, 1, 0.8), back: part(F, 0, 0, 1, 0.8), left: S, right: S}, skip: ['bottom', 'top']});
      g._begin({c: W});
      const q = (pts, n, uv) => g._quad(...pts.map((p, i) => g._vert(...p, ...n, uv[i][0], uv[i][1])));
      const [a, b, c, d] = part(F, 0, 0.8, 1, 1);
      for (const s of [1, -1]) q([[-0.5, 0.8, 0.5 * s], [0.5, 0.8, 0.5 * s], [0.5, 1, 0.06 * s], [-0.5, 1, 0.06 * s]], [0, 0.9, s], [[a, b], [c, b], [c, d], [a, d]]);
      for (const s of [1, -1]) { const u = part(S, 0, 0.8, 1, 1); const v = [[s * 0.5, 0.8, 0.5], [s * 0.5, 0.8, -0.5], [s * 0.5, 1, -0.06], [s * 0.5, 1, 0.06]]; q(v, [s, 0, 0], [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]); }
    }),
    // Starter deck: tall box with a stepped collar around the top.
    deck: mk((g) => { g.box(1, 0.9, 1, {r: 0, c: W, tex: {front: part(F, 0, 0, 1, 0.9), back: part(F, 0, 0, 1, 0.9), left: S, right: S}, skip: ['bottom']}); g.box(0.86, 0.1, 0.8, {y: 0.9, r: 0, c: '#f6efe2', skip: ['bottom']}); }),
    // Hard deck case: chamfered shell, lid seam and latch.
    deckbox: mk((g) => {
      const o = [[-0.5, 0.3], [-0.38, 0.5], [0.38, 0.5], [0.5, 0.3], [0.5, -0.3], [0.38, -0.5], [-0.38, -0.5], [-0.5, -0.3]];
      g._begin({c: W});
      const ring = (y0, y1, k, uv) => o.forEach((p, i) => { const q = o[(i + 1) % 8], nx = q[1] - p[1], nz = p[0] - q[0], s = Math.sign(nx * (p[0] + q[0]) + nz * (p[1] + q[1])) || 1, wide = i === 1, u = wide ? part(uv, 0.06, y0, 0.94, y1) : part(S, 0.1, y0, 0.9, y1); g._quad(...[[p, y0, 0], [q, y0, 1], [q, y1, 1], [p, y1, 0]].map(([v, y, e]) => g._vert(v[0] * k, y, v[1] * k, nx * s, 0, nz * s, e ? u[2] : u[0], y === y0 ? u[1] : u[3]))); });
      ring(0, 0.71, 1, F); ring(0.71, 1, 0.965, F);
      g._begin({c: '#e9e4da'}); const top = o.map(([x, z]) => g._vert(x * 0.965, 1, z * 0.965, 0, 1, 0)); for (let i = 1; i < 7; i++) g._tri(top[0], top[i], top[i + 1]);
      g.box(0.26, 0.2, 0.05, {y: 0.6, z: 0.5, r: 0, c: '#ffc845', skip: ['back', 'bottom']});
    }),
    // Dice tub: seven-sided jar with a domed lid.
    dice: mk((g) => { g.lathe([[0.48, 0], [0.5, 0.68]], 7, {from: -Math.PI + Math.PI / 7, c: W, uv: [F[0] + 0.048, F[1], F[2] + 0.048, F[3]], sx: 1.02}); g.lathe([[0.53, 0.68], [0.53, 0.86], [0, 1]], 7, {from: Math.PI / 7, c: '#f6efe2', crease: 0.5}); }),
    // Rolled mat in a printed sleeve with end caps.
    playmat: mk((g) => { g.lathe([[0.45, 0.05], [0.45, 0.95]], 8, {c: W, from: -Math.PI, uv: F}); g.lathe([[0.5, 0], [0.5, 0.07]], 8, {c: '#26364a'}); g.lathe([[0.5, 0.93], [0.5, 1], [0, 1]], 8, {c: '#26364a'}); }),
    // Ring binder standing on its edge, spine to the front-left.
    binder: mk((g) => {
      for (const s of [1, -1]) g.box(0.96, 1, 0.14, {x: 0.02, z: s * 0.43, r: 0, c: W, tex: {[s > 0 ? 'front' : 'back']: F, right: S, top: T, left: S}});
      g.box(0.88, 0.94, 0.72, {x: 0.02, y: 0.03, r: 0, c: '#f3ecdc', skip: ['front', 'back']});
      g.lathe([[0.5, 0], [0.5, 1]], 5, {x: -0.42, from: Math.PI, arc: Math.PI, sx: 0.16, c: W, uv: [S[0], S[1], S[2], S[3]]});
    }),
    comic: mk((g) => { g.box(1, 1, 1, {r: 0, c: W, tex: {front: F, back: F, left: S, right: S, top: S}, skip: ['bottom']}); }),
    // Board game: lid sits proud of the tray.
    game: mk((g) => { g.box(0.97, 0.97, 0.45, {y: 0.015, z: -0.27, r: 0, c: '#f3ecdc'}); g.box(1, 1, 0.62, {z: 0.19, r: 0, c: W, tex: {front: F, left: S, right: S, top: T}}); }),
    // Plush: a stubby drifting creature of our own, with a curl on its head and paddle fins. Colour comes per instance.
    plush: mk((g) => {
      g.ball(0.5, {y: 0.4, sx: 0.8, sy: 0.8, sz: 0.86, c: W, seg: 11, rows: 7});
      g.ball(0.33, {y: 0.36, z: 0.2, sx: 0.95, sy: 0.9, sz: 0.8, c: '#fff4de', seg: 8, rows: 5, tint: 2});
      for (const s of [-1, 1]) { g.ball(0.2, {x: s * 0.37, y: 0.3, z: 0.02, sx: 0.55, sy: 0.9, sz: 0.5, rz: s * 0.7, c: W, seg: 6, rows: 4}); g.ball(0.035, {x: s * 0.15, y: 0.53, z: 0.385, seg: 5, rows: 3, c: '#22202c', tint: 2}); g.ball(0.13, {x: s * 0.19, y: 0.085, z: 0.22, sy: 0.6, sz: 1.2, c: '#e8e8e8', seg: 6, rows: 4}); }
      g.tube([[0, 0.74, 0], [0.02, 0.9, 0.02], [0.14, 0.95, 0.03], [0.17, 0.85, 0.04]], (t) => 0.07 - t * 0.03, {seg: 6, tubeSeg: 5, c: W});
      g.shade((x, y) => 0.76 + 0.24 * Math.min(1, y * 2));
    }),
    // Figure: window box with the little captain inside.
    figure: mk((g) => {
      g.box(1, 1, 0.12, {z: -0.44, r: 0, c: W, tex: {front: F, back: F}, skip: ['bottom', 'top']}); g.box(1, 0.2, 0.9, {z: 0.05, r: 0, c: W, tex: {front: part(F, 0, 0, 1, 0.2), left: S, right: S, top: T}, skip: ['back', 'bottom']});
      g.box(1, 0.05, 1, {y: 0.95, r: 0, c: W, tex: {top: T, front: T}, skip: ['back']}); for (const s of [-1, 1]) g.box(0.05, 0.76, 0.05, {x: s * 0.475, y: 0.2, z: 0.47, r: 0, c: '#f6efe2', skip: ['top', 'bottom']});
      g.lathe([[0.2, 0], [0.11, 0.3]], 7, {y: 0.22, z: 0.05, sz: 1.2, c: '#ff7a3d', crease: 3}); g.ball(0.155, {y: 0.63, z: 0.05, sz: 1.2, seg: 7, rows: 4, c: '#8fd0c0'}); g.lathe([[0.18, 0], [0, 0.12]], 7, {y: 0.68, z: 0.05, sz: 1.2, c: '#24406b'});
      for (const s of [-1, 1]) g.ball(0.06, {x: s * 0.19, y: 0.42, z: 0.1, seg: 5, rows: 3, c: '#ffc845'});
    }),
    // Tin / crate with a rim and carry strap.
    bulk: mk((g) => { g.box(0.96, 0.9, 0.96, {r: 0, c: W, tex: box, skip: ['bottom']}); g.box(1, 0.13, 1, {y: 0.87, r: 0.02, c: '#f6efe2'}); g.box(0.16, 1.004, 1.004, {r: 0, y: 0, c: '#ffc845', skip: ['bottom']}); }),
  };
}

// Plain colours for shapes that take a tint instead of a printed face.
export const TINT = {plush_a: '#8fd0ea', plush_b: '#f5a6b8'};

// Delivery carton in metres. The sticker samples the label atlas cell. `open` leaves the flaps up so contents show.
export function cartonGeometry([w, h, d], open = false) {
  return mk((g) => {
    const k = '#d9a56c', dark = '#b98450', L = [0.01, 0.07, 0.89, 0.99];
    if (open) {
      const t = 0.014;
      for (const s of [-1, 1]) { g.box(w, h, t, {z: s * (d / 2 - t / 2), r: 0.003, c: k}); g.box(t, h, d, {x: s * (w / 2 - t / 2), r: 0.003, c: k}); g.box(w * 0.96, 0.17, 0.01, {mid: true, y: h + 0.045, z: s * (d / 2 + 0.06), rx: s * 1.0, r: 0.002, c: '#e6b982'}); g.box(0.01, 0.16, d * 0.94, {mid: true, x: s * (w / 2 + 0.06), y: h + 0.04, rz: -s * 1.05, r: 0.002, c: '#e0b078'}); }
      g.box(w - 0.02, 0.012, d - 0.02, {c: '#8f6236', r: 0});
    } else {
      g.box(w, h, d, {r: 0.014, c: k});
      g.quad(w - 0.028, 0.075, {y: h + 0.002, rx: -Math.PI / 2, c: '#58d6b0'}); for (const s of [-1, 1]) g.quad(0.075, 0.1, {x: s * (w / 2 + 0.002), y: h - 0.064, ry: s * Math.PI / 2, c: '#58d6b0'});
      for (const s of [-1, 1]) g.quad(0.12, 0.03, {x: s * (w / 2 - 0.1), y: 0.036, z: d / 2 + 0.002, c: dark});
    }
    const e = 0.0025;
    g.quad(0.25, 0.25, {x: open ? 0 : -0.06, y: h * 0.52, z: d / 2 + e, uv: L}); g.quad(0.25, 0.25, {x: 0.06, y: h * 0.52, z: -d / 2 - e, ry: Math.PI, uv: L});
    if (!open) g.quad(0.2, 0.2, {x: 0.12, y: h + 0.004, z: 0.0, rx: -Math.PI / 2, uv: L});
    g.shade((x, y) => 0.8 + 0.2 * Math.min(1, y / (h * 0.6)));
  });
}
