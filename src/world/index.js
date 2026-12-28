// The 3D world: builds the scene from state, keeps it in step through bus events, and answers "what am I looking at".
// Reads state and sim.runtime only; it never changes them.
import * as THREE from 'three';
import * as L from '../core/layout.js';
import {FURN, CARTON, CARD_SIZE} from '../data/furniture.js';
import {PAL as P, Geo, compose, rgb} from './build.js';
import {surface, spriteMaterial, shared} from './material.js';
import {Sprites} from './pool.js';
import {canvas, texture, paintProducts, paintLabels, paintSprites, paintFaces, paintDecals, spriteCell} from './art.js';
import {createSpace, createStation} from './station.js';
import {createContents} from './contents.js';
import {createCrowd} from './people.js';
import {createPicker} from './pick.js';
import {createHand} from './hand.js';
import {createIcons} from './icons.js';

const PI = Math.PI, LEVELS = {low: {rim: 0, stars: 0.4, glow: false, aniso: 1}, medium: {rim: 0.12, stars: 0.8, glow: true, aniso: 4}, high: {rim: 0.16, stars: 1, glow: true, aniso: 8}};

export function createWorld({renderer, state, sim, bus, cards, settings = {}}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(settings.fov || 72, 16 / 9, 0.05, 700);
  camera.rotation.order = 'YXZ'; camera.position.set(L.SPAWN.x, 1.62, L.SPAWN.z); scene.add(camera);
  scene.background = new THREE.Color('#050912');
  scene.add(new THREE.HemisphereLight('#fff7ec', '#bfa48c', 2.45));
  const sun = new THREE.DirectionalLight('#fff0da', 1.45); sun.position.set(2.2, 8, 4.2); scene.add(sun);

  // Painted sheets. Lettering is repainted once the fonts are ready.
  const sheets = {products: [canvas(2560, 1920), paintProducts], labels: [canvas(2048, 1536), paintLabels], sprites: [canvas(1024, 512), paintSprites], faces: [canvas(1024, 512), paintFaces], decals: [canvas(2048, 1024), paintDecals]}, tex = {};
  const paintAll = () => { for (const k in sheets) { const [cv, fn] = sheets[k]; fn(cv, cards); if (tex[k]) tex[k].needsUpdate = true; } };
  paintAll();
  for (const k in sheets) tex[k] = texture(sheets[k][0], {aniso: 8});

  const space = createSpace(scene), station = createStation(scene, state), glows = {dirty: true, list: []};
  const contents = createContents({scene, state, sim, cards, decalTex: tex.decals, productTex: tex.products, labelTex: tex.labels, glows});
  const crowd = createCrowd(scene, tex.faces);
  const hand = createHand({camera, state, contents, productTex: tex.products, labelTex: tex.labels, decalTex: tex.decals});
  const picker = createPicker({state, sim, contents, crowd, station, hand: () => hand.held});
  const icons = createIcons({renderer, contents});
  const shadows = new Sprites(scene, spriteMaterial(tex.sprites, false), {cap: 128, order: 1, name: 'shadows'});
  const lights = new Sprites(scene, spriteMaterial(tex.sprites, true), {cap: 64, order: 5, name: 'glows'});
  const bubbles = new Sprites(scene, spriteMaterial(tex.sprites, false), {cap: 64, order: 6, name: 'bubbles'});
  const CELL = Object.fromEntries(['shadow', 'glow', 'puff', 'spark', 'ringglow', 'softbox'].map((k) => [k, spriteCell(k)]));
  let t = 0, quality = LEVELS.high, fixedShadows = [], fixedGlows = [], camX = 0, camZ = 0;

  // Placement preview ---------------------------------------------------------------------------------
  const ghostMat = {ok: surface({ghost: true, opacity: 0.5}), no: surface({ghost: true, opacity: 0.55})};
  ghostMat.ok.color.set('#7dffd6'); ghostMat.no.color.set('#ff5f8f');
  const ghost = new THREE.Group(), ghostBody = new THREE.Mesh(new THREE.BufferGeometry(), ghostMat.ok), pads = new Map(); ghost.visible = false; ghost.name = 'ghost'; ghost.add(ghostBody); scene.add(ghost);
  ghostBody.renderOrder = 7;
  let pad = null, ghostType = null;
  function footprint(type) {                                               // outline on the floor with an arrow for the front
    const [w, , d] = FURN[type].size, g = new Geo(), e = 0.035;
    for (const s of [-1, 1]) { g.quad(w + 0.08, e, {y: 0.012, z: s * (d / 2 + 0.04), rx: -PI / 2, glow: 1}); g.quad(e, d + 0.08, {x: s * (w / 2 + 0.04), y: 0.012, rx: -PI / 2, glow: 1}); }
    g.prism([[-0.12, 0], [0.12, 0], [0, 0.14]], 0.002, {y: 0.013, z: d / 2 + 0.12, rx: PI / 2, r: 0, glow: 1, c: '#ffffff'});
    return g.build();
  }

  // Corner brackets around whatever the crosshair is on --------------------------------------------------
  const STUBS = 24, brackets = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: P.sun}), STUBS); brackets.frustumCulled = false; brackets.name = 'highlight'; brackets.visible = false; brackets.renderOrder = 4; scene.add(brackets);
  let lit = '', ring = null;
  const frame = new THREE.Matrix4(), stub = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  function bracket(base, x0, x1, y0, y1, z0, z1, flat = false) {
    let n = 0;
    const w = [x1 - x0, y1 - y0, z1 - z0], a = Math.min(0.12, Math.max(0.024, Math.min(...w.filter((v) => v > 0.03)) * 0.28)), th = Math.max(0.006, a * 0.13);
    for (const sx of [0, 1]) for (const sy of [0, 1]) for (const sz of flat ? [1] : [0, 1]) for (let k = 0; k < 3; k++) {
      if (flat && k === 2) continue;
      const c = [sx ? x1 : x0, sy ? y1 : y0, sz ? z1 : z0], size = [th, th, th]; size[k] = a; c[k] += (([sx, sy, sz][k] ? -1 : 1) * (a - th)) / 2;
      brackets.setMatrixAt(n++, stub.makeScale(...size).setPosition(...c).premultiply(base));
    }
    while (n < STUBS) brackets.setMatrixAt(n++, none);
    brackets.instanceMatrix.needsUpdate = true; brackets.visible = true;
  }
  function highlight(hit) {
    ring = null;
    const key = hit ? `${hit.kind}|${hit.uid}|${hit.slot}` : '';
    if (hit && (hit.kind === 'customer' || hit.kind === 'crew')) ring = hit.uid;
    if (key === lit && hit?.kind !== 'checkoutItem') return;
    lit = key; brackets.visible = false;
    if (!hit) return;
    const rec = contents.recs.get(hit.uid), e = 0.02;
    if (rec && ['slot', 'cardSlot', 'rackSlot', 'furniture', 'checkoutItem'].includes(hit.kind)) {
      const T = rec.t;
      if (hit.kind === 'slot') { const s = T.slots[hit.slot]; frame.copy(rec.m).multiply(compose({x: s.x, y: s.y, z: s.z, ry: s.face < 0 ? PI : 0}, stub)); bracket(frame, -s.w / 2 - 0.008, s.w / 2 + 0.008, 0.012, s.h - 0.03, 0, s.d / 2 + 0.035, true); }
      else if (hit.kind === 'cardSlot') { const s = T.cardSlots[hit.slot]; frame.copy(rec.m).multiply(compose({x: s.x, y: s.y, z: s.z, rx: -s.tilt}, stub)); bracket(frame, -CARD_SIZE[0] / 2 - 0.014, CARD_SIZE[0] / 2 + 0.014, -0.014, CARD_SIZE[1] + 0.014, 0, 0.012, true); }
      else if (hit.kind === 'rackSlot') { const s = T.rackSlots[hit.slot]; bracket(rec.m, s.x - CARTON[0] / 2 - 0.01, s.x + CARTON[0] / 2 + 0.01, s.y, s.y + CARTON[1] + 0.02, s.z - 0.2, s.z + 0.29); }
      else if (hit.kind === 'checkoutItem') { const r = contents.tills.get(hit.uid)?.rows[hit.slot]; if (r) bracket(rec.m, r.at.x - r.a.w / 2 - 0.012, r.at.x + r.a.w / 2 + 0.012, r.at.y, r.at.y + r.a.h + 0.012, r.at.z - r.a.d / 2 - 0.012, r.at.z + r.a.d / 2 + 0.012); }
      else bracket(rec.m, -T.size[0] / 2 - e, T.size[0] / 2 + e, T.flat ? 0.015 : 0.01, T.size[1] + e, -T.size[2] / 2 - (T.mount === 'wall' ? 0 : e), T.size[2] / 2 + e);
    } else if (hit.kind === 'carton') {
      const c = state.cartons.find((x) => x.uid === hit.uid);
      if (c) { const y = contents.levelOf(c.uid) * CARTON[1]; bracket(compose({x: c.x, z: c.z, y, ry: c.rot * PI / 2}, frame), -CARTON[0] / 2 - e, CARTON[0] / 2 + e, 0.004, CARTON[1] + e, -CARTON[2] / 2 - e, CARTON[2] / 2 + e); }
    } else if (hit.kind === 'openSign') { const s = station.signAt, face = camera.position.z > 0 ? 1 : -1; bracket(frame.identity(), s.x - s.w / 2 - e, s.x + s.w / 2 + e, s.y - s.h / 2 - e, s.y + s.h / 2 + e, 0, face * (s.z + 0.04), true); }
    else if (hit.kind === 'dust') { const d = state.dust.find((x) => x.id === hit.uid); if (d) bracket(frame.identity(), d.x - 0.26, d.x + 0.26, 0.012, 0.12, d.z - 0.24, d.z + 0.24); }
  }

  // Static contact shadows and lamp light, rebuilt only when furniture or cartons change --------------------
  function layFixed() {
    glows.dirty = false; fixedShadows = []; fixedGlows = [];
    for (const rec of contents.recs.values()) {
      const {f, t: T} = rec;
      if (contents.hidden === f.uid) continue;
      if (T.mount === 'floor' && !T.flat) fixedShadows.push([f.x, 0.012, f.z, T.size[2] * 1.32 + 0.2, CELL.softbox, (T.size[0] * 1.2 + 0.2) / (T.size[2] * 1.32 + 0.2), f.rot * PI / 2, 0.5]);
      for (const s of T.seats) { const w = L.localToWorld(f, s.x, s.z); fixedShadows.push([w.x, 0.012, w.z, 0.55, CELL.shadow, 1, 0, 0.4]); }
      for (const q of contents.model(f.type).glows) { const w = L.localToWorld(f, q.x, q.z), c = rgb(q.color); fixedGlows.push([w.x, q.y + (T.y || 0) + (q.flat ? 0.02 : 0), w.z, q.size, q.a, c, q.flat ? 1 : 0, q.aspect || 1]); }
    }
    for (const c of state.cartons) if (c.where === 'floor' && contents.levelOf(c.uid) === 0) { fixedShadows.push([c.x, 0.013, c.z, 0.62, CELL.softbox, 1.22, c.rot * PI / 2, 0.5]); }
    for (const m of state.modules) {                                       // soft pool of light under each skylight
      if (m.kind === 'storage') continue;
      const c = rgb('#ffdca8'); fixedGlows.push([m.cx * 6, 0.016, -m.cz * 6 - 3, 4.6, 0.1, c, 1, 1], [m.cx * 6, L.WALL_H - 0.05, -m.cz * 6 - 3, 3.4, 0.14, c, 1, 1]);
    }
    const c = rgb('#ffb067'); fixedGlows.push([0, 3.7, 0.3, 2.2, 0.16, c, 0, 3.0]);
  }

  // People -------------------------------------------------------------------------------------------------
  const seatOf = (p) => {
    const f = p.seated && contents.recs.get(p.seated.uid), s = f?.t.seats[p.seated.seat];
    if (!s) return null;
    const w = L.localToWorld(f.f, s.x, s.z);
    return {x: w.x, y: 0.125, z: w.z, heading: (f.f.rot + s.face) * PI / 2};
  };
  const near = (p) => Math.abs(p.x) < 1.5 && Math.abs(p.z) < 1.7;
  const pops = new Map(), mat = new THREE.Matrix4();
  function drawPeople(dt) {
    let door = near(camera.position);
    const run = sim?.runtime || {}, offers = run.offers || {}, queue = [];
    crowd.begin(); bubbles.begin(); contents.carry.begin();
    for (const list of [run.customers || [], run.crew || []]) for (const p of list) {
      const v = crowd.draw(p, dt, t, seatOf(p)), top = crowd.height(v);
      if (near(p)) door = true;
      shadows.push(v.x, 0.014, v.z, 0.62 * v.scale, CELL.shadow, 0.06, 0.05, 0.1, 0.55, 1);
      if (ring === p.id) lights.push(v.x, 0.02, v.z, 1.05 + Math.sin(t * 5) * 0.05, CELL.ringglow, 1, 0.62, 0.12, 0.9, 1);
      // Speech bubble, else an open offer, else a clock once patience runs low.
      const late = p.anim === 'queue' && p.patience < 0.5, icon = p.bubble?.icon || (offers[p.id] ? 'deal' : late ? 'clock' : null), b = pops.get(p.id) || {k: 0, icon: 'talk'};
      if (icon) b.icon = icon;
      b.k += ((icon ? 1 : 0) - b.k) * (1 - Math.exp(-14 * dt)); b.seen = t; pops.set(p.id, b);
      if (b.k > 0.03) { b.d = (v.x - camera.position.x) ** 2 + (v.z - camera.position.z) ** 2; const hot = icon === 'clock' && late ? 0.35 + 1.3 * p.patience : 1; b.put = [v.x, top + 0.27 + Math.sin(t * 2.2 + v.seedf * 9) * 0.012, v.z, 0.4 * b.k * (1 + 0.12 * Math.sin(Math.min(1, b.k) * PI)), spriteCell(b.icon), 1, hot, hot, 1]; queue.push(b); }
      if (p.dusty > 0.05) for (let i = 0; i < 4; i++) { const a = v.seedf * 9 + i * 1.6 + t * 0.7, r = 0.16 + 0.12 * ((t * 0.4 + i * 0.27) % 1), y = 0.1 + 0.75 * ((t * 0.3 + i * 0.25 + v.seedf) % 1); bubbles.push(v.x + Math.sin(a) * r, y, v.z + Math.cos(a) * r, 0.2 + 0.1 * p.dusty, CELL.puff, 0.78, 0.74, 0.88, 0.6 * Math.min(1, p.dusty * 1.6) * (1 - Math.abs(y - 0.45))); }
      if (p.anim === 'carry') {
        const load = state.carry?.[p.id]?.find((s) => s.qty > 0), own = p.hauls?.length ? state.cartons.find((c) => c.uid === p.hauls[0]) : null, a = v.h;
        contents.carry.push(compose({x: v.x + Math.sin(a) * 0.36 * v.scale, y: (0.42 + 0.02 * Math.abs(Math.sin(v.phase))) * v.scale, z: v.z + Math.cos(a) * 0.36 * v.scale, ry: a, s: 0.72 * v.scale}, mat), [1, 1, 1], null, contents.labelCell(own || (load ? {kind: 'stock', product: load.product} : {kind: 'stock', product: 'pack_dawn'})));
      }
    }
    for (const b of queue.sort((p, q) => q.d - p.d)) bubbles.push(...b.put);          // far ones first, so near ones cover them
    for (const [id, b] of pops) if (b.seen !== t) pops.delete(id);
    crowd.end(); contents.carry.end(); bubbles.end();
    return door;
  }

  // Vacuum: motes stream from the dirt to the nozzle while the amount is falling.
  const amounts = new Map();
  function suction(dt) {
    if (hand.held?.type !== 'vac') { amounts.clear(); return; }
    const yaw = camera.rotation.y, nx = camera.position.x - Math.sin(yaw) * 0.75 + Math.cos(yaw) * 0.25, nz = camera.position.z - Math.cos(yaw) * 0.75 - Math.sin(yaw) * 0.25, ny = camera.position.y - 0.62;
    const feed = (id, x, y, z, amount) => {
      const was = amounts.get(id); amounts.set(id, amount);
      if (dt > 0 && was !== undefined && amount < was) for (let i = 0; i < 6; i++) { const k = (t * 2.4 + i / 6) % 1, a = i * 2.1 + t; lights.push(x + (nx - x) * k + Math.sin(a) * 0.16 * (1 - k), y + (ny - y) * k * k + 0.05, z + (nz - z) * k + Math.cos(a) * 0.16 * (1 - k), 0.13 * (1 - k * 0.6), CELL.spark, 0.9, 0.85, 1, 0.9); }
    };
    for (const d of state.dust || []) feed(`d${d.id}`, d.x, 0.05, d.z, d.amount);
    for (const p of sim?.runtime?.customers || []) if (p.dusty > 0) feed(p.id, p.x, 0.5, p.z, p.dusty);
  }

  // Bus ----------------------------------------------------------------------------------------------------
  const off = [], on = (e, fn) => { const r = bus?.on?.(e, fn); if (typeof r === 'function') off.push(r); };
  const reshape = () => { station.build(); picker.dirty(); contents.setSphere(station.sphere()); crowd.setTrim(station.trim()); glows.dirty = true; };
  const recount = () => { contents.touch('cartons'); hand.refresh(); lit = ''; };
  on('furniture:add', ({uid}) => { contents.add(uid); lit = ''; }); on('furniture:move', ({uid}) => { contents.move(uid); lit = ''; }); on('furniture:remove', ({uid}) => { contents.remove(uid); lit = ''; });
  for (const e of ['carton:add', 'carton:change', 'carton:remove', 'order:arrived']) on(e, recount);
  on('slot', ({uid, slot, delta}) => contents.slot(uid, slot, delta)); on('cardslot', ({uid, slot}) => contents.card(uid, slot));
  on('price', () => contents.touch('tags')); on('day:start', () => { contents.touch('tags'); contents.touch('cartons'); });
  on('module', reshape); on('style', reshape);

  contents.syncAll(); reshape();
  document.fonts?.ready?.then(() => Promise.all([document.fonts.load('700 20px Unbounded'), document.fonts.load('600 20px "Red Hat Text"')])).then(() => { paintAll(); contents.tags.reset(); contents.touch('tags'); station.repaintSigns(); icons.clear(); }).catch(() => {});

  const world = {
    scene, camera,
    update(dt = 0) {
      t += dt; shared.uTime.value = t;
      contents.update(dt, t);
      if (glows.dirty) layFixed();
      shadows.begin(); lights.begin();
      for (const [x, y, z, s, cell, aspect, turn, a] of fixedShadows) shadows.push(x, y, z, s, cell, 0.05, 0.05, 0.1, a, 1, aspect, turn);
      if (quality.glow) for (const [x, y, z, s, a, c, flat, aspect] of fixedGlows) lights.push(x, y, z, s, CELL.glow, c[0], c[1], c[2], a, flat, aspect);
      const door = drawPeople(dt);
      suction(dt);
      shadows.end(); lights.end();
      station.update(dt, door); space.update(dt, camera);
      const moved = dt > 0 && Math.hypot(camera.position.x - camX, camera.position.z - camZ) / dt > 0.4; camX = camera.position.x; camZ = camera.position.z;
      hand.update(dt, t, moved);
    },
    resize(w, h) { camera.aspect = Math.max(0.1, w / Math.max(1, h)); camera.updateProjectionMatrix(); },
    // The caller owns the pixel ratio; this only trims effects.
    setQuality(q) {
      quality = LEVELS[q] || LEVELS.high; shared.uRim.value = quality.rim; space.setStars(quality.stars);
      for (const k in tex) if (tex[k].anisotropy !== quality.aniso) { tex[k].anisotropy = quality.aniso; tex[k].needsUpdate = true; }
    },
    pick: (ray, max) => picker.pick(ray, max),
    highlight,
    ghost(g) {
      if (!g || !FURN[g.type]) { if (ghost.visible) { ghost.visible = false; contents.hide(null); } return; }
      if (ghostType !== g.type) {
        ghostType = g.type; ghostBody.geometry = contents.model(g.type).body;
        if (pad) ghost.remove(pad);
        if (!pads.has(g.type)) { const m = new THREE.Mesh(footprint(g.type), ghostMat.ok); m.renderOrder = 7; pads.set(g.type, m); }
        ghost.add(pad = pads.get(g.type));
      }
      const T = FURN[g.type];
      contents.hide(g.uid ?? null); lit = ''; brackets.visible = false;
      ghost.visible = true; ghost.position.set(g.x, T.y || 0, g.z); ghost.rotation.y = g.rot * PI / 2;
      ghostBody.material = pad.material = g.ok ? ghostMat.ok : ghostMat.no; pad.visible = T.mount === 'floor';
    },
    hold(h) { hand.set(h); contents.setHeld(hand.carton()); },
    counterView(uid) {
      const rec = contents.recs.get(uid);
      if (!rec) return null;
      const p = L.localToWorld(rec.f, 0.02, -0.92), q = L.localToWorld(rec.f, 0.02, 0.36);
      return {position: new THREE.Vector3(p.x, 1.74, p.z), target: new THREE.Vector3(q.x, 0.98, q.z)};
    },
    productIcon: (id, size) => icons.product(id, size),
    furnitureIcon: (id, size) => icons.furniture(id, size),
    dispose() { for (const f of off) f(); },
  };
  world.setQuality(settings.quality);
  return world;
}
