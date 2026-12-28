// Every sound effect, by name. (v, t, o, r): voices, start time, options, r = helpers that keep repeats from sounding alike.
import {midi} from './voices.js';

const PENTA = [0, 2, 4, 7, 9];
const step = (n) => 12 * Math.floor(n / 5) + PENTA[((n % 5) + 5) % 5];
const run = (v, t, n, gap, from, o = {}) => { for (let i = 0; i < n; i++) v.fm(t + i * gap, {f: midi(from + step(i * (o.skip || 1))), ratio: 3.01, depth: 0.9, ring: 0.12, d: o.d || 0.5, g: (o.g || 0.13) / Math.sqrt(1 + n * 0.12), room: 0.35, pan: (i / Math.max(1, n - 1) - 0.5) * 0.7}); };
const thud = (v, t, f, g, r) => { v.tone(t, {f: f * r.near(0.06), to: f * 0.5, d: 0.13, g}); v.hiss(t, {f: 900 * r.near(0.2), q: 0.7, d: 0.05, g: g * 0.5}); };
const paper = (v, t, d, f, to, g, r) => v.hiss(t, {f: f * r.near(0.12), to: to * r.near(0.12), q: 0.8, a: d * 0.25, d: d * 0.75, g});

export const EFFECTS = {
  // Interface
  tap: (v, t, o, r) => v.tone(t, {f: 620 * r.near(0.05), to: 380, type: 'triangle', d: 0.05, g: 0.1}),
  open: (v, t, o, r) => { paper(v, t, 0.12, 700, 2200, 0.07, r); v.tone(t, {f: 330, to: 495, type: 'triangle', d: 0.12, g: 0.06}); },
  close: (v, t, o, r) => { paper(v, t, 0.1, 1900, 600, 0.06, r); v.tone(t, {f: 440, to: 300, type: 'triangle', d: 0.09, g: 0.05}); },
  slate: (v, t, o, r) => { thud(v, t, 150, 0.12, r); v.tone(t + 0.05, {f: 523, type: 'triangle', d: 0.12, g: 0.05, cut: 1800}); v.tone(t + 0.11, {f: 784, type: 'triangle', d: 0.18, g: 0.05, cut: 2200, room: 0.3}); },
  binder: (v, t, o, r) => { thud(v, t, 110, 0.16, r); paper(v, t + 0.05, 0.2, 1500, 3200, 0.1, r); },
  page: (v, t, o, r) => { const up = (o.dir ?? 1) > 0, g = o.soft ? 0.06 : 0.12; paper(v, t, 0.17 * r.near(0.15), up ? 1300 : 2600, up ? 3400 : 1200, g, r); v.hiss(t + 0.12, {f: 480 * r.near(0.1), q: 1.2, d: 0.05, g: g * 0.9}); },
  deny: (v, t, o, r) => { v.tone(t, {f: 196 * r.near(0.02), type: 'triangle', d: 0.1, g: 0.14, cut: 900}); v.tone(t + 0.09, {f: 165, type: 'triangle', d: 0.16, g: 0.14, cut: 800}); },
  price: (v, t, o, r) => { v.hiss(t, {f: 3400 * r.near(0.08), q: 2, d: 0.03, g: 0.12}); v.tone(t + 0.02, {f: 880, type: 'triangle', d: 0.1, g: 0.07}); },
  detent: (v, t, o, r) => v.tone(t, {f: 500 + 700 * Math.min(1, Math.max(0, o.v || 0)), type: 'triangle', d: 0.022, g: 0.05}),
  save: (v, t) => { v.fm(t, {f: midi(72), ratio: 2, depth: 0.6, d: 0.3, g: 0.09, room: 0.3}); v.fm(t + 0.1, {f: midi(79), ratio: 2, depth: 0.6, d: 0.45, g: 0.09, room: 0.3}); },
  step_done: (v, t) => run(v, t, 3, 0.09, 72, {g: 0.12}),
  goal: (v, t) => { run(v, t, 5, 0.075, 69, {g: 0.13}); v.tone(t + 0.3, {f: midi(57), type: 'triangle', d: 0.6, g: 0.08, cut: 700}); },
  claim: (v, t, o, r) => { EFFECTS.coins(v, t, o, r); run(v, t + 0.12, 3, 0.07, 76, {g: 0.1}); },
  stamp: (v, t, o, r) => { thud(v, t, 170, 0.24, r); v.hiss(t + 0.02, {f: 2200, q: 0.8, d: 0.09, g: 0.08}); v.fm(t + 0.14, {f: midi(76), ratio: 2, depth: 0.5, d: 0.35, g: 0.07, room: 0.3}); },
  // Carrying and stocking
  lift: (v, t, o, r) => { paper(v, t, 0.13, 500, 1300, 0.12, r); v.tone(t, {f: 130 * r.near(0.06), to: 210, d: 0.1, g: 0.1}); },
  drop: (v, t, o, r) => { thud(v, t, 118, 0.3, r); thud(v, t + 0.055 * r.near(0.2), 150, 0.1, r); },
  place: (v, t, o, r) => { thud(v, t, 96, 0.32, r); v.hiss(t + 0.03, {f: 340, q: 1.5, d: 0.12, g: 0.1, room: 0.3}); v.fm(t + 0.09, {f: midi(67), ratio: 2, depth: 0.5, d: 0.25, g: 0.06, room: 0.3}); },
  // Each unit climbs a small scale while the run is quick, so filling a shelf turns into a little tune.
  stock: (v, t, o, r) => { const n = r.streak('stock', 0.45); thud(v, t, 230, 0.13, r); v.fm(t + 0.005, {f: midi(64 + step(n % 11)), ratio: 1.41, depth: 0.7, ring: 0.05, d: 0.12, g: 0.07}); },
  unstock: (v, t, o, r) => { paper(v, t, 0.07, 1400, 700, 0.12, r); v.tone(t, {f: 300 * r.near(0.05), to: 200, type: 'triangle', d: 0.07, g: 0.08}); },
  card: (v, t, o, r) => { v.hiss(t, {f: 3800 * r.near(0.15), to: 1900, q: 1.1, d: 0.045, g: 0.13}); v.tone(t + 0.012, {f: 420 * r.near(0.08), to: 240, type: 'triangle', d: 0.03, g: 0.07}); },
  recycle: (v, t, o, r) => { for (let i = 0; i < 5; i++) v.hiss(t + i * 0.05 * r.near(0.3), {f: 1200 * r.near(0.5), q: 1.4, d: 0.05, g: 0.11}); v.tone(t, {f: 90, to: 160, type: 'sawtooth', cut: 420, a: 0.04, d: 0.35, g: 0.08}); },
  tick: (v, t, o, r) => v.tone(t, {f: 900 * r.near(0.04), type: 'triangle', d: 0.025, g: 0.05}),
  step: (v, t, o, r) => { const odd = r.streak('step', 1) % 2; v.hiss(t, {f: (odd ? 210 : 260) * r.near(0.12), q: 0.9, d: 0.075, g: 0.5, pan: odd ? 0.12 : -0.12}); v.hiss(t + 0.02, {f: 1700 * r.near(0.2), q: 1, d: 0.03, g: 0.05}); },
  sweep: (v, t, o, r) => paper(v, t, 0.3, 900, 2300, 0.07, r),
  // Till
  scan: (v, t, o, r) => { const n = r.streak('scan', 1.6); v.tone(t, {f: midi(79 + (n % 4)), type: 'square', cut: 2600, d: 0.055, hold: 0.03, g: 0.055}); v.hiss(t, {f: 2600, q: 1.5, d: 0.03, g: 0.05}); },
  key: (v, t, o, r) => { v.tone(t, {f: midi(72 + (o.n ?? 5) * 0.7), type: 'triangle', d: 0.05, g: 0.09, cut: 2400}); v.hiss(t, {f: 1800 * r.near(0.1), q: 1.5, d: 0.018, g: 0.08}); },
  chip: (v, t, o, r) => { const f = o.back ? 1500 : 2300 - Math.min(1100, Math.log2((o.v || 100) + 1) * 90); v.fm(t, {f: f * r.near(0.04), ratio: 1.73, depth: 0.8, ring: 0.03, d: 0.11, g: 0.09}); v.tone(t, {f: 300 * r.near(0.08), to: 180, d: 0.04, g: 0.08}); },
  chips: (v, t, o, r) => { for (let i = 0; i < 5; i++) EFFECTS.chip(v, t + i * 0.045 * r.near(0.25), {v: [25, 100, 500, 1000, 10][i]}, r); },
  coin: (v, t, o, r) => { v.fm(t, {f: 1960 * r.near(0.03), ratio: 1.5, depth: 0.5, ring: 0.05, d: 0.22, g: 0.08, room: 0.2}); },
  coins: (v, t, o, r) => { for (let i = 0; i < 4; i++) EFFECTS.coin(v, t + i * 0.05 * r.near(0.4), o, r); },
  ask: (v, t) => { v.fm(t, {f: midi(74), ratio: 2, depth: 0.4, d: 0.22, g: 0.08, room: 0.2}); v.fm(t + 0.1, {f: midi(78), ratio: 2, depth: 0.4, d: 0.26, g: 0.08, room: 0.2}); },
  sale: (v, t, o, r) => { thud(v, t, 200, 0.12, r); v.fm(t + 0.03, {f: midi(81), ratio: 2.4, depth: 0.8, ring: 0.1, d: 0.5, g: 0.1, room: 0.35}); v.fm(t + 0.11, {f: midi(88), ratio: 2.4, depth: 0.8, ring: 0.1, d: 0.6, g: 0.09, room: 0.35}); for (let i = 0; i < 3; i++) EFFECTS.coin(v, t + 0.2 + i * 0.05, o, r); if (o.tip) v.fm(t + 0.34, {f: midi(93), ratio: 2, depth: 0.5, d: 0.5, g: 0.07, room: 0.4}); },
  wrong: (v, t) => { v.tone(t, {f: 233, type: 'square', cut: 700, d: 0.13, hold: 0.05, g: 0.1}); v.tone(t + 0.17, {f: 208, type: 'square', cut: 620, d: 0.2, hold: 0.05, g: 0.1}); },
  // Orders, crew, deals
  order: (v, t, o, r) => { thud(v, t, 180, 0.12, r); v.tone(t + 0.05, {f: 400, to: 1200, type: 'triangle', cut: 2200, a: 0.03, d: 0.25, g: 0.06, room: 0.4}); },
  arrive: (v, t, o, r) => { v.tone(t, {f: 196, type: 'sawtooth', cut: 520, a: 0.04, hold: 0.12, d: 0.25, g: 0.08, room: 0.5}); v.tone(t, {f: 247, type: 'sawtooth', cut: 520, a: 0.04, hold: 0.12, d: 0.25, g: 0.06, room: 0.5}); thud(v, t + 0.42, 100, 0.26, r); thud(v, t + 0.6, 112, 0.2, r); },
  hmm: (v, t, o, r) => { v.tone(t, {f: 260 * r.near(0.05), to: 300, type: 'triangle', cut: 900, a: 0.03, d: 0.13, g: 0.12}); v.tone(t + 0.15, {f: 300, to: 250, type: 'triangle', cut: 900, a: 0.03, d: 0.18, g: 0.12}); },
  deal: (v, t, o, r) => { thud(v, t, 160, 0.16, r); v.fm(t + 0.05, {f: midi(72), ratio: 2, depth: 0.5, d: 0.35, g: 0.09, room: 0.3}); v.fm(t + 0.05, {f: midi(76), ratio: 2, depth: 0.5, d: 0.35, g: 0.08, room: 0.3}); v.fm(t + 0.17, {f: midi(79), ratio: 2, depth: 0.5, d: 0.5, g: 0.09, room: 0.3}); },
  offer: (v, t) => { v.fm(t, {f: midi(76), ratio: 1, depth: 0.5, d: 0.25, g: 0.09, room: 0.4}); v.fm(t + 0.14, {f: midi(71), ratio: 1, depth: 0.5, d: 0.4, g: 0.09, room: 0.4}); },
  hire: (v, t) => run(v, t, 4, 0.1, 67, {g: 0.12}),
  door: (v, t, o, r) => { const n = [76, 79, 83][r.streak('door', 60) % 3]; v.fm(t, {f: midi(n), ratio: 2.76, depth: 0.5, ring: 0.3, d: 0.8, g: 0.045, room: 0.6, pan: 0.2}); v.fm(t + 0.13, {f: midi(n - 5), ratio: 2.76, depth: 0.5, ring: 0.3, d: 0.9, g: 0.04, room: 0.6, pan: 0.2}); },
  dock: (v, t) => { for (const [f, g] of [[98, 0.11], [147, 0.08], [196, 0.05]]) v.tone(t, {f: f * 0.97, to: f, bend: 0.3, type: 'sawtooth', cut: 380, a: 0.2, hold: 0.7, d: 1.1, g, room: 0.8}); },
  mail: (v, t) => { v.hiss(t, {f: 2400, q: 1, d: 0.06, g: 0.07}); v.fm(t + 0.06, {f: midi(79), ratio: 3, depth: 0.5, d: 0.3, g: 0.08, room: 0.4}); v.fm(t + 0.2, {f: midi(84), ratio: 3, depth: 0.5, d: 0.4, g: 0.08, room: 0.4}); },
  late: (v, t) => { v.fm(t, {f: midi(64), ratio: 1, depth: 0.7, d: 0.35, g: 0.12, room: 0.3}); v.fm(t + 0.18, {f: midi(60), ratio: 1, depth: 0.7, d: 0.6, g: 0.12, room: 0.3}); },
  bundle: (v, t, o, r) => { for (let i = 0; i < 9; i++) v.hiss(t + i * 0.028, {f: 3000 + i * 120, q: 1.3, d: 0.03, g: 0.09}); thud(v, t + 0.3, 130, 0.26, r); },
  load: (v, t, o, r) => { paper(v, t, 0.16, 700, 1600, 0.12, r); thud(v, t + 0.14, 140, 0.18, r); },
  collect: (v, t, o, r) => { for (let i = 0; i < 6; i++) EFFECTS.card(v, t + i * 0.04, o, r); },
  // Packs. Excitement buys more notes and a longer tail. The level never goes up, so a great card is a surprise and not a shock.
  crinkle: (v, t, o, r) => { for (let i = 0; i < 7; i++) v.hiss(t + i * 0.035 * r.near(0.5), {f: 4200 * r.near(0.4), q: 2.5, d: 0.025, g: 0.08}); },
  tear: (v, t, o, r) => { v.hiss(t, {f: 1700 * r.near(0.1), to: 5200, q: 0.7, a: 0.05, d: 0.3, g: 0.15}); for (let i = 0; i < 12; i++) v.hiss(t + 0.02 + i * 0.022 * r.near(0.3), {f: 2600 + i * 230, q: 3, d: 0.018, g: 0.11}); v.tone(t + 0.27, {f: 210, to: 120, d: 0.08, g: 0.12}); },
  flip: (v, t, o, r) => {
    const x = Math.max(0, Math.min(5, Math.round(o.excitement || 0)));
    // A felt tap under every flip carries the loudness, so a rarer card gets a longer, richer phrase and never a louder one.
    EFFECTS.card(v, t, o, r); thud(v, t, 210, 0.2, r);
    if (!x) return;
    run(v, t + 0.06, 1 + x + (x > 2 ? x - 2 : 0), x > 3 ? 0.085 : 0.07, 72 + (r.streak('flip', 1.2) % 3) * 2, {g: 0.064 - x * 0.006, d: 0.35 + x * 0.16});
    if (x >= 3) v.hiss(t + 0.1, {f: 5200, to: 9000, q: 4, a: 0.2, d: 0.3 + x * 0.22, g: 0.02, room: 0.6});
    if (x >= 4) for (const n of [48, 55, 60]) v.tone(t + 0.1, {f: midi(n), type: 'triangle', cut: 900, a: 0.35, hold: 0.3, d: x * 0.35, g: 0.013, room: 0.5});
  },
  settle: (v, t, o, r) => { for (let i = 0; i < 4; i++) EFFECTS.card(v, t + i * 0.05, o, r); thud(v, t + 0.22, 160, 0.12, r); },
  fuse: (v, t, o, r) => { v.tone(t, {f: 140, to: 620, type: 'sawtooth', cut: 1100, a: 0.3, d: 0.25, g: 0.07, room: 0.5}); v.hiss(t, {f: 600, to: 5200, q: 1.5, a: 0.35, d: 0.2, g: 0.09}); EFFECTS.flip(v, t + 0.52, {excitement: Math.max(1, o.excitement || 1)}, r); },
  graded: (v, t) => { v.hiss(t, {f: 1500, q: 1, d: 0.05, g: 0.1}); run(v, t + 0.06, 3, 0.11, 74, {g: 0.1, skip: 2}); },
  // The day and the rank
  opened: (v, t) => { for (const [i, n] of [60, 67, 72, 76].entries()) v.fm(t + i * 0.1, {f: midi(n), ratio: 2, depth: 0.6, d: 0.7, g: 0.1, room: 0.4}); },
  closing: (v, t) => { for (const [i, n] of [76, 71, 67].entries()) v.fm(t + i * 0.16, {f: midi(n), ratio: 2, depth: 0.5, d: 0.8, g: 0.09, room: 0.4}); },
  dayend: (v, t) => { for (const n of [48, 60, 64, 67, 71]) v.fm(t, {f: midi(n), ratio: 1, depth: 0.6, a: 0.02, d: 1.6, g: 0.06, room: 0.5}); },
  rank: (v, t) => { for (const [i, n] of [60, 64, 67, 72, 76, 79].entries()) v.fm(t + i * 0.08, {f: midi(n), ratio: 2, depth: 0.7, d: 0.6, g: 0.09, room: 0.4}); for (const n of [48, 60, 67, 76]) v.tone(t + 0.5, {f: midi(n), type: 'triangle', cut: 1500, a: 0.03, hold: 0.25, d: 1, g: 0.07, room: 0.5}); },
  // Duels
  duel: (v, t, o, r) => { for (const n of [45, 52, 57]) v.tone(t, {f: midi(n), type: 'sawtooth', cut: 700, a: 0.02, hold: 0.1, d: 0.5, g: 0.06, room: 0.5}); thud(v, t, 90, 0.26, r); },
  hit: (v, t, o, r) => { const a = Math.min(8, o.amount || 1); thud(v, t, 170 - a * 9, 0.22, r); v.hiss(t, {f: 1900 * r.near(0.15), to: 500, q: 0.8, d: 0.09 + a * 0.012, g: 0.12}); },
  won: (v, t) => { run(v, t, 6, 0.09, 67, {g: 0.13, d: 0.7}); for (const n of [55, 62, 67]) v.tone(t + 0.45, {f: midi(n), type: 'triangle', cut: 1300, a: 0.03, d: 1, g: 0.07, room: 0.4}); },
  lost: (v, t) => { for (const [i, n] of [67, 64, 60, 57].entries()) v.fm(t + i * 0.17, {f: midi(n), ratio: 1, depth: 0.6, d: 0.7, g: 0.1, room: 0.4}); },
};
