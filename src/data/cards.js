// Every Driftling: 48 evolution lines of three phases, 144 creatures, six finishes each. Node-safe: no DOM, no three.js.
// Species order and ids are frozen, because saves store card keys. Odds, values and duel stats are tunable.
import {createRng, hash} from '../core/rng.js';
import {SETS, SET} from './sets.js';
import {PRODUCT} from './products.js';
import {ABILITIES} from '../duel/rules.js';

export const ELEMENTS = [
  {id: 'flare', name: 'Flare', color: '#ff6a3d'},
  {id: 'frost', name: 'Frost', color: '#5bbcec'},
  {id: 'void',  name: 'Void',  color: '#7a5ad8'},
  {id: 'bloom', name: 'Bloom', color: '#4fb863'},
  {id: 'pulse', name: 'Pulse', color: '#f2b91d'},
  {id: 'ore',   name: 'Ore',   color: '#8592a6'},
];
export const FINISHES = [
  {id: 0, name: 'Standard'}, {id: 1, name: 'Holo'}, {id: 2, name: 'Nebula'},
  {id: 3, name: 'Solar'}, {id: 4, name: 'Eclipse'}, {id: 5, name: 'Supernova'},
];
export const RARITIES = [
  {id: 'common', name: 'Common'}, {id: 'uncommon', name: 'Uncommon'}, {id: 'rare', name: 'Rare'}, {id: 'mythic', name: 'Mythic'},
];
const RANK = {common: 0, uncommon: 1, rare: 2, mythic: 3};
const ABILITY_NAMES = {none: 'Steady', swift: 'Swift', shell: 'Shell', pierce: 'Pierce', mend: 'Mend', burst: 'Burst', drain: 'Drain', rally: 'Rally'};

// How rarity runs along a line.
const CURVE = {
  m: ['uncommon', 'rare', 'mythic'],
  s: ['common', 'uncommon', 'rare'],
  h: ['common', 'common', 'uncommon'],
};

