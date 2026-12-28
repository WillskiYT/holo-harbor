// Every texture in the world is painted here at start-up. Shapes, signs and patterns are our own.
import * as THREE from 'three';
import {PRODUCTS, PRODUCT} from '../data/products.js';
import {SET} from '../data/sets.js';

const FONT = '"Unbounded","Red Hat Text",system-ui,sans-serif', TEXT = '"Red Hat Text",system-ui,sans-serif';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function texture(cv, {srgb = true, repeat = false, aniso = 4, mip = true} = {}) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}
const mix = (a, b, t) => { const x = new THREE.Color(a).convertLinearToSRGB(), y = new THREE.Color(b).convertLinearToSRGB(); return `rgb(${[x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t].map((v) => Math.round(v * 255))})`; };
export const shadeHex = (a, t) => mix(a, t < 0 ? '#0d1b2a' : '#ffffff', Math.abs(t));
const lum = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
const on = (hex) => (lum(hex) > 0.32 ? '#0d1b2a' : '#f6efe2');
function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Drawing helpers ----------------------------------------------------------------------------------
const circle = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
const ring = (g, x, y, rx, ry, rot, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.stroke(); };
const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const round = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const spark = (g, x, y, r, c, k = 0.28) => { const p = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * k : r; p.push([x + Math.sin(a) * q, y - Math.cos(a) * q]); } poly(g, p, c); };
const wave = (g, x, y, w, amp, n, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); for (let i = 0; i <= 48; i++) g.lineTo(x + w * i / 48, y + Math.sin(i / 48 * n * Math.PI * 2) * amp); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill(); };
export function fitText(g, text, x, y, maxW, size, {color = '#0d1b2a', font = FONT, weight = 700, lines = 1, align = 'center', lead = 1.08} = {}) {
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  let rows = [text], s = size;
  for (; s > 6; s *= 0.93) {
    g.font = `${weight} ${s}px ${font}`;
    rows = [''];
    for (const word of text.split(' ')) { const t = rows.at(-1) ? `${rows.at(-1)} ${word}` : word; if (g.measureText(t).width <= maxW || !rows.at(-1)) rows[rows.length - 1] = t; else rows.push(word); }
    if (rows.length <= lines && rows.every((r) => g.measureText(r).width <= maxW)) break;
  }
  rows.forEach((r, i) => g.fillText(r, x, y + (i - (rows.length - 1) / 2) * s * lead));
  return s;
}

// Set emblems used on boxes and as a stand-in when no pack art is supplied.
const SET_ART = {
  dawn(g, w, h, [a, b, d]) {
    const cx = w / 2, cy = h * 0.62, R = Math.min(w, h) * 0.3;
    for (let i = 0; i < 9; i++) { const t = -Math.PI + (i + 0.5) / 9 * Math.PI, k = i % 2 ? 1.55 : 1.9; poly(g, [[cx + Math.cos(t - 0.1) * R * 1.12, cy + Math.sin(t - 0.1) * R * 1.12], [cx + Math.cos(t) * R * k, cy + Math.sin(t) * R * k], [cx + Math.cos(t + 0.1) * R * 1.12, cy + Math.sin(t + 0.1) * R * 1.12]], b); }
    circle(g, cx, cy, R, b); circle(g, cx, cy, R * 0.72, mix(b, '#ffffff', 0.45));
    wave(g, 0, cy + R * 0.12, w, h * 0.018, 2, h, d); wave(g, 0, cy + R * 0.5, w, h * 0.018, 2.5, h, mix(d, a, 0.35));
  },
  rings(g, w, h, [a, b, d]) {
    const cx = w / 2, cy = h * 0.48, R = Math.min(w, h) * 0.22;
    for (let i = 0; i < 6; i++) round(g, (i * 0.37 % 1) * w * 0.8, h * (0.12 + i * 0.15), w * 0.24, h * 0.014, 9, mix(d, a, 0.55));
    for (const k of [2.3, 1.95, 1.6]) ring(g, cx, cy, R * k, R * k * 0.34, -0.42, R * 0.13, k === 1.95 ? b : a);
    circle(g, cx, cy, R, b);
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.beginPath(); g.ellipse(cx, cy, R * 1.95, R * 0.66, -0.42, 0.15, Math.PI - 0.15); g.strokeStyle = b; g.lineWidth = R * 0.13; g.stroke(); g.restore();
    circle(g, cx - R * 0.25, cy - R * 0.2, R * 0.36, mix(b, a, 0.5));
  },
  abyss(g, w, h, [a, b, d]) {
    for (let i = 0; i < 6; i++) circle(g, w / 2, h * 1.02, h * (0.86 - i * 0.13), mix(d, a, 0.15 + i * 0.13));
    const r = Math.min(w, h);
    for (const [x, y, k] of [[0.36, 0.56, 1], [0.64, 0.56, 1], [0.22, 0.8, 0.5], [0.78, 0.8, 0.5], [0.5, 0.86, 0.6]]) { circle(g, w * x, h * y, r * 0.075 * k, b); circle(g, w * x, h * y, r * 0.034 * k, d); }
  },
  fall(g, w, h, [a, b, d]) {
    const r = Math.min(w, h);
    for (const [x, y, l, k] of [[0.2, 0.1, 0.55, 0.05], [0.55, 0.02, 0.42, 0.035], [0.86, 0.2, 0.5, 0.05], [0.05, 0.42, 0.3, 0.03]]) { const X = w * x, Y = h * y, L = h * l; poly(g, [[X, Y], [X + r * k, Y], [X - L * 0.42, Y + L]], mix(d, a, 0.75)); }
    spark(g, w * 0.5, h * 0.52, r * 0.34, b, 0.32); spark(g, w * 0.5, h * 0.52, r * 0.17, '#ffffff', 0.4);
    spark(g, w * 0.2, h * 0.76, r * 0.1, a); spark(g, w * 0.82, h * 0.72, r * 0.08, a);
  },
};

