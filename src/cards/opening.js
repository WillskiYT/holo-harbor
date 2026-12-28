// Opening a pack. Tear, slide, flip, count. The promise from open() says what the player wants next.
import * as THREE from 'three';
import {drawCard, packArt} from './face.js';
import {makeCardMesh, canvasTexture, tickFoil} from './foil.js';
import {backdrop, rays, particles, packMesh, TEAR} from './fx.js';
import {cardInfo, excitement, FINISHES, RARITIES} from '../data/cards.js';
import {CARD_SIZE} from '../data/furniture.js';
import {PRODUCT} from '../data/products.js';
import {SET} from '../data/sets.js';
import {fmt} from '../core/money.js';
import css from './opening.css';

const VIEW = 10, FOV = 30, CARD_H = CARD_SIZE[1], RATIO = CARD_SIZE[0] / CARD_SIZE[1], PACK = [4.1, 6.34];
const HOLD = [0, 0, 0, 0.9, 1.3, 1.8];                                        // seconds of build-up before a card this exciting turns
const LIGHT = ['#fff0d0', '#cfe6ff', '#b48cff', '#ffc845', '#ff6a3d', '#ffffff'];
const KIND = {drift: ['Drift pack', 'Every card shares one foil.'], supernova: ['Supernova pack', 'Every card is Solar or better.']};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const lightOf = (key) => LIGHT[Math.max(cardInfo(key).finish, excitement(key) >= 3 ? 3 : 0)];