// [line id, element, curve, abilities by phase, lean (+1 hits harder, -1 lasts longer), colours [body, second, accent], scene, [name, text] x 3]
const LINES = {
  dawn: [
    ['kettle', 'flare', 's', 'none burst burst', 1, ['#e8553a', '#f6d7a8', '#ffc845'], 'galley', [
      ['Whistlet', 'Boils over at the slightest compliment.'],
      ['Kettlurk', 'It is watching. That is why it never boils.'],
      ['Boilermaw', 'Rated for nine atmospheres and one bad mood.']]],
    ['lampmoth', 'flare', 's', 'swift none swift', 0, ['#f2a03d', '#7a3b52', '#ffe9a3'], 'window', [
      ['Glimgrub', 'Screws itself in. Refuses to be changed.'],
      ['Lanternap', 'Please dim the hallway. Someone is becoming.'],
      ['Matinwing', 'Sunrise is just this one stretching.']]],
    ['peas', 'frost', 'h', 'shell shell shell', -1, ['#9bdcf5', '#5fb35f', '#eafaff'], 'galley', [
      ['Peasicle', 'One pea short of a serving.'],
      ['Leftovice', 'Best before: unclear. Best after: also unclear.'],
      ['Permafridge', 'There is a boot in there. Nobody has asked.']]],
    ['snail', 'frost', 's', 'none shell mend', -1, ['#f0c7a2', '#73c6ea', '#e6f7ff'], 'window', [
      ['Dewdle', 'Left on Monday. Arriving Thursday.'],
      ['Slowflake', 'No two are alike. No one waits to check.'],
      ['Snailstorm', 'The forecast says snow, eventually.']]],
    ['sock', 'void', 's', 'none drain drain', 0, ['#3b2a63', '#ff8f6b', '#58d6b0'], 'laundry', [
      ['Oddsok', 'Wants one sock. Never says which.'],
      ['Mismaw', 'The left one is the nice one.'],
      ['Laundrevoid', 'Ate four hundred socks and one apology.']]],
    ['owl', 'void', 'm', 'none swift pierce', 0, ['#51429a', '#e9dcff', '#ffc845'], 'nightdeck', [
      ['Hushlet', 'Asleep on duty since birth.'],
      ['Vespowl', 'Files a complaint about the moon every night.'],
      ['Curfewl', 'Lights out. That was not a request.']]],
    ['cress', 'bloom', 's', 'mend none mend', -1, ['#e8638c', '#58b84d', '#f6efe2'], 'garden', [
      ['Cresslet', 'Lives in your mug now.'],
      ['Kohlrabble', 'A peaceful protest, mostly vitamins.'],
      ['Hortitude', 'Carries the salad bar on its own terms.']]],
    ['moss', 'bloom', 'h', 'none shell mend', -1, ['#7db553', '#b98e63', '#d9ec9c'], 'vent', [
      ['Ventuft', 'The filter was not supposed to have eyes.'],
      ['Mosslump', 'Halfway through a yawn it started in spring.'],
      ['Canopause', 'Birds nest in it between meetings.']]],
    ['cable', 'pulse', 'm', 'swift none rally', 1, ['#f4c22b', '#2b3550', '#ff6a3d'], 'beacon', [
      ['Pluglet', 'Fits every socket except the one you need.'],
      ['Extensnake', 'Always half a metre too short.'],
      ['Beaconstrictor', 'Hugs the lighthouse. The lighthouse has stopped objecting.']]],
    ['alarmbee', 'pulse', 's', 'none rally burst', 1, ['#ffd23f', '#3a2f4d', '#ff4f5e'], 'dock', [
      ['Beeplet', 'Low battery. Has been for years.'],
      ['Klaxbee', 'This is only a test. This is always only a test.'],
      ['Foghornet', 'You will hear it before you regret it.']]],
    ['cargocrab', 'ore', 'm', 'shell none shell', -1, ['#d9643f', '#8aa0b4', '#ffc845'], 'dock', [
      ['Tinpinch', 'Paid the deposit on a very small can.'],
      ['Cratelaw', 'This side up. It decides which side.'],
      ['Haulossus', 'Signed for at bay four. Then ate bay four.']]],
    ['steelsheep', 'ore', 's', 'none shell pierce', 0, ['#b8c4d0', '#4a4f63', '#ff8d5c'], 'workshop', [
      ['Scourlamb', 'Good with burnt pans. Bad with hugs.'],
      ['Steelewe', 'Shorn once. Once.'],
      ['Rampartisan', 'Considers every door a suggestion.']]],
  ],
  rings: [
    ['ostrich', 'flare', 's', 'none swift swift', 1, ['#ff7a3d', '#34415f', '#ffe08a'], 'track', [
      ['Eggnition', 'Three, two, breakfast.'],
      ['Strutnik', 'First in orbit. First to mention it.'],
      ['Thrustrich', 'Cannot fly. Has not told its legs.']]],
    ['pillbug', 'flare', 'h', 'shell none burst', 0, ['#c9452f', '#ffb25a', '#ffe9b0'], 'rings', [
      ['Rollpip', 'Curls up at parties.'],
      ['Skidbug', 'Leaves two marks and no apology.'],
      ['Meteoroll', 'Makes an entrance. Also a crater.']]],
    ['hound', 'frost', 'm', 'swift swift pierce', 1, ['#bfe6fb', '#3f6fa8', '#ffffff'], 'rings', [
      ['Flurrup', 'Chases its tail. Its tail is six kilometres long.'],
      ['Sleighound', 'Pulls ahead. That is the only trick it knows.'],
      ['Perihowl', 'Comes back every seventy years for the same stick.']]],
    ['manta', 'frost', 's', 'none pierce mend', 0, ['#4fa3d9', '#eaf8ff', '#ffb07a'], 'rings', [
      ['Skimlet', 'Skips like a stone. Lands like one too.'],
      ['Glissray', 'Judges your landing. Six out of ten.'],
      ['Mantarctic', 'A cold front with excellent posture.']]],
    ['mink', 'void', 'm', 'none swift drain', 1, ['#2b2350', '#c9b8ff', '#ff7ab0'], 'gap', [
      ['Missmink', 'You had seven of these a minute ago.'],
      ['Gapstoat', 'Lives in the space between two good ideas.'],
      ['Vanishermine', 'Last seen: exactly. Next seen: no.']]],
    ['spider', 'void', 's', 'shell none rally', -1, ['#4b3a8c', '#d8d2f5', '#8ef0d2'], 'gap', [
      ['Spinnule', 'Knits when nervous. Always nervous.'],
      ['Weftwalk', 'Eight legs, one unfinished scarf.'],
      ['Loomoon', 'Holds the night up by a thread. Sells the thread.']]],
    ['tumbleweed', 'bloom', 'h', 'swift none pierce', 1, ['#a9b94a', '#7a5a35', '#ff8fab'], 'track', [
      ['Tumblet', 'Shows up when a conversation dies.'],
      ['Bramblur', 'Lost the race. Kept the hedge.'],
      ['Rolliage', 'Gathers no moss. Gathers everything else.']]],
    ['samara', 'bloom', 's', 'mend swift burst', 0, ['#74c365', '#e9b44c', '#fff2b8'], 'sky', [
      ['Twirlet', 'Dizzy, but committed.'],
      ['Samarotor', 'Cleared for takeoff by itself.'],
      ['Cyclawn', 'Mows everything within two hundred metres.']]],
    ['gull', 'pulse', 's', 'none rally rally', 0, ['#f6efe2', '#f2b91d', '#e2447c'], 'beacon', [
      ['Blipchick', 'Peep. Message ends.'],
      ['Telegull', 'Delivers your post. Keeps your chips.'],
      ['Albatransmit', 'Reply all, across four star systems.']]],
    ['tram', 'pulse', 'm', 'none rally pierce', 0, ['#ffc02e', '#1f6f78', '#e2447c'], 'track', [
      ['Tramling', 'Please mind the gap. It is mostly gap.'],
      ['Trolleypillar', 'Running four minutes late, as a lifestyle.'],
      ['Expressipede', 'Does not stop at your stop.']]],
    ['toad', 'ore', 's', 'none burst burst', 0, ['#8f9bb0', '#6fbf8f', '#ffd27a'], 'rings', [
      ['Pebblip', 'Thinks before it leaps, then forgets why.'],
      ['Plonkfrog', 'The splash is optional. The plonk is not.'],
      ['Ricotoad', 'Three walls, one window, no regrets.']]],
    ['tortoise', 'ore', 's', 'shell swift shell', -1, ['#6f8f7a', '#c7ced8', '#ff7a3d'], 'track', [
      ['Lugnip', 'Missing from your left rear wheel.'],
      ['Hubshell', 'Slow and steady was a contract dispute.'],
      ['Torquetoise', 'Zero to sixty in its own good time, which is two seconds.']]],
  ],
  abyss: [
    ['angler', 'flare', 's', 'none burst drain', 1, ['#7a2f4b', '#ff8c42', '#ffe58a'], 'deep', [
      ['Wickfin', 'Afraid of the dark. Brought a solution.'],
      ['Candlure', 'Dinner by candlelight. You are the dinner.'],
      ['Anglare', 'Turns heads. Then keeps them.']]],
    ['diver', 'flare', 's', 'shell none mend', -1, ['#c98a3b', '#ff5f3a', '#ffd98a'], 'smoker', [
      ['Cindive', 'Holds its breath. Has no breath.'],
      ['Embathy', 'Feels everything at nine thousand metres.'],
      ['Bathyscorch', 'The deep is cold. It took that personally.']]],
    ['bergwhale', 'frost', 'm', 'shell mend shell', -1, ['#8fd3ee', '#2f5f95', '#ffffff'], 'ice', [
      ['Tiplet', 'There is more. There is always more.'],
      ['Submerg', 'Ninety percent of it is a private matter.'],
      ['Leviberg', 'Ships swerve. It has never once said thank you.']]],
    ['snowjelly', 'frost', 'h', 'none mend mend', -1, ['#cfeaff', '#7fa8e8', '#ff9fc6'], 'ice', [
      ['Brrbell', 'Rings when it shivers. Never stops ringing.'],
      ['Jellicicle', 'Dessert, technically.'],
      ['Medusnow', 'Do not look directly at the forecast.']]],
    ['gulper', 'void', 'm', 'none pierce drain', 1, ['#251c4a', '#8f6bff', '#ffd36b'], 'deep', [
      ['Gulpip', 'Bit off more than it can chew. Chewed it.'],
      ['Swalleel', 'Eighty percent mouth, twenty percent regret.'],
      ['Horizeel', 'Everyone gets in. That is the whole story.']]],
    ['octopus', 'void', 's', 'none drain rally', 0, ['#5a3f9e', '#f1c9d8', '#ffc845'], 'library', [
      ['Shushpod', 'One finger to its lips. It has no fingers, or lips.'],
      ['Octomute', 'Reads eight books at once. Finishes none.'],
      ['Librabyss', 'Your loan is overdue by six thousand years.']]],
    ['alpaca', 'bloom', 's', 'none mend rally', -1, ['#3f9a63', '#c9e58a', '#ff9d7a'], 'kelp', [
      ['Nibkelp', 'Eats its own fringe.'],
      ['Kelpaca', 'Spits, but in a current.'],
      ['Sargallama', 'Drama has its own sea now.']]],
    ['mushroom', 'bloom', 's', 'drain none burst', 0, ['#4d7f8c', '#9ff0c0', '#d7b6ff'], 'deep', [
      ['Sporelorn', 'Nobody came to its party. It is a spore. It is the party.'],
      ['Glumcap', 'Glows in the dark. Would rather not discuss it.'],
      ['Mopestool', 'Everyone sits on its feelings.']]],
    ['axolotl', 'pulse', 's', 'none swift burst', 1, ['#ff9eb8', '#ffd23f', '#3f6fd8'], 'smoker', [
      ['Pinglet', 'Says ping. Waits. Still waiting.'],
      ['Echolotl', 'Always gets the last word. Word. Word.'],
      ['Reverbeast', 'Its whisper was heard on Tuesday, everywhere.']]],
    ['probe', 'pulse', 'm', 'mend rally rally', 0, ['#e9e2cf', '#d8a531', '#58d6b0'], 'far', [
      ['Hullobit', 'Launched with one job and a very small wave.'],
      ['Longhail', 'The signal takes nine years. The feeling is instant.'],
      ['Stillhear', 'Nobody has called it home. It calls every night.']]],
    ['anchorfish', 'ore', 's', 'none pierce pierce', 1, ['#5d7391', '#c65a3a', '#ffd27a'], 'wreck', [
      ['Anchorvy', 'Small fish. Heavy opinions.'],
      ['Grapnaw', 'Holds on. To grudges, chiefly.'],
      ['Dreadknot', 'No one tied it. No one is going to untie it.']]],
    ['clam', 'ore', 'h', 'shell shell none', -1, ['#8d7bb0', '#c9d3e6', '#ff9fc6'], 'wreck', [
      ['Clamsy', 'Closed for lunch. Also during lunch.'],
      ['Geodeep', 'Dull outside. Insufferable inside.'],
      ['Pearlious', 'Wears its problems. They look fantastic.']]],
  ],
  fall: [
    ['oldsun', 'flare', 'm', 'none mend burst', 1, ['#ff8a2b', '#d8342f', '#fff0a8'], 'oldsky', [
      ['Nipsol', 'Four million years old and still teething.'],
      ['Middlestar', 'Bought a comet. Will not explain.'],
      ['Grumpernova', 'In its day, collapse meant something.']]],
    ['matchmantis', 'flare', 's', 'swift pierce pierce', 1, ['#c9843c', '#e2392f', '#ffd36b'], 'temple', [
      ['Strikelet', 'Good for one argument.'],
      ['Mantinder', 'Prays first. Burns the paperwork after.'],
      ['Pyremantis', 'Bows politely. The hall does not survive it.']]],
    ['mammoth', 'frost', 's', 'none shell pierce', -1, ['#a8643c', '#dff3ff', '#6fb8e8'], 'glacier', [
      ['Shaglet', 'All fringe. No plan.'],
      ['Tuskicle', 'Do not lick it. You will be asked to leave with it.'],
      ['Mammoraine', 'Remembers the last ice age. Was not impressed.']]],
    ['stag', 'frost', 's', 'swift none rally', 0, ['#5d86c9', '#f4fbff', '#7af0c0'], 'aurora', [
      ['Frawn', 'Its knees were a late addition.'],
      ['Rimebuck', 'Polite to snow. Curt with everyone else.'],
      ['Borealk', 'Hangs the sky up on its head to dry.']]],
    ['yak', 'void', 'm', 'none shell rally', 0, ['#2a2458', '#8fb4ff', '#ffe08a'], 'oldsky', [
      ['Calfix', 'Join the dots. It will wait.'],
      ['Oxtant', 'Knows exactly where it is. Rarely where you are.'],
      ['Zodiyak', 'Says today is a good day to move out of the way.']]],
    ['raven', 'void', 's', 'none drain swift', 1, ['#33264f', '#ff8a4d', '#f6efe2'], 'temple', [
      ['Gloamlet', 'Stole a star. Is sitting on it.'],
      ['Duskcaw', 'Brings gifts. They are all your keys.'],
      ['Corvoid', 'It does not cast a shadow. It lends one.']]],
    ['fossil', 'bloom', 's', 'shell none mend', -1, ['#7fae5a', '#d9c39a', '#ff9d5c'], 'ruins', [
      ['Fossprig', 'Extinct twice. Did not take the hint.'],
      ['Petrifern', 'Older than the wall it leans on.'],
      ['Brontorchard', 'Ripe every nine thousand years. Stand clear.']]],
    ['orrery', 'bloom', 'm', 'mend rally mend', 0, ['#e2609c', '#5fb878', '#ffd36b'], 'aurora', [
      ['Nebudd', 'About to say something beautiful. Any century now.'],
      ['Corollary', 'It follows, therefore it blooms.'],
      ['Orrerchid', 'Every petal keeps its own year.']]],
    ['mummy', 'pulse', 's', 'none rally drain', 0, ['#e9d9b0', '#5a3f7a', '#58e0c8'], 'temple', [
      ['Tickwrap', 'Coming undone at a steady tempo.'],
      ['Mummetronome', 'Dead for ages. Never missed a beat.'],
      ['Pulsarcoph', 'Knock twice. It already knows the rhythm.']]],
    ['peacock', 'pulse', 's', 'swift none burst', 1, ['#1f8f9c', '#ffd23f', '#b06bff'], 'storm', [
      ['Fizzchick', 'All static, no feathers.'],
      ['Ohmhen', 'Puts up some resistance.'],
      ['Peacoil', 'Look at it. That is the voltage talking.']]],
    ['idol', 'ore', 'h', 'shell none shell', -1, ['#a39a8c', '#6fae7a', '#ffb347'], 'ruins', [
      ['Smolith', 'Worshipped by two ants and a spoon.'],
      ['Midolith', 'Has reached the awkward monument stage.'],
      ['Omnolith', 'It has seen your kind before. It was fine.']]],
    ['scarab', 'ore', 's', 'none pierce shell', 0, ['#2f7f8c', '#d8a531', '#ff6f4d'], 'storm', [
      ['Dungsten', 'Heaviest thing it could find. Do not ask where.'],
      ['Scarbide', 'Polishes the ball. Never discusses the ball.'],
      ['Colossarab', 'Rolls a small moon uphill. The hill is losing.']]],
  ],
};