// Motifs for everything that is not a pack. (g, w, h, a = main, b = second, d = dark)
const MOTIF = {
  orbit(g, w, h, a, b) { const x = w / 2, y = h * 0.52, r = Math.min(w, h) * 0.17; for (const k of [1.6, 2.2]) ring(g, x, y, r * k, r * k, 0, r * 0.13, b); circle(g, x, y, r, b); circle(g, x + r * 1.6, y, r * 0.26, '#ff7a3d'); circle(g, x - r * 1.55, y + r * 1.55, r * 0.32, '#ffc845'); },
  chart(g, w, h, a, b) { const p = [[0.2, 0.3], [0.42, 0.42], [0.6, 0.26], [0.8, 0.44], [0.62, 0.64], [0.36, 0.72]]; g.strokeStyle = mix(a, b, 0.6); g.lineWidth = w * 0.018; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(w * x, h * y) : g.moveTo(w * x, h * y))); g.stroke(); p.forEach(([x, y], i) => spark(g, w * x, h * y, w * (i % 2 ? 0.07 : 0.1), b)); },
  grid(g, w, h, a, b) { for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { g.fillStyle = `hsl(${165 + i * 24 + j * 14} 75% 66%)`; g.beginPath(); g.roundRect(w * (0.08 + i * 0.123), h * (0.1 + j * 0.072), w * 0.1, h * 0.06, w * 0.02); g.fill(); } },
  flare(g, w, h, a, b, d) { const x = w / 2, y = h * 0.55, r = Math.min(w, h) * 0.32; const f = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 1.25 * k); g.bezierCurveTo(x + r * 1.15 * k, y - r * 0.2 * k, x + r * 0.9 * k, y + r * k, x, y + r * k); g.bezierCurveTo(x - r * 0.95 * k, y + r * k, x - r * 0.95 * k, y - r * 0.1 * k, x - r * 0.35 * k, y - r * 0.45 * k); g.bezierCurveTo(x - r * 0.3 * k, y - r * 0.1 * k, x - r * 0.05 * k, y - r * 0.5 * k, x, y - r * 1.25 * k); g.fill(); }; f(1, b); f(0.62, d); f(0.36, '#ffffff'); },
  frost(g, w, h, a, b, d) { const x = w / 2, y = h * 0.5, r = Math.min(w, h) * 0.36; for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3, c = Math.cos(t), s = Math.sin(t); poly(g, [[x, y], [x + c * r * 0.55 - s * r * 0.17, y + s * r * 0.55 + c * r * 0.17], [x + c * r, y + s * r], [x + c * r * 0.55 + s * r * 0.17, y + s * r * 0.55 - c * r * 0.17]], i % 2 ? b : '#ffffff'); } circle(g, x, y, r * 0.16, d); },
  voidy(g, w, h, a, b) { const x = w / 2, y = h * 0.52, r = Math.min(w, h) * 0.34; for (let i = 5; i > 0; i--) circle(g, x + r * 0.05 * i, y - r * 0.04 * i, r * i / 5, mix(a, b, i % 2 ? 0.25 : 0.8)); circle(g, x, y, r * 0.16, '#0d1b2a'); },
  shell(g, w, h, a, b) { const x = w / 2, y = h * 0.8, r = Math.min(w, h) * 0.52; for (let i = 0; i < 7; i++) { const t = -Math.PI + (i + 0.5) / 7 * Math.PI; g.save(); g.translate(x, y); g.rotate(t + Math.PI / 2); round(g, -r * 0.13, -r, r * 0.26, r, r * 0.13, i % 2 ? b : mix(a, b, 0.55)); g.restore(); } circle(g, x, y, r * 0.2, b); },
  plates(g, w, h, a, b, d) { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const X = w * (0.1 + i * 0.41), Y = h * (0.1 + j * 0.27); round(g, X, Y, w * 0.38, h * 0.24, w * 0.03, (i + j) % 2 ? mix(a, d, 0.25) : mix(a, '#ffffff', 0.25)); circle(g, X + w * 0.05, Y + w * 0.05, w * 0.015, b); circle(g, X + w * 0.33, Y + w * 0.05, w * 0.015, b); } round(g, 0, h * 0.44, w, h * 0.08, 0, b); },
  moon(g, w, h, a, b, d) { const x = w / 2, y = h * 0.5, r = Math.min(w, h) * 0.32; circle(g, x, y, r, b); for (const [u, v, k] of [[-0.4, -0.3, 0.25], [0.35, 0.1, 0.32], [-0.2, 0.45, 0.2], [0.25, -0.5, 0.15]]) circle(g, x + r * u, y + r * v, r * k, mix(b, d, 0.25)); },
  plasma(g, w, h, a, b) { const x = w / 2, y = h * 0.5, r = Math.min(w, h) * 0.36; for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2; g.strokeStyle = i % 2 ? b : '#ff9ade'; g.lineWidth = r * 0.12; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t + 0.35) * r * 0.45, y + Math.sin(t + 0.35) * r * 0.45); g.lineTo(x + Math.cos(t) * r * 0.65, y + Math.sin(t) * r * 0.65); g.lineTo(x + Math.cos(t + 0.2) * r * 1.1, y + Math.sin(t + 0.2) * r * 1.1); g.stroke(); } circle(g, x, y, r * 0.3, '#ffffff'); },
  harbor(g, w, h, a, b, d) { wave(g, 0, h * 0.62, w, h * 0.02, 3, h, d); wave(g, 0, h * 0.76, w, h * 0.02, 4, h, mix(a, d, 0.5)); for (const x of [0.28, 0.78]) { poly(g, [[w * (x - 0.05), h * 0.62], [w * (x - 0.03), h * 0.26], [w * (x + 0.03), h * 0.26], [w * (x + 0.05), h * 0.62]], '#f6efe2'); round(g, w * (x - 0.042), h * 0.38, w * 0.084, h * 0.06, 0, '#ff7a3d'); circle(g, w * x, h * 0.22, w * 0.035, b); } },
  cloud(g, w, h, a, b, d) { const r = rng(5); for (let i = 0; i < 26; i++) circle(g, w * r(), h * (0.15 + r() * 0.8), w * (0.06 + r() * 0.12), mix(i % 3 ? a : b, d, r() * 0.35)); for (let i = 0; i < 9; i++) spark(g, w * r(), h * r(), w * 0.035, '#ffffff'); },
  patch(g, w, h, a, b, d) { const x = w / 2, y = h * 0.42, r = Math.min(w, h) * 0.26; circle(g, x, y, r, b); circle(g, x, y, r * 0.82, d); poly(g, [[x, y - r * 0.6], [x + r * 0.42, y + r * 0.45], [x, y + r * 0.2], [x - r * 0.42, y + r * 0.45]], b); },
  compass(g, w, h, a, b, d) { const x = w / 2, y = h * 0.42, r = Math.min(w, h) * 0.3; ring(g, x, y, r, r, 0, r * 0.1, b); spark(g, x, y, r * 0.85, b, 0.22); g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.translate(-x, -y); spark(g, x, y, r * 0.5, mix(b, d, 0.3), 0.3); g.restore(); circle(g, x, y, r * 0.14, d); },
  drift(g, w, h, a, b, d) { const r = rng(9); for (let i = 0; i < 24; i++) circle(g, w * r(), h * r() * 0.8, w * 0.008 * (1 + r() * 2), '#ffffff'); circle(g, w * 0.86, h * 0.72, w * 0.36, d); circle(g, w * 0.8, h * 0.68, w * 0.28, mix(d, a, 0.3)); g.save(); g.translate(w * 0.36, h * 0.46); g.rotate(-0.4); round(g, -w * 0.18, -w * 0.11, w * 0.36, w * 0.22, w * 0.11, '#f6efe2'); circle(g, w * 0.07, 0, w * 0.07, '#7fc4e0'); poly(g, [[-w * 0.17, -w * 0.09], [-w * 0.28, -w * 0.16], [-w * 0.26, w * 0.02]], b); poly(g, [[-w * 0.17, w * 0.09], [-w * 0.28, w * 0.16], [-w * 0.26, -w * 0.02]], b); g.restore(); },
  tide(g, w, h, a, b, d) { for (let i = 0; i < 5; i++) { const y = h * (0.42 + i * 0.13); wave(g, 0, y, w, h * 0.035, 1.5 + i * 0.3, h, mix(d, a, i % 2 ? 0.75 : 0.25)); } poly(g, [[w * 0.42, h * 0.5], [w * 0.5, h * 0.16], [w * 0.58, h * 0.5]], b); circle(g, w * 0.5, h * 0.2, w * 0.07, '#ffffff'); },
  dock(g, w, h, a, b, d) { const hex = (x, y, r, c) => { const p = []; for (let i = 0; i < 6; i++) p.push([x + Math.cos(i * Math.PI / 3 + 0.52) * r, y + Math.sin(i * Math.PI / 3 + 0.52) * r]); poly(g, p, c); }; const r = w * 0.13; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) hex(w * (0.16 + i * 0.24 + (j % 2) * 0.12), h * (0.3 + j * 0.2), r, [a, b, d][(i + j * 2) % 3]); for (const [x, y] of [[0.4, 0.3], [0.66, 0.5], [0.28, 0.52]]) { round(g, w * x - w * 0.07, h * y, w * 0.14, h * 0.05, 9, '#f6efe2'); poly(g, [[w * x, h * (y - 0.1)], [w * x + w * 0.06, h * y], [w * x, h * y]], '#ff7a3d'); } },
  salvage(g, w, h, a, b, d) { const x = w * 0.5; round(g, x - w * 0.025, 0, w * 0.05, h * 0.34, 0, d); g.strokeStyle = b; g.lineWidth = w * 0.07; g.lineCap = 'round'; g.beginPath(); g.arc(x, h * 0.48, w * 0.16, -Math.PI * 0.95, Math.PI * 0.55); g.stroke(); for (const [u, v, s, c] of [[0.24, 0.78, 0.2, a], [0.5, 0.82, 0.24, d], [0.76, 0.77, 0.2, b], [0.38, 0.68, 0.14, d]]) { g.save(); g.translate(w * u, h * v); g.rotate(u * 5); round(g, -w * s / 2, -w * s / 2, w * s, w * s * 0.8, w * 0.02, mix(c, '#ffffff', 0.2)); g.restore(); } },
  council(g, w, h, a, b, d) { const x = w / 2, y = h * 0.5, r = Math.min(w, h) * 0.3; ring(g, x, y, r, r, 0, r * 0.12, b); for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; circle(g, x + Math.cos(t) * r, y + Math.sin(t) * r, r * 0.2, i % 2 ? b : '#ff7a3d'); circle(g, x + Math.cos(t) * r, y + Math.sin(t) * r, r * 0.09, d); } spark(g, x, y, r * 0.55, '#f6efe2', 0.35); },
  star(g, w, h, a, b) { spark(g, w / 2, h * 0.3, Math.min(w, h) * 0.2, b, 0.35); },
  mystery(g, w, h, a, b, d) { for (const [x, t, c] of [[0.34, -0.3, mix(a, d, 0.4)], [0.66, 0.3, mix(a, d, 0.25)], [0.5, 0, b]]) { g.save(); g.translate(w * x, h * 0.52); g.rotate(t); const u = h * 0.26; round(g, -u * 0.7, -u, u * 1.4, u * 2, u * 0.16, c); round(g, -u * 0.52, -u * 0.8, u * 1.04, u * 1.6, u * 0.1, d); spark(g, 0, 0, u * 0.42, c); g.restore(); } },
};
// [main, second, dark, motif]
export const LOOK = {
  sleeves_plain: ['#7fc4e0', '#f6efe2', '#1f5563', 'orbit'], sleeves_star: ['#24406b', '#ffd873', '#0d1b2a', 'chart'], sleeves_holo: ['#3b2f6b', '#ff9ade', '#1b1440', 'grid'],
  deck_dawn: ['#ff7a3d', '#ffc845', '#b3261e', 'flare'], deck_rings: ['#4aa8cc', '#d9f3ff', '#14505c', 'frost'], deck_abyss: ['#33246b', '#a58bff', '#0f0b2b', 'voidy'],
  case_shell: ['#f08a78', '#ffe0cf', '#8c2f3f', 'shell'], case_hull: ['#8fa3b0', '#ffc845', '#33475a', 'plates'],
  dice_moon: ['#5a6b86', '#e6dfcf', '#2b374c', 'moon'], dice_plasma: ['#5a2f9e', '#7dffd6', '#22104a', 'plasma'],
  mat_harbor: ['#2f8fb0', '#ffc845', '#1f5563', 'harbor'], mat_nebula: ['#a04fa0', '#ff9a8a', '#3a1c52', 'cloud'],
  binder_crew: ['#ff7a3d', '#f6efe2', '#a63f16', 'patch'], binder_captain: ['#1b3555', '#ffc845', '#0d1b2a', 'compass'],
  comic_drift: ['#5b86d6', '#ff7a3d', '#1f2f6b', 'drift'], comic_tide: ['#d6336c', '#ffc845', '#1f5563', 'tide'],
  game_dock: ['#58d6b0', '#ffc845', '#1f5563', 'dock'], game_salvage: ['#d9773f', '#ffd48a', '#4a2a2a', 'salvage'], game_council: ['#6b3263', '#ffc845', '#2f1230', 'council'],
  plush_a: ['#8fd0ea', '#fff1d6', '#2f6d8c', 'star'], plush_b: ['#f5a6b8', '#fff1d6', '#9c3f5c', 'star'],
  fig_a: ['#58d6b0', '#f6efe2', '#1f5563', 'orbit'], fig_b: ['#ffc845', '#6b3263', '#3a1c52', 'chart'],
  bulk_s: ['#6fa39a', '#ffc845', '#244a48', 'mystery'], bulk_l: ['#b98a5a', '#ff7a3d', '#4a3020', 'mystery'],
};
export function look(id) {
  const p = PRODUCT[id];
  if (LOOK[id]) return LOOK[id];
  const c = SET[p.set]?.colors || ['#ff7a3d', '#ffc845', '#7a1f3d'];
  return p.tier === 'prism' ? [c[2], c[1], c[0], 'prism'] : [c[0], c[1], c[2], 'set'];
}
const tryArt = (cards, id, w, h) => { try { return cards?.packArt?.(id, Math.round(w), Math.round(h)) || null; } catch { return null; } };

