// Shop finishes: wall coverings, floors and trim. Node-safe data; textures are painted in src/world/art.js.
//   slot     'wall' | 'floor' | 'trim'
//   colors   wall/floor: [base, second, line]; trim: [main, light]
//   pattern  painter used for the tile (walls and floors only)
//   cost     cents, level = shop level that unlocks it, appeal = small one-off bonus while in use
const S = [];
const add = (slot) => (id, name, cost, level, colors, pattern = 'flat', appeal = 0) => S.push({id, slot, name, cost, level, colors, pattern, appeal});
const wall = add('wall'), floor = add('floor'), trim = add('trim');

wall('cream',      'Warm hull',        0,       1, ['#f6efe2', '#eadfca', '#d9c9ac'], 'panel');
wall('seafoam',    'Seafoam panels',   24000,   3, ['#cfeadd', '#b5dccb', '#8cc3ad'], 'panel', 1);
wall('apricot',    'Apricot stripe',   36000,   6, ['#ffdcc0', '#ffcaa1', '#f0ad7d'], 'stripe', 1);
wall('dusk',       'Dusk scallop',     58000,   9, ['#c9c3ea', '#b5ade0', '#9187c9'], 'scallop', 2);
wall('tideglass',  'Tideglass',        82000,  12, ['#a9d6e8', '#8cc5de', '#5f9fc0'], 'wave', 2);
wall('kelp',       'Kelp slats',       110000, 15, ['#5f9a86', '#528975', '#3b6a5a'], 'slat', 2);
wall('plumfelt',   'Plum felt',        150000, 19, ['#8b4a77', '#7c3f6a', '#5f2c50'], 'dot', 3);
wall('starmap',    'Starmap',          230000, 24, ['#1d3557', '#27466f', '#f6d58a'], 'chart', 4);
wall('goldleaf',   'Sunline gold',     420000, 30, ['#f3cf7a', '#e9bd5a', '#b98b2f'], 'ray', 5);

floor('dockplate', 'Dock plate',       0,       1, ['#8fa3b0', '#8398a6', '#6c8190'], 'plate');
floor('corkdeck',  'Cork deck',        22000,   3, ['#d9a673', '#cf9a66', '#b27f4e'], 'cork', 1);
floor('mintcheck', 'Mint check',       38000,   6, ['#eaf5ec', '#9fd8c0', '#7fc0a6'], 'check', 1);
floor('planks',    'Harbor planks',    60000,   9, ['#b9764a', '#a96840', '#84502f'], 'plank', 2);
floor('terrazzo',  'Moon terrazzo',    90000,  12, ['#eee6dc', '#d6cabb', '#ff9a6b'], 'terrazzo', 2);
floor('hextile',   'Hex tile',         125000, 16, ['#4d7f95', '#417187', '#2f5669'], 'hex', 2);
floor('sunburst',  'Sunburst parquet', 185000, 21, ['#e0a04c', '#cc8638', '#a3662a'], 'fan', 3);
floor('nightdeck', 'Night deck',       260000, 26, ['#24405c', '#1e3650', '#ffc845'], 'inlay', 4);
floor('coral',     'Coral lacquer',    380000, 31, ['#ec7f6d', '#e06c5c', '#ffd8c2'], 'wave', 5);

trim('tangerine',  'Tangerine',        0,       1, ['#ff7a3d', '#ffa677']);
trim('mint',       'Mint',             12000,   2, ['#58d6b0', '#96e8cf']);
trim('sun',        'Sun',              16000,   5, ['#ffc845', '#ffde8f']);
trim('berry',      'Berry',            22000,   8, ['#d6336c', '#ec7aa1']);
trim('lagoon',     'Lagoon',           30000,  11, ['#2f8fb0', '#74bdd4'], 'flat', 1);
trim('orchid',     'Orchid',           42000,  14, ['#9a63c9', '#c39ae3'], 'flat', 1);
trim('graphite',   'Graphite',         60000,  18, ['#3b4a5a', '#6a7c8d'], 'flat', 1);
trim('pearl',      'Pearl',            90000,  23, ['#fbf4e8', '#ffffff'], 'flat', 2);

export const STYLES = S;
export const STYLE = Object.fromEntries(S.map((s) => [s.id, s]));
export const STYLE_SLOTS = ['wall', 'floor', 'trim'];