// Ability upkeep in stat points, set by simulated duels: strong abilities sit on lighter bodies. [phase 1, 2, 3]
const UPKEEP = {none: [2, 2, 2], swift: [0, -1, -2], shell: [1, 0, -2], pierce: [1, 2, 2], mend: [1, 2, 2], burst: [-1, 0, 1], drain: [1, 1, 2], rally: [0, -1, -2]};
const MID = {power: [2, 4, 6], guard: [3, 5, 7]};
function stats(phase, ability, lean, mythic) {
  const t = Math.min(2, UPKEEP[ability][phase - 1] + (mythic ? 1 : 0));      // points to spread over power and guard, each within 1 of the middle
  let dp, dg;
  if (Math.abs(t) === 2) dp = dg = t / 2;
  else if (t === 0) [dp, dg] = [lean, -lean];
  else [dp, dg] = (lean > 0) === (t > 0) ? [t, 0] : [0, t];
  return {power: MID.power[phase - 1] + dp, guard: MID.guard[phase - 1] + dg};
}

export const SPECIES = [];
for (const s of SETS) LINES[s.id].forEach(([line, element, curve, abilities, lean, colors, scene, forms], i) => forms.forEach(([name, text], p) => {
  const phase = p + 1, rarity = CURVE[curve][p], ability = abilities.split(' ')[p], num = String(i * 3 + phase).padStart(2, '0');
  SPECIES.push({
    id: `${s.id}-${num}`, set: s.id, num, name, element, rarity, phase, line, ...stats(phase, ability, lean, rarity === 'mythic'), text, ability,
    look: {art: line, phase, colors, scene},
  });
}));
const BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
const POOL = {};
for (const s of SPECIES) ((POOL[s.set] ||= {})[s.rarity] ||= []).push(s);

