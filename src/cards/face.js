// The card itself: an observation dome for the art, a docking port for the element, planets for the phase,
// a dial for power and a hull plate for guard. Drawn in 500 x 700 units at any size.
import {INK, CREAM, mix, alpha, dark, light, makeCanvas} from './pen.js';
import {creature} from './creature.js';
import {paintScene} from './scenes.js';
import {ELEMENT, elementMark, rarityMark, setMark} from './marks.js';
import {cardInfo, duelStats, FINISHES, setName, SPECIES} from '../data/cards.js';
import {createRng, hash} from '../core/rng.js';
import {PRODUCT} from '../data/products.js';
import {SET} from '../data/sets.js';

const TAU = Math.PI * 2, W = 500, HGT = 700, HEAD = 'Unbounded, system-ui, sans-serif', BODY = '"Red Hat Text", system-ui, sans-serif';

// Least recently used canvases go first once the total pixel count passes the limit.
export function lru(maxPixels) {
  const map = new Map(); let total = 0;
  return {
    get(id) { const c = map.get(id); if (c) { map.delete(id); map.set(id, c); } return c; },
    set(id, c) { map.set(id, c); total += c.width * c.height; for (const [k, v] of map) { if (total <= maxPixels || map.size < 2) break; map.delete(k); total -= v.width * v.height; } return c; },
    clear() { map.clear(); total = 0; },
  };
}
const cards = lru(26e6), backs = lru(4e6), packs = lru(8e6), masks = lru(2e6);

// Text drawn before the fonts arrive would be cached in the wrong face, so the caches are dropped once they do.
export const fontsReady = Promise.all(['700 20px Unbounded', '400 20px "Red Hat Text"', '600 20px "Red Hat Text"'].map((f) => document.fonts.load(f, 'Aa1'))).then(() => { for (const c of [cards, backs, packs]) c.clear(); }, () => {});

const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
function text(c, str, x, y, {font = BODY, weight = 400, size = 20, max = 400, color = INK, align = 'left', min = 9} = {}) {
  c.font = `${weight} ${size}px ${font}`;
  const w = c.measureText(str).width; if (w > max) { size = Math.max(min, size * max / w); c.font = `${weight} ${size}px ${font}`; }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(str, x, y);
  return size;
}
function wrap(c, str, max, size, weight = 400) {
  c.font = `${weight} ${size}px ${BODY}`;
  const lines = ['']; for (const word of str.split(' ')) { const t = lines.at(-1) ? `${lines.at(-1)} ${word}` : word; if (c.measureText(t).width > max && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = t; }
  if (lines.length === 2 && lines[1].split(' ').length === 1) {                // no single word on the last line
    const a = lines[0].split(' '); if (a.length > 2) { lines[1] = `${a.pop()} ${lines[1]}`; lines[0] = a.join(' '); }
  }
  return lines;
}
const star = (c, x, y, r, col, q = 0.26, n = 4) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r * q : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.fill(); };
const grad = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };

