// Draws a creature with its glow and one bold contour around the whole figure, so it reads at any size.
import {Pen, INK, makeCanvas, alpha} from './pen.js';
import dawn from './art-dawn.js';
import rings from './art-rings.js';
import abyss from './art-abyss.js';
import fall from './art-fall.js';
const ART = {...dawn, ...rings, ...abyss, ...fall};
const BOX = 232;                                                             // units across the drawing box, centred on 0, 0

// Finds the drawn bounds once per creature, so wide figures are never cropped and every figure sits centred.
const frames = new Map();
function frame(species) {
  if (frames.has(species.id)) return frames.get(species.id);
  const n = 128, span = 320, c = makeCanvas(n, n), x = c.getContext('2d', {willReadFrequently: true}), {art, phase, colors} = species.look;
  x.setTransform(n / span, 0, 0, n / span, n / 2, n / 2);
  ART[art](new Pen(x, {line: 3}), phase, ...colors);
  const d = x.getImageData(0, 0, n, n).data;
  let l = n, r = 0, t = n, b = 0;
  for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 60) { const u = i % n, v = (i / n) | 0; if (u < l) l = u; if (u > r) r = u; if (v < t) t = v; if (v > b) b = v; }
  const at = (p) => (p / n - 0.5) * span, w = at(r + 1) - at(l), h = at(b + 1) - at(t);
  const out = {x: (at(l) + at(r + 1)) / 2, y: (at(t) + at(b + 1)) / 2, k: Math.min(1.12, (BOX - 16) / Math.max(w, h)), w, h};
  frames.set(species.id, out);
  return out;
}

const cache = new Map();
export function creature(species, size, {contour = 2.6, glow = true} = {}) {
  const id = `${species.id}|${size}|${contour}|${glow}`, hit = cache.get(id);
  if (hit) { cache.delete(id); cache.set(id, hit); return hit; }
  const {art, phase, colors} = species.look, fit = frame(species), k = (size / BOX) * fit.k, main = makeCanvas(size, size), m = main.getContext('2d');
  m.setTransform(k, 0, 0, k, size / 2 - fit.x * k, size / 2 - fit.y * k);
  const pen = new Pen(m, {line: 3});
  ART[art](pen, phase, ...colors);
  const out = makeCanvas(size, size), c = out.getContext('2d');
  const lights = (under) => {
    if (!glow) return;
    for (const f of pen.fx) if (f.under === under) {
      c.save(); c.setTransform(f.m); c.globalCompositeOperation = under ? 'source-over' : 'screen';
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, alpha(f.color, f.a)); g.addColorStop(0.45, alpha(f.color, f.a * 0.4)); g.addColorStop(1, alpha(f.color, 0));
      c.fillStyle = g; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); c.restore();
    }
  };
  lights(true);
  if (contour) {
    const sil = makeCanvas(size, size), s = sil.getContext('2d');
    s.drawImage(main, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = INK; s.fillRect(0, 0, size, size);
    for (let i = 0; i < 14; i++) c.drawImage(sil, Math.cos((i / 14) * Math.PI * 2) * contour * k, Math.sin((i / 14) * Math.PI * 2) * contour * k);
  }
  c.drawImage(main, 0, 0);
  lights(false);
  cache.set(id, out);
  if (cache.size > 48) cache.delete(cache.keys().next().value);
  return out;
}
