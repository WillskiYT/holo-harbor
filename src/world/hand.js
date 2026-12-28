// What the player is carrying, drawn in front of the camera and on top of the shop so it never pokes into a shelf.
import * as THREE from 'three';
import {CARTON} from '../data/furniture.js';
import {PRODUCT} from '../data/products.js';
import {slotGrid} from '../core/layout.js';
import {Geo, PAL as P, compose, rgb} from './build.js';
import {surface} from './material.js';
import {Pool} from './pool.js';
import {cellOf, KIT, productCell} from './art.js';
import {cartonGeometry, TINT} from './products.js';

const PI = Math.PI, ORDER = 1000;
const INSIDE = {w: CARTON[0] - 0.05, h: 1, d: CARTON[2] - 0.05};

function vacGeometry() {
  const g = new Geo();
  g.capsule(0.075, 0.34, {y: 0.02, z: 0.1, rx: -PI / 2 + 0.2, c: P.cream, seg: 14, rows: 4}); g.torus(0.077, 0.014, {y: 0.055, z: -0.07, rx: 0.2, c: P.tangerine, seg: 18, tubeSeg: 6});
  g.cyl(0.05, 0.05, 0.1, {y: 0.055, z: -0.02, rx: -PI / 2 + 0.2, c: '#9fe4d2', glow: 0.5, seg: 14});
  g.tube([[0, 0.075, -0.18], [0, 0.085, -0.34], [0, 0.03, -0.52], [0, -0.05, -0.64]], 0.028, {seg: 14, tubeSeg: 9, c: P.steel});
  g.slab(0.26, 0.075, 0.07, {y: -0.115, z: -0.665, rad: 0.03, rx: 0.5, c: P.tangerine, r: 0.014}); g.box(0.22, 0.018, 0.03, {y: -0.118, z: -0.69, r: 0.005, c: P.ink});
  g.tube([[0, 0.0, 0.12], [0, -0.08, 0.16], [0, -0.1, 0.05], [0, -0.03, -0.02]], 0.02, {seg: 12, tubeSeg: 7, c: P.ink}); g.ball(0.02, {y: 0.115, z: 0.06, seg: 8, rows: 6, c: P.mint, glow: 1.1});
  return g.build();
}

export function createHand({camera, state, contents, productTex, labelTex, decalTex}) {
  const root = new THREE.Group(); root.name = 'hand'; root.visible = false; camera.add(root);
  const top = {transparent: true, depthWrite: true}, goods = surface({map: productTex, cell: true, ...top}), label = surface({map: labelTex, cell: true, ...top}), plain = surface({map: decalTex, ...top});
  let cleared = false, held = null, key = '', sway = 0, rise = 1, lastYaw = 0, lastPitch = 0, vac = null;
  const wipe = (renderer) => { if (!cleared) { cleared = true; renderer.clearDepth(); } };
  const pools = {}, matrix = new THREE.Matrix4(), size = new THREE.Matrix4();
  const pool = (name, geo, mat) => {
    const p = (pools[name] ||= new Pool(root, typeof geo === 'function' ? geo() : geo, mat, {cap: 32, order: ORDER, name: `hand:${name}`}));
    p.mesh.onBeforeRender = wipe;
    return p;
  };
  const clear = () => { for (const k in pools) { const p = pools[k]; while (p.n) p.free(p.items[p.n - 1]); } if (vac) vac.visible = false; };
  const carton = () => (held?.type === 'carton' ? state.cartons.find((c) => c.uid === held.uid) : null);

  function build() {
    clear();
    const c = carton();
    if (c) {
      const p = c.kind === 'stock' ? PRODUCT[c.product] : null;
      pool(p ? 'open' : 'shut', () => cartonGeometry(CARTON, !!p), label).add(matrix.identity(), {cell: p ? productCell(p.id) : cellOf(KIT)});
      if (p && c.qty > 0) {
        // The pile inside sinks as the carton empties; only what shows above the flaps is drawn.
        const g = slotGrid(INSIDE, {...p, stack: false}), n = Math.max(1, Math.min(g.cap || 1, 40)), layers = Math.max(1, Math.ceil(p.carton / n)), show = Math.min(n, Math.ceil(c.qty / layers)), y = Math.max(0.014, Math.min(CARTON[1] - p.size[1] * 0.72, 0.03 + (CARTON[1] - p.size[1] * 0.75) * (c.qty / p.carton)));
        const units = pool(`goods:${p.cat}`, contents.stockGeo[p.cat], goods), color = p.cat === 'plush' ? rgb(TINT[p.id]) : [1, 1, 1];
        for (let i = 0; i < show; i++) { const u = g.cap ? g.pos(i) : {x: 0, z: 0}; units.add(compose({x: u.x, y: y + ((i * 37) % 5) * 0.003, z: u.z, ry: ((i * 53) % 7 - 3) * 0.008}, matrix).multiply(size.makeScale(...p.size)), {cell: productCell(p.id), color}); }
      }
    } else if (held?.type === 'pack' && PRODUCT[held.product]) {
      const p = PRODUCT[held.product];
      pool(`goods:${p.cat}`, contents.stockGeo[p.cat], goods).add(compose({x: 0, y: 0, z: 0, s: 1}, matrix).multiply(size.makeScale(...p.size)), {cell: productCell(p.id)});
    } else if (held?.type === 'vac') {
      if (!vac) { vac = new THREE.Mesh(vacGeometry(), plain); vac.renderOrder = ORDER; vac.name = 'hand:vac'; vac.frustumCulled = false; vac.onBeforeRender = wipe; root.add(vac); }
      vac.visible = true;
    }
    for (const k in pools) { pools[k].flush(); pools[k].mesh.onBeforeRender = wipe; }
  }
  const POSE = {carton: [0, -0.66, -0.78, 0.3, 0, 0], vac: [0.27, -0.27, -0.42, 0.06, 0.16, 0], pack: [0.19, -0.27, -0.46, -0.16, -0.32, 0.06]};
  return {
    root, get held() { return held; }, carton,
    set(h) { held = h || null; key = ''; rise = 0; },
    refresh() { key = ''; },
    update(dt, t, moving) {
      cleared = false;
      const c = carton(), k = !held ? '' : `${held.type}|${held.uid ?? held.product ?? ''}|${c ? `${c.product}|${c.qty}` : ''}`;
      if (!held || held.type === 'carton' && !c) { root.visible = false; if (key) { clear(); key = ''; } return; }
      if (k !== key) { key = k; build(); }
      root.visible = true;
      // Lags behind the camera a little and bobs with each step.
      const yaw = camera.rotation.y, pitch = camera.rotation.x, dy = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)), dp = pitch - lastPitch;
      lastYaw = yaw; lastPitch = pitch; rise = Math.min(1, rise + dt * 5);
      sway += (Math.max(-0.14, Math.min(0.14, dy * 1.6)) - sway) * (1 - Math.exp(-9 * dt));
      const [x, y, z, rx, ry, rz] = POSE[held.type], e = 1 - (1 - rise) ** 3, b = moving ? Math.sin(t * 9) : 0;
      root.position.set(x + sway * 0.35 + b * 0.006, y - (1 - e) * 0.4 + Math.abs(b) * 0.009 - Math.max(-0.05, Math.min(0.05, dp)) * 0.4, z);
      root.scale.setScalar(held.type === 'carton' ? 0.82 : 1);
      root.rotation.set(rx + Math.sin(t * 1.4) * 0.006, ry + sway * 0.5, rz);
    },
  };
}