// ---- Finishes -------------------------------------------------------------------------------------------------------------
const STYLE = [
  {frame: (c, el) => mix(CREAM, el, 0.10), panel: '#fffaf0', ink: INK, line: (el) => el},
  {frame: (c) => grad(c, 0, 0, 500, 700, ['#f4fbff', '#c3d4e6', '#ffd9ea', '#d2fbea', '#c9d2f4', '#fdfdff', '#b9cadf']), panel: '#f7fbff', ink: INK, line: () => '#8ba4c4'},
  {frame: (c) => grad(c, 0, 700, 500, 0, ['#2a1566', '#6a35c9', '#c04fc4', '#5a3fd0', '#241256']), panel: '#ece3ff', ink: '#1d1046', line: () => '#c9a5ff'},
  {frame: (c) => grad(c, 0, 0, 500, 700, ['#ffe79a', '#f0a81e', '#fff3c0', '#e08f12', '#ffd95e', '#c97a0c']), panel: '#fff3cf', ink: '#3d2204', line: () => '#b26a08'},
  {frame: () => '#0a0911', panel: '#17131f', ink: '#ffe9d6', line: () => '#ff7a3d'},
  {frame: () => INK, panel: null, ink: '#ffffff', line: () => '#ffffff'},
];
// What a finish does to the picture behind the creature.
function finishArt(c, finish, x, y, w, h, cx, cy, rng) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (finish === 1) {
    c.globalAlpha = 0.5; const cols = ['#ff9ac8', '#ffe28a', '#8ff0c8', '#8fd0ff', '#c9a5ff'];
    for (let i = -5; i < 14; i++) { c.fillStyle = cols[((i % 5) + 5) % 5]; const u = x + i * w * 0.115; c.beginPath(); c.moveTo(u, y); c.lineTo(u + w * 0.05, y); c.lineTo(u + w * 0.05 - h * 0.45, y + h); c.lineTo(u - h * 0.45, y + h); c.fill(); }
    c.globalAlpha = 0.8; for (let i = 0; i < 16; i++) star(c, x + rng() * w, y + rng() * h * 0.8, 5 + rng() * 8, '#ffffff');
  } else if (finish === 2) {
    c.globalAlpha = 0.62; c.fillStyle = '#2b1568'; c.fillRect(x, y, w, h);
    for (let i = 0; i < 15; i++) { const u = x + rng() * w, v = y + rng() * h, r = w * (0.12 + rng() * 0.2), g = c.createRadialGradient(u, v, 0, u, v, r), col = ['#ff6fc4', '#8f5bff', '#4fc3ff', '#ff9a7a'][i % 4]; g.addColorStop(0, alpha(col, 0.95)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x, y, w, h); }
    c.globalAlpha = 0.95; for (let i = 0; i < 46; i++) { const s = rng() ** 3; star(c, x + rng() * w, y + rng() * h, 2 + s * 12, i % 5 ? '#ffffff' : '#ffe9a3'); }
  } else if (finish === 3) {
    c.globalAlpha = 0.72; c.fillStyle = grad(c, 0, y, 0, y + h, ['#ffb21e', '#ffdf73']); c.fillRect(x, y, w, h); c.globalAlpha = 0.9;
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, d = TAU / 80; c.fillStyle = i % 2 ? '#fff0b0' : '#f28c1a'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - d) * w * 1.3, cy + Math.sin(a - d) * w * 1.3); c.lineTo(cx + Math.cos(a + d) * w * 1.3, cy + Math.sin(a + d) * w * 1.3); c.fill(); }
    c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(cx, cy, w * 0.36, 0, TAU); c.fill(); c.strokeStyle = '#d97a10'; c.lineWidth = 5; c.stroke();
  } else if (finish === 4) {
    c.globalAlpha = 0.86; c.fillStyle = '#0b0914'; c.fillRect(x, y, w, h); c.globalAlpha = 1;
    const r = w * 0.4, g = c.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.75); g.addColorStop(0, '#fff2d6'); g.addColorStop(0.08, '#ff9a3d'); g.addColorStop(0.3, alpha('#e2392f', 0.75)); g.addColorStop(1, alpha('#5a1030', 0)); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = alpha('#ffc27a', 0.5); c.lineWidth = 3; for (let i = 0; i < 34; i++) { const a = rng() * TAU, l = r * (1.1 + rng() * 0.5); c.beginPath(); c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); c.stroke(); }
    const core = c.createRadialGradient(cx, cy, 0, cx, cy, r); core.addColorStop(0, '#a8566a'); core.addColorStop(0.62, '#5b2c4c'); core.addColorStop(1, '#1b1626'); c.fillStyle = core; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = '#fff2d6'; c.lineWidth = 4; c.stroke();
    star(c, cx + r * 0.72, cy - r * 0.7, 34, '#ffffff', 0.12);
  } else if (finish === 5) {
    const cols = ['#ff5f8f', '#ff9a4d', '#ffe066', '#6fe8a8', '#5bc8ff', '#a57bff'], n = 36;
    c.globalAlpha = 0.6; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, d = TAU / n; c.fillStyle = cols[i % 6]; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * h * 1.2, cy + Math.sin(a) * h * 1.2); c.lineTo(cx + Math.cos(a + d) * h * 1.2, cy + Math.sin(a + d) * h * 1.2); c.fill(); }
    c.globalAlpha = 0.75; for (let i = 0; i < 26; i++) { const a = rng() * TAU, r = w * (0.35 + rng() * 0.9), u = cx + Math.cos(a) * r, v = cy + Math.sin(a) * r, s = 14 + rng() * 34; c.fillStyle = cols[i % 6]; c.beginPath(); c.moveTo(u + Math.cos(a) * s, v + Math.sin(a) * s); c.lineTo(u + Math.cos(a + 2.2) * s * 0.5, v + Math.sin(a + 2.2) * s * 0.5); c.lineTo(u + Math.cos(a - 1.8) * s * 0.6, v + Math.sin(a - 1.8) * s * 0.6); c.fill(); }
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, w * 0.75); g.addColorStop(0, '#ffffff'); g.addColorStop(0.42, alpha('#fff6dc', 0.9)); g.addColorStop(1, alpha('#fff6dc', 0)); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x, y, w, h);
    for (let i = 0; i < 22; i++) star(c, x + rng() * w, y + rng() * h * 0.75, 6 + rng() * 16, '#ffffff', 0.18);
  }
  c.restore();
}
function halo(c, cx, cy, r, a = 0.5) { const g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, alpha('#fffaf0', a)); g.addColorStop(0.6, alpha('#fffaf0', a * 0.55)); g.addColorStop(1, alpha('#fffaf0', 0)); c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
function shadow(c, cx, y, w, a = 0.28) { c.fillStyle = alpha(INK, a); c.beginPath(); c.ellipse(cx, y, w, w * 0.13, 0, 0, TAU); c.fill(); }