const parse = (key) => {
  const cut = key.lastIndexOf('-'), species = BY_ID[key.slice(0, cut)], finish = +key.slice(cut + 1);
  if (!species || !FINISHES[finish]) throw new Error(`Unknown card key: ${key}`);
  return {species, finish};
};
export const speciesOf = (key) => parse(key).species;
export function cardInfo(key) {
  const {species, finish} = parse(key);
  return {key, set: species.set, num: species.num, species, finish, name: species.name, rarity: species.rarity, element: species.element};
}
export const allKeys = (setId) => SPECIES.filter((s) => !setId || s.set === setId).flatMap((s) => FINISHES.map((f) => `${s.id}-${f.id}`));

export function duelStats(key) {
  const s = parse(key).species;                                              // finish is ignored on purpose
  return {element: s.element, power: s.power, guard: s.guard, phase: s.phase, ability: {id: s.ability, name: ABILITY_NAMES[s.ability], text: ABILITIES[s.ability](s.phase)}};
}

// ---- Packs ------------------------------------------------------------------------------------------------------------
export const PITY = 30;                                                      // a finish 3 or better arrives at the latest in this many packs
export const PACK_SIZE = 7;
export const ODDS = {
  std: {
    supernova: 1 / 2000, drift: 1 / 40,
    cards: {common: 0.62, uncommon: 0.30, rare: 0.07, mythic: 0.01},         // first six cards
    last:  {common: 0, uncommon: 0, rare: 0.88, mythic: 0.12},               // last card: always rare or better
    finish: [0.8472, 0.10, 0.04, 0.009, 0.003, 0.0008],
    driftFinish: [0, 0.7, 0.3, 0, 0, 0],
    novaFinish: [0, 0, 0, 0.72, 0.21, 0.07],
  },
  prism: {
    supernova: 1 / 2000, drift: 1 / 40,
    cards: {common: 0.42, uncommon: 0.36, rare: 0.18, mythic: 0.04},
    last:  {common: 0, uncommon: 0, rare: 0.72, mythic: 0.28},
    finish: [0.7, 0.17, 0.09, 0.027, 0.0095, 0.0035],
    driftFinish: [0, 0.5, 0.5, 0, 0, 0],
    novaFinish: [0, 0, 0, 0.72, 0.21, 0.07],
  },
};
const tierOf = (productId) => {
  const p = PRODUCT[productId];
  if (!p?.set || !ODDS[p.tier]) throw new Error(`Not a booster: ${productId}`);
  return p;
};
const pick = (rng, weights) => rng.weighted(Array.isArray(weights) ? weights.map((w, i) => [i, w]) : Object.entries(weights));

