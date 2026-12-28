// The till. Scan everything, then take a tap payment on the keypad or count out chips. The shop stays visible beside it.
import {h, clamp, plural} from './dom.js';
import {btn, fmt, ic, keycap} from './kit.js';
import {CHIPS} from '../core/money.js';

const CHIP_COLORS = {10000: '#f6d58a', 5000: '#ff9a6b', 2000: '#ffc845', 1000: '#8fd9c4', 500: '#a9c8f5', 100: '#f3a5bf', 50: '#c9c3ea', 25: '#b7e0a4', 10: '#e9c9a4', 5: '#cfd8df', 1: '#efe4cf'};
const best = (left) => CHIPS.find((c) => c <= left);

export function createCounter(env) {
  const {state, sim, bus, audio} = env;
  let uid = null, entry = 0, given = [], note = null, last = '', served = null;
  const C = () => sim.runtime.counters[uid];
  const sum = () => given.reduce((a, b) => a + b, 0);
  const say = (text, bad) => { note = {text, bad, id: (note?.id || 0) + 1}; env.redraw(); };

  bus.on('counter:done', (e) => { if (e.uid === uid) { served = {total: e.total, tip: e.tip || 0, left: 2.4}; note = null; } });

  const leave = () => { if (env.actions.leaveCounter) env.actions.leaveCounter(); else window.dispatchEvent(new KeyboardEvent('keydown', {code: 'Escape', key: 'Escape', bubbles: true})); };
  function scan(i) { const r = sim.scan(uid, i); if (r && !r.ok) say(r.reason, true); else env.redraw(); }
  function charge() {
    const c = C(), off = entry - c.total;
    if (!entry) return say('Key in the total first', true);
    const r = sim.charge(uid, entry);
    if (r.ok) { env.redraw(); return; }
    entry = 0;
    say(off > 0 ? `That is ${fmt(off)} too much` : off < 0 ? `That is ${fmt(-off)} short` : r.reason, true);
  }
  function give() {
    const c = C(), off = sum() - c.changeDue, r = sim.giveChange(uid, sum());
    if (r.ok) { env.redraw(); return; }
    say(off > 0 ? `${fmt(off)} too much. Take some back` : off < 0 ? `${fmt(-off)} still missing` : r.reason, true);
  }
  const digit = (d) => { if (entry > 9999999) return; entry = entry * 10 + d; note = null; audio.play('key', {n: d}); env.redraw(); };
  const rub = () => { entry = Math.floor(entry / 10); audio.play('key', {n: 10}); env.redraw(); };
  const drop = (v) => { given.push(v); note = null; audio.play('chip', {v}); env.redraw(); };
  const back = (v) => { const i = v ? given.lastIndexOf(v) : given.length - 1; if (i < 0) return; given.splice(i, 1); note = null; audio.play('chip', {back: true}); env.redraw(); };
  function count() {
    let left = C().changeDue - sum();
    if (left < 0) { given = []; left = C().changeDue; }
    while (left > 0) { const v = best(left); given.push(v); left -= v; }
    note = null; audio.play('chips'); env.redraw();
  }

  const line = (it, i) => {
    const card = it.type === 'card', name = card ? env.refName(it.ref) : env.products[it.id]?.name || it.id;
    return h('button.scan', {key: `${C().customerId}:${i}`, type: 'button', class: it.scanned ? 'done' : '', disabled: it.scanned, onclick: () => scan(i), 'data-snd': 'none', 'aria-label': `${it.scanned ? 'Scanned' : 'Scan'} ${name}, ${fmt(it.price)}`},
      h('span.pic', null, card ? env.cardPic(it.ref.key, {grade: it.ref.grade, w: 120, cls: 'card'}) : env.pic(it.id, 96)), h('span.cut', null, name), h('b', null, fmt(it.price)), it.scanned ? ic('check', 1.05) : h('span', null));
  };
  function queue(c) {
    const people = env.customers();
    const row = [c.customerId, ...c.queue.filter((id) => id !== c.customerId)].filter((x) => x != null).map((id) => people.find((p) => p.id === id)).filter(Boolean).slice(0, 9);
    return h('div.queue', {role: 'img', 'aria-label': `${plural(row.length, 'person', 'people')} in line`}, row.map((p) => h('span.who', {key: String(p.id), title: p.patience < 0.3 ? 'About to give up' : ''},
      h('i', {style: {'--v': `${Math.round(clamp(p.patience, 0, 1) * 100)}%`, '--c': p.patience < 0.3 ? 'var(--berry)' : p.patience < 0.6 ? 'var(--sun)' : 'var(--mint)'}}))),
    h('span.sm', {style: {color: 'var(--mist)'}}, row.length ? `${row.length} in line` : 'Nobody in line'));
  }
  const message = () => note && h('div.sm', {key: `n${note.id}`, role: 'alert', class: note.bad ? 'loss' : 'good', style: {'font-weight': 600}}, note.text);

  function tap(c) {
    return h('div.act', {key: 'tap'},
      h('div.readout', {key: `r${note?.bad ? note.id : 0}`, class: note?.bad ? 'no' : entry === c.total ? 'yes' : ''}, h('span', null, 'Charge'), h('b', null, fmt(entry))), message(),
      h('div.pad3', null, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => btn(String(n), () => digit(n), {key: String(n), snd: 'none'})),
        btn('', rub, {key: 'b', ic: 'left', aria: 'Delete last digit', snd: 'none'}), btn('0', () => digit(0), {key: '0', snd: 'none'}), btn('', charge, {key: 'ok', ic: 'check', cls: 'go', aria: 'Charge', snd: 'none'})),
      btn(`Key in ${fmt(c.total)}`, () => { entry = c.total; note = null; audio.play('key', {n: 5}); env.redraw(); }, {cls: 'small', snd: 'none', disabled: entry === c.total}));
  }
  function chips(c) {
    const have = sum(), left = c.changeDue - have, next = left > 0 ? best(left) : null;
    return h('div.act', {key: 'chips'},
      h('div.row.sm', {style: {'justify-content': 'space-between'}}, h('span', null, `Paid with ${fmt(c.tendered)}`), h('b', null, `Change ${fmt(c.changeDue)}`)),
      h('div.readout', {key: `r${note?.bad ? note.id : 0}`, class: note?.bad ? 'no' : left === 0 ? 'yes' : ''}, h('span', null, left > 0 ? `${fmt(left)} to go` : left < 0 ? `${fmt(-left)} over` : c.changeDue ? 'Exact' : 'They paid to the cent'), h('b', null, fmt(have))), message(),
      h('div.tray', null, CHIPS.map((v) => {
        const n = given.filter((x) => x === v).length;
        return h('button.chip', {key: String(v), type: 'button', class: v === next ? 'next' : '', style: {'--c': CHIP_COLORS[v]}, onclick: () => drop(v), oncontextmenu: (e) => { e.preventDefault(); back(v); }, 'data-snd': 'none', 'aria-label': `Add ${fmt(v)}${n ? `, ${n} in hand` : ''}`}, v >= 100 ? `$${v / 100}` : `${v}c`, n > 0 && h('sup', null, String(n)));
      }), h('button.chip', {key: 'undo', type: 'button', style: {'--c': 'var(--cream2)'}, disabled: !given.length, onclick: () => back(), 'data-snd': 'none', 'aria-label': 'Take the last chip back'}, ic('left', 1.2))),
      h('div.row', null, btn('Count it for me', count, {cls: 'small grow', snd: 'none', disabled: left === 0}), btn(c.changeDue ? 'Hand it over' : 'Close the sale', give, {cls: 'go small grow', snd: 'none'})));
  }
  function view() {
    const c = C();
    if (!c) return h('section.hh-counter', null, h('div.top', null, h('b', null, 'This counter is gone')));
    const now = `${c.customerId}:${c.phase}`;
    if (now !== last) { last = now; entry = 0; given = []; note = null; }
    const left = c.items.filter((i) => !i.scanned).length, paying = c.phase === 'pay', idle = c.phase === 'empty' || c.customerId == null;
    const running = c.items.reduce((n, i) => n + (i.scanned ? i.price : 0), 0);
    return h('section.hh-counter', {onclick: (e) => { if (e.detail) document.activeElement?.blur?.(); }},
      h('div.top', null,
        h('div.row', null, h('h3.grow', null, idle ? 'Counter' : paying ? (c.method === 'tap' ? 'Tap payment' : 'Paying with chips') : 'Scan the basket'), h('button.x', {type: 'button', style: {color: 'var(--ink)'}, onclick: leave, 'aria-label': 'Leave the counter'}, 'Leave', keycap('E'))),
        h('div.due', null, h('span', null, idle ? (served ? (served.tip ? `Tip ${fmt(served.tip)}` : 'Paid') : 'Waiting') : paying ? 'Total due' : `${c.items.length - left} of ${c.items.length} scanned`), h('b', null, fmt(idle ? served?.total || 0 : paying ? c.total : running))), queue(c)),
      h('div.mid', null, idle ? h('div.none', null, ic('chips', 2.4), h('b', null, c.queue.length ? 'Next one is stepping up' : 'Nobody is waiting'), h('span', null, 'People line up here when they have found something.')) : c.items.map(line)),
      !idle && (paying ? (c.method === 'tap' ? tap(c) : chips(c)) : h('div.act', {key: 'scan'}, message(), btn(left > 1 ? `Scan next (${left} left)` : 'Scan the last one', () => scan(c.items.findIndex((i) => !i.scanned)), {cls: 'go', snd: 'none', disabled: !left}), h('span.row.sm.mut', null, keycap('Space'), 'scans the next item'))));
  }
  function key(e) {
    const c = C(), onButton = document.activeElement?.tagName === 'BUTTON' && env.layer.contains(document.activeElement);
    if (onButton && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter')) return true;     // the button takes it
    if (!c || c.phase !== 'pay' || e.ctrlKey || e.metaKey || e.altKey) return false;
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter', tapPay = c.method === 'tap';
    let used = true;
    if (tapPay && /^[0-9]$/.test(e.key)) digit(+e.key);
    else if (e.code === 'Backspace') { if (tapPay) rub(); else back(); }
    else if (enter) { if (!e.repeat) (tapPay ? charge : give)(); }
    else if (!tapPay && e.code === 'KeyC') count();
    else used = false;
    if (used) e.preventDefault();
    return used;
  }
  return {
    open(id) {
      uid = id; entry = 0; given = []; note = null; last = ''; served = null;
      env.open('counter', {label: 'Counter', thru: true, view, key, rate: 6, sound: false, close: () => { uid = null; }});
    },
  };
}
