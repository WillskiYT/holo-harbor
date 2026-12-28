// The interface: HUD, panel stack, keyboard rules, and one opener per panel. Everything here is DOM over the shop canvas.
import css from './style.css';
import {render, h} from './dom.js';
import {createKit, fmt, fmtShort, ic} from './kit.js';
import {createHud} from './hud.js';
import {createTutorial} from './tutorial.js';
import {createTablet} from './tablet.js';
import {createCounter} from './counter.js';
import {createBinder} from './binder.js';
import {createPrice} from './price.js';
import {createOffer} from './offer.js';
import {createBench, createBot} from './bench.js';
import {createReport} from './report.js';
import {createMenu, applyLook} from './menu.js';
import {title} from './title.js';

export function injectStyle() {
  if (document.getElementById('hh-css')) return;
  const s = document.createElement('style');
  s.id = 'hh-css'; s.textContent = css;
  document.head.append(s);
}
const FOCUS = 'button:not(:disabled),input:not(:disabled),select,textarea,[tabindex="0"]';
const typing = (t) => t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.type !== 'range') || t instanceof HTMLSelectElement;

export function createUI(ctx) {
  const {root, state, sim, bus, audio, settings, actions} = ctx;
  injectStyle();
  const layer = document.createElement('div');
  layer.className = 'hh';
  root.append(layer);
  applyLook(settings, layer);

  const stack = [];
  let dirty = true, wait = 0, noLock = false;
  const env = {...ctx, layer, ...createKit(ctx), fmt, fmtShort};

  // Panels ---------------------------------------------------------------------------------------------------------
  //   view() -> vnodes   label   close()   pause: stops the shop clock   thru: the shop stays clickable around it
  //   key(e) -> true when the panel used the key   solid: clicking outside does not close it   rate: redraws per second
  env.open = (name, o) => {
    const old = stack.findIndex((p) => p.name === name);
    if (old >= 0) shut(stack[old]);
    const wrap = document.createElement('div');
    wrap.className = `hh-wrap${o.thru ? ' thru' : ''}`;
    const p = {name, wrap, ...o, from: document.activeElement, t: 0, draw() { render(wrap, o.view()); }};
    if (!o.thru) wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap && !o.solid) shut(p); });
    wrap.addEventListener('contextmenu', (e) => e.preventDefault());
    layer.insertBefore(wrap, layer.querySelector('.hh-toasts'));
    stack.push(p);
    p.draw();
    const box = wrap.firstElementChild;
    if (box && !box.hasAttribute('role')) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', o.label || name); if (!o.thru) box.setAttribute('aria-modal', 'true'); }
    if (!o.thru) (wrap.querySelector('[data-focus]') || box)?.focus?.({preventScroll: true});
    if (box && document.activeElement !== wrap.querySelector('[data-focus]')) { box.tabIndex = -1; if (!o.thru) box.focus({preventScroll: true}); }
    hud.cover(stack.some((x) => !x.thru), stack.length > 0);
    if (o.sound !== false) audio.play(o.sound || 'open');
    return p;
  };
  function shut(p) {
    const i = stack.indexOf(p);
    if (i < 0) return;
    stack.splice(i, 1);
    p.wrap.remove();
    p.close?.();
    hud.cover(stack.some((x) => !x.thru), stack.length > 0);
    if (p.sound !== false) audio.play('close');
    if (stack.length) { stack.at(-1).draw(); if (p.from?.isConnected) p.from.focus?.({preventScroll: true}); }
    else { document.getElementById('stage')?.focus?.({preventScroll: true}); actions.resume?.(); }
  }
  env.shut = (name) => { const p = stack.find((x) => x.name === name); if (p) shut(p); };
  env.isOpen = (name) => stack.some((x) => x.name === name);
  env.panelOpen = () => stack.length > 0;
  env.redraw = () => { for (const p of stack) p.draw(); };
  env.head = (title, name, badge, extra) => h('header', null, h('span.badge', null, ic(badge, 1.35)), h('h2.grow', null, title), extra,
    h('button.x', {type: 'button', 'aria-label': `Close ${title}`, onclick: () => env.shut(name)}, ic('cross', 0.95), 'Esc'));
  env.panel = (w, head, ...body) => h('section.hh-panel', {style: {'--w': w}}, head, h('div.hh-body', null, ...body));

  // Every command goes through here, so a refusal is always explained in the same way.
  env.run = (result, {sound, text, tone = 'good'} = {}) => {
    if (!result || result.ok === false) { hud.toast(result?.reason || 'That did not work', 'warn'); audio.play('deny'); }
    else { if (sound) audio.play(sound); if (text) hud.toast(text, tone); }
    dirty = true;
    env.redraw();
    return !!result && result.ok !== false;
  };

  // Facts the HUD and tablet read ------------------------------------------------------------------------------------
  const safe = (fn, fallback) => { try { return fn() ?? fallback; } catch (err) { console.error('[ui]', err); return fallback; } };
  env.xp = () => { const need = safe(() => sim.xpNeed(state.level), 0) || 1; return {have: state.xp, need, t: Math.max(0, Math.min(1, state.xp / need))}; };
  env.forecast = () => safe(() => sim.forecast(), []);
  env.goals = () => safe(() => sim.goals(), []);
  env.goalText = (g, v) => Math.floor(v).toLocaleString('en-US');
  env.topGoal = () => {
    const open = env.goals().filter((g) => !g.claimed);
    const g = open.find((x) => x.done) || open.find((x) => x.tutorial) || open.sort((a, b) => b.progress / b.target - a.progress / a.target)[0];
    return g && {...g, showProgress: env.goalText(g, Math.min(g.progress, g.target)), showTarget: env.goalText(g, g.target)};
  };
  env.customers = () => sim.runtime?.customers || [];
  env.canFinish = () => state.phase === 'closing' && env.customers().every((p) => p.leaving || !p.entered);
  env.finishDay = () => { const r = sim.finishDay(); if (env.run(r) && !env.isOpen('report')) ui.openReport(r.report); };
  env.nextDay = () => env.run(sim.startNextDay());
  env.noLock = () => noLock;

  const tutorial = env.tutorial = createTutorial(env);
  const hud = env.hud = createHud(env);
  env.toast = hud.toast;

  const tablet = createTablet(env), counter = createCounter(env), binder = createBinder(env), price = createPrice(env), offer = createOffer(env);
  const bench = createBench(env), bot = createBot(env), report = createReport(env), menu = createMenu(env);

  // Things worth saying out loud -------------------------------------------------------------------------------------
  bus.on('*', () => { dirty = true; });
  bus.on('toast', ({text, tone}) => hud.toast(text, tone));
  bus.on('goal', ({id}) => { const g = env.goals().find((x) => x.id === id); if (g) hud.toast(`Goal done: ${g.title}`, 'gold'); });
  bus.on('save', () => hud.toast('Game saved', 'good', 'save'));
  bus.on('day:end', ({report: r}) => { if (!env.isOpen('report')) ui.openReport(r); });

  // Keys -------------------------------------------------------------------------------------------------------------
  function trap(e, p) {
    const all = [...p.wrap.querySelectorAll(FOCUS)].filter((n) => n.offsetParent !== null && n.tabIndex >= 0);
    if (!all.length) { e.preventDefault(); return; }
    const at = all.indexOf(document.activeElement), last = all.length - 1;
    if (at < 0) { e.preventDefault(); all[e.shiftKey ? last : 0].focus(); }
    else if (e.shiftKey && at === 0) { e.preventDefault(); all[last].focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); all[0].focus(); }
  }
  // Runs before the player controller, and keeps panel keys away from it.
  function onKey(e) {
    if (root.querySelector(':scope > .duel')) return;
    const top = stack.at(-1);
    if (!top) {
      if (e.code === 'Enter' && !hud.idle() && !e.repeat && !typing(e.target) && (env.canFinish() || state.phase === 'report')) { e.preventDefault(); e.stopPropagation(); if (state.phase === 'report') env.nextDay(); else env.finishDay(); }
      return;
    }
    if (e.code === 'Enter' && e.repeat && !typing(e.target)) { e.preventDefault(); e.stopPropagation(); return; }   // holding Enter presses a button once
    if (top.thru) { if (top.key?.(e)) e.stopPropagation(); return; }     // the counter shares its keys with the player controller
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && !top.key?.(e)) shut(top); }
    else if (e.code === 'Tab') trap(e, top);
    else if (top.key?.(e)) e.preventDefault();
    e.stopPropagation();
  }
  window.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerlockerror', () => { noLock = true; });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) noLock = false; });
  // One quiet click for every control, unless the control makes its own sound.
  layer.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled && b.dataset.snd !== 'none') audio.play('tap'); }, true);

  const ui = {
    update(dt) {
      env.paint();
      tutorial.update(dt);
      hud.update(dt);
      wait += dt;
      for (const p of stack) p.t += dt;
      if (!stack.length) { dirty = false; return; }
      const due = dirty && wait > 0.08;
      for (const p of [...stack]) if (due || (p.rate && p.t > 1 / p.rate)) { p.t = 0; p.draw(); }
      if (due) { dirty = false; wait = 0; }
    },
    blocking: () => stack.length > 0,
    paused: () => stack.some((p) => p.pause),
    prompt: (p) => hud.prompt(p), held: (o) => hud.held(o), toast: (text, tone) => hud.toast(text, tone), crosshair: (on) => hud.crosshair(on),
    openTablet: (tab) => tablet.open(tab), openBinder: (o = {}) => binder.open(o), openPrice: (target) => price.open(target),
    openCounter: (uid) => counter.open(uid), openOffer: (id) => offer.open(id), openBench: (uid) => bench.open(uid), openBot: (uid) => bot.open(uid),
    openReport: (r) => report.open(r), openMenu: () => menu.open(),
    close() { while (stack.length) shut(stack.at(-1)); },
    dispose() { window.removeEventListener('keydown', onKey, true); layer.remove(); },
  };
  env.ui = ui;
  tutorial.start();
  if (state.phase === 'report' && state.history.length) ui.openReport(state.history.at(-1));
  return ui;
}
createUI.title = title;