export function paintFront(g, id, w, h, cards) {
  const p = PRODUCT[id], [a, b, d, motif] = look(id);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  if (p.cat === 'pack') {
    const art = tryArt(cards, id, w, h);
    if (art) g.drawImage(art, 0, 0, w, h);
    else {
      const c = SET[p.set].colors;
      g.fillStyle = p.tier === 'prism' ? c[2] : c[0]; g.fillRect(0, 0, w, h);
      SET_ART[p.set](g, w, h, c);
      if (p.tier === 'prism') for (let i = -2; i < 6; i++) { g.globalAlpha = 0.16; poly(g, [[w * i * 0.25, 0], [w * (i * 0.25 + 0.1), 0], [w * (i * 0.25 + 0.5), h], [w * (i * 0.25 + 0.4), h]], '#ffffff'); g.globalAlpha = 1; }
      round(g, w * 0.08, h * 0.12, w * 0.84, h * 0.17, h * 0.04, '#f6efe2'); fitText(g, SET[p.set].name, w / 2, h * 0.205, w * 0.76, h * 0.085, {lines: 2, color: c[2]});
    }
    for (const y of [0, h * 0.95]) for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(13,27,42,.18)'; g.fillRect(w * i / 12, y, w / 12, h * 0.05); }
  } else if (p.cat === 'boosterbox') {
    const c = SET[p.set].colors, prism = p.tier === 'prism', m = h * 0.07, pw = h * 0.56;
    g.fillStyle = prism ? c[2] : c[0]; g.fillRect(0, 0, w, h);
    g.fillStyle = prism ? c[0] : c[2]; g.fillRect(0, h * 0.74, w, h * 0.26);
    g.fillStyle = c[1]; g.fillRect(0, h * 0.72, w, h * 0.03);
    const art = tryArt(cards, id.replace('bbox', 'pack').replace('pbox', 'prism'), pw * 2, h * 1.6);
    g.save(); g.translate(m + pw / 2, h * 0.5); g.rotate(-0.09);
    round(g, -pw / 2 - 4, -h * 0.42 - 4, pw + 8, h * 0.84 + 8, 8, '#f6efe2');
    if (art) g.drawImage(art, -pw / 2, -h * 0.42, pw, h * 0.84);
    else { g.beginPath(); g.rect(-pw / 2, -h * 0.42, pw, h * 0.84); g.clip(); g.translate(-pw / 2, -h * 0.42); g.fillStyle = c[0]; g.fillRect(0, 0, pw, h); SET_ART[p.set](g, pw, h * 0.84, c); }
    g.restore();
    const tx = m * 2 + pw + (w - m * 2.6 - pw) / 2, tw = w - pw - m * 3.6;
    fitText(g, SET[p.set].name, tx, h * 0.36, tw, h * 0.2, {lines: 2, color: on(prism ? c[2] : c[0])});
    fitText(g, prism ? '12 prism packs' : '12 packs', tx, h * 0.87, tw, h * 0.12, {color: on(prism ? c[0] : c[2]), font: TEXT, weight: 600});
  } else if (p.cat === 'figure') {
    round(g, w * 0.08, h * 0.05, w * 0.84, h * 0.72, w * 0.07, '#dfeff2'); MOTIF[motif](g, w, h * 0.78, '#dfeff2', b, d);
    fitText(g, p.name.split(': ')[1], w / 2, h * 0.88, w * 0.86, h * 0.09, {color: on(a)});
  } else if (p.cat === 'playmat') {
    MOTIF[motif](g, w, h, a, b, d); round(g, w * 0.36, h * 0.3, w * 0.28, h * 0.4, w * 0.02, '#f6efe2');
    g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); fitText(g, p.name.replace(' Playmat', ''), 0, 0, h * 0.36, w * 0.09, {color: d, lines: 2}); g.restore();
  } else if (p.cat === 'game') {
    MOTIF[motif](g, w, h, a, b, d); g.fillStyle = d; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = b; g.fillRect(0, h * 0.195, w, h * 0.015);
    fitText(g, p.name, w / 2, h * 0.1, w * 0.9, h * 0.12, {color: '#f6efe2'}); round(g, w * 0.04, h * 0.88, w * 0.3, h * 0.08, 9, '#f6efe2'); fitText(g, '2 to 5 players', w * 0.19, h * 0.922, w * 0.27, h * 0.045, {font: TEXT, weight: 600});
  } else if (p.cat === 'comic') {
    MOTIF[motif](g, w, h, a, b, d); g.fillStyle = b; g.fillRect(0, 0, w, h * 0.22); fitText(g, p.name.split(',')[0], w / 2, h * 0.115, w * 0.9, h * 0.13, {lines: 1, color: on(b)}); circle(g, w * 0.86, h * 0.9, w * 0.1, '#f6efe2'); fitText(g, '1', w * 0.86, h * 0.905, w * 0.2, w * 0.13, {});
  } else if (p.cat === 'bulk') {
    MOTIF[motif](g, w, h, a, b, d); if (id === 'bulk_l') for (const y of [0.02, 0.9]) { g.fillStyle = mix(a, d, 0.35); g.fillRect(0, h * y, w, h * 0.08); }
  } else if (p.cat === 'deck') {
    g.fillStyle = d; g.fillRect(0, h * 0.7, w, h * 0.3); round(g, w * 0.1, h * 0.08, w * 0.8, h * 0.58, w * 0.09, mix(a, d, 0.35)); MOTIF[motif](g, w, h * 0.75, a, b, d);
    fitText(g, p.name.split(': ')[1], w / 2, h * 0.8, w * 0.84, h * 0.12, {color: '#f6efe2'}); fitText(g, 'Starter deck', w / 2, h * 0.92, w * 0.84, h * 0.065, {color: b, font: TEXT, weight: 600});
  } else {
    MOTIF[motif](g, w, h * 0.94, a, b, d);
    if (p.cat === 'sleeves') { round(g, w * 0.08, h * 0.8, w * 0.84, h * 0.15, h * 0.03, '#f6efe2'); fitText(g, p.name.replace(' Sleeves', ''), w / 2, h * 0.88, w * 0.76, h * 0.09, {}); }
    if (p.cat === 'binder') { g.fillStyle = b; g.fillRect(0, h * 0.78, w, h * 0.09); g.fillStyle = mix(a, d, 0.5); g.fillRect(0, 0, w * 0.08, h); }
  }
  g.restore();
}

