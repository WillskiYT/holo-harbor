// First steps. Each step reads what the shop has already done, so acting early or in another order still counts.
// The step number lives in state.flags.guide, apart from the sim's own goal counter; -1 means the player turned it off.
import {h} from './dom.js';
import {keycap, btn, ic} from './kit.js';

export function createTutorial(env) {
  const {state, bus, world} = env, guide = (state.flags.guide ||= {step: 0, seen: []});
  let from = null, card = false, t = 0;
  const flag = (name) => { if (!guide.seen.includes(name)) guide.seen.push(name); }, seen = (name) => guide.seen.includes(name);
  const did = (stat, n = 1) => () => (state.stats?.[stat] || 0) >= n;
  bus.on('duel:end', () => flag('duel'));
  const K = (...keys) => h('span.row.wrap', {style: {gap: '.35rem', display: 'inline-flex'}}, keys.map((k) => keycap(k)));

  // title, what to do, why it matters, keys, done(), tab: slate page that belongs to the step, rank: wait until this rank
  const STEPS = [
    {title: 'Stretch your legs', text: 'Walk around and look at your shop.', keys: ['W', 'A', 'S', 'D'], done: () => { const p = world.camera?.position; if (!p || did('stocked')()) return true; from ||= {x: p.x, z: p.z}; return Math.hypot(p.x - from.x, p.z - from.z) > 1.6; }},
    {title: 'Bring in the delivery', text: 'Two cartons of boosters wait on the pad outside, to the right of the door. Look at one and pick it up.', keys: ['E'], done: () => state.cartons.some((c) => c.where === 'held') || did('stocked')()},
    {title: 'Fill a shelf', text: 'Aim at a shelf inside and hold the button to stock it.', why: 'A shelf remembers what goes on it, even when it sells out.', keys: ['LMB'], done: did('stocked')},
    {title: 'Set your price', text: 'Put the carton down, look at the stocked shelf and open its price.', why: 'Around 15% over market is a good start.', keys: ['Q', 'E'], done: did('priced')},
    {title: 'Open the shop', text: 'Use the sign by the entrance. The clock only runs while you are open.', keys: ['E'], done: did('opened')},
    {title: 'Serve a customer', text: 'Stand at the counter and work it when someone queues. Scan each item, then take the payment.', keys: ['E', 'Space'], done: did('served')},
    {title: 'Order more stock', text: 'Open your slate and find Orders. The button "Fill the gaps" adds what your shelves are missing.', keys: ['Tab'], tab: 'orders', done: did('ordered')},
    {title: 'Rip a pack', text: 'Hold a carton of boosters, or look at one on a shelf, and open a pack for yourself.', why: 'Everything you pull goes in your binder.', keys: ['F'], done: did('ripped')},
    {title: 'Sell a single card', text: 'Look at an empty spot on the card table and put up a card you can spare.', why: 'Good singles earn more than sealed packs.', keys: ['E'], done: did('shown')},
    {title: 'Close up for the day', text: 'The doors close at 20:00. Use the sign, let the last ones leave, then finish the day.', keys: ['E', 'Enter'], done: did('days')},
    {title: 'Let the slate set prices', text: 'In Prices, open Rules and choose a markup for a whole category. It reprices every morning.', keys: ['Tab'], tab: 'prices', done: did('rules')},
    {title: 'Get a licence', text: 'New products need a licence. Your rank decides which ones are on offer.', keys: ['Tab'], tab: 'licences', done: did('licences')},
    {title: 'Try a practice duel', text: 'Your cards can be played too. Open your binder and choose Practice duel. Nothing is at stake.', keys: ['B'], done: () => seen('duel') || state.duel.wins + state.duel.losses > 0},
    {title: 'Add a piece of furniture', text: 'Order a kit under Furniture, carry it in and place it. Any piece can be moved later.', keys: ['Tab', 'R', 'E'], tab: 'furniture', done: did('placed')},
    {title: 'Hire some help', text: 'Crew can stock shelves, work the counter and clean. Give your first hire one job.', keys: ['Tab'], tab: 'crew', rank: 3, done: did('hired')},
    {title: 'Send a card for grading', text: 'Use the loupe on a good card first. It shows wear before you pay.', keys: ['Tab'], tab: 'grading', rank: 4, done: did('graded')},
  ];
  const step = () => STEPS[guide.step];
  const active = () => !card && guide.step >= 0 && !!step() && state.level >= (step().rank || 0);

  let greet = 0;
  const set = (n) => { guide.step = n; };
  function next() {
    set(guide.step + 1);
    env.audio.play('step_done');
    if (guide.step === STEPS.length) env.toast('That is everything. Goals in your slate take it from here.', 'gold');
    env.redraw();
  }
  function welcome() {
    card = true;
    const leave = (n) => { card = false; set(n); env.shut('welcome'); };
    env.open('welcome', {
      label: 'Welcome', pause: true, solid: true, close: () => { card = false; },
      view: () => h('section.hh-panel', {style: {'--w': '34rem'}}, h('header', null, h('span.badge', null, ic('door', 1.35)), h('h2', null, `Welcome to ${state.shopName}`)),
        h('div.hh-body.stack', null,
          h('p', null, 'You have a small shop on a busy dock, two cartons of booster packs and enough money for a first order. Ships bring the customers. You decide what to stock, what to charge and which cards to keep.'),
          h('p', null, 'A short guide sits at the top right. It watches what you do, so there is no wrong order and no rush.'),
          h('div.box.kv', null, ['Walk', 'Look', 'Slate', 'Binder', 'Menu'].flatMap((n, i) => [h('span', {key: n}, n), h('span.num', {key: `${n}k`}, [K('W', 'A', 'S', 'D'), 'Mouse', K('Tab'), K('B'), K('Esc')][i])])),
          h('div.hh-foot', null, btn('Show me the ropes', () => leave(0), {cls: 'go', focus: true}), btn('I will find my own way', () => leave(-1))))),
    });
  }

  return {
    active, next,
    start() { if (guide.step === 0 && state.day === 1 && !state.playSeconds && !seen('welcome')) greet = 0.4; },
    restart() { set(0); from = null; env.toast('The guide is back on'); },
    stop() { set(-1); env.redraw(); },
    running: () => guide.step >= 0 && !!step(),
    update(dt) {
      // The Enter that named the shop must not also press the first button of the card, so it waits a few frames.
      if (greet > 0 && !env.panelOpen() && (greet -= dt) <= 0) { flag('welcome'); welcome(); }
      if ((t += dt) < 0.25) return;
      t = 0;
      if (active() && step().done()) next();
    },
    coach() {
      if (!active()) return null;
      const s = step();
      return h('div.hh-coach', {key: `c${guide.step}`}, h('h3', null, s.title), h('p.sm', null, s.text), s.why && h('p.sm.mut', null, s.why), K(...s.keys),
        h('div.dots', {'aria-hidden': 'true'}, STEPS.map((_, i) => h('i', {class: i < guide.step ? 'on' : ''}))));
    },
    // The same step inside the slate, where it can also be skipped with a click.
    line(tab) {
      if (!active()) return null;
      const s = step(), here = !s.tab || s.tab === tab;
      return h('div.coachline', null, ic('flat', 1), h('span.grow', null, h('b', null, `${s.title}. `), s.text),
        !here && btn('Take me there', () => env.ui.openTablet(s.tab), {cls: 'dark small'}), btn('Skip', next, {cls: 'dark small'}));
    },
  };
}