export function rollPack(productId, rng, {pity = 0} = {}) {
  const {set, tier} = tierOf(productId), odds = ODDS[tier], due = pity >= PITY - 1;
  const roll = rng();
  let kind = roll < odds.supernova ? 'supernova' : roll < odds.supernova + odds.drift ? 'drift' : 'normal';
  if (kind === 'drift' && due) kind = 'normal';                              // a Drift pack cannot hold the promised hit
  const drift = kind === 'drift' ? pick(rng, odds.driftFinish) : 0;
  const cards = [], used = new Set();
  for (let i = 0; i < PACK_SIZE; i++) {
    let free;
    do {                                                                     // no creature twice in one pack; a set has only three mythics, so a pack can run out
      const pool = POOL[set][pick(rng, i === PACK_SIZE - 1 ? odds.last : odds.cards)];
      free = pool.filter((c) => !used.has(c.id));
    } while (!free.length);
    const s = rng.pick(free);
    used.add(s.id);
    cards.push({s, finish: kind === 'drift' ? drift : pick(rng, kind === 'supernova' ? odds.novaFinish : odds.finish)});
  }
  if (due && !cards.some((c) => c.finish >= 3)) rng.pick(cards).finish = 3 + pick(rng, odds.finish.slice(3));
  const keys = cards.map((c) => `${c.s.id}-${c.finish}`).sort((a, b) => excitement(a) - excitement(b) || baseValue(a) - baseValue(b));
  return {keys, kind, pity: cards.some((c) => c.finish >= 3) ? 0 : pity + 1};
}