const DOME = [24, 24, 452, 372], domePath = () => rr(...DOME, [150, 150, 18, 18]);
const FULL = rr(12, 12, 476, 676, 22);

function drawFace(c, key, k) {
  const info = cardInfo(key), s = info.species, f = info.finish, el = ELEMENT[s.element].color, st = STYLE[f], d = duelStats(key), rng = createRng(hash(`${s.id}:art`)), full = f === 5;
  const outer = rr(0, 0, W, HGT, 28);
  c.save(); c.clip(outer);
  c.fillStyle = st.frame(c, el); c.fillRect(0, 0, W, HGT);
  if (f === 2) for (let i = 0; i < 60; i++) star(c, rng() * W, rng() * HGT, 2 + rng() ** 3 * 9, '#ffffff');
  if (f === 4) { c.strokeStyle = grad(c, 0, 0, W, HGT, ['#ffb45a', '#ff5a2b', '#7a1a30', '#ff5a2b', '#ffd9a0']); c.lineWidth = 5; c.stroke(rr(9, 9, 482, 682, 21)); }
  if (f === 3) { c.strokeStyle = '#a8640a'; c.lineWidth = 3; c.stroke(rr(9, 9, 482, 682, 21)); }

  // The picture
  const art = full ? {x: 12, y: 12, w: 476, h: 676, cx: 250, cy: 226, size: 440, z: 0.58} : {x: DOME[0], y: DOME[1], w: DOME[2], h: DOME[3], cx: 250, cy: 208, size: 350, z: 0.83};
  c.save(); c.clip(full ? FULL : domePath());
  paintScene(c, s.look.scene, art.x, art.y, art.w, art.h, art.z, `${s.line}`);
  if (f) finishArt(c, f, art.x, art.y, art.w, art.h, art.cx, art.cy, rng);
  if (f < 2) halo(c, art.cx, art.cy, art.w * 0.52, 0.62);
  if (f !== 4 && !full) shadow(c, art.cx, art.cy + art.size * 0.455, 118);
  const px = Math.max(48, Math.round(art.size * k)); c.drawImage(creature(s, px), art.cx - art.size / 2, art.cy - art.size / 2, art.size, art.size);
  if (full) { c.fillStyle = grad(c, 0, 380, 0, 688, [alpha(INK, 0.1), alpha(INK, 0.84), alpha(INK, 0.9), alpha(INK, 0.95)]); c.fillRect(12, 380, 476, 308); }
  c.restore();
  if (full) { c.lineWidth = 7; c.strokeStyle = grad(c, 0, 0, W, HGT, ['#ff7ab0', '#ffe066', '#7af0c0', '#7ac8ff', '#c79bff', '#ff7ab0']); c.stroke(FULL); }
  else { c.lineWidth = 7; c.strokeStyle = f === 4 ? '#000000' : INK; c.stroke(domePath()); c.lineWidth = 3; c.strokeStyle = f ? st.line(el) : light(el, 0.35); c.stroke(rr(29, 29, 442, 362, [145, 145, 14, 14])); }

  // Docking port with the element, planets on an orbit for the phase
  c.fillStyle = INK; c.beginPath(); c.arc(62, 62, 44, 0, TAU); c.fill(); c.fillStyle = el; c.beginPath(); c.arc(62, 62, 37, 0, TAU); c.fill();
  c.strokeStyle = alpha('#ffffff', 0.5); c.lineWidth = 4; c.beginPath(); c.arc(62, 62, 32, 2.6, 4.6); c.stroke(); elementMark(c, s.element, 62, 62, 46, s.element === 'void' ? '#ffffff' : INK);
  c.strokeStyle = full || f === 2 || f === 4 ? alpha('#ffffff', 0.75) : alpha(INK, 0.5); c.lineWidth = 3; c.beginPath(); c.arc(326, 174, 162, -1.13, -0.44); c.stroke();
  for (let i = 0; i < 3; i++) { const a = -1.11 + i * 0.325, x = 326 + Math.cos(a) * 162, y = 174 + Math.sin(a) * 162, on = i < s.phase; c.fillStyle = INK; c.beginPath(); c.arc(x, y, on ? 16 : 8, 0, TAU); c.fill(); if (on) { c.fillStyle = '#ffc845'; c.beginPath(); c.arc(x, y, 11.5, 0, TAU); c.fill(); c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(x - 4, y - 4, 3.6, 0, TAU); c.fill(); } }

  // Name plate
  c.fillStyle = INK; c.fill(rr(18, 372, 464, 74, 22)); c.fillStyle = dark(el, 0.32); c.fill(rr(24, 378, 452, 62, 17)); c.fillStyle = el; c.fill(rr(24, 378, 452, 54, 17));
  c.fillStyle = alpha('#ffffff', 0.35); c.fill(rr(38, 383, 424, 5, 3));
  const nameInk = s.element === 'void' ? '#ffffff' : INK; text(c, s.name, 44, 420, {font: HEAD, weight: 700, size: 36, max: 352, color: nameInk});
  c.fillStyle = CREAM; c.beginPath(); c.arc(441, 406, 21, 0, TAU); c.fill(); rarityMark(c, s.rarity, 441, 406, 30);

  // Words
  if (!full) { c.fillStyle = st.panel; c.fill(rr(24, 454, 452, 222, 18)); c.strokeStyle = f ? st.line(el) : mix(el, CREAM, 0.3); c.lineWidth = 3; c.stroke(rr(24, 454, 452, 222, 18)); }
  const soft = full ? '#ffe9c4' : f === 4 ? '#d3b7a4' : mix(st.ink, '#fffaf0', 0.28);
  let y = 490;
  if (d.ability.id !== 'none') {                                             // the ability's name leads its own sentence
    text(c, d.ability.name, 44, y, {font: HEAD, weight: 700, size: 21, color: st.ink}); const lead = c.measureText(d.ability.name).width + 11;
    c.font = `600 23px ${BODY}`; const words = d.ability.text.split(' '); let first = '';
    while (words.length && c.measureText(`${first} ${words[0]}`).width < 412 - lead) first += `${first ? ' ' : ''}${words.shift()}`;
    if (words.length === 1) { const f = first.split(' '); words.unshift(f.pop()); first = f.join(' '); }
    text(c, first, 44 + lead, y, {size: 23, weight: 600, color: st.ink, max: 412 - lead}); y += 28;
    if (words.length) { text(c, words.join(' '), 44, y, {size: 23, weight: 600, color: st.ink, max: 412}); y += 28; }
    y += 4;
  } else y += 10;
  const size = d.ability.id === 'none' ? 26 : 21; for (const line of wrap(c, s.text, 412, size)) { text(c, line, 44, y, {size, color: soft, max: 412}); y += size * 1.2; }

  // Power dial and hull plate
  c.fillStyle = INK; c.beginPath(); c.arc(70, 634, 46, 0, TAU); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.arc(70, 634, 39, 0, TAU); c.fill();
  c.strokeStyle = '#ff7a3d'; c.lineWidth = 7; c.lineCap = 'butt'; c.beginPath(); c.arc(70, 634, 34, 2.36, 2.36 + 4.71 * Math.min(1, d.power / 10)); c.stroke();
  text(c, String(d.power), 70, 648, {font: HEAD, weight: 700, size: 38, align: 'center'});
  const plate = (g) => { const p = new Path2D(), x0 = 384 + g, x1 = 476 - g, y0 = 590 + g, y1 = 680 - g, m = 18 - g * 0.4; p.moveTo(x0 + m, y0); p.lineTo(x1 - m, y0); p.lineTo(x1, y0 + m); p.lineTo(x1, y1 - m * 1.7); p.lineTo(430, y1); p.lineTo(x0, y1 - m * 1.7); p.lineTo(x0, y0 + m); p.closePath(); return p; };
  c.fillStyle = INK; c.fill(plate(0)); c.fillStyle = '#5bbcec'; c.fill(plate(6)); c.fillStyle = '#17324f'; c.fill(plate(12)); text(c, String(d.guard), 430, 647, {font: HEAD, weight: 700, size: 38, color: CREAM, align: 'center'});
  setMark(c, s.set, 146, 652, 42); text(c, `${setName(s.set)} ${s.num}/36`, 176, 649, {size: 18, weight: 600, color: st.ink, max: 200}); text(c, f ? FINISHES[f].name : ELEMENT[s.element].name, 176, 669, {size: 16, color: soft, max: 200});
  c.restore();
  c.strokeStyle = alpha(INK, f === 4 ? 0.9 : 0.35); c.lineWidth = 2.5; c.stroke(rr(1.2, 1.2, W - 2.4, HGT - 2.4, 27));
}

