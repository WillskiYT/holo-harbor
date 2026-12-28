// Card meshes. The face shader lays a moving foil pattern over the printed card; each finish has its own.
import * as THREE from 'three';
import {drawCard, cardBack, foilMask} from './face.js';
import {cardInfo} from '../data/cards.js';
import {CARD_SIZE} from '../data/furniture.js';

const VERT = `
varying vec2 vUv; varying vec2 vLean;
uniform vec2 uTilt;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal), v = normalize(-mv.xyz);
  vLean = uTilt + (n.xy - v.xy) * 1.4;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
precision highp float;
varying vec2 vUv; varying vec2 vLean;
uniform sampler2D map, uMask; uniform float uTime, uFinish, uGlow, uShade; uniform vec3 uTint;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 hue(float h) { return 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.67))); }
float glint(vec2 uv, float n, float lean) { vec2 g = uv * vec2(n, n * 1.4), i = floor(g), f = fract(g) - 0.5; float h = hash(i), a = pow(max(0.0, cos((h * 9.0 + lean * (3.0 + h * 5.0)))), 24.0); return a * smoothstep(0.42, 0.0, length(f)) * step(0.62, h); }
void main() {
  vec4 base = texture2D(map, vUv);
  if (base.a < 0.5) discard;
  float m = texture2D(uMask, vUv).r;
  vec2 l = vLean, p = vUv - vec2(0.5, 0.66); p.y *= 1.4;
  float r = length(p), a = atan(p.y, p.x), drift = uTime * 0.05, lean = l.x + l.y;
  vec3 c = base.rgb, add = vec3(0.0);
  if (uFinish > 4.5) {
    float cell = noise(vec2(a * 5.7, r * 7.0 - lean * 1.6));
    add = hue(a * 0.6366 + r * 0.9 - lean * 1.5 + drift + cell * 0.5) * (0.16 + 0.34 * smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(a * 12.0 + lean * 7.0 + cell * 3.0))) + glint(vUv, 20.0, lean + drift) * 0.9;
  } else if (uFinish > 3.5) {
    float ring = exp(-pow((r - 0.40 - l.y * 0.10) * 11.0, 2.0)), flare = pow(max(0.0, cos(a - 0.8 - l.x * 2.6)), 6.0);
    add = mix(vec3(1.0, 0.16, 0.04), vec3(1.0, 0.72, 0.32), flare) * ring * (0.35 + 1.1 * flare) + vec3(1.0, 0.35, 0.12) * pow(max(0.0, 1.0 - abs(vUv.x + vUv.y * 0.6 - 0.8 - lean * 0.9) * 5.0), 2.0) * 0.4;
  } else if (uFinish > 2.5) {
    float rays = pow(0.5 + 0.5 * cos(a * 10.0 + lean * 5.0), 3.0), sweep = pow(max(0.0, 1.0 - abs(vUv.x * 0.8 + vUv.y - 0.9 - lean * 1.3) * 3.2), 2.0);
    add = vec3(1.0, 0.62, 0.14) * rays * 0.34 + vec3(1.0, 0.86, 0.5) * sweep * 0.55;
  } else if (uFinish > 1.5) {
    float n = noise(vUv * vec2(4.0, 5.6) + l * 1.6 + drift) * 0.65 + noise(vUv * vec2(9.0, 12.6) - l * 2.4) * 0.35;
    add = mix(vec3(0.32, 0.12, 0.9), vec3(1.0, 0.3, 0.7), n) * smoothstep(0.38, 0.8, n) * 0.6 + glint(vUv, 15.0, lean * 1.4 + drift) * vec3(0.9, 0.85, 1.0) * 0.9;
  } else if (uFinish > 0.5) {
    float band = vUv.x * 1.1 + vUv.y * 0.8 - lean * 1.1;
    add = hue(band * 1.2) * (0.10 + 0.32 * pow(0.5 + 0.5 * sin(band * 14.0), 3.0)) + pow(max(0.0, 1.0 - abs(band - 0.9) * 3.0), 2.0) * 0.28;
  }
  c += add * m * (0.35 + 0.65 * (1.0 - c));
  float gloss = pow(max(0.0, 1.0 - abs(vUv.x * 0.7 + vUv.y - 0.85 - l.x * 1.1 + l.y * 0.8) * 2.6), 3.0);
  c += gloss * 0.07;
  c = mix(c, uTint, uGlow);
  gl_FragColor = vec4(c * uShade, 1.0);
  #include <colorspace_fragment>
}`;

