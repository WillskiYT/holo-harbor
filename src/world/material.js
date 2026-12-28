// One soft, stylised surface shader for the whole station: a wrapped toon ramp, baked vertex shading, a light rim and
// per-vertex glow, with optional per-instance atlas cells and a second tint. No shadow maps and no per-object lights.
import * as THREE from 'three';

export const shared = {uTime: {value: 0}, uRim: {value: 0.16}, uEncode: {value: 0}};

let ramp = null;
function rampTexture() {
  if (ramp) return ramp;
  const n = 64, a = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1), t = Math.max(0, Math.min(1, (x - 0.12) / 0.83)), soft = t * t * (3 - 2 * t);
    const b = Math.max(0, Math.min(1, (x - 0.49) / 0.1)), band = b * b * (3 - 2 * b);
    a[i] = Math.round(255 * (0.7 * soft + 0.3 * band));
  }
  ramp = new THREE.DataTexture(a, n, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
  ramp.needsUpdate = true;
  return ramp;
}

function patch(shader) {
  Object.assign(shader.uniforms, shared, this.userData.uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
attribute vec2 fx; varying float vGlow; uniform float uTime;
#ifdef CELL
attribute vec4 aCell;
#endif
#ifdef TINT_B
attribute vec3 aTintB;
#endif`)
    .replace('#include <uv_vertex>', `#include <uv_vertex>
vGlow = fx.x;
#if defined(CELL) && defined(USE_MAP)
vMapUv = aCell.xy + uv * aCell.zw;
#endif`)
    .replace('#include <color_vertex>', `#ifdef TINT_B
vColor = color * (fx.y < 0.5 ? instanceColor : fx.y < 1.5 ? aTintB : vec3(1.0));
#else
#include <color_vertex>
#endif`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef BOB
#ifdef USE_INSTANCING
float ph = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 5.7;
#else
float ph = 0.0;
#endif
transformed.y += sin(uTime * 0.9 + ph + position.x * 2.0) * 0.035;
transformed.x += sin(uTime * 0.6 + ph) * 0.02;
#endif`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uRim; uniform float uEncode;\n#ifdef GHOST\nuniform float uTime;\n#endif')
    .replace('#include <opaque_fragment>', `
float facing = 1.0 - abs(dot(normalize(vViewPosition), normal));
#ifdef GHOST
outgoingLight = diffuse * (0.75 + 0.5 * facing);
diffuseColor.a = opacity * (0.55 + 0.9 * facing + 0.12 * sin(uTime * 4.0));
#else
#ifdef GLASS
diffuseColor.a = clamp(diffuseColor.a + pow(facing, 2.5) * 0.55, 0.0, 0.9);
outgoingLight = mix(diffuseColor.rgb, vec3(1.0), pow(facing, 3.0) * 0.6);
#else
outgoingLight += diffuseColor.rgb * pow(facing, 3.0) * uRim * (0.6 + 0.4 * normal.y);
#endif
outgoingLight = mix(outgoingLight, diffuseColor.rgb, clamp(vGlow, 0.0, 1.0)) + diffuseColor.rgb * max(vGlow - 1.0, 0.0);
#endif
#include <opaque_fragment>`)
    // Icons are drawn into an offscreen target, which three.js leaves linear; encode those ourselves.
    .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\nif (uEncode > 0.5) gl_FragColor = sRGBTransferOETF(gl_FragColor);');
}

export function surface({map = null, cell = false, tintB = false, glass = false, ghost = false, bob = false, uniforms = {}, ...o} = {}) {
  const m = new THREE.MeshToonMaterial({gradientMap: rampTexture(), vertexColors: true, map, ...o});
  m.defines = {...(cell && {CELL: ''}), ...(tintB && {TINT_B: ''}), ...(glass && {GLASS: ''}), ...(ghost && {GHOST: ''}), ...(bob && {BOB: ''})};
  if (glass) { m.transparent = true; m.depthWrite = false; m.opacity = o.opacity ?? 0.16; }
  if (ghost) { m.transparent = true; m.depthWrite = false; }
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = patch;
  return m;
}

// Camera-facing or flat textured quads: glows, contact shadows, speech bubbles, dust puffs.
//   aPos xyz + size, aCell atlas rect, aCol rgb + alpha, aMode 0 = faces camera, 1 = lies on the floor (aspect in aMode.y, turn in aMode.z)
export function spriteMaterial(map, additive) {
  return new THREE.ShaderMaterial({
    uniforms: {map: {value: map}, uEncode: shared.uEncode}, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexShader: `attribute vec4 aPos; attribute vec4 aCell; attribute vec4 aCol; attribute vec3 aMode; varying vec2 vUv; varying vec4 vCol;
void main() {
  vUv = aCell.xy + uv * aCell.zw; vCol = aCol;
  vec2 q = position.xy * aPos.w * vec2(aMode.y, 1.0);
  vec4 mv;
  if (aMode.x > 0.5) { float c = cos(aMode.z), s = sin(aMode.z); mv = viewMatrix * vec4(aPos.xyz + vec3(q.x * c + q.y * s, 0.0, -q.x * s + q.y * c), 1.0); }
  else { mv = viewMatrix * vec4(aPos.xyz, 1.0); mv.xy += q; }
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform sampler2D map; uniform float uEncode; varying vec2 vUv; varying vec4 vCol;
void main() {
  vec4 t = texture2D(map, vUv) * vCol; if (t.a < 0.004) discard;
  gl_FragColor = t;
  #include <colorspace_fragment>
  if (uEncode > 0.5) gl_FragColor = sRGBTransferOETF(gl_FragColor);
}`,
  });
}
