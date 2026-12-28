// The first screen: a painted view of the harbor, the save slots, and a name for a new shop.
import {render, h, clamp} from './dom.js';
import {btn, ic} from './kit.js';
import {applyLook, settingsView, slotText, when} from './menu.js';
import {injectStyle} from './index.js';
import {loadGame, importSave, deleteSave, saveSettings, store} from '../core/state.js';

const TAU = Math.PI * 2;
// One long pier with a lit shopfront in the middle, a ringed planet behind it, and small ships going about their day.
function painter(canvas) {
  const g = canvas.getContext('2d'), still = document.createElement('canvas');
  let W = 0, H = 0, u = 1, stars = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function backdrop() {
    still.width = canvas.width; still.height = canvas.height;
    const c = still.getContext('2d'), sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0b1626'); sky.addColorStop(0.55, '#16304a'); sky.addColorStop(1, '#3a3550');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (const s of stars) { c.globalAlpha = s.a; c.fillStyle = '#f6efe2'; c.fillRect(s.x * W, s.y * H * 0.8, s.r * u, s.r * u); }
    c.globalAlpha = 1;
    const px = W * 0.78, py = H * 0.29, r = 118 * u;                   // planet, with its ring passing behind and in front
    const ring = (from, to) => { c.save(); c.translate(px, py); c.rotate(-0.34); c.scale(1, 0.24); for (const [k, w, col] of [[1.62, 20, '#ffc845'], [1.93, 9, '#ff9a6b']]) { c.beginPath(); c.arc(0, 0, r * k, from, to); c.lineWidth = w * u; c.strokeStyle = col; c.stroke(); } c.restore(); };
    ring(Math.PI, TAU);
    c.save(); c.beginPath(); c.arc(px, py, r, 0, TAU); c.clip(); c.fillStyle = '#d6336c'; c.fillRect(px - r, py - r, r * 2, r * 2);
    for (const [y, t, col] of [[-0.62, 0.2, '#ec7f6d'], [-0.18, 0.3, '#ff9a6b'], [0.34, 0.16, '#ec7f6d'], [0.66, 0.3, '#a81d50']]) { c.fillStyle = col; c.beginPath(); c.ellipse(px, py + y * r, r * 1.2, t * r, -0.34, 0, TAU); c.fill(); }
    c.fillStyle = '#0d1b2a66'; c.beginPath(); c.arc(px + r * 0.55, py + r * 0.35, r * 1.25, 0, TAU); c.rect(px + r * 3, py - r * 2, -r * 6, r * 4); c.fill('evenodd'); c.restore();
    ring(0, Math.PI);
  }
  const box = (x, y, w, hh, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, hh, r); g.fill(); };
  function station(t) {
    const base = H * 0.86, k = u, x0 = W * 0.44;
    box(-40, base, W + 80, H, 0, '#0a1420');
    box(-40, base - 12 * k, W + 80, 20 * k, 8 * k, '#24405a');
    for (let x = 20 * k; x < W; x += 74 * k) box(x, base + 16 * k, 34 * k, 7 * k, 3 * k, '#15293d');
    const pod = (x, w, hh, col, lit) => { box(x, base - 12 * k - hh, w, hh + 6 * k, 26 * k, col); box(x + 12 * k, base - hh, w - 24 * k, 9 * k, 4 * k, '#ffffff1c'); for (let i = 0; i < 3; i++) { const cx = x + w * (0.25 + i * 0.25), cy = base - hh * 0.5; g.fillStyle = '#0d1b2a'; g.beginPath(); g.arc(cx, cy, 17 * k, 0, TAU); g.fill(); g.fillStyle = lit[i] ? '#ffde8f' : '#24405a'; g.beginPath(); g.arc(cx, cy, 11 * k, 0, TAU); g.fill(); } };
    pod(x0 - 40 * k, 200 * k, 92 * k, '#3b5670', [1, 0, 1]);
    pod(x0 + 520 * k, 250 * k, 108 * k, '#3b5670', [0, 1, 1]);
    pod(x0 + 790 * k, 220 * k, 84 * k, '#2f4b66', [1, 1, 0]);
    const x = x0 + 150 * k, w = 380 * k, hh = 196 * k, y = base - 12 * k - hh;          // our shop
    box(x, y, w, hh + 8 * k, 44 * k, '#f6efe2'); box(x + 18 * k, y + 62 * k, w - 36 * k, hh - 60 * k, 18 * k, '#0d1b2a');
    const glow = g.createLinearGradient(0, y + 60 * k, 0, base); glow.addColorStop(0, '#ffe2a6'); glow.addColorStop(1, '#ffa677');
    box(x + 26 * k, y + 70 * k, w - 52 * k, hh - 82 * k, 12 * k, glow);
    for (let r = 0; r < 2; r++) { box(x + 40 * k, y + (112 + r * 38) * k, 120 * k, 6 * k, 2 * k, '#a35a36'); for (let i = 0; i < 7; i++) box(x + (44 + i * 16.500) * k, y + (90 + r * 38) * k, 12 * k, 22 * k, 3 * k, ['#ff7a3d', '#58d6b0', '#d6336c', '#3f6fd8'][(i + r) % 4]); }
    box(x + 178 * k, y + 78 * k, 66 * k, hh - 72 * k, 14 * k, '#0d1b2a55'); box(x + 262 * k, y + 142 * k, 84 * k, 42 * k, 8 * k, '#7a3b22'); box(x + 258 * k, y + 136 * k, 92 * k, 9 * k, 4 * k, '#f6efe2');
    for (let i = 0; i < 8; i++) { const sx = x + 10 * k + i * (w - 20 * k) / 8, sw = (w - 20 * k) / 8; g.fillStyle = i % 2 ? '#f6efe2' : '#ff7a3d'; g.beginPath(); g.moveTo(sx, y + 52 * k); g.lineTo(sx + sw, y + 52 * k); g.lineTo(sx + sw, y + 72 * k); g.arc(sx + sw / 2, y + 72 * k, sw / 2, 0, Math.PI); g.closePath(); g.fill(); }
    // A fan of three cards above the door is the shop sign.
    g.save(); g.translate(x + w / 2, y + 4 * k);
    for (const [a, col] of [[-0.38, '#58d6b0'], [0.38, '#d6336c'], [0, '#ffc845']]) { g.save(); g.rotate(a + Math.sin(t * 0.7) * 0.02); box(-25 * k, -78 * k, 50 * k, 72 * k, 9 * k, '#0d1b2a'); box(-20 * k, -73 * k, 40 * k, 62 * k, 6 * k, col); if (!a) { g.fillStyle = '#0d1b2a'; g.beginPath(); g.ellipse(0, -42 * k, 13 * k, 5 * k, -0.4, 0, TAU); g.fill(); g.beginPath(); g.arc(0, -42 * k, 8 * k, 0, TAU); g.fill(); } g.restore(); }
    g.restore();
    for (let i = 0; i < 9; i++) { const on = (Math.floor(t * 1.5) + i) % 3 !== 0; g.fillStyle = on ? '#ffc845' : '#7d5700'; g.beginPath(); g.arc(x + (46 + i * 36) * k, y + 34 * k, 4.500 * k, 0, TAU); g.fill(); }
  }
  function ship(t, i) {
    const dir = i % 2 ? -1 : 1, p = (t * (0.008 + i * 0.004) + i * 0.37) % 1.3 - 0.15, x = (dir > 0 ? p : 1 - p) * W, y = H * (0.16 + i * 0.13) + Math.sin(t * 0.5 + i * 2) * 5 * u, s = (0.5 + i * 0.22) * u;
    g.save(); g.translate(x, y); g.scale(dir * s, s);
    g.fillStyle = '#ffa67766'; g.beginPath(); g.ellipse(-52 - Math.sin(t * 9 + i) * 4, 4, 20, 5, 0, 0, TAU); g.fill();
    box(-42, -13, 84, 28, 13, ['#58d6b0', '#ffc845', '#f3a5bf'][i % 3]); box(10, -24, 26, 18, 8, '#f6efe2'); box(-34, 6, 66, 6, 3, '#0d1b2a44');
    for (let j = 0; j < 3; j++) { g.fillStyle = '#0d1b2a'; g.beginPath(); g.arc(-26 + j * 15, -1, 4, 0, TAU); g.fill(); }
    g.restore();
  }
  return {
    size() {
      const d = Math.min(2, devicePixelRatio || 1);
      W = canvas.width = Math.max(1, Math.round(canvas.clientWidth * d)); H = canvas.height = Math.max(1, Math.round(canvas.clientHeight * d));
      u = Math.min(W / 1500, H / 780); seed = 7;
      stars = Array.from({length: 170}, () => ({x: rnd(), y: rnd(), r: 1 + rnd() * 2.2, a: 0.25 + rnd() * 0.7}));
      backdrop();
    },
    draw(t) { g.drawImage(still, 0, 0); for (let i = 0; i < 3; i++) ship(t, i); station(t); const f = g.createLinearGradient(0, 0, W * 0.55, 0); f.addColorStop(0, '#0d1b2ae0'); f.addColorStop(1, '#0d1b2a00'); g.fillStyle = f; g.fillRect(0, 0, W * 0.55, H); },
  };
}

