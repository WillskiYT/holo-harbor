// The station slate: a rugged board with a rail of twelve pages. This file is the frame; the pages live in tabs/.
import {h, clockText} from './dom.js';
import {btn, fmt, ic} from './kit.js';
import {ordersTab, furnitureTab} from './tabs/orders.js';
import {pricesTab, licencesTab, marketTab} from './tabs/goods.js';
import {shopTab, crewTab, eventsTab} from './tabs/place.js';
import {contractsTab, gradingTab, goalsTab, billsTab} from './tabs/desk.js';

const TABS = [
  ['orders', 'Orders', ordersTab], ['furniture', 'Furniture', furnitureTab], ['prices', 'Prices', pricesTab], ['licences', 'Licences', licencesTab],
  ['shop', 'Shop', shopTab], ['crew', 'Crew', crewTab], ['events', 'Events', eventsTab], ['contracts', 'Contracts', contractsTab],
  ['grading', 'Grading', gradingTab], ['market', 'Market', marketTab], ['goals', 'Goals', goalsTab], ['bills', 'Bills', billsTab],
];

export function createTablet(env) {
  const {state, sim} = env;
  const pages = Object.fromEntries(TABS.map(([id, , make]) => [id, make(env)]));
  let tab = 'orders';
  // A slow frame rate must never come from reopening a page, so each page keeps its own filters between visits.
  const go = (id) => { if (id === tab) return; tab = id; pages[tab].enter?.(); env.audio.play('page', {soft: true}); env.redraw(); env.layer.querySelector('.hh-page .pad,.hh-page .scroll')?.scrollTo?.(0, 0); };

  function dayButton() {
    if (env.canFinish()) return btn('Finish the day', () => { env.shut('tablet'); env.finishDay(); }, {cls: 'go small'});
    if (state.phase === 'closing') return h('span.sm.mut', null, 'Last visitors are leaving');
    if (state.phase === 'open') return btn('Close up', () => env.run(sim.setOpen(false)), {cls: 'small'});
    if (state.phase === 'report') return btn(`Start day ${state.day + 1}`, () => { env.ui.close(); env.nextDay(); }, {cls: 'go small'});
    if (state.phase === 'prep') return btn('Open the shop', () => env.run(sim.setOpen(true)), {cls: 'ok small'});
    return null;
  }
  function view() {
    const page = pages[tab], name = TABS.find((t) => t[0] === tab)[1];
    return h('section.hh-slate', {role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Station slate'},
      h('nav.hh-rail', {role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': 'Slate pages'}, TABS.map(([id, label]) => {
        const n = pages[id].badge?.() || 0;
        return h('button', {key: id, type: 'button', role: 'tab', id: `tab-${id}`, 'aria-selected': String(id === tab), 'data-focus': id === tab, 'data-snd': 'none', onclick: () => go(id)}, ic(id, 1.35), label, n > 0 && h('em', {'aria-label': `${n} waiting`}, n));
      })),
      h('div.hh-screen', {role: 'tabpanel', 'aria-labelledby': `tab-${tab}`},
        h('header', null, h('h2', null, name), h('span.who.cut.grow', null, `${state.shopName}, day ${state.day}, ${clockText(state.minute)}`), dayButton(), h('span.cash', null, fmt(state.money)),
          h('button.x', {type: 'button', 'aria-label': 'Close slate', onclick: () => env.shut('tablet')}, ic('cross', 0.95), 'Esc')),
        h('div.hh-page', null, h('div', {key: tab}, page.view())),
        env.tutorial.line(tab)));
  }
  function key(e) {
    if (pages[tab].key?.(e)) return true;
    const i = TABS.findIndex((t) => t[0] === tab), onRail = document.activeElement?.getAttribute('role') === 'tab';
    const move = onRail && {ArrowDown: 1, ArrowUp: -1}[e.code];
    if (!move) return false;
    go(TABS[(i + move + TABS.length) % TABS.length][0]);
    env.layer.querySelector(`#tab-${tab}`)?.focus();
    return true;
  }
  return {
    open(id) {
      if (id && pages[id] && id !== tab) { tab = id; }
      pages[tab].enter?.();
      if (env.isOpen('tablet')) { env.redraw(); env.layer.querySelector(`#tab-${tab}`)?.focus({preventScroll: true}); }
      else env.open('tablet', {label: 'Station slate', view, key, rate: 2, sound: 'slate'});
    },
  };
}