export class PackOpening {
  constructor({renderer, bus, settings, host = document.body}) {
    this.renderer = renderer; this.bus = bus; this.settings = settings; this.active = false; this.stage = 'off';
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.1, 80); this.camera.position.z = VIEW / 2 / Math.tan(FOV * Math.PI / 360);
    this.back = backdrop(); this.rays = rays(); this.dust = particles(); this.rays.mesh.position.z = -1.5; this.scene.add(this.back.mesh, this.rays.mesh, this.dust.mesh);
    this.pointer = {x: 0, y: 0, down: false}; this.keysDown = new Set(); this.cards = []; this.jobs = []; this.time = 0; this.level = {now: 0, want: 0}; this.dim = {now: 0, want: 0};
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    if (!document.getElementById('rip-css')) { const s = el('style'); s.id = 'rip-css'; s.textContent = css; document.head.append(s); }
    this.hud = this.buildHud(host); this.resize(innerWidth, innerHeight);
  }

  // ---- Interface layer ----------------------------------------------------------------------------------------------------
  buildHud(host) {
    const root = el('div', 'rip'), h = {root}; root.hidden = true; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Pack opening');
    const top = el('div', 'top'), left = el('div'), sum = el('div', 'sum');
    left.append(h.title = el('h2'), h.sub = el('p')); sum.append(h.sumLabel = el('span', '', 'Pack value'), h.total = el('b')); top.append(left, sum);
    h.sum = sum; h.banner = el('div', 'banner'); h.label = el('div', 'label off'); h.tags = el('div'); h.hint = el('div', 'hint'); h.keys = el('div', 'keys'); h.grid = el('div', 'grid'); h.panel = el('div', 'panel'); h.live = el('div', 'sr'); h.live.setAttribute('aria-live', 'polite');
    root.append(h.grid, top, h.banner, h.label, h.tags, h.hint, h.keys, h.panel, h.live); host.append(root);
    return h;
  }
  button(label, cls, key, run) { const b = el('button', cls, label); b.type = 'button'; if (key) b.append(el('kbd', '', key)); b.onclick = (e) => { e.stopPropagation(); run(); }; return b; }
  hint(html, ...extra) { const h = this.hud.hint; h.className = 'hint'; h.replaceChildren(); h.hidden = !html; if (html) { const s = el('span'); s.innerHTML = html; h.append(s, ...extra); } }
  show(...names) { for (const n of ['sum', 'tags', 'hint', 'keys', 'grid', 'panel']) this.hud[n].hidden = !names.includes(n); }
  px(x, y) { return [(x / (VIEW * this.aspect) + 0.5) * this.w, (0.5 - y / VIEW) * this.h]; }

  // ---- Start and finish ---------------------------------------------------------------------------------------------------
  begin(productId) {
    this.product = PRODUCT[productId]; const set = SET[this.product.set];
    this.active = true; this.fast = !!this.settings.fastRip; this.time = 0; this.focus = -1; this.settled = 0; this.level.want = 0; this.dim.want = 0; this.dust.clear(); this.keysDown.clear(); this.pointer.down = false;
    this.back.u.uSet.value.set(set.colors[0]); this.back.u.uDeep.value.set(set.colors[2]);
    document.exitPointerLock?.(); document.activeElement?.blur?.();
    const h = this.hud; h.root.hidden = false; h.root.focus({preventScroll: true}); h.title.textContent = this.product.name; h.banner.className = 'banner'; h.label.className = 'label off'; h.tags.replaceChildren(); h.live.textContent = '';
    this.bus.emit('rip:start', {product: productId});
    return new Promise((resolve) => { this.resolve = resolve; });
  }
  finish(result) {
    if (!this.resolve) return;
    const done = this.resolve; this.resolve = null;
    // Wait for the key or click to pass, so it cannot also act on the shop underneath.
    setTimeout(() => { this.clear(); this.active = false; this.stage = 'off'; this.hud.root.hidden = true; done(result); }, 0);
  }
  clear() {
    for (const c of this.cards) if (c.mesh) { this.scene.remove(c.mesh); c.mesh.userData.dispose(); }
    this.cards = []; this.jobs = [];
    if (this.pack) { this.scene.remove(this.pack.group); this.pack.u.map.value.dispose(); this.pack.dispose(); this.pack = null; }
  }

  open({productId, keys, isNew = [], values = [], kind = 'normal', packsLeft = 0}) {
    const promise = this.begin(productId);
    this.kind = kind; this.left = packsLeft; this.total = values.reduce((a, b) => a + b, 0); this.shown = 0; this.i = 0; this.tear = 0; this.goal = 0; this.pull = null; this.auto = false; this.fall = 0;
    this.cards = keys.map((key, i) => this.newCard(key, {i, isNew: !!isNew[i], value: values[i] || 0}));
    this.top = Math.max(...keys.map(excitement));
    const p = this.pack = packMesh(canvasTexture(packArt(productId, 620, 620 * PACK[1] / PACK[0])), ...PACK);
    p.group.position.set(0, this.fast ? -3 : -9.5, 0); p.u.uLeakColor.value.set(this.top >= 5 ? '#ffb0e0' : this.top >= 4 ? '#ff7a4d' : this.top >= 3 ? '#ffc845' : '#fff0d0'); this.scene.add(p.group);
    this.jobs = this.cards.map((c) => () => this.build(c));                  // one card is drawn per frame while the pack is still shut
    this.hud.sub.textContent = packsLeft ? `${plural(packsLeft, 'pack')} left` : 'Last pack'; this.setTotal(0); this.setStage('tear');
    if (!this.fast) this.hint('Drag across the top to tear, or hold <kbd>Space</kbd>', this.button('Tear it for me', 'quiet', '', () => { this.auto = true; }));
    this.show(this.fast ? 'sum' : 'hint', 'sum');
    return promise;
  }
  newCard(key, extra = {}) { return {key, thrill: excitement(key), info: cardInfo(key), mesh: null, x: 0, y: 0, z: 0, s: 1, ry: Math.PI, rz: 0, rx: 0, to: {x: 0, y: 0, z: 0, s: 1, rz: 0}, turn: 0, k: 11, flipped: false, turning: null, vis: false, ...extra}; }
  build(c, w = 640) { if (c.mesh) return c; c.mesh = makeCardMesh(c.key, {w}); c.mesh.visible = false; this.scene.add(c.mesh); this.renderer.initTexture?.(c.mesh.userData.front.uniforms.map.value); return c; }
  setStage(s) { this.stage = s; this.t = 0; }
  setTotal(v) { this.shown = v; this.hud.total.textContent = fmt(v); }

  // ---- Input --------------------------------------------------------------------------------------------------------------
  handle(e) {
    if (!this.active || !this.resolve) return;
    const onButton = e.target instanceof Element && e.target.closest('.rip button');
    if (e.type.startsWith('pointer')) {
      const x = (e.clientX / this.w - 0.5) * VIEW * this.aspect, y = (0.5 - e.clientY / this.h) * VIEW, p = this.pointer;
      p.x = x; p.y = y;
      if (e.type === 'pointerdown') { if (onButton || (e.button ?? 0) !== 0) return; p.down = true; p.x0 = x; p.y0 = y; p.moved = false; this.press(); }
      else if (e.type === 'pointermove') { if (p.down) { if (Math.abs(x - p.x0) > 0.12) p.moved = true; this.drag(x - p.x0); } }
      else if (e.type === 'pointerup' && p.down) { p.down = false; this.release(x - p.x0); }
      return;
    }
    if (e.type === 'keyup') { this.keysDown.delete(e.code); return; }
    if (e.type !== 'keydown' || e.repeat || (onButton && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter'))) return;
    this.keysDown.add(e.code);
    const go = ['Space', 'Enter', 'NumpadEnter', 'ArrowRight', 'KeyE'].includes(e.code);
    if (this.stage === 'done') { if (go) this.finish(this.left ? 'next' : 'done'); else if (e.code === 'KeyR' && this.left > 1) this.finish('all'); else if (e.code === 'Escape') this.finish('done'); }
    else if (this.stage === 'sum') { if (go || e.code === 'Escape') this.finish('done'); }
    else if (this.stage === 'flip') { if (go) this.advance(); else if (e.code === 'Escape') this.skip(); }
    else if (this.stage === 'many') { if (go) this.hurry(); else if (e.code === 'Escape') this.finishMany(); }
    else if (this.stage === 'tear' && e.code === 'Escape') this.auto = true;
  }
  press() { if (this.stage === 'tear') { this.pull = {from: this.tear}; } }
  drag(dx) {
    if (this.stage === 'tear' && this.pull) {
      if (this.tear < 0.02 && Math.abs(dx) > 0.1) this.pack.u.uDir.value = Math.sign(dx);
      const d = Math.max(0, dx * this.pack.u.uDir.value) / (PACK[0] * this.fit);
      // Foil holds at first, gives a little, then runs.
      this.goal = Math.max(this.goal, this.pull.from + (d < 0.14 ? d * 0.3 : 0.042 + (d - 0.14) * 1.02));
    } else if (this.stage === 'flip') { const c = this.cards[this.i]; if (c && !c.flipped && !c.turning) c.turn = clamp(Math.abs(dx) / 3.4, 0, 0.45) * Math.sign(dx || 1); }
  }
  release(dx) {
    if (this.stage === 'tear') { if (!this.pointer.moved) { this.nudge = 1; } this.goal = Math.min(this.goal, this.tear + 0.05); this.pull = null; }
    else if (this.stage === 'flip') { const c = this.cards[this.i], turned = c && Math.abs(c.turn) > 0.16; if (this.pointer.moved && !turned) { if (c) c.turn = 0; return; } this.advance(Math.sign(dx) || 1); }
    else if (this.stage === 'many') this.hurry();
    else if (this.stage === 'done') { const n = this.under(); this.focus = this.focus >= 0 ? -1 : n; this.layoutDone(); }
  }
  under() { return this.cards.findIndex((c) => Math.abs(this.pointer.x - c.to.x) < c.to.s * CARD_H * RATIO / 2 && Math.abs(this.pointer.y - c.to.y) < c.to.s * CARD_H / 2); }

  // ---- Tear ---------------------------------------------------------------------------------------------------------------
  breakOpen() {
    this.setStage('slide'); this.tear = 1; this.pack.u.uTear.value = 1.15; this.bus.emit('rip:tear', {product: this.product.id});
    this.hint(''); const y = this.pack.group.position.y + PACK[1] * (TEAR - 0.5) * this.fit, n = this.calm.matches ? 12 : 46 + this.top * 14, cols = [...SET[this.product.set].colors.slice(0, 2), '#ffffff', LIGHT[Math.min(5, this.top)]];
    for (let i = 0; i < n; i++) { const a = Math.PI * (0.1 + 0.8 * Math.random()), v = 2 + Math.random() * 5; this.dust.add({x: (Math.random() - 0.5) * PACK[0] * this.fit, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: 5, life: 0.6 + Math.random() * 0.8, size: 0.12 + Math.random() * 0.28, spin: (Math.random() - 0.5) * 5, color: cols[i % 4]}); }
    while (this.jobs.length) this.jobs.shift()();
    this.pack.group.position.z = 0.9; this.pack.back.visible = false;          // the cards now sit clear behind the front sheet
    this.cards.forEach((c, i) => { c.vis = true; c.x = this.pack.group.position.x; c.y = this.pack.group.position.y - 0.25; c.z = -0.1 - i * 0.012; c.s = this.fit * PACK[1] * 0.86 / CARD_H; c.to = {x: c.x, y: c.y, z: c.z, s: c.s, rz: 0}; });
    if (KIND[this.kind]) { const b = this.hud.banner; b.replaceChildren(el('b', '', KIND[this.kind][0]), el('span', '', KIND[this.kind][1])); b.className = 'banner on'; this.hud.live.textContent = KIND[this.kind].join('. '); }
  }

  // ---- Layouts ------------------------------------------------------------------------------------------------------------
  slot(i, n = this.cards.length) { const gap = Math.min(1.25, (VIEW * this.aspect - 0.8) / n), s = Math.min(1.42, (gap - 0.12) / RATIO); return {x: (i - (n - 1) / 2) * gap, y: -4.08, z: 0, s: s / CARD_H, rz: 0}; }
  get mainAt() { const s = Math.min(5.3, (VIEW * this.aspect - 0.8) / RATIO); return {x: 0, y: this.aspect < 1 ? 0.55 : 0.92, z: 0.4, s: s / CARD_H, rz: 0}; }
  layoutDeck() {
    const m = this.mainAt;
    this.cards.forEach((c, i) => {
      if (i < this.i) c.to = this.slot(i);
      else { const j = i - this.i; c.to = j ? {x: m.x + j * 0.13, y: m.y - j * 0.05, z: m.z - 0.2 - j * 0.12, s: m.s * 0.97, rz: -0.018 * j} : {...m}; }
    });
  }
  grid(n) {
    let best = null; const W = VIEW * this.aspect - 0.9, top = this.h < 620 ? 3.4 : 3.75, H = top + 3.55;
    for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), s = Math.min((W - (cols - 1) * 0.28) / cols / RATIO, H / rows - 0.72, 4.4); if (!best || s > best.s) best = {cols, rows, s}; }
    const {cols, rows, s} = best, cw = s * RATIO + 0.28, ch = s + 0.72, y0 = top - (H - rows * ch) / 2 - s / 2;
    return (i) => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols; return {x: (i % cols - (inRow - 1) / 2) * cw, y: y0 - r * ch, z: 0, s: s / CARD_H, rz: 0}; };
  }
  layoutDone() {
    const at = this.grid(this.cards.length);
    this.cards.forEach((c, i) => { c.to = at(i); if (i === this.focus) { const m = this.mainAt; c.to = {...m, y: 0.2, z: 1.5}; } });
    this.hud.tags.style.opacity = this.focus >= 0 ? 0.15 : 1; this.placeTags();
  }
  placeTags() {
    const best = Math.max(...this.cards.map((c) => c.value)), at = this.stage === 'done' || this.stage === 'count' ? this.grid(this.cards.length) : null;
    this.cards.forEach((c, i) => {
      if (!c.flipped || !c.counted) return;
      if (!c.tag) { c.tag = el('div', 'tag'); c.tag.append(el('span', '', fmt(c.value))); if (c.isNew) c.tag.append(el('span', 'new', 'New')); this.hud.tags.append(c.tag); }
      const t = at ? at(i) : this.slot(i), [x, y] = this.px(t.x, t.y + (at ? -1 : 1) * (t.s * CARD_H / 2 + 0.06)); c.tag.className = `tag${this.stage === 'done' && c.value === best ? ' prize' : ''}`;
      c.tag.style.left = `${x}px`; c.tag.style.top = at ? `${y}px` : ''; c.tag.style.bottom = at ? '' : `${this.h - y}px`; c.tag.style.flexDirection = at ? 'row' : 'column-reverse'; c.tag.style.fontSize = at ? '1.05rem' : '.85rem'; c.tag.style.gap = at ? '.45rem' : '.15rem';
    });
  }
  sayCard(c, y) {
    const l = this.hud.label, f = c.info.finish, h = el('h3', '', c.info.name), rare = RARITIES.find((r) => r.id === c.info.rarity).name, p = el('p', '', `${rare}${f ? `, ${FINISHES[f].name} finish` : ''}  `);
    if (c.isNew) h.append(el('span', 'new', 'New')); p.append(el('span', 'v', fmt(c.value))); l.replaceChildren(h, p); l.style.top = `${this.px(0, y)[1]}px`; l.className = 'label';
    this.hud.live.textContent = `${c.info.name}, ${rare}, ${FINISHES[f].name}, ${fmt(c.value)}${c.isNew ? ', new' : ''}`;
  }

  // ---- Flip ---------------------------------------------------------------------------------------------------------------
  advance(dir = 1) {
    const c = this.cards[this.i]; if (!c) return;
    if (c.turning) { if (c.turning.hold > 0.12) c.turning.hold = 0.12; return; }        // a second press cuts the build-up short
    if (!c.flipped) return this.flip(c, dir);
    this.i++; this.hud.hint.className = 'hint corner'; this.hud.banner.className = 'banner'; this.hud.label.className = 'label off'; this.level.want = 0; this.dim.want = 0; this.layoutDeck(); this.placeTags();
    if (this.i >= this.cards.length) return this.results();
    const n = this.cards[this.i]; n.turning = {hold: 0.13 + HOLD[n.thrill], t: 0, dir}; this.brace(n);
  }
  flip(c, dir = 1, wait = 0) { c.turning = {hold: wait + (this.fast ? (c.thrill >= 4 ? 0.35 : 0) : HOLD[c.thrill]), t: 0, dir}; if (!this.fast) this.brace(c); }
  brace(c) { if (c.thrill >= 3) { this.aim(c); this.level.want = 0.22 + (c.thrill - 3) * 0.1; this.dim.want = 0.35 + (c.thrill - 3) * 0.2; } }
  aim(c) { this.rays.u.uColor.value.set(lightOf(c.key)); this.rays.u.uRainbow.value = c.info.finish === 5 ? 1 : 0; this.rayCard = c; }
  reveal(c) {                                                                // the moment the face comes into view
    c.flipped = true; this.bus.emit('rip:flip', {key: c.key, excitement: c.thrill});
    if (c.thrill >= 3 && (!this.fast || c.thrill >= 4)) { this.aim(c); this.level.want = [0, 0, 0, 0.5, 0.75, 1][c.thrill]; if (this.fast) this.settled = Math.min(this.settled, -0.3); }
    const n = Math.round([0, 6, 16, 54, 110, 190][c.thrill] * (this.calm.matches ? 0.25 : this.fast ? 0.5 : 1)), size = c.s * CARD_H, col = lightOf(c.key), rain = ['#ff7ab0', '#ffe066', '#7af0c0', '#7ac8ff', '#c79bff'];
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (1.4 + Math.random() * 3.2) * (0.7 + c.thrill * 0.22) * (size / 5); this.dust.add({x: c.x + Math.cos(a) * size * RATIO * 0.5, y: c.y + Math.sin(a) * size * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: 0.8, life: 0.9 + Math.random() * 1.3, size: (0.1 + Math.random() * 0.34) * (0.5 + size / 10), spin: (Math.random() - 0.5) * 3, color: c.info.finish === 5 ? rain[i % 5] : i % 3 ? col : '#ffffff'}); }
  }
  skip() { this.cards.forEach((c, i) => { if (!c.flipped) this.flipNow(c, (i - this.i) * 0.07); }); this.i = this.cards.length; this.hud.label.className = 'label off'; this.results(); }
  flipNow(c, wait) { if (c.turning) c.turning.hold = Math.min(c.turning.hold, wait); else c.turning = {hold: wait, t: 0, dir: 1}; }
  results() {
    this.setStage('count'); this.hud.banner.className = 'banner'; this.settled = 0; this.focus = -1; this.level.want = 0; this.dim.want = 0; this.hint(''); this.layoutDone(); this.show('sum', 'tags');
  }
  done() {
    this.setStage('done'); this.setTotal(this.total); this.layoutDone(); this.level.want = Math.min(this.level.want, 0.25);
    const keys = this.cards.map((c) => c.key), fresh = this.cards.filter((c) => c.isNew).length, k = this.hud.keys, n = this.left;
    this.hud.live.textContent = `Pack value ${fmt(this.total)}. ${plural(fresh, 'new card')}.`; this.hud.sub.textContent = `${fresh ? `${plural(fresh, 'new card')}. ` : ''}${n ? `${plural(n, 'pack')} left` : 'Last pack'}`;
    k.replaceChildren(...(n ? [this.button('Next pack', 'go', 'Space', () => this.finish('next'))] : []), ...(n > 1 ? [this.button(`Rip the other ${n}`, '', 'R', () => this.finish('all'))] : []), this.button(n ? 'Stop here' : 'Done', n ? 'quiet' : 'go', n ? 'Esc' : 'Space', () => this.finish('done')));
    this.show('sum', 'tags', 'keys'); this.bus.emit('rip:done', {keys, total: this.total});
  }

  // ---- A whole carton -----------------------------------------------------------------------------------------------------
  openMany({productId, packs}) {
    const promise = this.begin(productId), n = packs.length, h = this.hud;
    this.packs = packs; this.at = 0; this.wait = 0.2; this.total = 0; this.queue = []; this.cards = []; this.all = packs.flatMap((p) => p.keys.map((key, i) => ({key, value: p.values[i], isNew: p.isNew[i]})));
    h.title.textContent = `${this.product.name} x ${n}`; h.sub.textContent = `Pack 0 of ${n}`; h.sumLabel.textContent = 'Total value'; this.setTotal(0); h.grid.replaceChildren(); h.grid.className = 'grid'; this.sizeGrid();
    this.setStage('many'); this.hint('<kbd>Space</kbd> to hurry', this.button('Show the total', 'quiet', 'Esc', () => this.finishMany())); this.show('sum', 'grid', 'hint');
    return promise;
  }
  sizeGrid() {
    const n = this.all.length, W = this.w - 48, H = this.h - 175; let best = {s: 0};
    for (let cols = 7; cols <= Math.max(7, n); cols += 7) { const s = Math.min(W / cols - 5, (H / Math.ceil(n / cols) - 5) / 1.4, 120); if (s > best.s) best = {s, cols}; }
    this.cell = Math.max(14, Math.floor(best.s)); this.hud.grid.style.gridTemplateColumns = `repeat(${best.cols},${this.cell}px)`; this.hud.grid.style.gap = '5px';
  }
  dealPack() {
    const p = this.packs[this.at++], dpr = Math.min(2, devicePixelRatio || 1); this.bus.emit('rip:tear', {product: this.product.id});
    p.keys.forEach((key, i) => {
      const cell = el('i', `${p.isNew[i] ? 'fresh' : ''}${excitement(key) >= 3 ? ' hit' : ''}`), src = drawCard(key, {w: Math.round(this.cell * dpr)}), cv = el('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); cell.style.animationDelay = `${i * 0.025}s`; cell.append(cv); this.hud.grid.append(cell);
      if (excitement(key) >= 4 || cardInfo(key).finish >= 3) this.queue.push(this.newCard(key, {value: p.values[i], isNew: p.isNew[i]}));
    });
    this.setTotal(this.total += p.values.reduce((a, b) => a + b, 0)); this.hud.sub.textContent = `Pack ${this.at} of ${this.packs.length}`; this.wait = this.fast ? 0.14 : 0.3;
  }
  spotlight(c) {
    this.build(c); this.cards = [c]; const m = this.mainAt; Object.assign(c, {vis: true, x: 0, y: -8, z: 1, s: m.s, ry: Math.PI, linger: this.fast ? 0.9 : 2.2}); c.to = {...m, y: 0.7}; this.hud.grid.classList.add('dim'); this.fastSave = this.fast; this.flip(c, 1, 0.35); this.brace(c);
  }
  dropSpot() { for (const c of this.cards) { this.scene.remove(c.mesh); c.mesh.userData.dispose(); } this.cards = []; this.level.want = 0; this.dim.want = 0; this.hud.label.className = 'label off'; this.hud.grid.classList.remove('dim'); this.wait = 0.15; }
  hurry() { const c = this.cards[0]; if (!c) { this.wait = 0; return; } if (c.turning) c.turning.hold = Math.min(c.turning.hold, 0.1); else c.linger = 0; }
  updateMany(dt) {
    const c = this.cards[0];
    if (c) { if (c.flipped && !c.turning) { if (!c.said) { c.said = true; this.sayCard(c, -2.15); } if ((c.linger -= dt) < 0) this.dropSpot(); } return; }
    if ((this.wait -= dt) > 0) return;
    if (this.queue.length) this.spotlight(this.queue.shift()); else if (this.at < this.packs.length) this.dealPack(); else this.finishMany();
  }
  finishMany() {
    if (this.stage !== 'many') return; this.dropSpot(); this.queue = []; this.setStage('sum'); this.hint('');
    const all = this.all, total = all.reduce((a, c) => a + c.value, 0), n = this.packs.length, h = this.hud, best = [...all].sort((a, b) => b.value - a.value).slice(0, 6), facts = el('div', 'facts'), row = el('div', 'best'), keys = el('div', 'keys');
    for (const [v, t] of [[fmt(total), 'total value'], [fmt(Math.round(total / n)), 'average pack'], [String(all.filter((c) => c.isNew).length), 'new cards'], [String(all.filter((c) => cardInfo(c.key).finish).length), 'foils']]) { const d = el('div'); d.append(el('b', '', v), el('span', '', t)); facts.append(d); }
    for (const c of best) { const d = el('div'), src = drawCard(c.key, {w: 280}), cv = el('canvas'), i = cardInfo(c.key); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); d.append(cv, el('b', '', i.name), el('span', '', `${FINISHES[i.finish].name}, ${fmt(c.value)}`)); if (c.isNew) d.append(el('span', 'new', 'New')); row.append(d); }
    keys.append(this.button('Done', 'go', 'Space', () => this.finish('done')));
    h.panel.replaceChildren(el('h2', '', `${plural(n, 'pack')} ripped`), facts, row, keys); this.show('grid', 'panel'); h.grid.classList.add('dim'); h.live.textContent = `${plural(n, 'pack')} ripped. Total value ${fmt(total)}.`;
    this.bus.emit('rip:done', {keys: all.map((c) => c.key), total});
  }

  // ---- Frame --------------------------------------------------------------------------------------------------------------
  resize(w, h) {
    this.w = Math.max(1, w); this.h = Math.max(1, h); this.aspect = this.w / this.h; this.camera.aspect = this.aspect; this.camera.updateProjectionMatrix(); this.back.u.uAspect.value = this.aspect; this.fit = Math.min(1, (VIEW * this.aspect - 0.9) / PACK[0]);
    if (this.stage === 'flip') { this.layoutDeck(); this.placeTags(); } else if (this.stage === 'done' || this.stage === 'count') this.layoutDone(); else if (this.stage === 'many') this.sizeGrid();
  }
  update(dt) {
    if (!this.active) return;
    this.time += dt; this.t += dt; tickFoil(dt);
    if (this.jobs.length && this.t > 0.05) this.jobs.shift()();
    if (this.stage === 'tear') this.updateTear(dt);
    else if (this.stage === 'slide') this.updateSlide(dt);
    else if (this.stage === 'many') this.updateMany(dt);
    else if (this.stage === 'count') this.updateCount(dt);
    this.updateCards(dt); this.updateLight(dt); this.dust.update(dt); this.back.u.uTime.value = this.rays.u.uTime.value = this.time;
  }
  updateTear(dt) {
    const p = this.pack, g = p.group, k = 1 - Math.exp(-(this.fast ? 16 : 7) * dt), u = p.u;
    if (this.fast && this.t > 0.18) this.auto = true;
    const held = this.keysDown.has('Space') || this.keysDown.has('Enter') || this.keysDown.has('KeyE');
    if (held) this.goal += dt * (this.fast ? 6 : 0.95); else if (this.auto) this.goal += dt * (this.fast ? 6.5 : 1.5);
    const catchy = 0.45 + 0.9 * Math.abs(Math.sin(this.tear * 21) * Math.cos(this.tear * 47 + 1)), before = this.tear;
    this.tear += (Math.min(1, this.goal) - this.tear) * (1 - Math.exp(-14 * catchy * dt)); u.uTear.value = this.tear;
    this.nudge = Math.max(0, (this.nudge || 0) - dt * 3);
    const tug = this.pull && this.pointer.down ? clamp((this.pointer.x - this.pointer.x0) / 4, -1, 1) : 0, px = clamp(this.pointer.x / 8, -1, 1), py = clamp(this.pointer.y / 5, -1, 1);
    g.position.y += ((this.fast ? 0 : 0.25) + Math.sin(this.time * 1.6) * 0.05 + this.nudge * 0.12 - g.position.y) * k; g.position.x += (tug * 0.35 - g.position.x) * k; g.scale.setScalar(this.fit);
    g.rotation.set(-py * 0.16, px * 0.3 + tug * 0.12, -tug * 0.06 + Math.sin(this.time * 1.1) * 0.012); u.uLean.value.set(px + tug * 0.4, py); u.uLeak.value += ((this.top >= 3 ? 0.9 : 0.3) * clamp(this.tear * 2) - u.uLeak.value) * k;
    const moved = this.tear - before; if (moved > 0.002 && !this.calm.matches) { const s = u.uDir.value, x = g.position.x + s * (this.tear - 0.5) * PACK[0] * this.fit, y = g.position.y + (TEAR - 0.5) * PACK[1] * this.fit; for (let i = 0; i < Math.min(4, moved * 130); i++) this.dust.add({x, y, vx: s * Math.random() * 2, vy: 1 + Math.random() * 3, fall: 6, life: 0.4 + Math.random() * 0.4, size: 0.08 + Math.random() * 0.16, color: i % 2 ? '#ffffff' : SET[this.product.set].colors[1]}); }
    if (this.tear > 0.7) this.breakOpen();
  }
  updateSlide(dt) {
    const p = this.pack, g = p.group, f = this.fast ? 2.4 : 1, t = this.t * f;
    p.strip.position.x += p.u.uDir.value * dt * 7 * f; p.strip.position.y += dt * (5 - t * 9) * f; p.strip.rotation.z -= p.u.uDir.value * dt * 2.4 * f; p.u.uLeak.value *= Math.exp(-2 * dt);
    if (t > 0.22) { this.fall += dt * 34 * f * f; g.position.y -= this.fall * dt; g.rotation.z += dt * 0.12; }
    if (t > 0.26 && !this.dealt) { this.dealt = true; for (const c of this.cards) c.k = this.fast ? 18 : 8; if (this.fast) { this.results(); this.cards.forEach((c, i) => this.flip(c, 1, 0.12 + i * 0.085)); this.slideOut = true; } else this.layoutDeck(); }
    if (!this.fast && t > 0.95) { this.setStage('flip'); this.dealt = false; this.hint('Click, drag or press <kbd>Space</kbd> to flip', this.button('Flip all', 'quiet', 'Esc', () => this.skip())); this.show('sum', 'tags', 'hint'); for (const c of this.cards) c.k = 11; }
  }
  updateCount(dt) {
    if (this.slideOut) { const g = this.pack.group; this.fall += dt * 180; g.position.y -= this.fall * dt; if (g.position.y < -14) { this.slideOut = this.dealt = false; g.visible = false; } }
    if (this.cards.every((c) => c.flipped && !c.turning)) { this.settled += dt; if (this.settled > (this.fast ? 0.1 : 0.35)) this.done(); }
  }
  updateCards(dt) {
    const p = this.pointer, hover = this.stage === 'done' && this.focus < 0 ? this.under() : this.focus;
    this.cards.forEach((c, i) => {
      if (!c.mesh) return;
      const k = 1 - Math.exp(-c.k * dt), t = c.to, up = this.stage === 'done' && i === hover && this.focus < 0, main = i === this.i && this.stage === 'flip' || i === this.focus || this.stage === 'many';
      c.x += (t.x - c.x) * k; c.y += (t.y + (up ? 0.12 : 0) - c.y) * k; c.z += (t.z + (up ? 0.6 : 0) - c.z) * k; c.s += (t.s * (up ? 1.05 : 1) - c.s) * k; c.rz += (t.rz - c.rz) * k;
      let turn = c.flipped ? 1 : Math.abs(c.turn), dir = c.turning?.dir || Math.sign(c.turn) || 1, shake = 0, lift = 0;
      if (c.turning) {
        const q = c.turning; c.from ??= Math.abs(c.turn);
        if (q.hold > 0) { q.hold -= dt; if (c.thrill >= 3 && !this.fast) { const w = clamp(1 - q.hold / HOLD[c.thrill]); shake = Math.sin(this.time * 9) * 0.02 * w; lift = w * 0.35; this.gather(c, dt, w); } turn = c.from; }
        else { const T = this.fast ? 0.24 : c.thrill >= 3 ? 0.62 : 0.34; q.t += dt; const e = ease(clamp(q.t / T)); turn = c.from + (1 - c.from) * e; lift = Math.sin(turn * Math.PI) * c.s * CARD_H * RATIO * 0.54; if (!c.flipped && turn >= 0.5) this.reveal(c); if (q.t >= T) { c.turning = null; c.turn = 0; this.landed(c, i); } }
      }
      const near = main || up, dx = clamp((p.x - c.x) / 5, -1, 1), dy = clamp((p.y - c.y) / 5, -1, 1), amt = near ? 0.34 : 0.1; c.tx = (c.tx || 0) + ((c.flipped ? dx * amt : dx * amt * 0.5) - (c.tx || 0)) * k; c.ty = (c.ty || 0) + (dy * amt - (c.ty || 0)) * k;
      const m = c.mesh; m.visible = c.vis; m.position.set(c.x, c.y, c.z + lift); m.scale.setScalar(c.s); m.rotation.set(-c.ty, dir * Math.PI * (1 - turn) * -1 + c.tx, c.rz + shake);
      m.userData.setTilt(dx * 0.35 + Math.sin(this.time * 0.6 + i) * 0.06, dy * 0.35);
    });
  }
  landed(c, i) {
    c.counted = true; if (this.stage === 'flip') { this.setTotal(this.shown + c.value); if (this.cards[this.i] === c) this.sayCard(c, this.mainAt.y - this.mainAt.s * CARD_H / 2 - 0.25); }
    else if (this.stage === 'count') { this.setTotal(this.cards.reduce((a, x) => a + (x.counted ? x.value : 0), 0)); this.placeTags(); }
  }
  gather(c, dt, w) {                                                         // light drawn in towards the card before it turns
    this.owed = (this.owed || 0) + dt * (this.calm.matches ? 8 : 26 + c.thrill * 12) * w; const col = lightOf(c.key), H = c.s * CARD_H;
    while (this.owed > 1) { this.owed--; const a = Math.random() * Math.PI * 2, r = H * (0.8 + Math.random() * 0.5), life = 0.75; this.dust.add({x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.15, vy: -Math.sin(a) * r * 1.15, drag: 0.4, life, size: 0.12 + Math.random() * 0.2, color: Math.random() < 0.7 ? col : '#ffffff', z: 0.2}); }
  }
  updateLight(dt) {
    const step = (o, up, down) => { o.now += clamp(o.want - o.now, -down * dt, up * dt); return o.now; };
    this.rays.u.uLevel.value = step(this.level, 1.1, 0.8); this.back.u.uDim.value = step(this.dim, 0.7, 0.9);
    const c = this.rayCard, m = this.rays.mesh; m.visible = this.level.now > 0.004; if (c?.mesh) { m.position.set(c.x, c.y, -1.5); m.scale.setScalar(Math.max(4, c.s * CARD_H * 3.1)); }
    this.dust.u.uScale.value = this.renderer.getDrawingBufferSize(this.buf ||= new THREE.Vector2()).y / VIEW;
  }
  render() { if (this.active) this.renderer.render(this.scene, this.camera); }
}