const IDEAS = ['Holo Harbor', 'Berth Nine Cards', 'The Loose Rivet', 'Quiet Orbit Cards', 'Pier Light Cards', 'Second Moon Singles'];
export function title({root, slots, settings}) {
  injectStyle();
  const layer = document.createElement('div');
  layer.className = 'hh';
  const page = document.createElement('div');
  page.className = 'hh-title';
  layer.append(page); root.append(layer);
  applyLook(settings, layer);
  const list = slots.map((s) => ({...s})), keeps = store.set('probe', '1');
  store.del('probe');
  return new Promise((done) => {
    let view = 'slots', slot = null, name = IDEAS[0], paste = '', pasted = null, error = '', sure = null, pic = null, raf = 0;
    const own = list.filter((s) => s.slot !== 'auto'), auto = list.find((s) => s.slot === 'auto' && !s.empty);
    const draw = () => render(page, h('canvas', {key: 'c', 'aria-hidden': 'true'}), h('div.left', {key: 'l'}, h('h1', null, 'Holo', h('br'), 'Harbor'), VIEWS[view]()));
    const show = (v) => { view = v; error = ''; sure = null; draw(); page.querySelector('[data-focus]')?.focus(); };
    const finish = (r) => { cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', onKey, true); layer.remove(); done(r); };
    const free = () => own.find((s) => s.empty)?.slot;

    // An autosave belongs to the slot its shop came from, so continuing it can never write over a different shop.
    function resume() {
      const state = loadGame('auto');
      if (!state) return;
      const home = own.find((s) => !s.empty && loadGame(s.slot)?.createdAt === state.createdAt)?.slot || free();
      if (home) finish({slot: home, action: 'load', shopName: state.shopName, state});
      else { pasted = state; show('where'); }
    }
    function start() { const n = name.trim().slice(0, 28); if (!n) { error = 'Give your shop a name first.'; draw(); return; } finish({slot, action: 'new', shopName: n}); }
    function bring() { try { pasted = importSave(paste); show('where'); } catch { error = 'That does not read as a Holo Harbor save. Copy the whole code and try again.'; draw(); } }
    function change(id, v) { settings[id] = v; applyLook(settings, layer); saveSettings(settings); draw(); }
    const row = (s) => h('div.row', {key: String(s.slot)}, h('button.slot.grow', {type: 'button', class: s.empty ? 'new' : '', onclick: () => { if (s.empty) { slot = s.slot; show('new'); } else finish({slot: s.slot, action: 'load', shopName: s.shopName}); }}, h('span.no', null, s.empty ? ic('plus', 1.2) : String(s.slot)),
      h('span', {style: {'min-width': 0}}, h('b.cut', {style: {display: 'block'}}, s.empty ? 'Start a new shop' : s.shopName), h('small', null, s.empty ? `Slot ${s.slot}` : slotText(s))), h('small', null, s.empty ? '' : when(s.savedAt))),
    !s.empty && btn('', () => { sure = s.slot; draw(); }, {ic: 'bin', cls: 'dark sq', aria: `Delete ${s.shopName}`}));
    const VIEWS = {
      slots: () => h('div.stack', {key: 'slots'},
        !keeps && h('p.legal', null, 'This browser is not keeping saves. Copy your save from the menu before you leave.'),
        h('div.slots', null, auto && h('button.slot', {key: 'auto', type: 'button', 'data-focus': true, onclick: resume}, h('span.no', null, ic('play', 1.2)), h('span', {style: {'min-width': 0}}, h('b.cut', {style: {display: 'block'}}, `Continue ${auto.shopName}`), h('small', null, `${slotText(auto)}, saved by itself`)), h('small', null, when(auto.savedAt))), own.map((s) => sure === s.slot
          ? h('div.sheet', {key: String(s.slot)}, h('span', null, h('b', null, s.shopName), ' will be gone for good.'), h('div.row', null, btn('Delete it', () => { deleteSave(s.slot); Object.keys(s).forEach((k) => k !== 'slot' && delete s[k]); s.empty = true; sure = null; draw(); }, {cls: 'bad small'}), btn('Keep it', () => { sure = null; draw(); }, {cls: 'small'}))) : row(s))),
        h('div.row.wrap', null, btn('Bring in a save', () => show('import'), {cls: 'dark small', ic: 'copy'}), btn('Settings', () => show('settings'), {cls: 'dark small', ic: 'gear'}))),
      new: () => h('div.sheet', {key: 'new'}, h('h3', null, 'Name your shop'), h('input', {type: 'text', maxlength: 28, value: name, 'aria-label': 'Shop name', 'data-focus': true, onfocus: (e) => e.target.select(), oninput: (e) => { name = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') start(); }}), error && h('p.sm.loss', {role: 'alert'}, error),
        h('div.row.wrap', null, btn('Open the doors', start, {cls: 'go'}), btn('Another idea', () => { name = IDEAS[(IDEAS.indexOf(name) + 1) % IDEAS.length]; draw(); }), btn('Back', () => show('slots'), {cls: 'small'}))),
      import: () => h('div.sheet', {key: 'import'}, h('h3', null, 'Bring in a save'), h('p.sm', null, 'Paste the code you copied from the menu.'), h('textarea', {rows: 5, value: paste, 'aria-label': 'Save code', 'data-focus': true, spellcheck: 'false', oninput: (e) => { paste = e.target.value; error = ''; draw(); }, style: {resize: 'none', 'word-break': 'break-all'}}), error && h('p.sm.loss', {role: 'alert'}, error),
        h('div.row', null, btn('Read it', bring, {cls: 'go', disabled: !paste.trim()}), btn('Back', () => show('slots')))),
      where: () => h('div.sheet', {key: 'where'}, h('h3.cut', null, pasted.shopName), h('p.sm', null, `${slotText(pasted)}. Pick the slot it should live in.`), own.map((s) => btn(s.empty ? `Slot ${s.slot}, empty` : sure === s.slot ? `Replace ${s.shopName} for good` : `Slot ${s.slot}, ${s.shopName}`, () => { if (s.empty || sure === s.slot) finish({slot: s.slot, action: 'load', shopName: pasted.shopName, state: pasted}); else { sure = s.slot; draw(); } }, {key: String(s.slot), cls: sure === s.slot ? 'bad' : ''})), btn('Back', () => show('slots'), {cls: 'small'})),
      settings: () => h('div.sheet', {key: 'settings', style: {'max-height': '62vh', overflow: 'auto'}}, settingsView(settings, change), btn('Done', () => show('slots'), {cls: 'go'})),
    };
    const size = () => { applyLook(settings, layer); pic.size(); };
    const onKey = (e) => { if (e.code === 'Escape' && view !== 'slots') { e.preventDefault(); show('slots'); } };
    draw();
    pic = painter(page.querySelector('canvas')); size();
    addEventListener('resize', size); addEventListener('keydown', onKey, true);
    const t0 = performance.now(), tick = (now) => { raf = requestAnimationFrame(tick); pic.draw(settings.reducedMotion ? 4 : 4 + (now - t0) / 1000); };
    raf = requestAnimationFrame(tick);
    page.querySelector('[data-focus]')?.focus?.({preventScroll: true});
  });
}