// Wear a loupe can find. `clues` is latentGrade().clues, each part 0 to 3.
function drawWear(c, clues, seed) {
  const w = Object.fromEntries(clues.map((x) => [x.part, x.wear])), rng = createRng(hash(`${seed}:wear`));
  c.save(); c.clip(rr(0, 0, W, HGT, 28));
  for (const [x, y] of [[0, 0], [W, 0], [0, HGT], [W, HGT]]) for (let i = 0; i < w.corners * 6; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#d8cdbb'; c.beginPath(); c.arc(x + (rng() - 0.5) * 44, y + (rng() - 0.5) * 44, 3 + rng() * (3 + w.corners * 3), 0, TAU); c.fill(); }
  for (let i = 0; i < w.edges * 16; i++) { const side = rng.int(0, 3), t = rng(), l = 6 + rng() * 14; c.fillStyle = '#fffdf6'; if (side < 2) c.fillRect(side ? W - 4 : 0, t * HGT, 2 + rng() * 4, l); else c.fillRect(t * W, side === 3 ? HGT - 4 : 0, l, 2 + rng() * 4); }
  c.lineCap = 'round'; for (let i = 0; i < w.surface * 5; i++) { const x = rng() * W, y = rng() * HGT, a = 0.3 + rng() * 0.8, l = 40 + rng() * 130; c.strokeStyle = alpha('#ffffff', 0.4 + rng() * 0.3); c.lineWidth = 1 + rng() * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  c.restore();
}

function drawSlab(c, key, grade, inner) {
  const s = cardInfo(key).species;
  c.fillStyle = '#c9dbe8'; c.fill(rr(0, 0, W, HGT, 34)); c.fillStyle = grad(c, 0, 0, W, HGT, ['#f3fafe', '#b9d1e2', '#e6f2f9']); c.fill(rr(7, 7, 486, 686, 28));
  c.fillStyle = '#93b0c6'; c.fill(rr(38, 124, 424, 558, 22)); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(rr(38, 124, 424, 558, 22));
  const top = grade >= 10 ? '#ffc845' : grade >= 8 ? '#58d6b0' : CREAM;
  c.fillStyle = INK; c.fill(rr(24, 20, 452, 92, 18)); c.fillStyle = CREAM; c.fill(rr(29, 25, 442, 82, 14)); c.fillStyle = top; c.fill(rr(373, 25, 98, 82, 14));
  text(c, s.name, 46, 63, {font: HEAD, weight: 700, size: 27, max: 306}); text(c, `Harbor grade, ${FINISHES[cardInfo(key).finish].name}`, 46, 91, {size: 19, weight: 600, max: 306, color: '#4a4a52'});
  text(c, String(grade), 422, 84, {font: HEAD, weight: 700, size: 50, align: 'center', max: 86});
  c.drawImage(inner, 60, 137, 380, 532);
  c.strokeStyle = alpha('#ffffff', 0.55); c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 420); c.lineTo(20, 170); c.stroke();
  c.strokeStyle = alpha(INK, 0.5); c.lineWidth = 2.5; c.stroke(rr(1.2, 1.2, W - 2.4, HGT - 2.4, 33));
}

export function drawCard(key, {w = 512, grade = null, clues = null} = {}) {
  w = Math.max(16, Math.round(w));
  const id = `${key}|${w}|${grade || 0}|${clues ? clues.map((x) => x.wear).join('') : ''}`, hit = cards.get(id);
  if (hit) return hit;
  const k = w / W, out = makeCanvas(w, w * 1.4), c = out.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.scale(k, k);
  if (grade) drawSlab(c, key, grade, drawCard(key, {w: Math.round(w * 0.76)}));
  else { drawFace(c, key, k); if (clues) drawWear(c, clues, key); }
  return cards.set(id, out);
}

// Where foil shows: strong on the frame and backdrop, faint on the creature, none on the words.
export function foilMask(key, w = 160) {
  const id = `${key}|${w}`, hit = masks.get(id); if (hit) return hit;
  const info = cardInfo(key), full = info.finish === 5, out = makeCanvas(w, w * 1.4), c = out.getContext('2d'), k = w / W;
  c.scale(k, k); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, HGT);
  if (!full) { c.fillStyle = '#1c1c1c'; c.fill(rr(24, 454, 452, 222, 18)); } else { c.fillStyle = grad(c, 0, 400, 0, 688, ['rgba(20,20,20,0)', 'rgba(20,20,20,.9)', 'rgba(20,20,20,1)']); c.fillRect(0, 400, W, 300); }
  c.fillStyle = '#383838'; c.fill(rr(18, 372, 464, 74, 22)); c.fillStyle = '#202020'; c.beginPath(); c.arc(62, 62, 44, 0, TAU); c.fill();
  const [cx, cy, size] = full ? [250, 226, 440] : [250, 208, 350], art = creature(info.species, 128, {glow: false}), sil = makeCanvas(128, 128), s = sil.getContext('2d');
  s.drawImage(art, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#2e2e2e'; s.fillRect(0, 0, 128, 128); c.drawImage(sil, cx - size / 2, cy - size / 2, size, size);
  return masks.set(id, out);
}

// ---- Card back: the station seen from below, docking ring and all ---------------------------------------------------------
export function cardBack(w = 512) {
  w = Math.max(16, Math.round(w)); const hit = backs.get(w); if (hit) return hit;
  const k = w / W, out = makeCanvas(w, w * 1.4), c = out.getContext('2d'), rng = createRng(77); c.scale(k, k);
  c.save(); c.clip(rr(0, 0, W, HGT, 28)); c.fillStyle = CREAM; c.fillRect(0, 0, W, HGT); c.clip(rr(16, 16, 468, 668, 20));
  c.fillStyle = grad(c, 0, 0, 0, HGT, ['#173a5c', '#0d1b2a', '#173a5c']); c.fillRect(0, 0, W, HGT);
  for (let i = 0; i < 70; i++) star(c, rng() * W, rng() * HGT, 1.5 + rng() ** 3 * 8, i % 4 ? '#f6efe2' : '#ffc845');
  c.translate(250, 350);
  for (const s of [1, -1]) { c.save(); c.rotate(s > 0 ? 0 : Math.PI); for (let i = 0; i < 4; i++) { c.fillStyle = ['#7a2350', '#d6336c', '#ff7a3d', '#ffc845'][i]; c.beginPath(); c.ellipse(0, -352, 250 - i * 52, 118 - i * 25, 0, 0, TAU); c.fill(); } c.restore(); }
  for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * TAU); c.fillStyle = i % 2 ? '#58d6b0' : '#f6efe2'; c.beginPath(); c.roundRect(-17, -212, 34, 62, 11); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(0, -190, 7, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 174, 0, TAU); c.fill(); c.lineWidth = 15; c.strokeStyle = '#ff7a3d'; c.beginPath(); c.arc(0, 0, 160, 0, TAU); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffc845'; c.beginPath(); c.arc(0, 0, 144, 0, TAU); c.stroke();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU - Math.PI / 2, x = Math.cos(a) * 108, y = Math.sin(a) * 108, e = Object.values(ELEMENT)[i]; c.fillStyle = e.color; c.beginPath(); c.arc(x, y, 25, 0, TAU); c.fill(); c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); elementMark(c, e.id, 0, 0, 30, e.id === 'void' ? '#ffffff' : INK); c.restore(); }
  // the drifting buoy in the middle, same both ways up
  c.fillStyle = '#ffc845'; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.fill(); c.fillStyle = '#d6336c'; c.beginPath(); c.arc(0, 0, 47, -0.5, Math.PI - 0.5); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill();
  for (const s of [0, Math.PI]) { c.save(); c.rotate(s); c.fillStyle = CREAM; c.beginPath(); c.roundRect(-168, 246, 336, 56, 18); c.fill(); text(c, 'Driftlings', 0, 287, {font: HEAD, weight: 700, size: 37, align: 'center', max: 300}); c.restore(); }
  c.restore(); c.strokeStyle = alpha(INK, 0.35); c.lineWidth = 2.5; c.stroke(rr(1.2, 1.2, W - 2.4, HGT - 2.4, 27));
  return backs.set(w, out);
}