const R = 0.056;                                                             // corner radius as a share of the width
let geometry = null, back = null, edge = null;
export const BACK_W = 512;
// One card: front, back and rim as three groups, 0.13 x 0.182 metres, facing +z.
export function cardGeometry() {
  if (geometry) return geometry;
  const [w, h] = CARD_SIZE, r = w * R, s = new THREE.Shape(), x = w / 2, y = h / 2, t = 0.0009;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const face = new THREE.ShapeGeometry(s, 5), pos = face.attributes.position, n = pos.count, idx = face.index.array, rim = s.getPoints(5).slice(0, -1), P = [], N = [], U = [], I = [];
  for (const side of [1, -1]) for (let i = 0; i < n; i++) { const a = pos.getX(i), b = pos.getY(i); P.push(a, b, side * t / 2); N.push(0, 0, side); U.push(side * a / w + 0.5, b / h + 0.5); }
  for (let i = 0; i < idx.length; i += 3) I.push(idx[i], idx[i + 1], idx[i + 2]);
  for (let i = 0; i < idx.length; i += 3) I.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
  const e = P.length / 3; for (const p of rim) for (const side of [1, -1]) { P.push(p.x, p.y, side * t / 2); N.push(p.x, p.y, 0); U.push(0, 0); }
  for (let i = 0; i < rim.length; i++) { const a = e + i * 2, b = e + ((i + 1) % rim.length) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.addGroup(0, idx.length, 0); g.addGroup(idx.length, idx.length, 1); g.addGroup(idx.length * 2, rim.length * 6, 2);
  face.dispose();
  return geometry = g;
}
export function canvasTexture(canvas, sharp = true) {
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = sharp ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = sharp ? 8 : 1;
  return t;
}
const clock = {value: 0};
export const tickFoil = (dt) => { clock.value += dt; };

export function makeCardMesh(key, {grade = null, w = 768} = {}) {
  back ||= new THREE.MeshBasicMaterial({map: canvasTexture(cardBack(BACK_W)), toneMapped: false}); edge ||= new THREE.MeshBasicMaterial({color: '#e9dfcc', side: THREE.DoubleSide, toneMapped: false});
  const finish = cardInfo(key).finish, map = canvasTexture(drawCard(key, {w, grade})), mask = canvasTexture(foilMask(key), false);
  const front = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, toneMapped: false,
    uniforms: {map: {value: map}, uMask: {value: mask}, uTime: clock, uFinish: {value: grade ? 0 : finish}, uTilt: {value: new THREE.Vector2()}, uGlow: {value: 0}, uShade: {value: 1}, uTint: {value: new THREE.Color('#fff4d6')}},
  });
  const mesh = new THREE.Mesh(cardGeometry(), [front, back, edge]);
  // On its own the shimmer clock still runs; pack opening drives it directly.
  mesh.onBeforeRender = () => { const now = performance.now(); if (now - (mesh.userData.seen || 0) > 0) clock.value = Math.max(clock.value, now / 1000); mesh.userData.seen = now; };
  mesh.userData.key = key;
  mesh.userData.setTilt = (x, y) => { front.uniforms.uTilt.value.set(x, y); };
  mesh.userData.front = front;
  mesh.userData.dispose = () => { map.dispose(); mask.dispose(); front.dispose(); };   // geometry, back and rim are shared
  return mesh;
}
