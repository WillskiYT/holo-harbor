// The station folk: short, soft-shaped people made of rigid parts. Each body part is one instanced draw for the whole
// crowd, and all movement is computed here from the simulation's position, heading and anim name.
import * as THREE from 'three';
import {Geo, PAL, rgb, smooth} from './build.js';
import {surface} from './material.js';
import {Stream} from './pool.js';
import {faceCell} from './art.js';

const HIP = 0.36, NECK = 0.45, SHOULDER = [0.185, 0.36], ELBOW = 0.155, HEAD_R = 0.215;
export const FOLK = ['round', 'fin', 'nub', 'tin', 'crest', 'lure'];
const KIN = {people: 'round', finfolk: 'fin', pebbler: 'nub', tinhead: 'tin', mosskin: 'crest', glimmer: 'lure'};      // species names used by data/crew.js
const SKINS = ['#f2c7a0', '#d99a6c', '#a86a44', '#6f4630', '#f6d9c4', '#8fd0c0', '#b9a5e0', '#8db7e8', '#f0a7a0', '#c4d98a', '#e8c56a', '#7fa8a0'];
const OUTFITS = ['#ff7a3d', '#58d6b0', '#ffc845', '#d6336c', '#4a86d8', '#8b5fc0', '#2f8f7a', '#e8674f', '#f3efe4', '#33507a', '#c46aa0', '#6fa83f'];
const PANTS = ['#33475a', '#5a4a6e', '#7a5a44', '#26505a', '#8fa3b0', '#4c5f38', '#6e3a4a'];
const ACCENTS = ['#f6efe2', '#ffc845', '#1b2f45', '#ff9a6b', '#96e8cf', '#ffd0dc', '#7fc4e0'];
const HAIR = ['#3a2a24', '#6e4630', '#c98a4a', '#e8d2a0', '#d6336c', '#2f8fb0', '#8b5fc0', '#e9e4da', '#ff7a3d'];
const GEAR = ['none', 'tuft', 'bob', 'beanie', 'cap', 'goggles', 'headset'];
const T2 = {tint: 1}, FIX = {tint: 2};                     // T2 = second tint, FIX = keep own colour

