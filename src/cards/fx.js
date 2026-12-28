// Backdrop, light, particles and the pack itself for the opening scene.
// Light levels only ever ease up and down at a capped speed, so nothing in here can flash or strobe.
import * as THREE from 'three';

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
const shader = (vertexShader, fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({vertexShader, fragmentShader: `precision highp float;\n${NOISE}\n${fragmentShader}`, uniforms, toneMapped: false, ...extra});
const PLAIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function backdrop() {
  const u = {uTime: {value: 0}, uAspect: {value: 1.7}, uDim: {value: 0}, uSet: {value: new THREE.Color('#ff7a3d')}, uDeep: {value: new THREE.Color('#7a1f3d')}};
  const mat = shader('varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }', `
varying vec2 vUv; uniform float uTime, uAspect, uDim; uniform vec3 uSet, uDeep;
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec3 ink = vec3(0.004, 0.011, 0.023);
  vec3 c = mix(ink, uDeep * 0.55 + ink, smoothstep(0.95, 0.0, length(p - vec2(0.0, 0.06))));
  c += uSet * 0.10 * smoothstep(0.62, 0.0, length(p - vec2(0.0, 0.08)));
  for (int i = 0; i < 9; i++) {
    float f = float(i), h = hash(vec2(f, 3.7)), g = hash(vec2(f, 9.1));
    vec2 q = vec2((h - 0.5) * uAspect * 1.1 + sin(uTime * 0.07 + f * 2.0) * 0.05, fract(g + uTime * (0.006 + h * 0.008)) * 1.3 - 0.65);
    float r = 0.05 + g * 0.08, d = length(p - q);
    c += mix(uSet, vec3(1.0, 0.75, 0.4), h) * (smoothstep(r, r * 0.86, d) * 0.045 + smoothstep(r * 0.10, 0.0, abs(d - r * 0.92)) * 0.02);
  }
  float table = smoothstep(-0.30, -0.5, p.y); c = mix(c, uDeep * 0.22 + ink, table * 0.7);
  gl_FragColor = vec4(c * (1.0 - uDim * 0.72), 1.0);
  #include <colorspace_fragment>
}`, u, {depthTest: false, depthWrite: false});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return {mesh, u};
}

// Soft turning shafts of light behind a card.
export function rays() {
  const u = {uTime: {value: 0}, uLevel: {value: 0}, uColor: {value: new THREE.Color('#ffc845')}, uRainbow: {value: 0}};
  const mat = shader(PLAIN, `
varying vec2 vUv; uniform float uTime, uLevel, uRainbow; uniform vec3 uColor;
void main() {
  vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x);
  float s = 0.55 + 0.45 * sin(a * 9.0 + uTime * 0.22) * sin(a * 5.0 - uTime * 0.15 + 1.0);
  float fall = smoothstep(1.0, 0.1, r);
  vec3 rain = 0.55 + 0.45 * cos(6.28318 * (a * 0.3183 + uTime * 0.03 + vec3(0.0, 0.33, 0.67)));
  vec3 col = mix(uColor, rain, uRainbow);
  gl_FragColor = vec4(col * fall * fall * (s * 0.6 + 0.35 * smoothstep(0.7, 0.0, r)) * uLevel * 1.9, 1.0);
}`, u, {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.renderOrder = -5;
  return {mesh, u};
}

const CAP = 640;
export function particles() {
  const pos = new Float32Array(CAP * 3), col = new Float32Array(CAP * 3), dat = new Float32Array(CAP * 3), list = [], g = new THREE.BufferGeometry(), c = new THREE.Color();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3)); g.setDrawRange(0, 0);
  const u = {uScale: {value: 80}};
  const mat = shader('attribute vec3 color; attribute vec3 dat; varying vec3 vC; varying vec3 vD; uniform float uScale; void main() { vC = color; vD = dat; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = dat.x * uScale; }', `
varying vec3 vC; varying vec3 vD;
void main() {
  vec2 p = gl_PointCoord - 0.5; float k = cos(vD.z), s = sin(vD.z); p = mat2(k, -s, s, k) * p;
  float soft = smoothstep(0.5, 0.0, length(p)), star = smoothstep(0.07, 0.0, abs(p.x * p.y) * 6.0) * soft;
  gl_FragColor = vec4(vC * (star + soft * soft * 0.5) * vD.y, 1.0);
}`, u, {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false});
  const mesh = new THREE.Points(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 20;
  return {
    mesh, u, clear() { list.length = 0; },
    add(o) { if (list.length < CAP) { c.set(o.color); list.push({r: c.r, g: c.g, b: c.b, age: 0, life: 1, vx: 0, vy: 0, fall: 0, drag: 1.4, size: 0.2, spin: 0, rot: 0, ...o}); } },
    update(dt) {
      let n = 0;
      for (const p of list) {
        p.age += dt; if (p.age >= p.life) continue;
        const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        const t = p.age / p.life, a = Math.min(1, t * 6) * (1 - t) * (1 - t) * 1.5;
        pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z ?? 1.2; col[n * 3] = p.r; col[n * 3 + 1] = p.g; col[n * 3 + 2] = p.b; dat[n * 3] = p.size * (0.6 + 0.4 * (1 - t)); dat[n * 3 + 1] = a; dat[n * 3 + 2] = p.rot;
        list[n++] = p;
      }
      list.length = n; g.setDrawRange(0, n); for (const k of ['position', 'color', 'dat']) g.attributes[k].needsUpdate = true;
    },
  };
}

// The booster. Body and tear strip share one grid; the shader cuts both along the same ragged line.
export const TEAR = 0.93;
export function packMesh(map, w, h) {
  const g = new THREE.PlaneGeometry(w, h, 36, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2); p.setZ(i, 0.3 * (1 - x * x) ** 0.7 * (1 - y ** 6)); }
  const u = {map: {value: map}, uTear: {value: 0}, uDir: {value: 1}, uOff: {value: 0}, uLean: {value: new THREE.Vector2()}, uLeak: {value: 0}, uLeakColor: {value: new THREE.Color('#ffc845')}, uW: {value: w}};
  const VERT = `
varying vec2 vUv; uniform float uTear, uDir, uOff, uPart, uW;
void main() {
  vUv = uv; vec3 p = position;
  if (uPart > 0.5) { float s = uDir > 0.0 ? uv.x : 1.0 - uv.x, d = max(0.0, uTear * 1.02 - s) * uW; float bend = min(d * 0.55, 2.6); p.y += sin(bend) * d * 0.34; p.z += (1.0 - cos(bend)) * 0.7 + d * 0.12; p.x += uDir * (1.0 - cos(bend)) * d * 0.3; }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`, FRAG = `
varying vec2 vUv; uniform sampler2D map; uniform float uTear, uDir, uPart, uLeak; uniform vec2 uLean; uniform vec3 uLeakColor;
void main() {
  float cut = ${TEAR} + (noise(vec2(vUv.x * 26.0, 2.0)) - 0.5) * 0.012 + (noise(vec2(vUv.x * 90.0, 7.0)) - 0.5) * 0.004;
  float d = cut - vUv.y; if (uPart > 0.5 ? d > 0.0 : d < 0.0) discard;
  vec3 c = texture2D(map, vUv).rgb;
  float wr = noise(vUv * vec2(5.0, 9.0)) * 0.6 + noise(vUv * vec2(14.0, 20.0)) * 0.4;
  float sheen = pow(max(0.0, 1.0 - abs(vUv.x * 0.8 + vUv.y * 0.5 - 0.62 - uLean.x * 1.2 - uLean.y * 0.6 + (wr - 0.5) * 0.35) * 2.6), 2.0);
  c += (0.25 + c) * sheen * 0.34; c *= 0.9 + wr * 0.2;
  float s = uDir > 0.0 ? vUv.x : 1.0 - vUv.x, open = smoothstep(0.0, 0.02, uTear - s);
  c = mix(c, vec3(0.86, 0.9, 0.95), open * smoothstep(0.007, 0.003, abs(d)));
  if (uPart < 0.5) c += uLeakColor * uLeak * open * exp(-d * 16.0);
  gl_FragColor = vec4(gl_FrontFacing ? c : vec3(0.55, 0.6, 0.68) * (0.6 + wr * 0.6), 1.0);
  #include <colorspace_fragment>
}`;
  const part = (k) => new THREE.Mesh(g, shader(VERT, FRAG, {...u, uPart: {value: k}}, {side: THREE.DoubleSide}));
  const group = new THREE.Group(), body = part(0), strip = part(1), back = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.985, h * TEAR), new THREE.MeshBasicMaterial({color: '#5f6b7d', side: THREE.DoubleSide, toneMapped: false}));
  back.position.set(0, -h * (1 - TEAR) / 2, -0.22); strip.position.z = 0.002; group.add(back, body, strip);
  return {group, body, strip, back, u, dispose() { g.dispose(); back.geometry.dispose(); for (const m of [body, strip, back]) m.material.dispose(); }};
}
