// Small shared pages of card faces for cards standing in the shop.
import * as THREE from 'three';
import {makeCanvas, INK, CREAM} from './pen.js';
import {drawCard, fontsReady} from './face.js';

const PAGE = 1024, CW = 113, CH = 158, COLS = 9, ROWS = 6, PER = COLS * ROWS, PAD = 1;
const pages = [], where = new Map();
function newPage() {
  const cv = makeCanvas(PAGE, PAGE), texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; texture.name = `cards-${pages.length}`;
  pages.push({cv, g: cv.getContext('2d'), texture});
  return pages[pages.length - 1];
}
function paint(i, key, grade) {
  const page = pages[(i / PER) | 0], n = i % PER, x = (n % COLS) * CW, y = ((n / COLS) | 0) * CH, g = page.g;
  g.imageSmoothingQuality = 'high'; g.clearRect(x, y, CW, CH); g.drawImage(drawCard(key, {w: 220}), x + PAD, y + PAD, CW - PAD * 2, CH - PAD * 2);
  if (grade) {                                                               // the shop builds the plastic slab itself; the picture only needs the number
    g.fillStyle = INK; g.beginPath(); g.arc(x + CW / 2, y + 15, 14, 0, 7); g.fill(); g.fillStyle = grade >= 10 ? '#ffc845' : grade >= 8 ? '#58d6b0' : CREAM; g.beginPath(); g.arc(x + CW / 2, y + 15, 11.5, 0, 7); g.fill();
    g.fillStyle = INK; g.font = '700 13px Unbounded, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(grade), x + CW / 2, y + 16);
  }
  page.texture.needsUpdate = true;
}
export const cardAtlas = {
  uv(key, grade = null) {
    const id = `${key}|${grade || 0}`;
    let i = where.get(id);
    if (i === undefined) { i = where.size; if (i >= pages.length * PER) newPage(); paint(i, key, grade); where.set(id, i); }
    const n = i % PER, x = (n % COLS) * CW + PAD, y = ((n / COLS) | 0) * CH + PAD, w = CW - PAD * 2, h = CH - PAD * 2;
    return {texture: pages[(i / PER) | 0].texture, offset: [x / PAGE, 1 - (y + h) / PAGE], scale: [w / PAGE, h / PAGE]};
  },
};
fontsReady.then(() => { for (const [id, i] of where) { const [key, grade] = id.split('|'); paint(i, key, +grade || null); } });
