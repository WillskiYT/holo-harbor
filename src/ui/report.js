// The evening report: what the day earned, how it compares, and why people left with empty hands.
import {h, plural, signed} from './dom.js';
import {btn, fmt, fmtShort, ic, meter} from './kit.js';
import {SHIP} from '../data/events.js';

// One useful thing to try tomorrow, picked from the most common reason people left.
const ADVICE = {
  price: ['Ease a few prices. The Prices page shows how many shoppers accept each one.', 'prices'], budget: ['Add something cheap near the door, like sleeves or dice.', 'licences'], stock: ['Order a little more. "Fill the gaps" on the Orders page does the counting.', 'orders'],
  range: ['A new licence would cover what people asked for.', 'licences'], queue: ['Serve sooner, or put someone on the counter.', 'crew'], nopay: ['Someone has to stand at the counter while you do other jobs.', 'crew'], crowd: ['The shop was full. Another module makes room.', 'shop'], dust: ['Clear moondust sooner, or place a purifier.', 'furniture'],
  seat: ['More seats would keep players around.', 'furniture'], fee: ['Lower the table fee a little.', 'events'], offer: ['Talk to people who bring a deal before they give up.', null], card: ['Put more single cards on show.', null],
};
const SOURCE = {sale: 'Counter sales', tip: 'Tips', table: 'Table fees', tables: 'Table fees', offer: 'Cards sold in deals', contract: 'Contracts', prize: 'Tournament prizes'};
export function createReport(env) {
  const {state, sim} = env;
  const delta = (now, before) => { if (before == null) return null; const d = now - before, p = before ? d / Math.abs(before) * 100 : 0; return h('small', {class: d > 0 ? 'good' : d < 0 ? 'loss' : 'mut'}, ic(d > 0 ? 'up' : d < 0 ? 'down' : 'flat', 0.85), before ? `${signed(p)} on yesterday` : 'Same as yesterday'); };
  function view(r) {
    const past = state.history.filter((x) => x.day < r.day), y = past.at(-1), week = [...past.slice(-6), r], top = Math.max(1, ...week.map((x) => x.revenue)), left = r.walkouts.filter((w) => w.code !== 'look'), gone = left.reduce((n, w) => n + w.count, 0), worst = left.find((w) => ADVICE[w.code]), tip = worst && ADVICE[worst.code];
    const stat = (name, v, d) => h('div.stat', {key: name}, h('small', null, name), h('b', null, v), d);
    const row = (k, a, b, cls) => [h('span', {key: `${k}a`}, a), h('span', {key: `${k}b`, class: cls}, b)];
    const costs = [['goods', 'Cost of goods sold', r.goods], ['rent', 'Rent', r.running.rent], ['levy', 'Dock levy', r.running.levy], ['power', 'Power', r.running.power], ['wages', 'Wages', r.running.wages], ['hosting', 'Hosting', r.running.hosting]].filter((c) => c[2]);
    const next = () => { env.shut('report'); if (state.phase === 'report') env.run(sim.startNextDay()); };
    return env.panel('58rem', env.head(`Day ${r.day} at ${state.shopName}`, 'report', 'bills'), h('div.stack', null,
      h('div.stats', null, stat('Takings', fmt(r.revenue), delta(r.revenue, y?.revenue)), stat('Profit', h('span', {class: r.profit < 0 ? 'loss' : 'good'}, fmt(r.profit)), delta(r.profit, y?.profit)), stat('Visitors', String(r.customers), delta(r.customers, y?.customers)), stat('Left happy', r.served + gone ? `${Math.round(r.served / (r.served + gone) * 100)}%` : 'Nobody yet', h('small', null, `${r.served} served, ${gone} not`))),
      h('div.cols', null,
        h('div.stack.tight', null, h('h3', null, 'Where it came from'), h('div.kv.sm', null, Object.entries(r.sources).sort((a, b) => b[1] - a[1]).map(([k, v]) => row(k, SOURCE[k] || k, fmt(v))), costs.map(([k, n, v]) => row(k, n, `-${fmt(v)}`)), h('b', {key: 'pa'}, 'Profit'), h('b', {key: 'pb', class: r.profit < 0 ? 'loss' : 'good'}, fmt(r.profit))),
          r.best && h('p.sm', null, 'Best seller: ', h('b', null, r.best.name), `, ${plural(r.best.qty, 'sold', 'sold')} for ${fmt(r.best.revenue)}`), r.loanRepaid > 0 && h('p.sm.mut', null, `${fmt(r.loanRepaid)} went toward your loan`)),
        h('div.stack.tight', null, h('h3', null, 'Why people left without buying'), left.length ? h('div.reasons.sm', null, left.slice(0, 5).map((w) => h('div.r', {key: w.code}, h('span', null, w.reason), meter(w.count / left[0].count, 'var(--berry)'), h('b.num', null, String(w.count))))) : h('p.sm.mut', null, 'Nobody did. A perfect day.'),
          r.missed.length > 0 && h('h4', {style: {'margin-top': '.3rem'}}, 'Sales you missed'), r.missed.slice(0, 3).map((m) => h('div.row.sm', {key: `${m.code}${m.what}`}, h('span.grow', null, `${m.name}: ${m.reason.toLowerCase()}`), h('b', null, m.value ? fmtShort(m.value) : `${m.count}x`))))),
      week.length > 1 && h('div.stack.tight', null, h('h3', null, 'Takings this week'), h('div.chart', {role: 'img', 'aria-label': week.map((x) => `Day ${x.day} ${fmt(x.revenue)}`).join(', ')}, week.map((x) => h('div', {key: String(x.day), class: x === r ? 'now' : ''}, h('span', null, fmtShort(x.revenue)), h('i', {style: {'--v': `${Math.round(x.revenue / top * 78)}%`}})))), h('div.row', {style: {gap: '.35rem'}}, week.map((x) => h('span.sm.mut', {key: String(x.day), style: {flex: 1, 'text-align': 'center'}}, x === r ? 'Today' : `Day ${x.day}`)))),
      tip && h('div.box.row', null, ic('info', 1.4), h('span.grow', null, h('b', null, 'For tomorrow: '), tip[0]), tip[1] && btn('Show me', () => env.ui.openTablet(tip[1]), {cls: 'small'})),
      h('div.row.sm.mut.wrap', null, r.ripped > 0 && h('span', null, `${plural(r.ripped, 'pack')} ripped`), h('span', null, `${r.xp} XP earned`), r.ranks.length > 0 && h('b', null, `Reached rank ${r.ranks.at(-1)}`), r.ship !== 'none' && h('span', null, `${SHIP[r.ship]?.name} was in port`), r.billsOwed > 0 && h('span', null, `Bills: ${fmt(r.billsOwed)} due by day ${r.billsDue}`)),
      h('div.hh-foot.pin', null, btn(state.phase === 'report' ? `Start day ${state.day + 1}` : 'Close', next, {cls: 'go', focus: true}), state.phase === 'report' && btn('Plan first', () => env.ui.openTablet('orders'), {title: 'Order and set prices before the new day starts'}))));
  }
  return {open(r) { if (r) env.open('report', {label: `Report for day ${r.day}`, pause: true, solid: true, view: () => view(r), sound: false}); }};
}