function parts() {
  const mk = (fn) => { const g = new Geo(); fn(g); return g.build(); };
  const W = PAL.white;
  const fold = (g, y0, y1, k = 0.72) => g.shade((x, y) => k + (1 - k) * smooth(y0, y1, y));
  return {
    leg: mk((g) => {
      g.capsule(0.074, 0.31, {y: -0.27, c: W, seg: 8, rows: 2});
      g.box(0.15, 0.115, 0.225, {y: -HIP + 0.004, z: 0.032, r: 0.045, c: '#2b3546', ...FIX});
      g.box(0.146, 0.03, 0.228, {y: -HIP - 0.004, z: 0.032, r: 0.014, c: '#d9cdb8', ...FIX});
      fold(g, -0.34, -0.1, 0.7);
    }),
    // Torsos share one shoulder line so the arms fit all of them.
    parka: mk((g) => {
      g.lathe([[0.02, -0.075], [0.2, -0.075], [0.222, -0.05], [0.226, 0.02], [0.205, 0.16], [0.182, 0.3], [0.15, 0.39], [0.1, 0.43], [0, 0.44]], 16, {c: W, sz: 0.88});
      g.torus(0.206, 0.024, {rx: Math.PI / 2, y: -0.05, sy: 0.9, c: W, seg: 16, tubeSeg: 6, ...T2});
      g.torus(0.105, 0.045, {rx: Math.PI / 2 - 0.12, y: 0.405, c: W, seg: 14, tubeSeg: 6, ...T2});
      g.box(0.028, 0.34, 0.02, {y: 0.0, z: 0.186, r: 0.008, rx: -0.13, c: W, ...T2});
      for (const s of [-1, 1]) g.box(0.085, 0.07, 0.024, {x: s * 0.105, y: 0.02, z: 0.166, ry: s * 0.5, r: 0.01, c: '#d8d8d8'});
      fold(g, -0.1, 0.22);
    }),
    dungaree: mk((g) => {
      g.lathe([[0, -0.08], [0.13, -0.075], [0.195, -0.03], [0.212, 0.06], [0.206, 0.17]], 16, {c: W, sz: 0.88, ...T2});
      g.lathe([[0.2, 0.15], [0.195, 0.24], [0.178, 0.32], [0.14, 0.395], [0.09, 0.43], [0, 0.44]], 16, {c: W, sz: 0.88});
      g.slab(0.21, 0.17, 0.03, {y: 0.14, z: 0.176, rad: 0.035, r: 0.01, rx: -0.12, seg: 3, c: W, ...T2});
      g.slab(0.1, 0.055, 0.02, {y: 0.19, z: 0.192, rad: 0.015, r: 0.006, rx: -0.12, seg: 2, c: '#cfcfcf', ...T2});
      for (const s of [-1, 1]) { g.tube([[s * 0.085, 0.29, 0.172], [s * 0.105, 0.4, 0.09], [s * 0.095, 0.4, -0.09], [s * 0.06, 0.2, -0.185]], 0.02, {seg: 8, tubeSeg: 5, c: W, ...T2}); g.ball(0.02, {x: s * 0.085, y: 0.29, z: 0.19, seg: 7, rows: 4, c: '#ffc845', ...FIX}); }
      g.torus(0.095, 0.026, {rx: Math.PI / 2, y: 0.42, c: '#dcdcdc', seg: 12, tubeSeg: 5});
      fold(g, -0.1, 0.22);
    }),
    poncho: mk((g) => {
      g.lathe([[0.1, 0.0], [0.27, 0.015], [0.285, 0.04], [0.262, 0.12]], 18, {c: W, sz: 0.86, ...T2});
      g.lathe([[0.264, 0.115], [0.235, 0.21], [0.19, 0.32], [0.13, 0.4], [0.08, 0.435], [0, 0.44]], 18, {c: W, sz: 0.86});
      g.lathe([[0.252, 0.165], [0.251, 0.16], [0.242, 0.2], [0.236, 0.2]], 18, {c: W, sz: 0.88, ...T2});
      g.capsule(0.15, 0.24, {y: -0.09, c: '#3c4a5c', seg: 12, rows: 3, ...FIX});
      g.torus(0.1, 0.05, {rx: Math.PI / 2 - 0.2, y: 0.41, c: W, seg: 14, tubeSeg: 6, ...T2});
      g.ball(0.026, {y: 0.36, z: 0.158, seg: 8, rows: 5, c: '#ffc845', ...FIX});
      fold(g, -0.05, 0.24, 0.76);
    }),
    // Crew: cream work shirt, bib apron in the shop's trim colour, badge.
    uniform: mk((g) => {
      g.lathe([[0, -0.08], [0.14, -0.075], [0.198, -0.03], [0.21, 0.06], [0.2, 0.2], [0.178, 0.32], [0.14, 0.395], [0.09, 0.43], [0, 0.44]], 16, {c: '#f6efe2', sz: 0.88, ...FIX});
      g.lathe([[0.228, -0.1], [0.224, 0.02], [0.212, 0.14]], 14, {c: W, sz: 0.9, from: -1.9, arc: 3.8});
      g.lathe([[0.214, 0.12], [0.202, 0.22], [0.19, 0.3]], 8, {c: W, sz: 0.9, from: -0.62, arc: 1.24});
      g.torus(0.212, 0.016, {rx: Math.PI / 2, y: 0.13, sy: 0.9, c: '#1b2f45', seg: 16, tubeSeg: 5, ...FIX});
      for (const s of [-1, 1]) g.tube([[s * 0.095, 0.29, 0.168], [s * 0.1, 0.39, 0.1], [s * 0.07, 0.42, -0.06]], 0.015, {seg: 6, tubeSeg: 5, c: W});
      g.slab(0.17, 0.075, 0.02, {y: 0.0, z: 0.198, rad: 0.02, r: 0.007, seg: 2, c: '#e4e4e4'});
      g.disc(0.026, 0.026, {x: 0.06, y: 0.245, z: 0.186, seg: 10, c: '#ffc845', glow: 0.4, ...FIX});
      g.torus(0.098, 0.03, {rx: Math.PI / 2, y: 0.415, c: W, seg: 12, tubeSeg: 5});
      fold(g, -0.1, 0.2, 0.76);
    }),
    upper: mk((g) => { g.capsule(0.066, 0.2, {y: -0.17, r1: 0.07, c: W, seg: 8, rows: 2}); fold(g, -0.18, 0.02, 0.84); }),
    fore: mk((g) => {
      g.capsule(0.056, 0.17, {y: -0.135, r1: 0.064, c: W, seg: 8, rows: 2});
      g.torus(0.052, 0.017, {rx: Math.PI / 2, y: -0.115, c: '#e2e2e2', seg: 8, tubeSeg: 4});
      g.ball(0.058, {y: -0.165, sx: 0.92, sz: 1.05, c: W, seg: 8, rows: 5, ...T2});
      g.ball(0.024, {x: 0, y: -0.145, z: 0.052, c: W, seg: 5, rows: 3, ...T2});
    }),
    head: mk((g) => {
      const p = [];
      for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8, low = Math.sin(a) < 0 ? 1.045 : 1; p.push([Math.max(0, Math.cos(a) * HEAD_R * 1.06 * low), HEAD_R * 0.95 + Math.sin(a) * HEAD_R * 0.96]); }
      g.lathe(p, 14, {c: W, crease: 3});
      g.ball(0.023, {y: HEAD_R * 0.86, z: HEAD_R * 1.09, sx: 1.2, c: '#e6a898', seg: 7, rows: 5});
      g.shade((x, y) => 0.8 + 0.2 * smooth(0, 0.16, y));
    }),
    face: mk((g) => {
      const p = [];
      for (let i = 0; i <= 6; i++) { const a = -0.72 + 1.36 * i / 6; p.push([Math.cos(a) * HEAD_R * 1.075 * (a < 0 ? 1.04 : 1), HEAD_R * 0.95 + Math.sin(a) * HEAD_R * 0.975]); }
      g.lathe(p, 8, {c: W, crease: 3, from: -0.74, arc: 1.48, uv: [0, 0, 1, 1]});
    }),
    // Head shapes that tell the six kinds of folk apart.
    round: mk((g) => { for (const s of [-1, 1]) g.ball(0.05, {x: s * HEAD_R * 1.06, y: HEAD_R * 0.9, sx: 0.55, c: W, seg: 8, rows: 6}); }),
    fin: mk((g) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.ball(0.1, {x: s * (HEAD_R * 1.02 + 0.045 - i * 0.008), y: HEAD_R * (1.32 - i * 0.36), z: -0.03 - i * 0.012, sx: 0.85 - i * 0.12, sy: 0.24, sz: 0.38, rz: s * (0.62 - i * 0.5), c: W, seg: 8, rows: 6, ...(i % 2 ? {} : T2)}); }),
    nub: mk((g) => { for (const [x, z, r] of [[-0.1, 0.02, 0.046], [0.02, -0.02, 0.058], [0.115, 0.03, 0.04]]) { g.capsule(r, r * 2.6, {x, z, y: HEAD_R * 1.9 - r * 1.1 - Math.abs(x) * 0.3, rz: -x * 3.2, c: W, seg: 8, rows: 3}); } }),
    tin: mk((g) => { for (const x of [-1, 1]) { g.cyl(0.07, 0.055, 0.04, {x: x * HEAD_R * 1.0, y: HEAD_R * 0.95, rz: -x * Math.PI / 2, r: 0.012, seg: 10, c: W, ...T2}); g.cyl(0.03, 0.025, 0.025, {x: x * (HEAD_R * 1.0 + 0.036), y: HEAD_R * 0.95, rz: -x * Math.PI / 2, r: 0.006, seg: 8, c: W}); } g.torus(HEAD_R * 1.06, 0.013, {rx: Math.PI / 2, y: HEAD_R * 1.34, c: '#c8c8c8', seg: 20, tubeSeg: 5}); }),
    crest: mk((g) => { for (let i = 0; i < 5; i++) { const a = 0.75 - i * 0.52; g.ball(0.07, {y: HEAD_R * 0.95 + Math.cos(a) * HEAD_R * 1.0, z: Math.sin(a) * HEAD_R * 1.05, rx: a, sx: 0.32, sy: 0.95 - Math.abs(i - 1.6) * 0.16, sz: 0.62, c: W, seg: 8, rows: 6, ...(i % 2 ? {} : T2)}); } }),
    lure: mk((g) => { for (const s of [-1, 1]) { g.tube([[s * 0.06, HEAD_R * 1.85, 0.03], [s * 0.11, HEAD_R * 2.2, 0.03], [s * 0.2, HEAD_R * 2.25, 0.05], [s * 0.245, HEAD_R * 2.02, 0.07]], 0.014, {seg: 9, tubeSeg: 5, c: W}); g.ball(0.034, {x: s * 0.25, y: HEAD_R * 1.92, z: 0.075, seg: 8, rows: 6, c: W, glow: 0.35, ...T2}); } }),
    // Hair and headgear.
    tuft: mk((g) => { g.ball(HEAD_R * 1.1, {y: HEAD_R * 0.98, sy: 0.93, a0: 0.62, rx: -0.3, c: W, seg: 14, rows: 5}); for (const [x, h, r] of [[-0.05, 0.1, -0.5], [0.02, 0.13, 0.15], [0.085, 0.09, 0.75]]) g.ball(0.055, {x, y: HEAD_R * 1.92 + h * 0.3, z: 0.05, sx: 0.6, sy: 1.3, rz: -r, rx: 0.4, c: W, seg: 7, rows: 5}); g.shade((x, y) => 0.8 + 0.2 * smooth(0.2, 0.45, y)); }),
    bob: mk((g) => { g.ball(HEAD_R * 1.13, {y: HEAD_R * 0.99, sy: 0.95, a0: 0.6, rx: -0.12, c: W, seg: 16, rows: 5}); g.lathe([[HEAD_R * 1.02, 0.02], [HEAD_R * 1.17, 0.03], [HEAD_R * 1.15, 0.27]], 12, {from: Math.PI - 1.95, arc: 3.9, c: W, sz: 1.02}); g.shade((x, y) => 0.75 + 0.25 * smooth(0, 0.4, y)); }),
    beanie: mk((g) => { g.ball(HEAD_R * 1.12, {y: HEAD_R * 1.02, a0: 0.62, sy: 1.02, rx: -0.16, c: W, seg: 14, rows: 5}); g.torus(HEAD_R * 1.05, 0.036, {rx: Math.PI / 2 - 0.16, y: HEAD_R * 1.42, c: W, seg: 18, tubeSeg: 6, ...T2}); g.ball(0.056, {y: HEAD_R * 2.2, z: -0.035, c: W, seg: 8, rows: 6, ...T2}); }),
    cap: mk((g) => { g.ball(HEAD_R * 1.11, {y: HEAD_R * 1.0, a0: 0.65, sy: 0.96, rx: -0.08, c: W, seg: 14, rows: 4}); g.slab(0.27, 0.17, 0.026, {mid: true, y: HEAD_R * 1.46, z: HEAD_R * 1.28, rx: -Math.PI / 2 + 0.18, rad: [0.03, 0.03, 0.09, 0.09], r: 0.01, seg: 3, c: W, ...T2}); g.torus(HEAD_R * 1.04, 0.015, {rx: Math.PI / 2 - 0.08, y: HEAD_R * 1.42, c: W, seg: 16, tubeSeg: 5, ...T2}); g.ball(0.022, {y: HEAD_R * 1.94, c: W, seg: 6, rows: 4, ...T2}); }),
    goggles: mk((g) => { g.torus(HEAD_R * 1.04, 0.02, {rx: Math.PI / 2 - 0.32, y: HEAD_R * 1.38, c: W, seg: 18, tubeSeg: 5}); for (const s of [-1, 1]) { g.cyl(0.06, 0.055, 0.045, {mid: true, x: s * 0.068, y: HEAD_R * 1.62, z: HEAD_R * 0.86, rx: Math.PI / 2 - 0.62, ry: s * 0.22, r: 0.012, seg: 10, c: W}); g.disc(0.042, 0.042, {x: s * 0.0725, y: HEAD_R * 1.7, z: HEAD_R * 0.955, rx: -0.62, ry: s * 0.22, seg: 10, c: '#9fe4f2', glow: 0.55, ...FIX}); } }),
    headset: mk((g) => { g.torus(HEAD_R * 1.17, 0.018, {y: HEAD_R * 0.98, arc: Math.PI, c: W, seg: 14, tubeSeg: 5}); for (const s of [-1, 1]) { g.cyl(0.065, 0.06, 0.05, {mid: true, x: s * HEAD_R * 1.15, y: HEAD_R * 0.92, rz: Math.PI / 2, r: 0.015, seg: 10, c: W, ...T2}); } g.tube([[HEAD_R * 1.15, HEAD_R * 0.75, 0.03], [HEAD_R * 1.05, HEAD_R * 0.35, 0.14], [HEAD_R * 0.6, HEAD_R * 0.3, 0.215]], 0.009, {seg: 6, tubeSeg: 5, c: '#2b3546', ...FIX}); }),
    crewcap: mk((g) => { g.lathe([[HEAD_R * 1.04, 0], [HEAD_R * 1.1, 0.02], [HEAD_R * 1.14, 0.09], [HEAD_R * 1.0, 0.125], [0, 0.135]], 16, {y: HEAD_R * 1.36, rx: -0.1, c: W}); g.torus(HEAD_R * 1.07, 0.02, {rx: Math.PI / 2 - 0.1, y: HEAD_R * 1.4, c: '#f6efe2', seg: 18, tubeSeg: 5, ...FIX}); g.ball(0.032, {y: HEAD_R * 1.66, z: HEAD_R * 1.12, sz: 0.4, seg: 8, rows: 5, c: '#ffc845', glow: 0.4, ...FIX}); }),
    // Things they carry.
    tote: mk((g) => { g.box(0.2, 0.2, 0.11, {y: -0.31, r: 0.02, c: W}); g.box(0.15, 0.09, 0.006, {y: -0.26, z: 0.055, r: 0.002, c: W, ...T2}); for (const z of [-0.04, 0.04]) g.torus(0.055, 0.008, {y: -0.115, z, arc: Math.PI, sy: 1.6, c: '#2b3546', seg: 8, tubeSeg: 4, ...FIX}); fold(g, -0.31, -0.14, 0.8); }),
    fan: mk((g) => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.24; g.box(0.058, 0.084, 0.003, {mid: true, x: -Math.sin(a) * -0.07, y: -0.17 + Math.cos(a) * 0.07 - 0.02, z: 0.055 + i * 0.0035, rz: -a, r: 0, c: i % 2 ? '#ffc845' : W, ...(i % 2 ? FIX : {})}); } }),
    broom: mk((g) => { g.cyl(0.013, 0.013, 0.95, {y: -0.66, seg: 6, r: 0, c: '#ffc845', ...FIX}); g.cyl(0.075, 0.03, 0.15, {y: -0.79, seg: 9, c: W}); g.ball(0.02, {y: 0.3, seg: 6, rows: 4, c: '#2b3546', ...FIX}); }),
  };
}

