// Someone wants to deal. Two trays, what each side is worth, and room to haggle.
import {h, clamp, pct} from './dom.js';
import {btn, fmt, fmtShort, ic, meter, range} from './kit.js';

const MOOD = [[0.75, 'Easy-going', 'var(--mint)'], [0.45, 'Listening', 'var(--sun)'], [0.2, 'Getting restless', 'var(--tang)'], [-1, 'About to leave', 'var(--berry)']];
export function createOffer(env) {
  const {state, sim} = env;
  let id = null, bid = null, reply = null;
  const O = () => sim.runtime.offers[id];
  const value = (refs) => refs.reduce((n, r) => n + env.worth(r), 0);

  function view() {
    const o = O();
    if (!o) return env.panel('30rem', env.head('A deal', 'offer', 'swap'), h('div.none', null, ic('swap', 2.6), h('b', null, 'The offer is gone'), h('span', null, 'They did not want to wait any longer.')));
    // Cash moves toward the customer when they sell, and toward the shop when they buy. A trade may add cash either way.
    const inn = value(o.gives), out = value(o.wants), pay = o.kind === 'buy' ? -o.ask : o.ask, now = bid ?? Math.abs(o.ask);
    const cash = (v) => h('div.coin', null, fmt(v));
    const fan = (refs) => h('div.fan', null, refs.map((r, i) => h('div.c', {key: `${r.key}:${r.uid ?? i}`}, env.cardPic(r.key, {grade: r.grade, w: 260}), h('b.sm.cut', {style: {display: 'block'}}, env.info(r.key).name), h('small', null, `${r.grade ? `Grade ${r.grade}` : env.finish(env.info(r.key).finish)}, ${fmtShort(env.worth(r))}`))));
    const youGet = inn + Math.max(0, -pay), youGive = out + Math.max(0, pay), gain = youGet - youGive;
    const [, word, tone] = MOOD.find((m) => o.mood >= m[0]);
    const title = {sell: 'Selling to you', buy: 'Wants to buy from you', trade: 'Wants to trade'}[o.kind] || 'A deal';
    const owned = o.wants.length ? o.wants.map((r) => state.cards[r.key] || 0) : null;
    // Nobody accepts worse than their own offer, so the slider only runs in the direction that helps the shop.
    const haggle = o.ask > 0, base = o.kind === 'buy' ? out : o.kind === 'sell' ? inn : o.ask, up = o.kind === 'buy';
    const lo = up ? o.ask : Math.max(1, Math.round(o.ask * 0.4)), hi = up ? Math.round(o.ask * 1.6) : o.ask, step = hi > 20000 ? 100 : hi > 3000 ? 25 : 5;
    const answer = (r) => {
      const res = sim.respond(id, r);
      if (!res.ok) { env.run(res); return; }
      if (res.result === 'countered') { bid = null; reply = `They meet you part of the way: ${fmt(res.ask)}`; env.audio.play('hmm'); env.redraw(); return; }
      env.shut('offer');
      if (res.result === 'accepted') { env.audio.play('deal'); env.toast(res.price && o.kind !== 'trade' ? `Deal at ${fmt(res.price)}` : 'Deal done', 'good'); }
      else env.toast(res.result === 'left' ? 'They have had enough and walked off' : 'Maybe next time', 'info');
    };
    return env.panel('46rem', env.head(title, 'offer', 'swap'), h('div.stack', null,
      h('div.deal', null,
        h('div.side', null, h('h4', null, 'You get'), o.gives.length > 0 && fan(o.gives), pay < 0 && cash(-pay), h('span.sm.mut', null, `Worth ${fmt(youGet)}`)), ic('swap', 2.2),
        h('div.side', null, h('h4', null, 'You give'), o.wants.length > 0 && fan(o.wants), pay > 0 && cash(pay), h('span.sm.mut', null, `Worth ${fmt(youGive)}`))),
      h('div.stack.tight', null, h('div.row', null, h('b.grow', null, gain === 0 ? 'An even swap' : gain > 0 ? `You come out ${fmt(gain)} ahead` : `You give ${fmt(-gain)} more than you get`), h('span.pill', {style: {background: tone, color: tone === 'var(--berry)' ? '#fff' : 'var(--ink)'}}, word)),
        meter(clamp(0.5 + gain / Math.max(1, youGet + youGive), 0.03, 1), gain >= 0 ? 'var(--mint)' : 'var(--berry)'),
        owned && h('span.sm.mut', null, o.wants.map((r, i) => (r.grade ? 'This is one of your slabs' : `You own ${owned[i]} of this card`)).join('. '))),
      reply && h('p.box', {role: 'status', key: reply}, reply),
      haggle && h('div.box.stack.tight', null, h('div.row', null, h('b.grow', null, 'Name your price'), h('b.big', null, fmt(now))),
        range(now, (v) => { bid = v; env.audio.play('detent', {v: v / hi}); env.redraw(); }, {min: lo, max: hi, step, label: 'Your price', text: fmt(now)}),
        h('div.row.sm.mut', null, h('span.grow', null, o.kind === 'trade' ? 'On top of the swap' : `${pct(now / Math.max(1, base))} of market value`), btn('Say this price', () => answer({counter: now}), {cls: 'small', disabled: now === Math.abs(o.ask), snd: 'none'}))),
      h('div.hh-foot.pin', null, btn(o.kind === 'trade' ? 'Trade' : `Accept ${fmt(Math.abs(o.ask))}`, () => answer({accept: true}), {cls: 'go', snd: 'none', disabled: pay > state.money}), btn('No thanks', () => answer({accept: false}), {snd: 'none'}), h('span.grow'), btn('Let me think', () => env.shut('offer'), {cls: 'small', title: 'They wait for a while'}))));
  }
  return {open(who) { id = who; bid = null; reply = null; env.open('offer', {label: 'A deal', view, rate: 2}); }};
}
