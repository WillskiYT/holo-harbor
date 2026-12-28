// Background music that writes itself. A slow chord walk in a wandering key, a soft keyboard, a round bass, light
// percussion, and a short tune that is made up fresh, repeated with small changes, then forgotten.
import {midi} from './voices.js';

const CHORD = {M: [0, 4, 7, 11, 14], m: [0, 3, 7, 10, 14], s: [0, 5, 10, 14, 16], h: [0, 3, 6, 10, 15]};
const BRIGHT = [[[0, 'M'], [9, 'm'], [5, 'M'], [7, 's']], [[5, 'M'], [4, 'm'], [2, 'm'], [7, 's']], [[0, 'M'], [2, 'm'], [4, 'm'], [5, 'M']], [[2, 'm'], [7, 's'], [0, 'M'], [5, 'M']]];
const SHADE = [[[9, 'm'], [5, 'M'], [2, 'm'], [4, 'm']], [[9, 'm'], [7, 's'], [5, 'M'], [4, 'm']], [[2, 'm'], [9, 'm'], [11, 'h'], [4, 'm']]];
const SCALE = [0, 2, 4, 7, 9];
//   bpm   comp: how often the keys answer   tune: chance a bar carries melody   beat: 0 none, 1 soft, 2 full   cut: brightness of the keys
export const MOODS = {
  prep:    {bpm: 68, comp: 0.18, tune: 0.35, beat: 0, bass: 0.6, cut: 1500, set: BRIGHT},
  open:    {bpm: 84, comp: 0.34, tune: 0.5,  beat: 1, bass: 0.9, cut: 2100, set: BRIGHT},
  busy:    {bpm: 96, comp: 0.5,  tune: 0.6,  beat: 2, bass: 1,   cut: 2700, set: BRIGHT},
  evening: {bpm: 72, comp: 0.24, tune: 0.4,  beat: 1, bass: 0.7, cut: 1300, set: BRIGHT},
  report:  {bpm: 60, comp: 0.1,  tune: 0.25, beat: 0, bass: 0.4, cut: 1100, set: BRIGHT},
  duel:    {bpm: 104, comp: 0.42, tune: 0.45, beat: 2, bass: 1,  cut: 2300, set: SHADE},
};
export function createMusic(v, random = Math.random) {
  let mood = 'prep', want = 'prep', next = 0, i = 0, bar = 0, key = 2, line = BRIGHT[0], voicing = [62, 66, 69], tune = null, uses = 0;
  const pick = (a) => a[Math.floor(random() * a.length)], hit = (p) => random() < p;

  function voice(root, kind) {                                        // move each finger as little as possible
    const tones = CHORD[kind].slice(1).map((n) => (root + n) % 12);
    const out = [];
    for (const old of voicing) {
      let best = old, d = 99;
      for (let n = old - 7; n <= old + 7; n++) if (n > 54 && n < 75 && tones.includes(((n % 12) + 12) % 12) && !out.includes(n) && Math.abs(n - old) < d) { best = n; d = Math.abs(n - old); }
      out.push(best);
    }
    return (voicing = out);
  }
  function compose() {
    let at = 5 + Math.floor(random() * 4), s = 0;
    const notes = [];
    while (s < 14) { notes.push({s, at, len: pick([1, 1, 2, 3])}); s += pick([1, 2, 2, 3, 4]); at = Math.max(3, Math.min(11, at + pick([-2, -1, -1, 1, 1, 2]))); }
    tune = notes; uses = 2 + Math.floor(random() * 3);
  }
  const keys = (t, n, d, g, cut, pan) => v.fm(t, {bus: 'music', f: midi(n), ratio: 1, depth: 0.75, ring: 0.5, a: 0.006, d, g, cut, room: 0.35, pan});
  const glass = (t, n, d, g) => { v.tone(t, {bus: 'music', f: midi(n), type: 'triangle', cut: 1900, a: 0.02, d, g, room: 0.55, pan: 0.18}); v.tone(t, {bus: 'music', f: midi(n) * 2.003, a: 0.01, d: d * 0.5, g: g * 0.25, room: 0.5, pan: 0.18}); };

  function play(t, m, spb) {
    const s = i % 16, [deg, kind] = line[bar % 4], root = key + deg;
    if (s === 0) {
      const notes = voice(root, kind);
      notes.forEach((n, k) => keys(t + k * 0.018, n, spb * 7, 0.055, m.cut, (k - 1) * 0.25));
      if (!tune || uses-- <= 0) compose();
    } else if (s % 2 === 1 ? hit(m.comp * 0.6) : hit(m.comp * 0.35)) {
      const n = voicing.filter(() => hit(0.7));
      n.forEach((x, k) => keys(t + k * 0.012, x, spb * 1.6, 0.032, m.cut, (k - 1) * 0.25));
    }
    const low = 36 + ((root % 12) + 12) % 12, deep = low > 43 ? low - 12 : low;
    if (hit(m.bass) && (s === 0 || s === 6 && m.beat || s === 8 && !m.beat || s === 11 && m.beat === 2 || s === 14 && hit(0.3))) {
      const n = s === 0 || hit(0.5) ? deep : deep + (hit(0.5) ? 7 : 12);
      v.tone(t, {bus: 'music', f: midi(n), type: 'triangle', cut: 420, a: 0.012, hold: spb * 0.5, d: spb * (m.beat ? 1.2 : 3), g: 0.12});
    }
    if (m.beat) {
      if (s % 8 === 0) v.tone(t, {bus: 'music', f: 105, to: 46, d: 0.16, g: 0.12});
      if (s % 8 === 4) v.hiss(t, {bus: 'music', f: 1900, q: 1.1, d: 0.07, g: 0.028, room: 0.3});
      if (s % 2 === 0 || m.beat === 2) v.hiss(t, {bus: 'music', f: 7600, q: 0.9, a: 0.008, d: 0.035, g: (s % 4 === 2 ? 0.016 : 0.009) * (0.8 + random() * 0.4), pan: -0.3});
    }
    if (tune && (bar % 2 === 0 || hit(0.4)) && hit(0.35 + m.tune * 0.65)) for (const n of tune) if (n.s === s) {
      const at = n.at + (hit(0.12) ? 1 : 0);                           // small slips keep a repeated tune alive
      glass(t, 60 + key + 12 * Math.floor(at / 5) + SCALE[at % 5] - (key > 6 ? 12 : 0), spb * (n.len + 1.2), 0.05);
    }
    if (s === 15) { bar++; if (bar % 4 === 0) { line = pick(m.set); if (bar % 16 === 0) key = (key + pick([5, 7, 3])) % 12; } }
    i++;
  }
  return {
    set(name) { if (MOODS[name]) want = name; },
    get mood() { return want; },
    // Notes are written a little ahead of time so a slow frame cannot make the band stumble.
    update(now, ahead = 0.3) {
      if (next < now - 0.2) next = now + 0.08;
      while (next < now + ahead) {
        if (i % 16 === 0 && mood !== want) { mood = want; line = pick(MOODS[mood].set); bar = 0; }
        const m = MOODS[mood], spb = 30 / m.bpm;
        play(next, m, spb);
        next += spb * (i % 2 ? 1.14 : 0.86);                            // a light swing
      }
    },
  };
}