// Pose channels, eased towards a target each frame so every change of action blends.
const CH = ['lift', 'lean', 'roll', 'headX', 'headY', 'headZ', 'aLx', 'aLz', 'fL', 'aRx', 'aRz', 'fR', 'lL', 'lR', 'lz', 'twist'];
const I = Object.fromEntries(CH.map((c, i) => [c, i]));

function targetPose(o, p, v, t) {
  o.fill(0);
  const ph = v.phase, s = Math.sin, k = v.seedf;
  o[I.aLz] = 0.14; o[I.aRz] = 0.14; o[I.fL] = -0.22; o[I.fR] = -0.22;
  const breathe = s(t * 1.7 + k * 9) * 0.5 + 0.5, look = s(t * 0.45 + k * 17) * 0.28;
  o[I.headX] = breathe * 0.03;
  switch (p.anim) {
    case 'walk': case 'carry': {
      const w = s(ph), a = 0.62;
      o[I.lL] = w * a; o[I.lR] = -w * a; o[I.lift] = Math.abs(Math.cos(ph)) * 0.026; o[I.roll] = s(ph) * 0.045; o[I.lean] = 0.05; o[I.twist] = -w * 0.09;
      if (p.anim === 'carry') { o[I.aLx] = o[I.aRx] = -0.62; o[I.fL] = o[I.fR] = -0.95; o[I.aLz] = o[I.aRz] = 0.06; o[I.lean] = -0.07; if (v.speed < 0.05) { o[I.lL] = o[I.lR] = 0; o[I.lift] = 0; o[I.roll] = 0; } }
      else { o[I.aLx] = -w * 0.55; o[I.aRx] = w * 0.55; o[I.fL] = o[I.fR] = -0.4; if (v.bag) { o[I.aLx] *= 0.25; o[I.fL] = -0.1; } }
      break;
    }
    case 'browse': o[I.headY] = look * 1.5; o[I.headX] = 0.1 + s(t * 0.8 + k * 5) * 0.12; o[I.lean] = 0.07; if (s(t * 0.32 + k * 11) > 0.2) { o[I.aRx] = -0.75; o[I.fR] = -1.75; o[I.aRz] = -0.12; } break;
    case 'reach': o[I.aRx] = -1.42 + s(t * 5) * 0.05; o[I.fR] = -0.15; o[I.lean] = 0.14; o[I.headX] = -0.03; o[I.twist] = 0.16; break;
    case 'queue': o[I.headY] = look; o[I.roll] = s(t * 0.8 + k * 7) * 0.035; if (p.patience < 0.45) { o[I.lR] = Math.max(0, s(t * 9)) * -0.2; o[I.aLz] = o[I.aRz] = 0.5; o[I.aLx] = o[I.aRx] = 0.35; o[I.fL] = o[I.fR] = -1.7; } break;
    case 'pay': o[I.aRx] = -1.15; o[I.fR] = -0.45; o[I.lean] = 0.1; o[I.headX] = 0.1; break;
    case 'sit': case 'play': o[I.lL] = o[I.lR] = -1.42; o[I.lz] = 0.16; o[I.lean] = 0.05; o[I.aLx] = -0.62; o[I.aRx] = -0.62; o[I.fL] = -0.95; o[I.fR] = -0.95; o[I.headX] = 0.13; o[I.headY] = look * 0.6;
      if (p.anim === 'play') { o[I.aLx] = -0.72; o[I.fL] = -1.35; o[I.aLz] = -0.12; const d = s(t * 0.9 + k * 13); if (d > 0.55) { o[I.aRx] = -1.05; o[I.fR] = -0.35; o[I.lean] = 0.14; } else o[I.headX] = 0.2; }
      break;
    case 'cheer': { const j = Math.abs(s(t * 6.5 + k * 3)); o[I.lift] = j * 0.13; o[I.aLx] = o[I.aRx] = -2.75 + s(t * 13) * 0.16; o[I.aLz] = o[I.aRz] = 0.32; o[I.fL] = o[I.fR] = -0.25; o[I.headX] = -0.14; o[I.lL] = o[I.lR] = j * 0.25; break; }
    case 'sad': o[I.headX] = 0.36; o[I.headY] = s(t * 1.6) * 0.1; o[I.lean] = 0.16; o[I.aLz] = o[I.aRz] = 0.05; o[I.fL] = o[I.fR] = -0.06; o[I.lift] = -0.012; break;
    case 'scan': { const m = s(t * 3.2); o[I.aRx] = -0.95; o[I.aRz] = m * 0.38; o[I.fR] = -0.65; o[I.aLx] = -0.8; o[I.fL] = -0.75; o[I.headX] = 0.24; o[I.headY] = -m * 0.16; o[I.lean] = 0.1; break; }
    case 'clean': { const m = s(t * 4.2); o[I.aRx] = -0.85 + m * 0.2; o[I.aRz] = -0.3 + m * 0.16; o[I.fR] = -0.5; o[I.aLx] = -0.95 + m * 0.2; o[I.aLz] = -0.42; o[I.fL] = -0.55; o[I.lean] = 0.16; o[I.headX] = 0.2; o[I.twist] = m * 0.16; break; }
    default: o[I.headY] = look; o[I.roll] = s(t * 0.7 + k * 7) * 0.02; o[I.aLx] = s(t * 1.1 + k) * 0.04; o[I.aRx] = -o[I.aLx];
  }
  if (p.anim !== 'walk' && p.anim !== 'cheer') o[I.lift] += breathe * 0.004;
}