// The table the binder prints. Chances are "at least one in a pack", worked out from ODDS, before bad-luck protection.
export function packOdds(productId) {
  const o = ODDS[tierOf(productId).tier], plain = 1 - o.supernova - o.drift;
  const any = (f) => 1 - (plain * (1 - f(o.finish)) ** PACK_SIZE + o.drift * (1 - f(o.driftFinish)) + o.supernova * (1 - f(o.novaFinish)) ** PACK_SIZE);
  return [
    {id: 'rare', label: 'Rare or better creature', chance: 1},
    {id: 'mythic', label: 'Mythic creature', chance: 1 - (1 - o.cards.mythic) ** (PACK_SIZE - 1) * (1 - o.last.mythic)},
    ...FINISHES.slice(1).map((f) => ({id: `finish${f.id}`, label: `${f.name} finish`, chance: any((w) => w[f.id])})),
    {id: 'drift', label: 'Drift pack', chance: o.drift},
    {id: 'supernova', label: 'Supernova pack', chance: o.supernova},
  ];
}

// ---- Values -----------------------------------------------------------------------------------------------------------
// value = (rarity base * finish factor + finish floor) * creature popularity * set scale. The floor keeps a Solar common worth a pack.
const SET_SCALE = {dawn: 1, rings: 540 / 260, abyss: 1150 / 260, fall: 2400 / 260};
const RARITY_BASE = {common: 6, uncommon: 13, rare: 46, mythic: 190};
const FINISH_FACTOR = [1, 2, 4, 10, 28, 150], FINISH_FLOOR = [0, 6, 25, 300, 1100, 4500];
function worth({species: s, finish}) {
  const popularity = 0.82 + 0.4 * ((hash(`${s.id}:fans`) % 1000) / 1000);
  return Math.max(2, Math.round((RARITY_BASE[s.rarity] * FINISH_FACTOR[finish] + FINISH_FLOOR[finish]) * popularity * SET_SCALE[s.set]));
}

