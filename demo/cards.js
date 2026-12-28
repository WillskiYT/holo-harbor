// Visual checks for cards. ?view=creatures|scenes|finishes|packs|sheet|back|wear|atlas|mesh|open|many   (set, line, cols, size, key, product, kind, fast, n, seed)
import * as THREE from 'three';
import {SPECIES, rollPack, baseValue, latentGrade} from '../src/data/cards.js';
import {creature} from '../src/cards/creature.js';
import {paintScene, SCENE_IDS} from '../src/cards/scenes.js';
import {drawCard, cardBack, packArt, cardAtlas, makeCardMesh, PackOpening, fontsReady} from '../src/cards/index.js';
import {PRODUCTS} from '../src/data/products.js';
import {createBus} from '../src/core/bus.js';
import {createRng} from '../src/core/rng.js';
const q = new URLSearchParams(location.search), view = q.get('view') || 'creatures', num = (k, d) => (q.has(k) ? +q.get(k) : d);
const root = document.getElementById('ui'), stage = document.getElementById('stage');
const label = (node, text) => { const d = document.createElement('div'); d.style.cssText = 'text-align:center;font:600 13px Red Hat Text;color:#f6efe2'; d.append(node, Object.assign(document.createElement('div'), {textContent: text})); return d; };
function sheet(items, cols) {
  stage.remove(); root.style.cssText = 'position:static;overflow:auto;height:100%;background:#24425f;pointer-events:auto';
  root.innerHTML = `<div style="display:grid;grid-template-columns:repeat(${num('cols', cols)},max-content);gap:12px;padding:12px;justify-content:center"></div>`;
  for (const [node, text] of items) root.firstChild.append(label(node, text));
}
const copy = (c) => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; };
const pickSpecies = () => SPECIES.filter((s) => (!q.get('set') || s.set === q.get('set')) && (!q.get('line') || q.get('line').split(',').includes(s.line)));
function renderer() { const r = new THREE.WebGLRenderer({canvas: stage, antialias: true, preserveDrawingBuffer: true}); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight, false); return r; }

const VIEWS = {
  creatures: () => sheet(pickSpecies().map((s) => { const c = copy(creature(s, num('size', 210))); c.style.background = '#8fb8cf'; return [c, `${s.name} (${s.line} ${s.phase})`]; }), 6),
  scenes: () => sheet(SCENE_IDS.map((id) => { const c = document.createElement('canvas'); c.width = 230; c.height = 190; paintScene(c.getContext('2d'), id, 0, 0, 230, 190, 0.83); return [c, id]; }), 6),
  finishes: () => sheet((q.get('key') || 'dawn-03,abyss-15').split(',').flatMap((k) => [0, 1, 2, 3, 4, 5].map((f) => [copy(drawCard(`${k}-${f}`, {w: num('size', 214)})), `finish ${f}`])), 6),
  sheet: () => { const t = performance.now(), list = pickSpecies().map((s) => [copy(drawCard(`${s.id}-${num('finish', 0)}`, {w: num('size', 214)})), s.name]); window.drawMs = (performance.now() - t) / list.length; sheet(list, 6); },
  packs: () => sheet(PRODUCTS.filter((p) => p.cat === 'pack').map((p) => [copy(packArt(p.id, 300, 464)), p.id]), 4),
  back: () => sheet([[copy(cardBack(420)), 'back'], [copy(cardBack(90)), 'small'], ...[10, 8, 4].map((g) => [copy(drawCard('rings-09-2', {w: 330, grade: g})), `grade ${g}`])], 5),
  wear: () => sheet([10, 8, 5, 2].map((g) => { for (let n = 0; ; n++) { const l = latentGrade('dawn-10-0', 5, n); if (l.grade === g) return [copy(drawCard('dawn-10-0', {w: 320, clues: l.clues})), `grade ${g}: ${l.clues.map((c) => c.wear)}`]; } }), 4),
  atlas: () => { for (const s of SPECIES.slice(0, 60)) cardAtlas.uv(`${s.id}-${s.phase}`, s.phase === 3 ? 9 : null); sheet([[copy(cardAtlas.uv('dawn-01-1').texture.image), 'atlas page']], 1); },
  mesh() {
    const r = renderer(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.01, 10); scene.background = new THREE.Color('#1b2f45'); cam.position.z = 0.9;
    [0, 1, 2, 3, 4, 5].forEach((f, i) => { for (const row of [0, 1]) { const m = makeCardMesh(`${q.get('key') || 'rings-09'}-${f}`); m.position.set((i - 2.5) * 0.14, row ? -0.11 : 0.11, 0); m.rotation.y = row ? 0.5 : -0.15; m.rotation.x = row ? -0.2 : 0; scene.add(m); } });
    r.render(scene, cam);
  },
  open() { play(false); }, many() { play(true); },
};
function play(many) {
  const r = renderer(), bus = createBus(), rng = createRng(num('seed', 3)), product = q.get('product') || 'pack_dawn', log = window.log = [], settings = {fastRip: q.get('fast') === '1'};
  bus.on('*', (type, e) => log.push([type, e, performance.now()]));
  const roll = () => { const p = rollPack(product, rng); return {...p, isNew: p.keys.map(() => rng.chance(0.4)), values: p.keys.map(baseValue)}; };
  const o = window.opening = new PackOpening({renderer: r, bus, settings}); o.resize(innerWidth, innerHeight);
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'keyup', 'wheel']) addEventListener(t, (e) => { if (o.active) o.handle(e); }, {passive: true});
  addEventListener('resize', () => { r.setSize(innerWidth, innerHeight, false); o.resize(innerWidth, innerHeight); });
  let last = performance.now(); window.manual = q.get('manual') === '1';
  window.step = (dt) => { o.update(dt); if (o.active) o.render(); };
  r.setAnimationLoop((now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!window.manual && o.active) { o.update(dt); o.render(); } });
  if (many) { o.openMany({productId: product, packs: Array.from({length: num('n', 12)}, roll)}).then((x) => log.push(['result', x])); return; }
  const first = q.get('keys') ? {keys: q.get('keys').split(','), kind: q.get('kind') || 'normal'} : roll(); first.isNew ||= first.keys.map((_, i) => i % 2 === 0); first.values ||= first.keys.map(baseValue);
  let left = num('left', 5);
  const loop = async (p) => { const x = await o.open({productId: product, ...p, packsLeft: left}); log.push(['result', x]); if (x === 'next' && left--) loop(roll()); };
  loop(first);
}
fontsReady.then(() => { VIEWS[view](); document.title = 'ready'; });