// Product atlas ------------------------------------------------------------------------------------
// Each 8 x 6 cell holds: front art, a side strip and a top strip, plus the white corner that untextured faces use.
export const COLS = 8, ROWS = 6;
export const FRONT = [0.012, 0.012, 0.69, 0.988], SIDE = [0.712, 0.3, 0.988, 0.988], TOP = [0.712, 0.08, 0.988, 0.28];
const index = Object.fromEntries(PRODUCTS.map((p, i) => [p.id, i]));
export const cellOf = (i) => [(i % COLS) / COLS, 1 - (Math.floor(i / COLS) + 1) / ROWS, 1 / COLS, 1 / ROWS];
export const productCell = (id) => cellOf(index[id] ?? COLS * ROWS - 1);
export const KIT = COLS * ROWS - 1;                             // furniture cartons

const inCell = (g, S, i, [u0, v0, u1, v1], w, h, fn) => {       // paint in real proportions, stored stretched
  const x = (i % COLS + u0) * S, y = (Math.floor(i / COLS) + 1 - v1) * S, W = (u1 - u0) * S, H = (v1 - v0) * S;
  g.save(); g.translate(x, y); g.scale(W / w, H / h); fn(g, w, h); g.restore();
};
export function paintProducts(cv, cards) {
  const g = cv.getContext('2d'), S = cv.width / COLS;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
  PRODUCTS.forEach((p, i) => {
    const [a, b, d] = look(p.id), [w, h, z] = p.size, k = S / Math.max(w, h);
    const fw = p.cat === 'playmat' || p.cat === 'dice' ? w * Math.PI : w;
    const x = (i % COLS) * S, y = Math.floor(i / COLS) * S;
    g.fillStyle = a; g.fillRect(x, y, S * 0.7, S); g.fillStyle = d; g.fillRect(x + S * 0.7, y, S * 0.3, S * 0.93);
    inCell(g, S, i, FRONT, fw * k, h * k, (c, W, H) => paintFront(c, p.id, W, H, cards));
    const main = p.cat === 'boosterbox' && p.tier === 'prism' ? SET[p.set].colors[2] : a;
    inCell(g, S, i, SIDE, z * k, h * k, (c, W, H) => {
      c.fillStyle = p.cat === 'game' || p.cat === 'binder' ? d : main; c.fillRect(0, 0, W, H);
      if (p.cat === 'comic') { c.fillStyle = '#f6efe2'; c.fillRect(0, 0, W, H); return; }
      c.fillStyle = b; c.fillRect(0, H * 0.72, W, H * 0.05);
      if (p.set && SET[p.set]) { c.save(); c.translate(W * 0.08, H * 0.14); c.beginPath(); c.rect(0, 0, W * 0.84, H * 0.5); c.clip(); SET_ART[p.set](c, W * 0.84, H * 0.5, SET[p.set].colors); c.restore(); }
      else if (W > H * 0.3) { c.save(); c.translate(0, H * 0.08); MOTIF[LOOK[p.id]?.[3] || 'star'](c, W, H * 0.6, main, b, d); c.restore(); }
      else { c.save(); c.translate(W / 2, H * 0.36); c.rotate(-Math.PI / 2); fitText(c, p.name, 0, 0, H * 0.6, W * 0.62, {color: on(p.cat === 'game' || p.cat === 'binder' ? d : main)}); c.restore(); }
    });
    inCell(g, S, i, TOP, w * k, z * k, (c, W, H) => {
      c.fillStyle = main; c.fillRect(0, 0, W, H); c.strokeStyle = b; c.lineWidth = H * 0.05; c.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
      fitText(c, p.set && p.cat !== 'deck' ? SET[p.set].name : p.name.replace(/: .*| Deck Case| Playmat/, ''), W / 2, H / 2, W * 0.8, H * 0.32, {color: on(main), lines: 2});
    });
    g.fillStyle = '#ffffff'; g.fillRect(x + S * 0.88, y + S * 0.935, S * 0.12, S * 0.065);
  });
}

// Carton stickers: one square per product, last cell = furniture kit.
export function paintLabels(cv, cards) {
  const g = cv.getContext('2d'), S = cv.width / COLS;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
  PRODUCTS.forEach((p, i) => {
    const x = (i % COLS) * S, y = Math.floor(i / COLS) * S, [a, , d] = look(p.id);
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, S, S); g.clip();
    g.fillStyle = '#f6efe2'; g.fillRect(0, 0, S, S); g.fillStyle = a; g.fillRect(0, 0, S, S * 0.66);
    const [w, h] = p.size, k = Math.min(S * 0.78 / w, S * 0.56 / h);
    g.save(); g.translate(S / 2 - w * k / 2, S * 0.33 - h * k / 2); round(g, -3, -3, w * k + 6, h * k + 6, 5, '#f6efe2');
    if (p.cat === 'plush') { const r = h * k; circle(g, w * k / 2, r / 2, r * 0.48, a); circle(g, w * k / 2 - r * 0.14, r * 0.45, r * 0.045, d); circle(g, w * k / 2 + r * 0.14, r * 0.45, r * 0.045, d); }
    else paintFront(g, p.id, w * k, h * k, cards);
    g.restore();
    fitText(g, p.name, S * 0.47, S * 0.83, S * 0.86, S * 0.13, {lines: 2, color: d, font: TEXT, weight: 600});
    g.restore(); g.fillStyle = '#ffffff'; g.fillRect(x + S * 0.9, y + S * 0.94, S * 0.1, S * 0.06);
  });
  const x = (KIT % COLS) * S, y = Math.floor(KIT / COLS) * S;
  round(g, x, y, S, S * 0.94, 0, '#1f5563'); round(g, x + S * 0.2, y + S * 0.2, S * 0.6, S * 0.12, S * 0.03, '#f6efe2'); round(g, x + S * 0.2, y + S * 0.4, S * 0.6, S * 0.12, S * 0.03, '#ff7a3d');
  round(g, x + S * 0.24, y + S * 0.14, S * 0.07, S * 0.52, S * 0.02, '#ffc845'); round(g, x + S * 0.69, y + S * 0.14, S * 0.07, S * 0.52, S * 0.02, '#ffc845');
  fitText(g, 'Furniture kit', x + S / 2, y + S * 0.8, S * 0.8, S * 0.12, {color: '#f6efe2', font: TEXT, weight: 600});
}