const hashOf = (v) => { let h = 2166136261; for (const c of String(v)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const M = () => new THREE.Matrix4();
const root = M(), body = M(), head = M(), a = M(), b = M(), c = M(), eul = new THREE.Euler(), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
const local = (out, x, y, z, rx, ry, rz, s = one) => out.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(rx, ry, rz, 'YXZ')), s);

export function createCrowd(parent, faceTexture, {sphere = null} = {}) {
  const geo = parts(), cloth = surface({tintB: true}), views = new Map(), S = {};
  const faceSurface = surface({map: faceTexture, cell: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
  for (const k in geo) S[k] = new Stream(parent, geo[k], k === 'face' ? faceSurface : cloth, {cap: 32, name: `folk:${k}`, order: k === 'face' ? 1 : 0, sphere});
  const target = new Float32Array(CH.length);
  let trim = rgb('#ff7a3d'), frame = 0;

  function derive(p) {
    const L = p.look || {}, h = hashOf(L.seed ?? p.id), pick = (arr, n) => arr[(h >>> n) % arr.length], own = L.colors ? [L.colors[1], L.colors[0], L.colors[2], L.colors[3]] : [];
    const col = (i, arr, n) => { const v = own[i]; try { return rgb(typeof v === 'string' ? v : typeof v === 'number' ? `#${v.toString(16).padStart(6, '0')}` : pick(arr, n)); } catch { return rgb(pick(arr, n)); } };
    const sp = KIN[L.species] || (typeof L.species === 'number' ? FOLK[Math.abs(L.species | 0) % FOLK.length] : FOLK.includes(L.species) ? L.species : FOLK[hashOf(L.species ?? h) % FOLK.length]);
    let gear = GEAR[(h >>> 9) % GEAR.length];
    if (['nub', 'crest'].includes(sp) && ['tuft', 'bob', 'beanie', 'cap'].includes(gear)) gear = h & 1 ? 'goggles' : 'headset';
    if (sp === 'lure' && ['beanie', 'cap'].includes(gear)) gear = 'tuft';
    if (['fin', 'tin'].includes(sp) && gear === 'headset') gear = 'goggles';
    if (sp === 'tin' && ['tuft', 'bob'].includes(gear)) gear = 'none';
    const crew = p.kind === 'crew' || p.kind === 'staff', f = ((h >>> 13) % 1000) / 1000, g = ((h >>> 5) % 997) / 997;
    const hairy = gear === 'tuft' || gear === 'bob';
    return {
      species: sp, gear: crew ? 'crewcap' : gear, torso: crew ? 'uniform' : ['parka', 'dungaree', 'poncho'][(h >>> 3) % 3], crew,
      skin: col(0, SKINS, 7), outfit: col(1, OUTFITS, 11), pants: col(2, PANTS, 15), accent: col(3, ACCENTS, 19), gearA: rgb(pick(hairy ? HAIR : OUTFITS, 21)), gearB: rgb(pick(ACCENTS, 17)),
      face: (h >>> 6) % 4, girth: [0.92, 1, 1.14, 1.06][(h >>> 23) % 4] , tall: 0.94 + f * 0.16, scale: (L.scale || 1) * (0.98 + g * 0.1), seedf: f + g, tote: rgb(pick(OUTFITS, 25)),
    };
  }

  // seat: {x, y, z, heading} overrides the simulation position while seated.
  function draw(p, dt, t, seat) {
    let v = views.get(p.id);
    if (!v) views.set(p.id, v = {pose: null, x: p.x, z: p.z, h: p.heading || 0, phase: 0, speed: 0, ...derive(p), y: 0, enter: 0});
    v.seen = frame; v.bag = (p.bag?.length || 0) > 0;
    const tx = seat ? seat.x : p.x, tz = seat ? seat.z : p.z, dx = tx - v.x, dz = tz - v.z, dist = Math.hypot(dx, dz);
    const ease = 1 - Math.exp(-18 * dt);
    if (dist > 2.5) { v.x = tx; v.z = tz; } else { v.x += dx * ease; v.z += dz * ease; }
    const walked = Math.min(dist, 2.5) * ease;
    v.speed = dt > 0 ? walked / dt : 0;
    v.phase += walked * 6.4 / v.scale;                        // steps follow distance, so feet never slide
    let dh = (seat ? seat.heading : p.heading || 0) - v.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); v.h += dh * (1 - Math.exp(-11 * dt));
    v.y += ((seat ? seat.y : 0) - v.y) * (1 - Math.exp(-10 * dt));
    const moving = v.speed > 0.12, shown = moving && !seat && !['carry'].includes(p.anim) ? {anim: 'walk', patience: 1} : p.anim === 'walk' && !moving ? {anim: 'idle'} : p;
    targetPose(target, shown, v, t);
    if (!v.pose) v.pose = Float32Array.from(target);
    const kk = 1 - Math.exp(-13 * dt), q = v.pose;
    for (let i = 0; i < q.length; i++) q[i] += (target[i] - q[i]) * kk;
    v.enter = Math.min(1, v.enter + dt * 4);

    const s = v.scale * (0.2 + 0.8 * smooth(0, 1, v.enter)), skin = v.skin, shirt = v.crew ? rgb('#f6efe2') : v.outfit, top = v.crew ? trim : v.outfit;
    local(root, v.x, v.y, v.z, 0, v.h, 0, scl.set(s, s * v.tall, s));
    local(a, 0, HIP + q[I.lift], 0, q[I.lean], q[I.twist], q[I.roll]); body.multiplyMatrices(root, a);
    // Legs hang from the hips, not the leaning torso.
    for (const side of [-1, 1]) { local(a, side * 0.092, HIP + q[I.lift], 0, side < 0 ? q[I.lL] : q[I.lR], side * q[I.lz], 0); S.leg.push(b.multiplyMatrices(root, a), v.pants, v.pants); }
    a.makeScale(v.girth, 1, v.girth); S[v.torso].push(b.multiplyMatrices(body, a), top, v.accent);
    let handL = null;
    for (const side of [-1, 1]) {
      const L = side < 0, ax = q[L ? I.aLx : I.aRx], az = q[L ? I.aLz : I.aRz], f = q[L ? I.fL : I.fR];
      local(a, side * (SHOULDER[0] * v.girth + 0.02), SHOULDER[1], 0, ax, 0, side * az); b.multiplyMatrices(body, a);
      S.upper.push(b, v.torso === 'dungaree' || v.crew ? shirt : top, skin);
      local(a, 0, -ELBOW, 0, f, 0, 0); c.multiplyMatrices(b, a);
      S.fore.push(c, v.torso === 'dungaree' || v.crew ? shirt : top, skin);
      if (L && v.bag && !seat) { local(a, 0, -0.17, 0, -ax - f - q[I.lean], 0, -side * az); S.tote.push(handL = b.multiplyMatrices(c, a), v.tote, v.accent); }
      if (L && p.anim === 'play') { local(a, 0.02, 0, 0.0, 0.35, 0, 0); S.fan.push(b.multiplyMatrices(c, a), rgb('#4a86d8')); }
      if (!L && p.anim === 'clean') { local(a, -0.02, -0.17, 0.05, -ax - f - 0.25, 0, 0.12); S.broom.push(b.multiplyMatrices(c, a), trim); }
    }
    local(a, 0, NECK - 0.01, 0, q[I.headX] - q[I.lean] * 0.6, q[I.headY] - q[I.twist] * 0.7, q[I.headZ] - q[I.roll] * 0.5); head.multiplyMatrices(body, a);
    S.head.push(head, skin, skin);
    const blink = (t * 0.9 + v.seedf * 7) % 3.4 < 0.12;
    const mood = p.anim === 'cheer' ? 'joy' : p.anim === 'sad' ? 'sad' : blink ? 'blink' : p.bubble?.icon === 'alert' ? 'wow' : p.patience != null && p.patience < 0.3 ? 'sad' : ['pay', 'reach', 'scan'].includes(p.anim) || v.bag ? 'happy' : 'calm';
    S.face.push(head, [1, 1, 1], null, faceCell(mood, v.face));
    S[v.species].push(head, skin, v.accent);
    if (v.gear !== 'none') S[v.gear].push(head, v.crew ? trim : v.gearA, v.gearB);
    return v;
  }
  return {
    begin() { frame++; for (const k in S) S[k].begin(); },
    draw,
    end() { for (const k in S) S[k].end(); for (const [id, v] of views) if (v.seen !== frame) views.delete(id); },
    view: (id) => views.get(id), setTrim(hex) { trim = rgb(hex); }, streams: S, height: (v) => (HIP + NECK + HEAD_R * 2) * v.scale * v.tall + v.y,
    setSphere(s) { for (const k in S) S[k].setSphere(s); },
  };
}
