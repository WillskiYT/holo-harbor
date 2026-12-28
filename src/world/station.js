// The place itself: space outside, the concourse, and the shop modules that dock onto it.
// Shop geometry is rebuilt only when a module or a finish changes. Light is baked into vertex colours.
import * as THREE from 'three';
import * as L from '../core/layout.js';
import {STYLE} from '../data/styles.js';
import {Geo, PAL as P, WHITE, smooth, rgb} from './build.js';
import {surface} from './material.js';
import {canvas, texture, paintFloor, paintWall, paintPlanet, paintSigns, SIGN, shadeHex} from './art.js';

const PI = Math.PI, H = PI / 2, {CELL, WALL, WALL_H, DOOR_W, GATE_W, CONCOURSE: C, PAD} = L;
const GATE_H = 2.35, DOOR_H = 2.45, CEIL = 4.7;
const DECK = {colors: ['#54697c', '#4d6274', '#3d5061'], pattern: 'plate'};

export function createSpace(scene) {
  const g = new THREE.Group(); g.name = 'space';
  const dome = new THREE.Mesh(new THREE.SphereGeometry(330, 24, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d;
void main(){ float a = smoothstep(-0.5, 0.75, d.y + d.x * 0.35), b = pow(max(0.0, 1.0 - abs(dot(d, normalize(vec3(0.35, 0.8, -0.3))))), 5.0);
vec3 c = mix(vec3(0.004, 0.009, 0.022), vec3(0.01, 0.008, 0.034), a) + vec3(0.055, 0.018, 0.07) * b * 0.8 + vec3(0.0, 0.026, 0.036) * pow(max(0.0, dot(d, normalize(vec3(-0.6, 0.1, 0.8)))), 4.0);
gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`}));
  dome.renderOrder = -10; dome.name = 'sky';
  const n = 1500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), tints = ['#ffffff', '#ffe3c0', '#c8e4ff', '#ffc9d6'].map(rgb);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * PI * 2, q = Math.sqrt(1 - u * u), k = 0.25 + r() ** 3 * 1.2, t = tints[Math.floor(r() * 4)]; pos.set([Math.cos(a) * q * 300, u * 300, Math.sin(a) * q * 300], i * 3); col.set(t.map((v) => v * k), i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({size: 2.1, sizeAttenuation: false, vertexColors: true, depthWrite: false})); stars.renderOrder = -9; stars.name = 'stars';
  const pc = canvas(512, 256); paintPlanet(pc);
  const planet = new THREE.Group(); planet.position.set(-46, 26, 165); planet.rotation.set(0.32, 0, -0.38);
  const lit = (map, extra = '') => new THREE.ShaderMaterial({uniforms: {map: {value: map}}, vertexShader: 'varying vec2 u; varying vec3 n; void main(){ u = uv; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec3 n; void main(){ float l = dot(normalize(n), normalize(vec3(0.75, 0.42, -0.62))); vec3 c = texture2D(map, u).rgb * (0.07 + 1.05 * smoothstep(-0.12, 0.75, l)); ${extra} gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}`});
  const ball = new THREE.Mesh(new THREE.SphereGeometry(30, 40, 26), lit(texture(pc), 'c += vec3(1.0, 0.55, 0.3) * 0.25 * smoothstep(0.1, 0.9, l);')); ball.name = 'planet';
  // Rings as vertex-coloured bands: no texture, no shimmer.
  const rg = new THREE.RingGeometry(38, 66, 96, 14), rc = new Float32Array(rg.attributes.position.count * 4), bands = ['#ffd9ae', '#f0a071', '#fff0d8', '#c97a5a', '#ffe3c0', '#8f5a4a', '#ffcf9c'];
  for (let i = 0; i < rg.attributes.position.count; i++) { const x = rg.attributes.position.getX(i), y = rg.attributes.position.getY(i), k = Math.round((Math.hypot(x, y) - 38) / 2), c = rgb(bands[k % 7]), a = [0.0, 0.7, 0.9, 0.55, 0.85, 0.08, 0.75, 0.9, 0.6, 0.35, 0.8, 0.5, 0.3, 0.14, 0][k] ?? 0, sh = y > 0 && Math.abs(x + y * 0.4) < 27 ? 0.25 : 1; rc.set([c[0] * sh, c[1] * sh, c[2] * sh, a], i * 4); }
  rg.setAttribute('color', new THREE.BufferAttribute(rc, 4));
  const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false})); ring.rotation.x = H; ring.name = 'rings';
  planet.add(ball, ring);
  const mc = canvas(64, 32), mg = mc.getContext('2d'); mg.fillStyle = '#b9c7d6'; mg.fillRect(0, 0, 64, 32); mg.fillStyle = '#93a5b8'; for (const [x, y, q] of [[12, 12, 4], [30, 20, 6], [48, 9, 3], [54, 22, 4]]) { mg.beginPath(); mg.arc(x, y, q, 0, 7); mg.fill(); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), lit(texture(mc))); moon.position.set(62, 44, 150); moon.name = 'moon';
  g.add(dome, stars, planet, moon); scene.add(g);
  return {group: g, update(dt, camera) { g.position.set(camera.position.x, 0, camera.position.z).multiplyScalar(0.985); ball.rotation.y += dt * 0.004; }, setStars(k) { sg.setDrawRange(0, Math.round(n * k)); }};
}