// ---- Packs ------------------------------------------------------------------------------------------------------------------
const FRONT = {                                                              // [cover creature, scene] for each booster
  pack_dawn: ['kettle', 3, 'galley'], prism_dawn: ['owl', 3, 'nightdeck'], pack_rings: ['ostrich', 3, 'track'], prism_rings: ['manta', 3, 'rings'],
  pack_abyss: ['angler', 3, 'deep'], prism_abyss: ['gulper', 3, 'far'], pack_fall: ['raven', 3, 'temple'], prism_fall: ['oldsun', 3, 'oldsky'],
};
export function packArt(productId, w = 330, h = Math.round(w * 1.545)) {
  w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h));
  const p = PRODUCT[productId]; if (!p?.set) return null;                    // only boosters and their boxes carry set art
  const prism = p.tier === 'prism', id = `${prism}|${p.set}|${w}|${h}`, hit = packs.get(id); if (hit) return hit;
  const [line, phase, scene] = FRONT[`${prism ? 'prism' : 'pack'}_${p.set}`], sp = SPECIES.find((s) => s.line === line && s.phase === phase), [a, b, d] = SET[p.set].colors;
  const out = makeCanvas(w, h), c = out.getContext('2d'), k = w / 330, H = h / k, rng = createRng(hash(id.slice(0, 10)));
  c.scale(k, k); c.fillStyle = prism ? d : a; c.fillRect(0, 0, 330, H);
  const cy = H * 0.53;
  // porthole with the cover creature
  c.save(); const port = rr(20, H * 0.235, 290, H * 0.545, [34, 34, 110, 110]); c.fillStyle = INK; c.fill(rr(13, H * 0.235 - 7, 304, H * 0.545 + 14, [40, 40, 116, 116])); c.clip(port);
  paintScene(c, scene, 20, H * 0.235, 290, H * 0.545, 0.84, 'pack');
  if (prism) { const cols = ['#ff5f8f', '#ffb24d', '#ffe066', '#6fe8a8', '#5bc8ff', '#a57bff']; c.globalAlpha = 0.55; for (let i = 0; i < 24; i++) { const t = (i / 24) * TAU, e = TAU / 24; c.fillStyle = cols[i % 6]; c.beginPath(); c.moveTo(165, cy); c.lineTo(165 + Math.cos(t) * 420, cy + Math.sin(t) * 420); c.lineTo(165 + Math.cos(t + e) * 420, cy + Math.sin(t + e) * 420); c.fill(); } c.globalAlpha = 1; }
  halo(c, 165, cy, 150, 0.8); c.restore();
  if (prism) for (let i = 0; i < 16; i++) { const x = i % 2 ? 330 - rng() * 42 : rng() * 42, y = H * (0.2 + rng() * 0.66), s = 8 + rng() * 16; c.fillStyle = ['#ff8fb8', '#ffe28a', '#8ff0c8', '#9bd8ff', '#c9a5ff'][i % 5]; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.5, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.5, y); c.fill(); }
  else for (const x of [6, 324]) for (let y = H * 0.24; y < H * 0.78; y += 17) { c.fillStyle = b; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
  const size = Math.min(306, H * 0.6); c.drawImage(creature(sp, Math.round(size * k)), 165 - size / 2, cy - size / 2, size, size);
  // title block
  c.fillStyle = INK; c.fill(rr(16, H * 0.085, 298, H * 0.135, 20)); c.fillStyle = CREAM; c.fill(rr(21, H * 0.085 + 5, 288, H * 0.135 - 10, 16));
  text(c, SET[p.set].name, 165, H * 0.172, {font: HEAD, weight: 700, size: 33, max: 264, align: 'center'});
  c.fillStyle = prism ? '#ffffff' : INK; c.fill(rr(92, H * 0.208, 146, 27, 13)); text(c, 'Driftlings', 165, H * 0.208 + 19.5, {font: HEAD, weight: 700, size: 15.5, color: prism ? INK : CREAM, align: 'center'});
  // foot: set badge, card count, tier
  c.fillStyle = INK; c.fill(rr(16, H * 0.835, 298, H * 0.085, 17)); setMark(c, p.set, 48, H * 0.8775, 50); text(c, prism ? 'Prism booster' : 'Booster', 80, H * 0.8775 + 6.5, {font: HEAD, weight: 700, size: 17, color: prism ? '#ffe28a' : CREAM, max: 140}); text(c, '7 cards', 300, H * 0.8775 + 6.5, {size: 18, weight: 600, color: CREAM, align: 'right'});
  if (prism) { const cols = ['#ff5f8f', '#ffb24d', '#ffe066', '#6fe8a8', '#5bc8ff', '#a57bff']; for (const y of [H * 0.066, H * 0.93]) cols.forEach((q, i) => { c.fillStyle = q; c.fillRect(i * 55, y, 55, 5); }); }
  // crimped ends and foil light
  for (const y of [0, H * 0.952]) for (let i = 0; i < 33; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.34)' : 'rgba(13,27,42,.22)'; c.fillRect(i * 10, y, 10, H * 0.048); }
  c.fillStyle = grad(c, 0, 0, 330, 0, ['rgba(13,27,42,.34)', 'rgba(255,255,255,.22)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,.12)', 'rgba(13,27,42,.34)']); c.fillRect(0, 0, 330, H);
  return packs.set(id, out);
}
