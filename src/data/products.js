// Everything the shop can stock. IDs, categories and sizes are frozen; money and level numbers are tunable.
//   size  [w, h, d] metres of one unit as it sits on a shelf (front faces +z)
//   cost  wholesale cents per unit; market = starting market price in cents
//   carton units per delivery carton
//   license {level, cost} needed before the product can be ordered (null = owned from the start)
import {SETS} from './sets.js';

const P = [];
const add = (id, name, cat, size, carton, cost, market, license, extra = {}) =>
  P.push({id, name, cat, size, carton, cost, market, license, xp: Math.max(1, Math.round(Math.sqrt(market / 100) * 2)), stack: false, ...extra});

const boost = {dawn: [null, 3], rings: [[9, 90000], 12], abyss: [[18, 320000], 21], fall: [[28, 900000], 31]};
const packCost = {dawn: 260, rings: 540, abyss: 1150, fall: 2400};
for (const s of SETS) {
  const [lic, boxLevel] = boost[s.id], c = packCost[s.id], short = s.name;
  add(`pack_${s.id}`, `${short} Booster`, 'pack', [0.11, 0.17, 0.035], 32, c, Math.round(c * 1.32), lic && {level: lic[0], cost: lic[1]}, {set: s.id, tier: 'std'});
  add(`bbox_${s.id}`, `${short} Booster Box`, 'boosterbox', [0.24, 0.17, 0.15], 6, c * 11, Math.round(c * 11 * 1.24), {level: boxLevel, cost: c * 110}, {set: s.id, tier: 'std', packs: 12, stack: true});
  add(`prism_${s.id}`, `${short} Prism Booster`, 'pack', [0.11, 0.17, 0.035], 32, Math.round(c * 2.7), Math.round(c * 2.7 * 1.3), {level: boxLevel + 2, cost: c * 170}, {set: s.id, tier: 'prism'});
  add(`pbox_${s.id}`, `${short} Prism Box`, 'boosterbox', [0.24, 0.17, 0.15], 6, Math.round(c * 2.7 * 11), Math.round(c * 2.7 * 11 * 1.23), {level: boxLevel + 4, cost: c * 330}, {set: s.id, tier: 'prism', packs: 12, stack: true});
}

add('sleeves_plain', 'Orbit Sleeves',         'sleeves', [0.1, 0.14, 0.05],  24,  180,  260, {level: 2, cost: 4000});
add('sleeves_star',  'Starmap Sleeves',       'sleeves', [0.1, 0.14, 0.05],  24,  340,  480, {level: 7, cost: 26000});
add('sleeves_holo',  'Hologrid Sleeves',      'sleeves', [0.1, 0.14, 0.05],  24,  620,  860, {level: 16, cost: 90000});
add('deck_dawn',     'Starter Deck: Flare',   'deck',    [0.12, 0.18, 0.07], 12,  900, 1240, {level: 4, cost: 18000});
add('deck_rings',    'Starter Deck: Frost',   'deck',    [0.12, 0.18, 0.07], 12, 1250, 1700, {level: 11, cost: 60000});
add('deck_abyss',    'Starter Deck: Void',    'deck',    [0.12, 0.18, 0.07], 12, 1900, 2550, {level: 20, cost: 160000});
add('case_shell',    'Shell Deck Case',       'deckbox', [0.12, 0.13, 0.09], 12,  380,  540, {level: 3, cost: 9000}, {stack: true});
add('case_hull',     'Hull-Plate Deck Case',  'deckbox', [0.12, 0.13, 0.09], 12,  980, 1330, {level: 13, cost: 72000}, {stack: true});
add('dice_moon',     'Moonrock Dice',         'dice',    [0.11, 0.09, 0.09], 16,  420,  600, {level: 5, cost: 15000}, {stack: true});
add('dice_plasma',   'Plasma Dice',           'dice',    [0.11, 0.09, 0.09], 16, 1150, 1560, {level: 17, cost: 98000}, {stack: true});
add('mat_harbor',    'Harbor Playmat',        'playmat', [0.09, 0.32, 0.09], 8,  1100, 1520, {level: 6, cost: 24000});
add('mat_nebula',    'Drift Cloud Playmat',   'playmat', [0.09, 0.32, 0.09], 8,  2100, 2820, {level: 15, cost: 95000});
add('binder_crew',   'Crew Binder',           'binder',  [0.22, 0.28, 0.06], 8,  1300, 1780, {level: 8, cost: 38000});
add('binder_captain','Captain Binder',        'binder',  [0.22, 0.28, 0.06], 8,  3200, 4250, {level: 22, cost: 210000});
add('comic_drift',   'Drift Log, Vol. 1',     'comic',   [0.15, 0.22, 0.025], 16, 520,  740, {level: 6, cost: 20000});
add('comic_tide',    'Tidebreaker, Vol. 1',   'comic',   [0.15, 0.22, 0.025], 16, 760, 1060, {level: 14, cost: 68000});
add('game_dock',     'Dock & Dash',           'game',    [0.27, 0.27, 0.08], 6,  1900, 2600, {level: 10, cost: 65000});
add('game_salvage',  'Salvage Rights',        'game',    [0.27, 0.27, 0.08], 6,  3300, 4400, {level: 19, cost: 175000});
add('game_council',  'Orbital Council',       'game',    [0.27, 0.27, 0.08], 6,  5600, 7300, {level: 27, cost: 420000});
add('plush_a',       'Plush Driftling: Small','plush',   [0.2, 0.2, 0.18],   8,  1450, 2000, {level: 9, cost: 42000});
add('plush_b',       'Plush Driftling: Big',  'plush',   [0.3, 0.32, 0.26],  4,  3400, 4600, {level: 21, cost: 190000});
add('fig_a',         'Figure: Drift Series',  'figure',  [0.15, 0.22, 0.12], 8,  2600, 3500, {level: 12, cost: 82000});
add('fig_b',         'Figure: Nova Series',   'figure',  [0.15, 0.22, 0.12], 8,  7800, 10200, {level: 25, cost: 380000});
// Made at the sorting bench from spare cards, never ordered.
add('bulk_s',        'Mystery Bulk Tin',      'bulk',    [0.2, 0.13, 0.14],  8,     0, 1400, null, {stack: true, crafted: true, needs: 50});
add('bulk_l',        'Mystery Bulk Crate',    'bulk',    [0.27, 0.2, 0.2],   4,     0, 6200, null, {stack: true, crafted: true, needs: 150});

export const PRODUCTS = P;
export const PRODUCT = Object.fromEntries(P.map((p) => [p.id, p]));
export const CATEGORY_NAMES = {
  pack: 'Booster packs', boosterbox: 'Booster boxes', sleeves: 'Sleeves', deck: 'Starter decks', deckbox: 'Deck cases',
  dice: 'Dice', playmat: 'Playmats', binder: 'Binders', comic: 'Comics', game: 'Board games', plush: 'Plush',
  figure: 'Figures', bulk: 'Bulk',
};