export function createStation(scene, state) {
  const signCv = canvas(1024, 512), signTex = texture(signCv);
  paintSigns(signCv, state.shopName);
  const paint = surface({map: signTex}), glassMat = surface({glass: true, opacity: 0.1}), T = {};
  const deckCv = canvas(512, 512); paintFloor(deckCv, DECK);
  const deckMat = surface({map: texture(deckCv, {repeat: true, aniso: 8})});
  const floorCv = canvas(512, 512), wallCv = canvas(1024, 1024);
  const floorMat = surface({map: texture(floorCv, {repeat: true, aniso: 8})}), wallMat = surface({map: texture(wallCv, {repeat: true, aniso: 8})});
  const conc = new THREE.Group(), shop = new THREE.Group(); conc.name = 'concourse'; shop.name = 'shop'; scene.add(conc, shop);
  const add = (parent, geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.matrixAutoUpdate = false; parent.add(m); return m; };
  const wipe = (g) => { for (const c of [...g.children]) { g.remove(c); c.geometry.dispose(); } };

  // Concourse --------------------------------------------------------------------------------------
  {
    const g = new Geo(), f = new Geo(), gl = new Geo(), X = C.x1, Z = C.z1;
    f.grid([-X, 0, Z], [X, 0, Z], [-X, 0, 0], [0, 1, 0], 72, 18, {uv: (u, v, p) => [p[0] / 2, p[2] / 2], k: (u, v, p) => (0.7 + 0.3 * smooth(0, 1.1, p[2])) * (0.8 + 0.2 * smooth(0, 1.4, Z - p[2])) * (0.75 + 0.25 * smooth(0, 1.4, X - Math.abs(p[0])))});
    // Painted lanes and the delivery pad sit a few millimetres proud of the deck.
    const line = (x, z, w, d, c, y = 0.005) => g.quad(w, d, {x, y, z, rx: -H, c});
    line(0, 8.35, 2 * X, 0.08, P.tangerine); line(0, 8.2, 2 * X, 0.05, P.cream);
    g.disc(1.55, 0.95, {x: 0, y: 0.005, z: 1.25, rx: -H, c: P.tangerine, seg: 40}); g.disc(1.42, 0.84, {x: 0, y: 0.007, z: 1.25, rx: -H, c: '#5d7387', seg: 40}); g.disc(0.5, 0.3, {x: 0, y: 0.009, z: 1.25, rx: -H, c: P.sun, seg: 28}); g.disc(0.38, 0.22, {x: 0, y: 0.011, z: 1.25, rx: -H, c: '#5d7387', seg: 28});
    const w = PAD.w + 0.24, d = PAD.d + 0.24;
    line(PAD.x, PAD.z, w, d, '#33475a', 0.005); line(PAD.x, PAD.z, PAD.w, PAD.d, '#64798c', 0.007);
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) line(PAD.x - w / 2 + (i + 0.5) * w / 16, PAD.z + s * (d / 2 - 0.05), w / 16, 0.1, i % 2 ? P.sun : P.ink, 0.008);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) line(PAD.x + (i - 2) * 0.62, PAD.z + (j - 1.5) * 0.56, 0.5, 0.4, '#6f8598', 0.009);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { g.cyl(0.07, 0.06, 0.05, {x: PAD.x + sx * w / 2, z: PAD.z + sz * d / 2, seg: 10, c: P.ink}); g.ball(0.045, {x: PAD.x + sx * w / 2, y: 0.05, z: PAD.z + sz * d / 2, sy: 0.7, seg: 8, rows: 5, c: P.sun, glow: 1.1}); }

    // Window side: bench, sill, ribs and rounded panes.
    g.box(2 * X, 0.42, 0.5, {y: 0, z: Z - 0.2, r: 0.04, c: '#e9dcc5'}); g.box(2 * X, 0.07, 0.6, {y: 0.42, z: Z - 0.2, r: 0.03, c: P.tangerine}); g.box(2 * X, 0.28, 0.3, {y: 0.48, z: Z + 0.05, r: 0.03, c: P.cream});
    g.box(2 * X, 0.02, 0.02, {y: 0.36, z: Z - 0.46, r: 0, c: '#ffe2b0', glow: 1});
    const ribs = [-18, -13.5, -9, -4.5, 0, 4.5, 9, 13.5, 18], y0 = 0.74, y1 = 3.75;
    g.box(2 * X, 0.7, 0.3, {y: y1, z: Z + 0.05, r: 0.04, c: P.cream});
    ribs.forEach((x, i) => {
      g.box(0.44, y1 - y0 + 0.2, 0.34, {x, y: y0 - 0.1, z: Z + 0.02, r: 0.07, c: P.cream});
      for (const s of [-1, 1]) for (const [y, sy] of [[y0, 1], [y1, -1]]) if (Math.abs(x + s) < X) g.fillet(0.62, 0.2, s, sy, {x: x + s * 0.2, y, z: Z + 0.05, c: P.cream, seg: 7});
      // Arching rib across the ceiling.
      g.tube([[x, 0.7, Z - 0.16], [x, 3.1, Z - 0.2], [x, 4.15, Z - 0.75], [x, 4.55, Z - 2.2], [x, 4.6, 4.5], [x, 4.6, 0.0]], 0.13, {seg: 18, tubeSeg: 8, c: i % 2 ? '#e9dcc5' : P.tangerine});
      if (i < ribs.length - 1) {
        g.box(3.3, 0.05, 0.16, {x: x + 2.25, y: CEIL - 0.2, z: 5.6, r: 0.02, c: '#c9d3da'}); g.box(3.1, 0.03, 0.1, {x: x + 2.25, y: CEIL - 0.225, z: 5.6, r: 0, c: '#fff4dc', glow: 1.15});
        g.box(3.1, 0.03, 0.1, {x: x + 2.25, y: CEIL - 0.225, z: 2.3, r: 0, c: '#fff4dc', glow: 1.15});
        gl.quad(4.1, y1 - y0, {x: x + 2.25, y: (y0 + y1) / 2, z: Z + 0.05, ry: PI, c: '#bfe6ff'});
      }
    });
    // Curved ceiling as strips along x.
    const prof = [[Z - 0.05, 3.9], [Z - 0.35, 4.3], [Z - 1.0, 4.58], [Z - 2.0, CEIL], [0, CEIL]];
    for (let i = 0; i < prof.length - 1; i++) { const [za, ya] = prof[i], [zb, yb] = prof[i + 1], l = Math.hypot(zb - za, yb - ya), n = [0, -(za - zb) / l, -(yb - ya) / l]; g.grid([-X, ya, za], [X, ya, za], [-X, yb, zb], n, 18, i === 3 ? 6 : 1, {c: '#6f86a0', glow: 0.42, k: (u, v, p) => 0.7 + 0.3 * smooth(0, 3, Math.min(p[2], 9)) }); }
    // End walls with a shuttle doorway.
    for (const s of [-1, 1]) {
      const dx = s * X, zc = 4.6, hw = 1.7, top = 2.9;
      const wall = (z0, z1, a, b) => g.grid([dx, a, z0], [dx, a, z1], [dx, b, z0], [-s, 0, 0], 6, 6, {c: '#dccfb6', k: (u, v, p) => 0.72 + 0.28 * smooth(0, 1, p[1])});
      wall(0, zc - hw, 0, CEIL); wall(zc + hw, Z, 0, CEIL); wall(zc - hw, zc + hw, top, CEIL);
      g.within({x: dx - s * 0.05, z: zc, ry: -s * H}, () => {
        g.box(0.3, top + 0.1, 0.3, {x: -hw, r: 0.08, c: P.tangerine}); g.box(0.3, top + 0.1, 0.3, {x: hw, r: 0.08, c: P.tangerine}); g.box(2 * hw + 0.3, 0.34, 0.3, {y: top - 0.1, r: 0.08, c: P.tangerine});
        for (const q of [-1, 1]) g.fillet(0.55, 0.24, -q, -1, {x: q * (hw - 0.14), y: top - 0.08, c: P.tangerine});
        g.quad(1.7, 0.36, {y: top + 0.42, z: 0.06, uv: SIGN.exit, glow: 0.35}); g.slab(1.82, 0.48, 0.08, {y: top + 0.18, z: 0.01, rad: 0.12, c: P.cream});
        g.grid([-hw, 0, -3], [hw, 0, -3], [-hw, top, -3], [0, 0, 1], 1, 4, {c: '#ffe6bd', glow: 1, k: (u, v) => 0.75 + 0.35 * v});
        for (const q of [-1, 1]) g.grid([q * hw, 0, 0], [q * hw, 0, -3], [q * hw, top, 0], [-q, 0, 0], 4, 1, {c: '#e6c08a', k: (u) => 0.45 + 0.6 * u});
        g.grid([-hw, 0.002, 0], [hw, 0.002, 0], [-hw, 0.002, -3], [0, 1, 0], 1, 4, {c: '#c79a6a', k: (u, v) => 0.5 + 0.6 * v}); g.grid([-hw, top, 0], [hw, top, 0], [-hw, top, -3], [0, -1, 0], 1, 4, {c: '#e6c08a', k: (u, v) => 0.4 + 0.6 * v});
      });
    }
    // Shop side: fascia with a light line, and bulkhead where no module is docked (panels are added per shop rebuild).
    g.grid([-X, WALL_H, 0.02], [X, WALL_H, 0.02], [-X, CEIL, 0.02], [0, 0, 1], 24, 4, {c: '#e9dcc5', k: (u, v) => 0.98 - 0.25 * v});
    g.box(2 * X, 0.16, 0.16, {y: WALL_H - 0.02, z: 0.08, r: 0.04, c: P.cream}); g.box(2 * X, 0.025, 0.03, {y: WALL_H - 0.045, z: 0.13, r: 0, c: '#ffe2b0', glow: 1.05});
    for (const s of [-1, 1]) { g.slab(2.1, 0.52, 0.06, {x: s * 9.6, y: 3.62, z: 0.06, rad: 0.12, c: P.cream}); g.quad(1.96, 0.4, {x: s * 9.6, y: 3.88, z: 0.093, uv: SIGN.deck, glow: 0.35}); }
    add(conc, f.build(), deckMat, 'deck'); add(conc, g.build(), paint, 'concourse'); add(conc, gl.build(), glassMat, 'panes', 3);
  }
  const nameGeo = new Geo(); nameGeo.slab(5.0, 0.92, 0.1, {y: 3.24, z: 0.09, rad: 0.2, c: P.tangerine, r: 0.03}); nameGeo.quad(4.76, 0.76, {y: 3.7, z: 0.146, uv: SIGN.name, glow: 1});
  add(conc, nameGeo.build(), paint, 'nameSign');

  // Sliding doors and the open sign ------------------------------------------------------------------
  const leaf = new Geo(), lw = DOOR_W / 2 - 0.03;
  leaf.box(lw, 0.36, 0.05, {y: 0.02, r: 0.02, c: P.cream}); leaf.box(lw, 0.12, 0.05, {y: DOOR_H - 0.3, r: 0.02, c: P.cream}); for (const s of [-1, 1]) { leaf.box(0.09, DOOR_H - 0.2, 0.05, {x: s * (lw / 2 - 0.045), y: 0.02, r: 0.02, c: P.cream}); for (const [y, sy] of [[0.36, 1], [DOOR_H - 0.29, -1]]) leaf.fillet(0.2, 0.04, -s, sy, {x: s * (lw / 2 - 0.085), y, c: P.cream}); }
  leaf.box(0.045, 0.5, 0.1, {x: -lw / 2 + 0.045, y: 0.95, r: 0.02, c: P.tangerine});
  const doors = new THREE.InstancedMesh(leaf.build(), paint, 2); doors.name = 'doors'; doors.frustumCulled = false; conc.add(doors);
  let doorT = 0; const dm = new THREE.Matrix4();
  const placeDoors = () => { for (const s of [-1, 1]) { dm.makeTranslation(s * (DOOR_W / 4 + doorT * (DOOR_W / 2 - 0.02)), 0, 0.105); if (s < 0) dm.multiply(new THREE.Matrix4().makeRotationY(PI)); doors.setMatrixAt(s < 0 ? 0 : 1, dm); } doors.instanceMatrix.needsUpdate = true; };
  placeDoors();
  const SIGN_AT = {x: DOOR_W / 2 + 0.62, y: 1.72, w: 0.78, h: 0.42, z: 0.15};
  const signs = ['open', 'closed'].map((k) => { const g = new Geo(); for (const s of [1, -1]) g.within({x: SIGN_AT.x, y: SIGN_AT.y, z: s * SIGN_AT.z, ry: s < 0 ? PI : 0}, () => { g.slab(SIGN_AT.w, SIGN_AT.h, 0.05, {mid: true, z: -0.01, rad: 0.11, c: k === 'open' ? P.mint : P.berry, r: 0.014}); g.quad(SIGN_AT.w - 0.09, SIGN_AT.h - 0.09, {z: 0.0165, uv: SIGN[k], glow: 1.05}); g.cyl(0.012, 0.012, 0.5, {x: -0.25, y: 0.2, z: -0.01, seg: 6, r: 0, c: P.cream}); g.cyl(0.012, 0.012, 0.5, {x: 0.25, y: 0.2, z: -0.01, seg: 6, r: 0, c: P.cream}); }); return add(conc, g.build(), paint, `sign:${k}`); });

  // Shop --------------------------------------------------------------------------------------------
  function edgeDark(state, x, z) {                                       // how close this floor point is to a wall
    let k = 1;
    for (const b of T.boxes) { const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1), d = Math.hypot(dx, dz); if (d < 0.7) k = Math.min(k, 0.66 + 0.34 * smooth(0, 0.7, d)); }
    return k;
  }
  function build() {
    wipe(shop);
    T.boxes = L.wallBoxes(state);
    const st = {wall: STYLE[state.style.wall] || STYLE.cream, floor: STYLE[state.style.floor] || STYLE.dockplate, trim: STYLE[state.style.trim] || STYLE.tangerine};
    const [tr, trLight] = st.trim.colors, hull = '#efe4cf', f = new Geo(), w = new Geo(), g = new Geo(), gl = new Geo(), t = WALL / 2;
    const wallTint = shadeHex(st.wall.colors[0], 0.35);
    for (const m of state.modules) {
      const x0 = m.cx * CELL - CELL / 2, x1 = x0 + CELL, z1 = -m.cz * CELL, z0 = z1 - CELL, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, stock = m.kind === 'storage';
      const k = (u, v, p) => edgeDark(state, p[0], p[2]);
      if (stock) {
        g.grid([x0, 0, z1], [x1, 0, z1], [x0, 0, z0], [0, 1, 0], 12, 12, {c: '#7f8f9b', k});
        for (let i = 0; i < 4; i++) for (const [a, b, c, d] of [[cx, z0 + 0.95 + i * 1.37, 4.1, 0.03]]) g.quad(c, d, {x: a, y: 0.004, z: b, rx: -H, c: '#93a3ae'});
        for (const s of [-1, 1]) { g.quad(4.2, 0.07, {x: cx, y: 0.005, z: cz + s * 2.1, rx: -H, c: P.sun}); g.quad(0.07, 4.27, {x: cx + s * 2.1, y: 0.005, z: cz, rx: -H, c: P.sun}); }
        g.grid([x0, WALL_H, z0], [x1, WALL_H, z0], [x0, WALL_H, z1], [0, -1, 0], 6, 6, {c: '#aebac2', glow: 0.35, k: (u, v) => 0.78 + 0.22 * Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 4)});
        for (const s of [-1, 1]) { g.box(0.26, 0.07, 3.6, {x: cx + s * 1.35, y: WALL_H - 0.08, z: cz, r: 0.03, c: '#dfe6ea'}); g.box(0.16, 0.02, 3.4, {x: cx + s * 1.35, y: WALL_H - 0.095, z: cz, r: 0, c: '#f2fbff', glow: 1.15}); }
        g.cyl(0.1, 0.1, CELL, {x: cx, y: WALL_H - 0.2, z: z1, rx: -H, seg: 10, r: 0, c: P.teal, open: true}); for (let i = 0; i < 3; i++) g.torus(0.105, 0.025, {x: cx, y: WALL_H - 0.2, z: z0 + 1 + i * 2, c: P.sun, seg: 14, tubeSeg: 5});
      } else {
        f.grid([x0, 0, z1], [x1, 0, z1], [x0, 0, z0], [0, 1, 0], 10, 10, {uv: (u, v, p) => [p[0] / 2, -p[2] / 2], k});
        // Ceiling with a round skylight. The well above it is lined so the hull edge never shows; both edges end inside the ring, which hides them.
        const R = 1.05, N = 32, ring = (i) => { const a = i / N * PI * 2 + PI / 4, c = Math.cos(a), s = Math.sin(a), q = CELL / 2 / Math.max(Math.abs(c), Math.abs(s)); return [[cx + c * (R + 0.05), WALL_H, cz + s * (R + 0.05)], [cx + c * (R + (q - R) * 0.45), WALL_H, cz + s * (R + (q - R) * 0.45)], [cx + c * q, WALL_H, cz + s * q]]; };
        g._begin({c: wallTint, glow: 0.4});
        let prev = null;
        for (let i = 0; i <= N; i++) { const row = ring(i).map((p, j) => g._vert(...p, 0, -1, 0, WHITE[0], WHITE[1], g._c.map((v) => v * [1.12, 1.0, 0.8][j]))); if (prev) for (let j = 0; j < 2; j++) g._quad(prev[j], prev[j + 1], row[j + 1], row[j]); prev = row; }
        g.lathe([[R + 0.03, 0.02], [R + 0.1, 0.42]].reverse(), 28, {x: cx, y: WALL_H, z: cz, c: '#fff1d8', glow: 0.7});
        g.torus(R + 0.07, 0.07, {x: cx, y: WALL_H, z: cz, rx: H, c: tr, seg: 28, tubeSeg: 5}); g.lathe([[R + 0.26, 0.01], [R + 0.23, -0.012], [R + 0.19, 0.01]].reverse(), 28, {x: cx, y: WALL_H - 0.004, z: cz, c: '#fff0d2', glow: 1.2});
        for (let i = 0; i < 2; i++) g.box(0.05, 0.05, 2 * R, {x: cx, y: WALL_H + 0.2, z: cz, ry: i * H, r: 0, skip: ['top', 'front', 'back'], c: P.cream});
      }
      // Arched beam where two shop modules meet.
      for (const [nx, nz] of [[1, 0], [0, 1]]) {
        const o = L.moduleAt(state, m.cx + nx, m.cz + nz);
        if (!o || o.kind !== m.kind) continue;
        const bx = nx ? x1 : cx, bz = nz ? z0 : cz;
        g.box(nx ? 0.26 : CELL, 0.14, nx ? CELL : 0.26, {x: bx, y: WALL_H - 0.12, z: bz, r: 0.04, c: stock ? P.teal : tr});
        g.quad(nx ? 0.14 : CELL, nx ? CELL : 0.14, {x: bx, y: 0.0045, z: bz, rx: -H, c: stock ? '#5f7280' : shadeHex(st.floor.colors[2], -0.1)});
      }
    }
    const corners = new Map();
    for (const run of L.walls(state)) {
      const len = CELL, ux = (run.x2 - run.x1) / len, uz = (run.z2 - run.z1) / len, at = (s, y, off, nx, nz) => [run.x1 + ux * s + nx * off, y, run.z1 + uz * s + nz * off];
      if (run.kind !== 'front') for (const s of [0, len]) { const p = at(s, 0, 0, 0, 0); corners.set(`${p[0]},${p[2]}`, [p[0], p[2]]); }
      const kindOf = (key) => { const [a, b] = key.split(',').map(Number); return L.moduleAt(state, a, b)?.kind; };
      const face = (nx, nz, kind, spans) => {
        const stock = kind === 'storage', dst = stock ? g : w;
        for (const [a, b, y0, y1] of spans) {
          dst.grid(at(a, y0, t, nx, nz), at(b, y0, t, nx, nz), at(a, y1, t, nx, nz), [nx, 0, nz], Math.max(2, Math.round((b - a) * 2)), y1 - y0 > 2 ? 8 : 3, {
            c: stock ? '#c4ced2' : P.white, uv: stock ? null : (u, v, p) => [(p[0] * Math.abs(ux) + p[2] * Math.abs(uz)) / 3, p[1] / WALL_H],
            k: (u, v, p) => { const s = a + (b - a) * u; return (0.78 + 0.22 * smooth(0, 0.7, p[1])) * (0.88 + 0.12 * smooth(0, 0.5, WALL_H - p[1])) * (0.8 + 0.2 * smooth(0, 0.6, Math.min(s, len - s))); }});
          if (y0 === 0) { const mid = (a + b) / 2, p = at(mid, 0, t + 0.012, nx, nz); g.box(ux ? b - a : 0.035, 0.16, uz ? b - a : 0.035, {x: p[0], y: 0, z: p[2], r: 0, skip: ['bottom'], c: stock ? P.slate : shadeHex(tr, -0.25)}); }
          if (stock && y0 === 0) { const p = at((a + b) / 2, 0, t + 0.004, nx, nz); g.box(ux ? b - a : 0.008, 0.1, uz ? b - a : 0.008, {x: p[0], y: 1.25, z: p[2], r: 0, c: P.sun}); }
          if (y1 === WALL_H) { const p = at((a + b) / 2, 0, t + 0.03, nx, nz); g.box(ux ? b - a : 0.09, 0.1, uz ? b - a : 0.09, {x: p[0], y: WALL_H - 0.1, z: p[2], r: 0.03, c: stock ? '#9fb0ba' : trLight}); }
        }
      };
      if (run.kind === 'outer') face(run.nx, run.nz, kindOf(run.a), [[0, len, 0, WALL_H]]);
      else if (run.kind === 'divider') {
        const spans = [[0, run.gap.from, 0, WALL_H], [run.gap.to, len, 0, WALL_H], [run.gap.from, run.gap.to, GATE_H, WALL_H]];
        face(run.nx, run.nz, kindOf(run.a), spans); face(-run.nx, -run.nz, kindOf(run.b), spans);
        // Gate: chunky rounded frame, sign on the shop side, light strip underfoot.
        const c = at(len / 2, 0, 0, 0, 0), shopSide = kindOf(run.a) === 'shop' ? 1 : -1;
        g.within({x: c[0], z: c[2], ry: Math.atan2(run.nx * shopSide, run.nz * shopSide)}, () => {
          for (const s of [-1, 1]) { g.box(0.16, GATE_H, 0.34, {x: s * (GATE_W / 2 + 0.05), r: 0.05, c: tr}); g.fillet(0.42, 0.2, -s, -1, {x: s * (GATE_W / 2 - 0.02), y: GATE_H - 0.06, c: tr}); }
          g.box(GATE_W + 0.26, 0.2, 0.34, {y: GATE_H - 0.08, r: 0.05, c: tr}); g.slab(1.24, 0.3, 0.05, {y: GATE_H + 0.2, z: 0.11, rad: 0.09, c: P.sun}); g.quad(1.14, 0.22, {y: GATE_H + 0.35, z: 0.137, uv: SIGN.crew, glow: 0.4});
          g.quad(GATE_W - 0.1, 0.16, {y: 0.005, rx: -H, c: P.ink}); for (let i = 0; i < 9; i++) g.quad(0.09, 0.14, {x: -0.74 + i * 0.185, y: 0.007, rx: -H, c: P.sun});
        });
      } else {
        // Shop front: low sill, big rounded window, header; the entrance is framed in the trim colour.
        const spans = run.gap ? [[0, run.gap.from], [run.gap.to, len]] : [[0, len]], top = 2.72, sill = 0.62;
        for (const [a, b] of spans) {
          const x = run.x1 + (a + b) / 2, wd = b - a;
          g.box(wd, sill, WALL, {x, r: 0.02, c: hull}); g.box(wd, 0.07, WALL + 0.14, {x, y: sill - 0.02, r: 0.025, c: tr}); g.box(wd, 0.14, WALL + 0.02, {x, y: 0, r: 0.01, c: shadeHex(tr, -0.25)});
          g.box(wd, WALL_H - top, WALL, {x, y: top, r: 0.02, c: hull}); g.box(0.2, WALL_H, WALL + 0.04, {x: x - wd / 2 + 0.1, r: 0.03, c: hull}); g.box(0.2, WALL_H, WALL + 0.04, {x: x + wd / 2 - 0.1, r: 0.03, c: hull});
          for (const s of [-1, 1]) { g.fillet(0.34, 0.1, -s, 1, {x: x + s * (wd / 2 - 0.19), y: sill + 0.04, c: hull}); g.fillet(0.34, 0.1, -s, -1, {x: x + s * (wd / 2 - 0.19), y: top, c: hull}); }
          for (let i = 0; i < Math.floor(wd / 0.5); i++) g.box(0.05, 0.3, 0.02, {x: x - wd / 2 + 0.45 + i * 0.5, y: 0.2, z: WALL / 2 + 0.005, r: 0.008, c: '#d9c9ac'});
          gl.quad(wd - 0.36, top - sill, {x, y: (top + sill) / 2, z: 0.0, c: '#d9f1f7'});
        }
        if (run.gap) {
          for (const s of [-1, 1]) { g.box(0.2, DOOR_H + 0.14, 0.36, {x: s * (DOOR_W / 2 + 0.07), r: 0.07, c: tr}); g.fillet(0.5, 0.22, -s, -1, {x: s * (DOOR_W / 2 - 0.02), y: DOOR_H - 0.04, c: tr}); g.box(0.03, DOOR_H - 0.5, 0.02, {x: s * (DOOR_W / 2 + 0.07), y: 0.25, z: 0.182, r: 0, c: '#fff0d2', glow: 1.1}); }
          g.box(DOOR_W + 0.34, 0.24, 0.36, {y: DOOR_H - 0.06, r: 0.07, c: tr}); g.box(DOOR_W, WALL_H - DOOR_H - 0.1, WALL, {y: DOOR_H + 0.1, r: 0.01, c: hull});
          // Canopy over the entrance.
          g.within({y: 2.98, z: 0.52, rx: 0.1}, () => { g.plate(3.5, 1.0, 0.09, {rad: 0.3, c: tr, r: 0.03}); g.plate(3.3, 0.86, 0.02, {y: -0.012, rad: 0.26, c: P.cream, r: 0.005}); for (let i = 0; i < 9; i++) g.ball(0.035, {x: -1.44 + i * 0.36, y: 0.03, z: 0.51, seg: 8, rows: 6, c: '#ffe3b0', glow: 1.2}); });
        }
      }
    }
    for (const [x, z] of corners.values()) { g.cyl(0.125, 0.125, WALL_H, {x, z, seg: 10, r: 0, c: shadeHex(st.wall.colors[1], -0.04), open: true}); for (const y of [0, WALL_H - 0.14]) g.cyl(0.142, 0.142, 0.17, {x, y, z, seg: 10, r: 0, c: y ? trLight : shadeHex(tr, -0.25)}); }
    // Station bulkhead where the front row is empty, with a hatch waiting for a module.
    for (let cx = L.GRID.minX; cx <= L.GRID.maxX; cx++) {
      if (L.moduleAt(state, cx, 0)) continue;
      const x = cx * CELL;
      g.grid([x - 3, 0, 0], [x + 3, 0, 0], [x - 3, WALL_H, 0], [0, 0, 1], 12, 8, {c: '#dccfb6', k: (u, v) => 0.74 + 0.26 * smooth(0, 0.3, v)});
      g.box(6, 0.3, 0.08, {x, z: 0.02, r: 0.02, c: P.slate}); for (const s of [-1, 1]) g.box(0.16, WALL_H, 0.12, {x: x + s * 2.92, z: 0.03, r: 0.04, c: P.cream});
      g.torus(1.12, 0.12, {x, y: 1.5, z: 0.05, c: P.slate, seg: 32, tubeSeg: 8}); g.disc(1.08, 1.08, {x, y: 1.5, z: 0.035, c: '#8fa3b0', seg: 32}); g.disc(0.8, 0.8, {x, y: 1.5, z: 0.05, c: '#a5b7c2', seg: 28});
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.39; g.box(0.16, 0.24, 0.1, {mid: true, x: x + Math.sin(a) * 1.1, y: 1.5 + Math.cos(a) * 1.1, z: 0.09, rz: -a, r: 0.03, c: P.sun}); }
      g.disc(0.3, 0.29, {x, y: 1.5, z: 0.062, uv: SIGN[`bay${cx + 2}`], seg: 28}); g.torus(0.4, 0.035, {x, y: 1.5, z: 0.1, c: P.tangerine, seg: 24, tubeSeg: 7}); for (let i = 0; i < 3; i++) g.box(0.1, 0.07, 0.07, {mid: true, x: x + Math.sin(i * 2.094) * 0.4, y: 1.5 + Math.cos(i * 2.094) * 0.4, z: 0.08, r: 0.02, c: P.cream});
    }
    for (const s of [-1, 1]) { g.grid([s * 16.5 - 1.5, 0, 0], [s * 16.5 + 1.5, 0, 0], [s * 16.5 - 1.5, WALL_H, 0], [0, 0, 1], 6, 8, {c: '#dccfb6', k: (u, v) => 0.74 + 0.26 * smooth(0, 0.3, v)}); g.box(3, 0.3, 0.08, {x: s * 16.5, z: 0.02, r: 0.02, c: P.slate}); g.slab(1.08, 1.5, 0.06, {x: s * 16.5, y: 0.85, z: 0.03, rad: 0.08, c: P.cream}); g.quad(0.98, 1.39, {x: s * 16.5, y: 1.6, z: 0.0615, uv: SIGN.ad}); }
    g.slab(1.5, 0.42, 0.05, {x: PAD.x, y: 0.12, z: 0.13, rad: 0.1, c: P.ink}); g.quad(1.4, 0.34, {x: PAD.x, y: 0.33, z: 0.157, uv: SIGN.pad});

    if (T.wall !== st.wall.id) { paintWall(wallCv, st.wall); wallMat.map.needsUpdate = true; T.wall = st.wall.id; }
    if (T.floor !== st.floor.id) { paintFloor(floorCv, st.floor); floorMat.map.needsUpdate = true; T.floor = st.floor.id; }
    if (f.count) add(shop, f.build(), floorMat, 'floor');
    if (w.count) add(shop, w.build(), wallMat, 'walls');
    add(shop, g.build(), paint, 'trim'); add(shop, gl.build(), glassMat, 'windows', 3);
    T.trim = tr;
  }
  build();
  const box = new THREE.Box3(), sphere = new THREE.Sphere();
  return {
    build, conc, shop, signAt: SIGN_AT, trim: () => T.trim,
    sphere() { box.makeEmpty(); for (const m of state.modules) { box.expandByPoint(new THREE.Vector3(m.cx * CELL - 3, 0, -m.cz * CELL)); box.expandByPoint(new THREE.Vector3(m.cx * CELL + 3, WALL_H, -(m.cz + 1) * CELL)); } return box.getBoundingSphere(sphere).clone(); },
    repaintSigns() { paintSigns(signCv, state.shopName); signTex.needsUpdate = true; },
    update(dt, nearDoor) {
      const want = nearDoor ? 1 : 0;
      if (Math.abs(want - doorT) > 0.001) { doorT += Math.sign(want - doorT) * Math.min(Math.abs(want - doorT), dt * 2.6); placeDoors(); }
      signs[0].visible = !!state.open; signs[1].visible = !state.open;
    },
  };
}