function thrill({species, finish}) {
  const r = RANK[species.rarity];
  if (finish >= 3) return Math.min(5, finish + (r === 3 ? 1 : 0));
  return Math.min(3, [0, 0, 1, 2][r] + [0, 0, 1][finish] + (finish && r === 3 ? 1 : 0));
}

// Both are fixed per card and read constantly (sorting packs and binders), so they are worked out once.
const FIXED = new Map(allKeys().map((k) => [k, {value: worth(parse(k)), thrill: thrill(parse(k))}]));
const fixed = (key) => FIXED.get(key) || parse(key);                         // parse throws on a bad key
export const baseValue = (key) => fixed(key).value;
export const excitement = (key) => fixed(key).thrill;

// ---- Grading ----------------------------------------------------------------------------------------------------------
export const GRADE_ODDS = [0, 0.007, 0.013, 0.03, 0.05, 0.10, 0.16, 0.22, 0.22, 0.14, 0.06];
const GRADE_MULT = [0, 0.4, 0.45, 0.5, 0.58, 0.68, 0.82, 1, 1.3, 1.9, 3.8];
export const gradeMultiplier = (grade) => GRADE_MULT[grade] ?? 1;

export const WEAR_PARTS = ['corners', 'edges', 'surface', 'centring'];
// Total visible wear (0 to 12) each grade can show. The bands overlap, so a loupe narrows the grade without giving it away.
const WEAR_BAND = [null, [9, 12], [7, 10], [6, 8], [5, 7], [4, 6], [3, 5], [2, 4], [1, 3], [0, 2], [0, 1]];
export function latentGrade(key, seed, n) {
  const rng = createRng(hash(`${key}|${seed}|${n}`));
  for (let i = 0; i < 3; i++) rng();                                         // neighbouring hashes start out alike
  const grade = pick(rng, GRADE_ODDS), wear = [0, 0, 0, 0];
  for (let left = rng.int(...WEAR_BAND[grade]); left > 0;) { const i = rng.int(0, 3); if (wear[i] < 3) { wear[i]++; left--; } }
  return {grade, clues: WEAR_PARTS.map((part, i) => ({part, wear: wear[i]}))};
}
// What the clues prove: the lowest and highest grade that can show this much wear.
export function gradeRange(clues) {
  const total = clues.reduce((t, c) => t + c.wear, 0), fits = [];
  for (let g = 1; g <= 10; g++) if (total >= WEAR_BAND[g][0] && total <= WEAR_BAND[g][1]) fits.push(g);
  return [fits[0], fits[fits.length - 1]];
}

export const setName = (setId) => SET[setId].name;
