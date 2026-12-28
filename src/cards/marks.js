// Small symbols: elements, rarities and sets. Each reads by shape alone, so colour is never the only clue.
import {INK, CREAM} from './pen.js';
import {ELEMENTS} from '../data/cards.js';
import {SET} from '../data/sets.js';

const TAU = Math.PI * 2;
export const ELEMENT = Object.fromEntries(ELEMENTS.map((e) => [e.id, e]));
// The same silhouettes the interface uses, on a 24-unit square.
const PATHS = {
  flare: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 2.5-6 .7 1.6 1.4 2.3 2.3 2.6C10.500 7.500 11 4.500 12 2z',
  frost: 'M12 2l3.5 6.5L22 12l-6.500 3.500L12 22l-3.500-6.500L2 12l6.500-3.500z',
  void: 'M16.5 3.500A9.500 9.500 0 1 0 20.500 16 7.500 7.500 0 0 1 16.500 3.500z',
  bloom: 'M12 12c-5-1-7-4-7-9 5 0 7 3 7 9zM12 12c5-1 7-4 7-9-5 0-7 3-7 9zM11 12h2v10h-2z',
  pulse: 'M2 10.500h5L10 3l4.500 14L17 10.500h5v3h-3L14.500 22 10 9.500l-1.500 4H2z',
  ore: 'M7 3h10l5 8-10 11L2 11z',
};
export function elementMark(c, id, x, y, size, color = INK) {
  c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24); c.fillStyle = color; c.fill(new Path2D(PATHS[id])); c.restore();
}

// Rarity by outline: moon, ringed planet, four-point star, crowned sun.
export function rarityMark(c, id, x, y, s, color = INK, hole = CREAM) {
  c.save(); c.translate(x, y); c.scale(s / 2, s / 2); c.fillStyle = c.strokeStyle = color; c.lineJoin = 'round';
  const star = (n, r, q, rot = 0) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? q : r; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.closePath(); c.fill(); };
  if (id === 'common') { c.beginPath(); c.arc(0, 0, 0.52, 0, TAU); c.fill(); }
  else if (id === 'uncommon') { c.beginPath(); c.arc(0, 0, 0.5, 0, TAU); c.fill(); c.lineWidth = 0.2; c.beginPath(); c.ellipse(0, 0, 1, 0.34, -0.4, 0, TAU); c.stroke(); }
  else if (id === 'rare') star(4, 1.05, 0.36);
  else { star(8, 1.08, 0.66); c.fillStyle = hole; c.beginPath(); c.arc(0, 0, 0.44, 0, TAU); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(0, 0, 0.22, 0, TAU); c.fill(); }
  c.restore();
}

const SETS_ART = {
  // a sun coming up behind the station rail
  dawn(c, [a, b, d]) { c.fillStyle = b; c.beginPath(); c.arc(0, 0.22, 0.5, Math.PI, 0); c.fill(); c.strokeStyle = b; c.lineWidth = 0.13; for (let i = 0; i < 5; i++) { const t = Math.PI + 0.42 + i * 0.575; c.beginPath(); c.moveTo(Math.cos(t) * 0.62, 0.22 + Math.sin(t) * 0.62); c.lineTo(Math.cos(t) * 0.82, 0.22 + Math.sin(t) * 0.82); c.stroke(); } c.fillStyle = d; c.fillRect(-0.84, 0.22, 1.68, 0.16); c.fillRect(-0.55, 0.48, 1.1, 0.13); },
  // a runner lapping a tilted ring
  rings(c, [a, b, d]) { c.strokeStyle = d; c.lineWidth = 0.17; c.beginPath(); c.ellipse(0, 0, 0.78, 0.34, -0.5, 0, TAU); c.stroke(); c.fillStyle = b; c.beginPath(); c.arc(0, 0, 0.32, 0, TAU); c.fill(); c.strokeStyle = d; c.beginPath(); c.ellipse(0, 0, 0.78, 0.34, -0.5, 0.1, Math.PI - 0.1); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.arc(0.62, -0.42, 0.17, 0, TAU); c.fill(); },
  // a lamp being lowered through layers of water
  abyss(c, [a, b, d]) { c.strokeStyle = d; c.lineWidth = 0.14; for (const [y, w] of [[-0.5, 0.62], [-0.16, 0.74]]) { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(-w / 2, y - 0.22, 0, y); c.quadraticCurveTo(w / 2, y + 0.22, w, y); c.stroke(); } c.strokeStyle = b; c.beginPath(); c.moveTo(0, -0.7); c.lineTo(0, 0.2); c.stroke(); c.fillStyle = b; c.beginPath(); c.arc(0, 0.42, 0.27, 0, TAU); c.fill(); },
  // a star on its way down
  fall(c, [a, b, d]) { c.strokeStyle = d; c.lineWidth = 0.15; for (const [x, y, l] of [[-0.12, -0.42, 0.42], [0.2, -0.18, 0.55], [0.46, 0.1, 0.36]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * 0.75, y - l * 0.75); c.stroke(); } c.fillStyle = b; c.beginPath(); for (let i = 0; i < 10; i++) { const t = -0.5 + (i * Math.PI) / 5, r = i % 2 ? 0.24 : 0.56; c.lineTo(-0.22 + Math.cos(t) * r, 0.24 + Math.sin(t) * r); } c.closePath(); c.fill(); },
};
// A round enamel badge, centred on x, y.
export function setMark(c, setId, x, y, size) {
  const cols = SET[setId].colors, r = size / 2;
  c.save(); c.translate(x, y); c.scale(r, r); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
  c.fillStyle = cols[0]; c.beginPath(); c.arc(0, 0, 0.88, 0, TAU); c.fill(); c.clip();
  SETS_ART[setId](c, cols);
  c.restore();
}