// Sprites: glow, shadow, puffs and speech bubbles, 8 x 4 cells -------------------------------------
export const ICONS = ['heart', 'smile', 'sad', 'angry', 'price', 'question', 'alert', 'cards', 'trade', 'dust', 'wait', 'star', 'money', 'search', 'duel', 'empty', 'talk', 'crew', 'cheer', 'bag', 'clock', 'crowd', 'table', 'deal'];
const SPR = {glow: 0, shadow: 1, puff: 2, spark: 3, ringglow: 4, softbox: 5};
export const spriteCell = (name) => { const i = SPR[name] ?? 8 + Math.max(0, ICONS.indexOf(name) < 0 ? ICONS.indexOf('talk') : ICONS.indexOf(name)); return [(i % 8) / 8 + 0.002, 1 - (Math.floor(i / 8) + 1) / 4 + 0.004, 0.121, 0.242]; };
export function paintSprites(cv) {
  const g = cv.getContext('2d'), S = cv.width / 8;
  g.clearRect(0, 0, cv.width, cv.height);
  const cell = (i, fn) => { g.save(); g.translate((i % 8) * S, Math.floor(i / 8) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); fn(); g.restore(); };
  const radial = (stops) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.49); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, S, S); };
  cell(0, () => radial([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.55)'], [0.5, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,0)']]));
  cell(1, () => { g.filter = `blur(${S * 0.07}px)`; round(g, S * 0.17, S * 0.17, S * 0.66, S * 0.66, S * 0.16, 'rgba(255,255,255,1)'); g.filter = 'none'; });
  cell(2, () => { for (const [x, y, r] of [[0.4, 0.55, 0.24], [0.6, 0.6, 0.2], [0.55, 0.42, 0.22]]) { const q = g.createRadialGradient(S * x, S * y, 0, S * x, S * y, S * r); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); } });
  cell(3, () => { spark(g, S / 2, S / 2, S * 0.42, '#ffffff', 0.2); });
  cell(4, () => radial([[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,0)'], [0.78, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]));
  cell(5, () => { g.filter = `blur(${S * 0.1}px)`; round(g, S * 0.24, S * 0.24, S * 0.52, S * 0.52, S * 0.1, '#ffffff'); g.filter = 'none'; });
  const I = '#0d1b2a', T = '#ff7a3d', M = '#2fae88', Y = '#f0b020', B = '#d6336c';
  const draw = {
    heart(c) { g.fillStyle = B; g.beginPath(); g.moveTo(c, c * 1.42); g.bezierCurveTo(c * 0.3, c * 0.98, c * 0.52, c * 0.46, c, c * 0.8); g.bezierCurveTo(c * 1.48, c * 0.46, c * 1.7, c * 0.98, c, c * 1.42); g.fill(); },
    face(c, col, mouth, brow) { circle(g, c, c, c * 0.46, col); circle(g, c - c * 0.17, c * 0.92, c * 0.06, I); circle(g, c + c * 0.17, c * 0.92, c * 0.06, I); g.strokeStyle = I; g.lineWidth = c * 0.07; g.lineCap = 'round'; g.beginPath(); mouth > 0 ? g.arc(c, c * 1.04, c * 0.2, 0.3, Math.PI - 0.3) : g.arc(c, c * 1.32, c * 0.18, Math.PI + 0.4, -0.4); g.stroke(); if (brow) { g.beginPath(); g.moveTo(c * 0.68, c * 0.72); g.lineTo(c * 0.9, c * 0.82); g.moveTo(c * 1.32, c * 0.72); g.lineTo(c * 1.1, c * 0.82); g.stroke(); } },
    smile(c) { draw.face(c, Y, 1); }, sad(c) { draw.face(c, '#7fc4e0', -1); }, angry(c) { draw.face(c, '#ef7f7f', -1, true); },
    tagShape(c, col) { g.save(); g.translate(c, c); g.rotate(-0.5); round(g, -c * 0.42, -c * 0.26, c * 0.84, c * 0.52, c * 0.12, col); circle(g, -c * 0.28, 0, c * 0.07, '#f6efe2'); g.restore(); },
    price(c) { draw.tagShape(c, B); poly(g, [[c * 1.12, c * 0.72], [c * 1.34, c * 1.02], [c * 1.2, c * 1.02], [c * 1.2, c * 1.24], [c * 1.04, c * 1.24], [c * 1.04, c * 1.02], [c * 0.9, c * 1.02]], '#f6efe2'); },
    glyph(c, t, col) { fitText(g, t, c, c * 1.02, c, c * 0.86, {color: col}); },
    question(c) { draw.glyph(c, '?', T); }, alert(c) { draw.glyph(c, '!', B); },
    cards(c) { for (const [t, col] of [[-0.35, T], [0.02, Y], [0.38, M]]) { g.save(); g.translate(c, c * 1.3); g.rotate(t); round(g, -c * 0.2, -c * 0.72, c * 0.4, c * 0.58, c * 0.06, I); round(g, -c * 0.15, -c * 0.67, c * 0.3, c * 0.48, c * 0.04, col); g.restore(); } },
    trade(c) { for (const [y, s, col] of [[0.82, 1, T], [1.18, -1, M]]) { round(g, c * 0.62, c * (y - 0.05), c * 0.72, c * 0.1, 3, col); poly(g, [[c + s * c * 0.5, c * y], [c + s * c * 0.22, c * (y - 0.17)], [c + s * c * 0.22, c * (y + 0.17)]], col); } },
    dust(c) { for (const [x, y, r] of [[0.74, 1.1, 0.2], [1.02, 0.96, 0.26], [1.28, 1.12, 0.18]]) circle(g, c * x, c * y, c * r, '#a9a08e'); spark(g, c * 0.72, c * 0.72, c * 0.14, Y); spark(g, c * 1.34, c * 0.72, c * 0.1, Y); },
    wait(c) { circle(g, c, c, c * 0.44, I); circle(g, c, c, c * 0.35, '#f6efe2'); g.strokeStyle = T; g.lineWidth = c * 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(c, c * 0.76); g.lineTo(c, c); g.lineTo(c * 1.18, c * 1.08); g.stroke(); },
    star(c) { spark(g, c, c, c * 0.52, Y, 0.45); },
    money(c) { circle(g, c, c, c * 0.42, Y); ring(g, c, c, c * 0.32, c * 0.32, 0, c * 0.05, '#a86f00'); draw.glyph(c, '$', '#7a5200'); },
    search(c) { ring(g, c * 0.9, c * 0.9, c * 0.26, c * 0.26, 0, c * 0.11, I); g.strokeStyle = T; g.lineWidth = c * 0.14; g.lineCap = 'round'; g.beginPath(); g.moveTo(c * 1.12, c * 1.12); g.lineTo(c * 1.36, c * 1.36); g.stroke(); },
    duel(c) { for (const [s, col] of [[-1, T], [1, '#4a86d8']]) { g.save(); g.translate(c + s * c * 0.2, c); g.rotate(s * 0.35); round(g, -c * 0.2, -c * 0.32, c * 0.4, c * 0.62, c * 0.06, col); g.restore(); } spark(g, c, c, c * 0.3, '#ffffff', 0.35); },
    empty(c) { for (const y of [0.74, 1.24]) round(g, c * 0.55, c * y, c * 0.9, c * 0.08, 2, I); round(g, c * 0.55, c * 0.6, c * 0.08, c * 0.76, 2, I); round(g, c * 1.37, c * 0.6, c * 0.08, c * 0.76, 2, I); draw.glyph(c, '?', B); },
    clock(c) { draw.wait(c); }, deal(c) { draw.trade(c); },
    crowd(c) { for (const [x, y, col] of [[0.68, 0.9, M], [1.32, 0.9, Y], [1, 1, T]]) { circle(g, c * x, c * (y - 0.16), c * 0.16, col); round(g, c * (x - 0.24), c * (y + 0.04), c * 0.48, c * 0.34, c * 0.14, col); } },
    table(c) { round(g, c * 0.56, c * 0.86, c * 0.88, c * 0.13, c * 0.05, '#c98a5a'); round(g, c * 0.94, c * 0.96, c * 0.12, c * 0.36, 2, I); round(g, c * 0.76, c * 1.28, c * 0.48, c * 0.08, 3, I); for (const [x, t, col] of [[0.8, -0.2, T], [1.18, 0.2, M]]) { g.save(); g.translate(c * x, c * 0.72); g.rotate(t); round(g, -c * 0.1, -c * 0.14, c * 0.2, c * 0.27, 3, col); g.restore(); } },
    talk(c) { for (const x of [0.7, 1, 1.3]) circle(g, c * x, c, c * 0.1, I); },
    crew(c) { circle(g, c, c * 0.84, c * 0.2, T); round(g, c * 0.66, c * 1.06, c * 0.68, c * 0.34, c * 0.16, T); },
    cheer(c) { spark(g, c, c * 0.95, c * 0.34, T, 0.4); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.28; circle(g, c + Math.cos(t) * c * 0.46, c * 0.95 + Math.sin(t) * c * 0.46, c * 0.06, i % 2 ? M : Y); } },
    bag(c) { round(g, c * 0.62, c * 0.84, c * 0.76, c * 0.56, c * 0.08, T); g.strokeStyle = I; g.lineWidth = c * 0.07; g.beginPath(); g.arc(c, c * 0.84, c * 0.2, Math.PI, 0); g.stroke(); },
  };
  ICONS.forEach((n, i) => cell(8 + i, () => {
    g.shadowColor = 'rgba(13,27,42,.45)'; g.shadowBlur = S * 0.05; g.shadowOffsetY = S * 0.015;
    g.fillStyle = '#f6efe2'; g.beginPath(); g.roundRect(S * 0.08, S * 0.05, S * 0.84, S * 0.74, S * 0.26); g.moveTo(S * 0.38, S * 0.76); g.lineTo(S * 0.5, S * 0.94); g.lineTo(S * 0.62, S * 0.76); g.fill();
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.translate(S * 0.08, -S * 0.0); g.scale(0.84, 0.84); draw[n](S * 0.5);
  }));
}

// Faces for the station folk: 6 expressions x 4 eye styles -----------------------------------------
export const MOODS = ['calm', 'blink', 'happy', 'joy', 'sad', 'wow'];
export const faceCell = (mood, style) => [(MOODS.indexOf(mood) + 0.01) / 8, 1 - (style + 0.99) / 4, 0.98 / 8, 0.98 / 4];
export function paintFaces(cv) {
  const g = cv.getContext('2d'), S = cv.width / 8, I = '#22202c';
  g.clearRect(0, 0, cv.width, cv.height); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let st = 0; st < 4; st++) MOODS.forEach((m, i) => {
    g.save(); g.translate(i * S, st * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip();
    const c = S / 2, ex = S * [0.2, 0.235, 0.18, 0.215][st], ey = S * 0.44, rw = S * [0.062, 0.05, 0.075, 0.058][st], rh = S * [0.1, 0.075, 0.082, 0.115][st];
    for (const s of [-1, 1]) {
      const x = c + s * ex;
      g.fillStyle = 'rgba(232,96,96,.28)'; g.beginPath(); g.ellipse(c + s * S * 0.33, S * 0.61, S * 0.075, S * 0.045, 0, 0, 7); g.fill();
      g.strokeStyle = I; g.lineWidth = S * 0.035;
      if (m === 'blink') { g.beginPath(); g.moveTo(x - rw, ey + rh * 0.3); g.quadraticCurveTo(x, ey + rh * 0.6, x + rw, ey + rh * 0.3); g.stroke(); }
      else if (m === 'joy') { g.beginPath(); g.moveTo(x - rw * 1.2, ey + rh * 0.35); g.quadraticCurveTo(x, ey - rh * 0.9, x + rw * 1.2, ey + rh * 0.35); g.stroke(); }
      else {
        const k = m === 'wow' ? 1.2 : 1;
        g.fillStyle = I; g.beginPath(); g.ellipse(x, ey, rw * k, rh * k, 0, 0, 7); g.fill();
        circle(g, x + rw * 0.25, ey - rh * 0.38 * k, rw * 0.38, '#ffffff'); circle(g, x - rw * 0.3, ey + rh * 0.4, rw * 0.18, 'rgba(255,255,255,.7)');
        if (st === 3) { g.lineWidth = S * 0.022; g.beginPath(); g.moveTo(x + s * rw * 0.9, ey - rh * 0.7); g.lineTo(x + s * rw * 1.7, ey - rh * 1.05); g.stroke(); }
      }
      g.lineWidth = S * 0.028; g.beginPath();                                             // brows
      const b = m === 'sad' ? [-0.02, 0.03] : m === 'wow' ? [-0.07, -0.07] : [0, 0], by = ey - rh * 1.75;
      g.moveTo(x - s * rw * 1.1, by + S * b[0]); g.quadraticCurveTo(x, by - S * 0.022 + S * (b[0] + b[1]) / 2, x + s * rw * 1.1, by + S * b[1]); g.stroke();
    }
    g.strokeStyle = I; g.fillStyle = '#8c2f3f'; g.lineWidth = S * 0.032; g.beginPath();
    const my = S * 0.66;
    if (m === 'happy' || m === 'joy') { g.moveTo(c - S * 0.1, my - S * 0.01); g.quadraticCurveTo(c, my + S * (m === 'joy' ? 0.17 : 0.13), c + S * 0.1, my - S * 0.01); g.closePath(); g.fill(); g.stroke(); }
    else if (m === 'sad') { g.moveTo(c - S * 0.07, my + S * 0.045); g.quadraticCurveTo(c, my - S * 0.02, c + S * 0.07, my + S * 0.045); g.stroke(); }
    else if (m === 'wow') { g.ellipse(c, my + S * 0.02, S * 0.04, S * 0.055, 0, 0, 7); g.fill(); g.stroke(); }
    else { g.moveTo(c - S * 0.06, my); g.quadraticCurveTo(c, my + S * 0.045, c + S * 0.06, my); g.stroke(); }
    g.restore();
  });
}

// Furniture decals: posters, screens and panels on one 2048 x 1024 sheet ---------------------------
const D = (x, y, w, h) => [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024];
export const DECAL = {
  poster_dawn: D(0, 0, 480, 660), poster_rings: D(484, 0, 480, 660), poster_abyss: D(968, 0, 480, 660), poster_fall: D(1452, 0, 480, 660),
  rug: D(0, 668, 500, 350), arcade: D(508, 668, 300, 300), register: D(816, 668, 240, 170), pad: D(1064, 668, 220, 170), mat: D(1292, 668, 280, 280), dial: D(1580, 668, 200, 200),
  recycle: D(816, 846, 160, 160), bot: D(984, 846, 290, 90), bench: D(1580, 876, 280, 130), crate: D(984, 944, 290, 74), swirl: D(1788, 668, 130, 200),
};
export function paintDecals(cv) {
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 2048, 1024);
  const at = (key, fn) => { const [u0, v0, u1, v1] = DECAL[key], x = u0 * 2048, w = (u1 - u0) * 2048, h = (v1 - v0) * 1024, y = (1 - v1) * 1024; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(w, h); g.restore(); };
  const sky = (w, h, a, b) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, w, h); };
  const title = (w, h, t, c, bg) => { g.fillStyle = bg; g.fillRect(0, h * 0.84, w, h * 0.16); fitText(g, t, w / 2, h * 0.925, w * 0.86, h * 0.085, {color: c}); };
  at('poster_dawn', (w, h) => { const c = SET.dawn.colors; sky(w, h, '#ffb07a', c[0]); g.save(); g.translate(0, -h * 0.02); SET_ART.dawn(g, w, h, c); g.restore(); for (const [x, y, k] of [[0.3, 0.9, 1], [0.62, 0.94, 0.7]]) { g.save(); g.translate(w * x, h * (y - 0.18)); g.scale(k, k); g.fillStyle = '#f6efe2'; g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(0, 44, 60, 0); g.closePath(); g.fill(); poly(g, [[0, -8], [0, -92], [48, -8]], c[1]); g.restore(); } title(w, h, 'First Light', '#f6efe2', c[2]); });
  at('poster_rings', (w, h) => { const c = SET.rings.colors; sky(w, h, '#0c3540', c[2]); const r = rng(3); for (let i = 0; i < 60; i++) circle(g, r() * w, r() * h, 1 + r() * 2.4, 'rgba(255,255,255,.7)'); g.save(); g.translate(0, -h * 0.02); SET_ART.rings(g, w, h, c); g.restore(); for (let i = 0; i < 5; i++) { g.save(); g.translate(w * (0.14 + i * 0.18), h * (0.76 - i * 0.03)); g.rotate(-0.42); round(g, -22, -8, 44, 16, 8, i % 2 ? c[0] : c[1]); round(g, -70, -3, 40, 6, 3, 'rgba(255,255,255,.4)'); g.restore(); } title(w, h, 'Ring Runners', c[2], c[0]); });
  at('poster_abyss', (w, h) => { const c = SET.abyss.colors; sky(w, h, '#0a1238', c[2]); SET_ART.abyss(g, w, h * 0.96, c); for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(183,227,255,${0.5 - i * 0.1})`; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h * 0.14, 24 + i * 26, 0.2, Math.PI - 0.2); g.stroke(); } title(w, h, 'Quiet Abyss', c[1], '#0a1238'); });
  at('poster_fall', (w, h) => { const c = SET.fall.colors; sky(w, h, c[2], '#7a2350'); SET_ART.fall(g, w, h, c); for (let i = 0; i < 7; i++) { const x = w * (i / 6), k = h * (0.1 + (i * 0.37 % 1) * 0.1); poly(g, [[x - 60, h * 0.86], [x, h * 0.86 - k], [x + 60, h * 0.86]], i % 2 ? '#2b0a2a' : '#4a1547'); } title(w, h, 'Starfall', c[1], '#2b0a2a'); });
  at('rug', (w, h) => { g.fillStyle = '#1f5563'; g.fillRect(0, 0, w, h); const x = w / 2, y = h / 2; for (const [k, c] of [[1, '#f6efe2'], [0.92, '#ff7a3d'], [0.74, '#f6efe2'], [0.68, '#1f5563'], [0.44, '#ffc845'], [0.38, '#1f5563']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, x * k, y * k, 0, 0, 7); g.fill(); } circle(g, x, y, 34, '#ff7a3d'); circle(g, x + x * 0.55, y - y * 0.1, 15, '#58d6b0'); circle(g, x - x * 0.3, y + y * 0.28, 11, '#f6efe2'); });
  at('arcade', (w, h) => { sky(w, h, '#1b1440', '#0d1b2a'); g.strokeStyle = '#58d6b0'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.globalAlpha = 0.25 + i * 0.09; g.beginPath(); g.moveTo(0, h * (0.58 + i * i * 0.0075)); g.lineTo(w, h * (0.58 + i * i * 0.0075)); g.stroke(); } for (let i = -6; i <= 6; i++) { g.globalAlpha = 0.6; g.beginPath(); g.moveTo(w / 2 + i * 10, h * 0.58); g.lineTo(w / 2 + i * 60, h); g.stroke(); } g.globalAlpha = 1; circle(g, w / 2, h * 0.44, 48, '#ff7a3d'); for (let i = 0; i < 4; i++) { g.fillStyle = '#1b1440'; g.fillRect(0, h * (0.42 + i * 0.05), w, 4 + i); } for (const [x, y] of [[0.2, 0.2], [0.8, 0.26], [0.32, 0.36]]) spark(g, w * x, h * y, 12, '#ffc845'); poly(g, [[w / 2, h * 0.76], [w / 2 + 26, h * 0.9], [w / 2, h * 0.86], [w / 2 - 26, h * 0.9]], '#f6efe2'); fitText(g, 'High score 88200', w / 2, h * 0.07, w * 0.9, 24, {color: '#f6efe2'}); });
  at('register', (w, h) => { g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, w, h); round(g, 12, 12, w - 24, 34, 8, '#58d6b0'); for (let i = 0; i < 4; i++) { round(g, 12, 58 + i * 25, 120, 12, 6, '#4a6072'); round(g, 170, 58 + i * 25, 56, 12, 6, '#f6efe2'); } });
  at('pad', (w, h) => { g.fillStyle = '#12303a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#58d6b0'; g.lineWidth = 7; const m = 20, l = 34; for (const [x, y, a, b] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) { g.beginPath(); g.moveTo(x + a * l, y); g.lineTo(x, y); g.lineTo(x, y + b * l); g.stroke(); } round(g, 34, h / 2 - 3, w - 68, 6, 3, '#ff7a3d'); });
  at('mat', (w, h) => { g.fillStyle = '#24508a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7fc4e0'; g.lineWidth = 6; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 22); g.stroke(); g.beginPath(); g.moveTo(12, h / 2); g.lineTo(w - 12, h / 2); g.stroke(); circle(g, w / 2, h / 2, 34, '#7fc4e0'); spark(g, w / 2, h / 2, 26, '#24508a', 0.35); for (const y of [0.16, 0.66]) for (let i = 0; i < 3; i++) { g.globalAlpha = 0.5; g.lineWidth = 4; g.beginPath(); g.roundRect(w * (0.16 + i * 0.25), h * y, w * 0.18, h * 0.2, 7); g.stroke(); g.globalAlpha = 1; } });
  at('dial', (w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); circle(g, w / 2, h / 2, w * 0.48, '#ffc845'); circle(g, w / 2, h / 2, w * 0.4, '#1b2f45'); for (let i = 0; i < 24; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(i / 24 * 6.283); g.fillStyle = '#f6efe2'; g.fillRect(-2, -w * 0.37, 4, i % 6 ? 9 : 18); g.restore(); } circle(g, w / 2, h / 2, w * 0.2, '#ffc845'); round(g, w / 2 - 5, h * 0.33, 10, 30, 4, '#0d1b2a'); });
  at('recycle', (w, h) => { g.fillStyle = '#2f7d68'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f6efe2'; g.lineWidth = 15; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(w / 2, h / 2, 42, s + 0.35, s + Math.PI - 0.35); g.stroke(); g.save(); g.translate(w / 2, h / 2); g.rotate(s + Math.PI - 0.3); poly(g, [[22, -2], [64, -2], [42, 26]], '#f6efe2'); g.restore(); } });
  at('bot', (w, h) => { g.fillStyle = '#6b3263'; g.fillRect(0, 0, w, h); fitText(g, 'Rip-O-Matic', w / 2, h / 2 + 2, w * 0.86, 40, {color: '#ffc845'}); });
  at('bench', (w, h) => { g.fillStyle = '#1f5563'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { round(g, 12 + i * 66, 12, 56, h - 24, 8, ['#ff7a3d', '#58d6b0', '#ffc845', '#d6336c'][i]); round(g, 20 + i * 66, 22, 40, h - 44, 5, '#f6efe2'); } });
  at('crate', (w, h) => { for (let i = -2; i < 14; i++) poly(g, [[i * 30, 0], [i * 30 + 15, 0], [i * 30 + 45, h], [i * 30 + 30, h]], '#ffc845'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; });
  at('swirl', (w, h) => { sky(w, h, '#ffc845', '#ff7a3d'); });
  g.fillStyle = '#ffffff'; g.fillRect(1900, 970, 148, 54);
}

// Finishes ------------------------------------------------------------------------------------------
// Tiles cover 2 x 2 m on floors and 3 m wide x 3.2 m high on walls, and always repeat cleanly.
export function paintFloor(cv, style) {
  const g = cv.getContext('2d'), S = cv.width, [a, b, l] = style.colors, r = rng(11);
  g.fillStyle = a; g.fillRect(0, 0, S, S);
  const P = {
    plate() { const n = 2, k = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { round(g, i * k + 4, j * k + 4, k - 8, k - 8, 18, (i + j) % 2 ? a : b); g.strokeStyle = l; g.lineWidth = 3; g.stroke(); for (const [x, y] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) circle(g, (i + x) * k, (j + y) * k, 5, l); } g.globalAlpha = 0.35; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + 0.5) * S / 4, y = (j + 0.5) * S / 4; round(g, x - 18, y - 4, 36, 8, 4, l); } g.globalAlpha = 1; },
    cork() { for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S, q = 2 + r() * 5; g.globalAlpha = 0.35; for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) circle(g, x + dx, y + dy, q, r() > 0.5 ? b : l); } g.globalAlpha = 1; },
    check() { const k = S / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) round(g, i * k + 2, j * k + 2, k - 4, k - 4, 10, (i + j) % 2 ? b : a); g.globalAlpha = 0.4; g.strokeStyle = l; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.strokeRect(i * k, -9, k, S + 18); g.strokeRect(-9, i * k, S + 18, k); } g.globalAlpha = 1; },
    plank() { const n = 8, k = S / n; for (let i = 0; i < n; i++) { const off = (i * 0.37 % 1) * S; for (const x of [off - S, off]) { g.fillStyle = mix(a, i % 3 ? b : l, (i * 0.31) % 0.6); g.fillRect(x + 2, i * k + 2, S - 4, k - 4); } g.fillStyle = l; g.fillRect(0, i * k - 1.5, S, 3); g.fillRect(off - 1.5, i * k, 3, k); g.globalAlpha = 0.25; for (let q = 0; q < 3; q++) g.fillRect(0, (i + 0.25 + q * 0.25) * k, S, 1.5); g.globalAlpha = 1; } },
    terrazzo() { for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, q = 4 + r() * 11, t = r() * 6, c = [b, l, '#58b8a0', '#5b7287'][Math.floor(r() * 4)]; for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) { const p = []; for (let k = 0; k < 5; k++) p.push([x + dx + Math.cos(t + k * 1.257) * q * (0.6 + ((k * 7 + i) % 5) * 0.12), y + dy + Math.sin(t + k * 1.257) * q * (0.6 + ((k * 3 + i) % 5) * 0.12)]); poly(g, p, c); } } },
    hex() { const n = 4, w = S / n, h = S / 4, R = w / Math.sqrt(3); for (let j = -1; j < 6; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * w + w / 2, y = j * h, p = []; for (let k = 0; k < 6; k++) p.push([x + Math.cos(k * Math.PI / 3 + Math.PI / 6) * (w * 0.56), y + Math.sin(k * Math.PI / 3 + Math.PI / 6) * (h * 0.64)]); poly(g, p, (i + j * 2 + 9) % 3 ? a : b); g.strokeStyle = l; g.lineWidth = 5; g.beginPath(); p.forEach(([X, Y], q) => (q ? g.lineTo(X, Y) : g.moveTo(X, Y))); g.closePath(); g.stroke(); } },
    fan() { const k = S / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.save(); g.translate(i * k, j * k); g.beginPath(); g.rect(0, 0, k, k); g.clip(); const f = (i + j) % 2; for (let q = 0; q < 8; q++) { const t0 = q / 8 * Math.PI / 2, t1 = (q + 1) / 8 * Math.PI / 2; g.save(); if (f) { g.translate(k, 0); g.scale(-1, 1); } poly(g, [[0, 0], [Math.cos(t0) * k * 1.5, Math.sin(t0) * k * 1.5], [Math.cos(t1) * k * 1.5, Math.sin(t1) * k * 1.5]], q % 2 ? a : b); g.restore(); } g.strokeStyle = l; g.lineWidth = 6; g.strokeRect(0, 0, k, k); g.restore(); } },
    inlay() { const k = S / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { round(g, i * k + 3, j * k + 3, k - 6, k - 6, 12, (i + j) % 2 ? a : b); g.strokeStyle = l; g.lineWidth = 4; g.beginPath(); g.arc((i + 0.5) * k, (j + 0.5) * k, k * 0.3, 0, 7); g.stroke(); spark(g, (i + 0.5) * k, (j + 0.5) * k, k * 0.12, l); } },
    wave() { for (let j = 0; j < 8; j++) { g.fillStyle = j % 2 ? a : b; g.beginPath(); g.moveTo(0, j * S / 8); for (let i = 0; i <= 32; i++) g.lineTo(i * S / 32, j * S / 8 + Math.sin(i / 32 * Math.PI * 4) * S * 0.03); g.lineTo(S, S); g.lineTo(0, S); g.fill(); } g.globalAlpha = 0.6; for (let j = 0; j < 8; j += 4) { g.strokeStyle = l; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 32; i++) g.lineTo(i * S / 32, j * S / 8 + S / 16 + Math.sin(i / 32 * Math.PI * 4) * S * 0.03); g.stroke(); } g.globalAlpha = 1; },
  };
  (P[style.pattern] || P.plate)();
}
export function paintWall(cv, style) {
  const g = cv.getContext('2d'), S = cv.width, [a, b, l] = style.colors, r = rng(23);
  g.fillStyle = a; g.fillRect(0, 0, S, S);
  const P = {
    panel() { const n = 2; for (let i = 0; i < n; i++) { const x = i * S / n; round(g, x + 14, S * 0.06, S / n - 28, S * 0.52, 34, b); round(g, x + 22, S * 0.075, S / n - 44, S * 0.49, 28, a); round(g, x + 14, S * 0.63, S / n - 28, S * 0.3, 26, b); } g.fillStyle = l; g.fillRect(0, S * 0.597, S, 5); },
    stripe() { const n = 8; for (let i = 0; i < n; i++) if (i % 2) { g.fillStyle = b; g.fillRect(i * S / n, 0, S / n, S); } g.fillStyle = l; g.fillRect(0, S * 0.62, S, 9); g.fillStyle = b; g.fillRect(0, S * 0.63, S, S * 0.37); },
    scallop() { const n = 6, k = S / n; for (let j = 0; j < 13; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * k + k / 2, y = S - j * k * 0.5 - (S % 1); circle(g, x, y, k * 0.52, l); circle(g, x, y, k * 0.48, j % 2 ? a : b); } },
    wave() { for (let j = 0; j < 9; j++) { g.fillStyle = j % 2 ? a : b; g.beginPath(); const y = j * S / 9; g.moveTo(0, y); for (let i = 0; i <= 40; i++) g.lineTo(i * S / 40, y + Math.sin(i / 40 * Math.PI * 4 + j) * S * 0.022); g.lineTo(S, S); g.lineTo(0, S); g.fill(); } g.fillStyle = l; g.fillRect(0, S * 0.62, S, 6); },
    slat() { const n = 16; for (let i = 0; i < n; i++) { round(g, i * S / n + 3, 0, S / n - 6, S, 6, i % 2 ? a : b); g.fillStyle = l; g.fillRect(i * S / n - 2, 0, 4, S); } g.fillStyle = l; g.fillRect(0, S * 0.6, S, 10); },
    dot() { const n = 10, k = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) circle(g, (i + 0.5) * k, (j + (i % 2 ? 0.25 : 0.75)) * k, k * 0.12, l); g.fillStyle = b; g.fillRect(0, S * 0.62, S, S * 0.38); g.fillStyle = l; g.fillRect(0, S * 0.615, S, 8); },
    chart() { for (let i = 0; i < 150; i++) circle(g, r() * S, r() * S, 0.8 + r() * 1.8, 'rgba(255,255,255,.55)'); g.strokeStyle = l; g.globalAlpha = 0.55; g.lineWidth = 2.5; for (const [x, y, q] of [[0.25, 0.3, 0.16], [0.72, 0.36, 0.21], [0.46, 0.78, 0.13]]) { g.beginPath(); g.arc(S * x, S * y, S * q, 0, 7); g.stroke(); g.beginPath(); g.arc(S * x, S * y, S * q * 0.55, 0, 7); g.stroke(); } g.globalAlpha = 1; const p = Array.from({length: 11}, () => [0.06 + r() * 0.88, 0.06 + r() * 0.88]); g.strokeStyle = b; g.lineWidth = 4; p.forEach(([x, y], i) => { if (i % 4) { g.beginPath(); g.moveTo(S * p[i - 1][0], S * p[i - 1][1]); g.lineTo(S * x, S * y); g.stroke(); } }); p.forEach(([x, y], i) => spark(g, S * x, S * y, 9 + (i % 3) * 5, l)); },
    ray() { const n = 24; for (let i = 0; i < n; i++) { const t0 = Math.PI + i / n * Math.PI, t1 = Math.PI + (i + 1) / n * Math.PI; for (const c of [0, S]) poly(g, [[c, S * 0.62], [c + Math.cos(t0) * S, S * 0.62 + Math.sin(t0) * S], [c + Math.cos(t1) * S, S * 0.62 + Math.sin(t1) * S]].map(([x, y]) => [Math.max(c - S / 2, Math.min(c + S / 2, x)), y]), i % 2 ? a : b); } g.fillStyle = b; g.fillRect(0, S * 0.62, S, S * 0.38); g.fillStyle = l; g.fillRect(0, S * 0.612, S, 12); },
  };
  (P[style.pattern] || P.panel)();
}

// Signs for the concourse and the shop front, 1024 x 512 ---------------------------------------------
const G = (x, y, w, h) => [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512];
export const SIGN = {name: G(0, 0, 1024, 180), open: G(0, 188, 250, 130), closed: G(258, 188, 250, 130), pad: G(516, 188, 300, 74), crew: G(516, 270, 300, 60), deck: G(0, 326, 420, 84), exit: G(430, 340, 300, 64), ad: G(824, 188, 198, 280),
  ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`bay${i}`, G(i * 100, 416, 94, 90)]))};
export function paintSigns(cv, shopName) {
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 512);
  const at = (key, fn) => { const [u0, v0, u1, v1] = SIGN[key], w = (u1 - u0) * 1024, h = (v1 - v0) * 512; g.save(); g.translate(u0 * 1024, (1 - v1) * 512); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(w, h); g.restore(); };
  const plate = (key, text, bg, fg, glow, size = 0.52) => at(key, (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (glow) { g.shadowColor = fg; g.shadowBlur = h * 0.14; } fitText(g, text, w / 2, h * 0.53, w * 0.86, h * size, {color: fg}); g.shadowBlur = 0; });
  at('name', (w, h) => { g.fillStyle = '#12283b'; g.fillRect(0, 0, w, h); g.shadowColor = '#ffb067'; g.shadowBlur = 22; fitText(g, shopName || 'Holo Harbor', w / 2, h * 0.52, w * 0.86, h * 0.56, {color: '#ffe3bd'}); g.shadowBlur = 0; for (const s of [0, 1]) { circle(g, s ? w - 34 : 34, h / 2, 9, '#58d6b0'); } });
  plate('open', 'Open', '#0f3b35', '#8dffdc', true, 0.42); plate('closed', 'Closed', '#3c1024', '#ff9dbb', true, 0.42);
  plate('pad', 'Deliveries', '#ffc845', '#0d1b2a'); plate('crew', 'Stock room', '#1b2f45', '#ffc845');
  plate('deck', 'Harbor deck', '#ff7a3d', '#fff6e8'); plate('exit', 'Shuttle bay', '#1f5563', '#f6efe2');
  at('ad', (w, h) => { g.fillStyle = '#6b3263'; g.fillRect(0, 0, w, h); for (let i = 5; i > 0; i--) circle(g, w / 2, h * 0.42, i * 17, i % 2 ? '#ffc845' : '#ff7a3d'); round(g, w * 0.36, h * 0.28, w * 0.28, h * 0.28, 8, '#f6efe2'); spark(g, w / 2, h * 0.42, 20, '#d6336c', 0.4); fitText(g, 'Rip one today', w / 2, h * 0.8, w * 0.84, 30, {color: '#f6efe2', lines: 2}); });
  for (let i = 0; i < 5; i++) at(`bay${i}`, (w, h) => { g.fillStyle = '#2f4456'; g.fillRect(0, 0, w, h); circle(g, w / 2, h / 2, 40, '#ffc845'); circle(g, w / 2, h / 2, 33, '#2f4456'); fitText(g, String(i + 1), w / 2, h * 0.53, 50, 44, {color: '#ffc845'}); });
  g.fillStyle = '#ffffff'; g.fillRect(930, 480, 94, 32);
}

export function paintPlanet(cv) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, c = ['#ffb98a', '#f58f5e', '#ffcf9c', '#e2724c', '#ffd9ae', '#f0a071', '#c95a45'];
  for (let j = 0; j < 40; j++) { const y = j * h / 40; g.fillStyle = mix(c[j % 7], c[(j * 3 + 1) % 7], 0.4); g.beginPath(); g.moveTo(0, y); for (let i = 0; i <= 64; i++) g.lineTo(i * w / 64, y + Math.sin(i / 64 * Math.PI * 2 * (2 + j % 3) + j) * h * 0.012); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }
  g.globalAlpha = 0.6; for (const [x, y, k] of [[0.32, 0.6, 1], [0.7, 0.36, 0.6]]) { g.fillStyle = '#b84a3c'; g.beginPath(); g.ellipse(w * x, h * y, w * 0.05 * k, h * 0.045 * k, 0, 0, 7); g.fill(); g.fillStyle = '#ffd9ae'; g.beginPath(); g.ellipse(w * x, h * y, w * 0.03 * k, h * 0.022 * k, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
}
export function paintSign(cv, {text, sub = '', bg, fg, glow = false}) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height;
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (glow) { g.shadowColor = fg; g.shadowBlur = h * 0.12; }
  fitText(g, text, w / 2, sub ? h * 0.42 : h * 0.53, w * 0.88, h * (sub ? 0.46 : 0.56), {color: fg});
  g.shadowBlur = 0;
  if (sub) fitText(g, sub, w / 2, h * 0.8, w * 0.8, h * 0.18, {color: fg, font: TEXT, weight: 600});
}
