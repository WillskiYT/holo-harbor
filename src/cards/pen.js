// A small ink-and-flat-colour drawing kit. Every Driftling, card and pack is drawn with it, which keeps one house style:
// thick rounded ink lines, flat colour, one hard shadow at lower right and one light edge at upper left.
export const INK = '#0d1b2a', CREAM = '#f6efe2';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const alpha = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
export const dark = (h, t = 0.3) => mix(h, '#1a1440', t);
export const light = (h, t = 0.35) => mix(h, '#fff8e6', t);

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}

// ---- Shapes. All return Path2D. Points are flat arrays [x, y, x, y, ...]; y points down. ---------------------------------
const TAU = Math.PI * 2;
export const E = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); return p; };
// Smooth closed blob through the points.
export function B(q, k = 0.5) {
  const p = new Path2D(), n = q.length / 2, at = (i) => { i = ((i % n) + n) % n; return [q[i * 2], q[i * 2 + 1]]; };
  p.moveTo(q[0], q[1]);
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), t = k / 3 * 1.0;
    p.bezierCurveTo(b[0] + (c[0] - a[0]) * t, b[1] + (c[1] - a[1]) * t, c[0] - (d[0] - b[0]) * t, c[1] - (d[1] - b[1]) * t, c[0], c[1]);
  }
  p.closePath();
  return p;
}
// Polygon with rounded corners.
export function P(q, r = 0) {
  const p = new Path2D(), n = q.length / 2, at = (i) => { i %= n; return [q[i * 2], q[i * 2 + 1]]; };
  if (!r) { p.moveTo(q[0], q[1]); for (let i = 1; i < n; i++) p.lineTo(q[i * 2], q[i * 2 + 1]); p.closePath(); return p; }
  const a = at(0), b = at(1);
  p.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  for (let i = 1; i <= n; i++) { const c = at(i), d = at(i + 1); p.arcTo(c[0], c[1], (c[0] + d[0]) / 2, (c[1] + d[1]) / 2, r); p.lineTo((c[0] + d[0]) / 2, (c[1] + d[1]) / 2); }
  p.closePath();
  return p;
}
// Rounded box by its centre.
export function R(x, y, w, h, r = 4, rot = 0) {
  const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, r);
  return at(p, x, y, rot);
}
// Tapered limb along a smooth line. `w` is one width or a list spread along the length.
export function L(q, w, caps = true) {
  const pts = curve(q), n = pts.length, ws = Array.isArray(w) ? w : [w], a = [], b = [];
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * (ws.length - 1), j = Math.min(ws.length - 1, Math.floor(u)), k = Math.min(ws.length - 1, j + 1), hw = (ws[j] + (ws[k] - ws[j]) * (u - j)) / 2;
    const s = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)], d = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, nx = -(e[1] - s[1]) / d, ny = (e[0] - s[0]) / d;
    a.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw, hw, Math.atan2(ny, nx)]); b.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
  }
  const p = new Path2D();
  p.moveTo(a[0][0], a[0][1]);
  for (const v of a) p.lineTo(v[0], v[1]);
  const last = a[n - 1], first = a[0];
  if (caps && last[2] > 0.4) p.arc(pts[n - 1][0], pts[n - 1][1], last[2], last[3], last[3] - Math.PI, true);
  for (let i = n - 1; i >= 0; i--) p.lineTo(b[i][0], b[i][1]);
  if (caps && first[2] > 0.4) p.arc(pts[0][0], pts[0][1], first[2], first[3] + Math.PI, first[3], true);
  p.closePath();
  return p;
}
export function curve(q, steps = 12) {
  const n = q.length / 2, at = (i) => { i = Math.max(0, Math.min(n - 1, i)); return [q[i * 2], q[i * 2 + 1]]; }, out = [];
  for (let i = 0; i < n - 1; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  out.push(at(n - 1));
  return out;
}
// Petal, leaf, flame, feather: narrow base at (x, y), tip `h` away. rot 0 points up, positive turns clockwise.
export function T(x, y, w, h, rot = 0, bend = 0) {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(-w * 0.85, -h * 0.2, -w * 0.55 + bend * 0.3, -h * 0.7, bend, -h);
  p.bezierCurveTo(w * 0.55 + bend * 0.3, -h * 0.7, w * 0.85, -h * 0.2, 0, 0);
  p.closePath();
  return at(p, x, y, rot);
}
// Horn, ear, spike: wide base at (x, y), tip `h` away.
export function H(x, y, w, h, rot = 0, bend = 0) {
  const p = new Path2D();
  p.moveTo(-w / 2, 0);
  p.quadraticCurveTo(-w * 0.42 - bend * 0.12, -h * 0.55, bend, -h);
  p.quadraticCurveTo(w * 0.42 - bend * 0.12, -h * 0.55, w / 2, 0);
  p.quadraticCurveTo(0, w * 0.22, -w / 2, 0);
  p.closePath();
  return at(p, x, y, rot);
}
// Soft cloud edge with n bumps.
export function F(x, y, rx, ry, n = 9, d = 0.22, rot = 0) {
  const p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const a = rot + (i / n) * TAU, m = a - TAU / n / 2, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
    if (!i) p.moveTo(px, py); else p.quadraticCurveTo(x + Math.cos(m) * rx * (1 + d * 2), y + Math.sin(m) * ry * (1 + d * 2), px, py);
  }
  p.closePath();
  return p;
}
// Star, burst or gear outline.
export function S(x, y, r, inner, n = 5, rot = 0, round = 0) {
  const q = [];
  for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? inner : r; q.push(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  return P(q, round);
}
export function gear(x, y, r, n = 8, depth = 0.2, rot = 0) {
  const q = [], ri = r * (1 - depth), s = TAU / n;
  for (let i = 0; i < n; i++) for (const [t, k] of [[0, ri], [0.12, r], [0.42, r], [0.54, ri]]) { const a = rot + (i + t) * s; q.push(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  return P(q, 1);
}
// Slice of a ring, angles in turns (0 is right, 0.25 is down).
export function A(x, y, r0, r1, a0, a1, sy = 1) {
  const p = new Path2D();
  p.ellipse(x, y, r1, r1 * sy, 0, a0 * TAU, a1 * TAU); p.ellipse(x, y, r0, r0 * sy, 0, a1 * TAU, a0 * TAU, true); p.closePath();
  return p;
}
export const ring = (x, y, rx, ry, w, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); p.ellipse(x, y, rx - w, Math.max(0.5, ry - w * Math.max(0.35, ry / rx)), rot, 0, TAU, true); return p; };
export function at(path, x, y, rot = 0, sx = 1, sy = sx) {
  const p = new Path2D(), c = Math.cos(rot), s = Math.sin(rot);
  p.addPath(path, new DOMMatrix([c * sx, s * sx, -s * sy, c * sy, x, y]));
  return p;
}
export const J = (...paths) => { const p = new Path2D(); for (const q of paths) p.addPath(q); return p; };
export const mirror = (path) => at(path, 0, 0, 0, -1, 1);

// ---- The pen --------------------------------------------------------------------------------------------------------------
export class Pen {
  constructor(ctx, {line = 3} = {}) { this.c = ctx; this.lw = line; this.flip = 1; this.fx = []; ctx.lineJoin = ctx.lineCap = 'round'; }

  // A solid part: base colour, hard shadow, light edge, ink line. Options: sh shadow offset, hi light edge, ln line width, ink colour.
  p(path, color, {sh = 5, hi = 1, ln = this.lw, ink = INK, shade = 0.3} = {}) {
    const c = this.c;
    c.save();
    if (sh || hi) {
      c.fillStyle = sh ? dark(color, shade) : color; c.fill(path);
      c.save(); c.clip(path);
      if (sh) { c.translate(-sh * 0.8 * this.flip, -sh); c.fillStyle = color; c.fill(path); c.translate(sh * 0.8 * this.flip, sh); }
      if (hi) {
        const hole = new Path2D(); hole.rect(-400, -400, 800, 800);
        hole.addPath(path, new DOMMatrix([1, 0, 0, 1, 2.6 * this.flip, 3]));
        c.fillStyle = light(color, 0.45); c.globalAlpha *= 0.75 * hi; c.fill(hole, 'evenodd');
      }
      c.restore();
    } else { c.fillStyle = color; c.fill(path); }
    if (ln) { c.strokeStyle = ink; c.lineWidth = ln; c.stroke(path); }
    c.restore();
    return this;
  }
  // Flat fill without a line, for markings.
  f(path, color, a = 1) { const c = this.c; c.save(); c.globalAlpha *= a; c.fillStyle = color; c.fill(path); c.restore(); return this; }
  // Smooth open stroke.
  l(q, color = INK, w = 2.4, a = 1) {
    const c = this.c, pts = curve(q);
    c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(...pts[0]);
    for (const v of pts) c.lineTo(...v);
    c.stroke(); c.restore();
    return this;
  }
  // Paint inside a shape only, then redraw its line.
  in(path, fn, ln = this.lw) { const c = this.c; c.save(); c.clip(path); fn(this); c.restore(); if (ln) { c.save(); c.strokeStyle = INK; c.lineWidth = ln; c.stroke(path); c.restore(); } return this; }
  // Run once for each side of the body.
  pair(fn) { const c = this.c; fn(1); c.save(); c.scale(-1, 1); this.flip *= -1; fn(-1); this.flip *= -1; c.restore(); return this; }
  move(x, y, rot, s, fn) { const c = this.c; c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); fn(this); c.restore(); return this; }
  // Soft light, kept out of the ink contour: `under` sits behind the creature, otherwise it glows over it.
  glow(x, y, r, color, a = 0.7, under = false) { this.fx.push({m: this.c.getTransform(), x, y, r, color, a, under}); return this; }

  // Eyes. type: round, dot, slit, happy, closed, glow, ring. lid 0..1 from above, tilt > 0 cross, < 0 worried.
  eye(x, y, r, {type = 'round', iris = '#3a2f4d', look = [0, 0], lid = 0, tilt = 0, skin = '#888888', white = '#fffaf0', pupil = 0.52, under = 0} = {}) {
    const c = this.c;
    if (type === 'happy' || type === 'closed') { const s = type === 'happy' ? -1 : 1; return this.l([x - r, y + s * -r * 0.15, x, y + s * r * 0.55, x + r, y + s * -r * 0.15], INK, Math.max(2.4, r * 0.34)); }
    if (type === 'dot') { this.f(E(x, y, r, r * 1.12), INK); return this.f(E(x - r * 0.3 * this.flip, y - r * 0.38, r * 0.34), '#ffffff'); }
    if (type === 'glow') { this.f(E(x, y, r, r * 0.8), iris); this.f(E(x, y, r * 0.55, r * 0.42), '#fffbe8'); return this.glow(x, y, r * 2.6, iris, 0.55); }
    if (type === 'ring') { this.f(E(x, y, r), INK); this.f(E(x, y, r * 0.78), iris); this.f(E(x, y, r * 0.5), INK); return this.f(E(x - r * 0.25 * this.flip, y - r * 0.3, r * 0.2), '#ffffff'); }
    const ball = E(x, y, r, r * 1.08), px = x + look[0] * r * 0.4, py = y + look[1] * r * 0.4;
    c.save();
    c.fillStyle = white; c.fill(ball); c.clip(ball);
    if (type === 'slit') { this.f(E(px, py, r * 0.85), iris); this.f(E(px, py, r * 0.24, r * 0.82), INK); }
    else { this.f(E(px, py, r * (pupil + 0.2)), iris); this.f(E(px, py, r * pupil), INK); }
    this.f(E(px - r * 0.26 * this.flip, py - r * 0.32, r * 0.23), '#ffffff'); this.f(E(px + r * 0.24 * this.flip, py + r * 0.28, r * 0.11), '#ffffff', 0.85);
    if (lid || tilt) {
      const ly = y - r * 1.1 + lid * r * 2.2, d = tilt * r;
      const lidPath = P([x - r * 1.4, y - r * 1.8, x + r * 1.4, y - r * 1.8, x + r * 1.4, ly - d, x - r * 1.4, ly + d]);
      this.f(lidPath, dark(skin, 0.14)); this.l([x - r * 1.4, ly + d, x + r * 1.4, ly - d], INK, Math.max(2.2, r * 0.22));
    }
    if (under) { this.f(P([x - r * 1.4, y + r * 1.8, x + r * 1.4, y + r * 1.8, x + r * 1.4, y + r * (1.1 - under * 2), x - r * 1.4, y + r * (1.1 - under * 2)]), dark(skin, 0.1)); }
    c.restore();
    c.save(); c.strokeStyle = INK; c.lineWidth = Math.max(2.2, Math.min(3.4, r * 0.26)); c.stroke(ball); c.restore();
    return this;
  }
  // Both eyes at once, mirrored around x.
  eyes(x, y, gap, r, o = {}) { const t = o.tilt || 0; this.eye(x - gap, y, r, {...o, tilt: -t}); return this.eye(x + gap, y, r, {...o, tilt: t}); }
  // Mouths. type: smile, grin, fang, flat, frown, o, cat, zig, smirk, yell.
  mouth(x, y, w, type = 'smile', {tongue = '#e2607c', ln = 2.6} = {}) {
    const h = w / 2;
    if (type === 'smile') return this.l([x - h, y, x, y + h * 0.6, x + h, y], INK, ln);
    if (type === 'frown') return this.l([x - h, y + h * 0.4, x, y - h * 0.15, x + h, y + h * 0.4], INK, ln);
    if (type === 'flat') return this.l([x - h, y, x + h, y], INK, ln);
    if (type === 'smirk') return this.l([x - h, y + h * 0.15, x, y + h * 0.3, x + h, y - h * 0.45], INK, ln);
    if (type === 'cat') return this.l([x - h, y, x - h / 2, y + h * 0.45, x, y, x + h / 2, y + h * 0.45, x + h, y], INK, ln);
    if (type === 'zig') { const q = []; for (let i = 0; i <= 6; i++) q.push(x - h + (w * i) / 6, y + (i % 2 ? h * 0.25 : -h * 0.05)); const c = this.c; c.save(); c.strokeStyle = INK; c.lineWidth = ln; c.beginPath(); for (let i = 0; i < 7; i++) c.lineTo(q[i * 2], q[i * 2 + 1]); c.stroke(); c.restore(); return this; }
    const open = type === 'o' ? E(x, y + h * 0.4, h * 0.5, h * 0.62) : type === 'yell' ? B([x - h, y - h * 0.1, x, y - h * 0.35, x + h, y - h * 0.1, x + h * 0.7, y + h * 0.95, x, y + h * 1.25, x - h * 0.7, y + h * 0.95], 0.9)
      : (() => { const p = new Path2D(); p.moveTo(x - h, y); p.quadraticCurveTo(x, y + h * 0.22, x + h, y); p.quadraticCurveTo(x + h * 0.7, y + h * 1.1, x, y + h * 1.1); p.quadraticCurveTo(x - h * 0.7, y + h * 1.1, x - h, y); p.closePath(); return p; })();
    this.f(open, '#4a1530');
    return this.in(open, () => {
      if (type !== 'o') this.f(E(x, y + h * (type === 'yell' ? 1.2 : 1.1), h * 0.62, h * 0.5), tongue);
      if (type === 'fang' || type === 'yell') for (const s of [-1, 1]) this.f(P([x + s * h * 0.78, y - h * 0.3, x + s * h * 0.34, y - h * 0.3, x + s * h * 0.54, y + h * 0.45]), '#fffaf0');
    }, ln);
  }
  blush(x, y, r, color = '#ff6f7d') { return this.f(E(x, y, r, r * 0.6), color, 0.45); }
  // Repeated marks along a line: fn(x, y, angle, i, t)
  along(q, n, fn, from = 0, to = 1) {
    const pts = curve(q, 24), m = pts.length - 1;
    for (let i = 0; i < n; i++) { const t = n === 1 ? from : from + ((to - from) * i) / (n - 1), k = Math.min(m - 1, Math.floor(t * m)), a = pts[k], b = pts[k + 1]; fn(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), i, t); }
    return this;
  }
  around(x, y, rx, ry, n, fn, from = 0, to = 1) { for (let i = 0; i < n; i++) { const t = from + ((to - from) * i) / (to - from >= 1 ? n : Math.max(1, n - 1)), a = t * TAU; fn(x + Math.cos(a) * rx, y + Math.sin(a) * ry, a, i); } return this; }
  spark(x, y, r, color = '#fff6cf') { return this.f(S(x, y, r, r * 0.28, 4), color); }
}
