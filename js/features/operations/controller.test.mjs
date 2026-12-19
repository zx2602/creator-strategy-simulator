import assert from 'node:assert/strict';
import { test, beforeEach, afterEach } from 'node:test';
import { gameState, resetGame } from '../../state.js';
import { createOperationsController } from './controller.js';
import { chooseContent, advanceRound } from './logic.js';
import { renderPerformance, renderOperation, renderOperationDialog } from './view.js';
import { renderScreen } from '../../shared/render.js';
import { hideModal } from '../../shared/modal.js';
import { toggleMetric, closeMetric } from '../../studio.js';

let nodes, listeners, saved, controller, randomCalls, soundResults;
const target = dataset => ({ dataset });
const dialog = () => nodes['#dialog-content'].innerHTML;
const state = () => structuredClone(gameState);
const visibleText = html => html.replace(/<[^>]*>/g, ' ');
const delta = label => Number(dialog().match(new RegExp(`<label>${label}</label><strong>\\+([\\d,]+)`))[1].replaceAll(',', ''));
function accounting() {
  assert.equal(gameState.totalViews, gameState.campaignHistory.reduce((sum, post) => sum + post.views, 0));
  assert.equal(gameState.followers, gameState.campaignHistory.reduce((sum, post) => sum + post.followers, 0));
  assert.equal(gameState.budget, 500 - gameState.totalSpent + gameState.brandRevenue);
  for (const [key, value] of Object.entries(gameState.currentPerformance ?? {})) assert.equal(gameState.campaignHistory.at(-1)[key], value);
}
function publish() {
  gameState.creatorType = 'knowledge';
  chooseContent('study');
  gameState.phase = 'content';
  controller.actions.publish();
}
function open(action) { controller.actions.operation(target({ key: action })); }
function confirm() { controller.actions['confirm-operation'](); }

beforeEach(() => {
  resetGame();
  saved = Object.fromEntries(['document', 'window', 'history'].map(key => [key, globalThis[key]]));
  listeners = {};
  const focusTarget = { focus() {}, isConnected: true, setAttribute() {} };
  nodes = Object.fromEntries(['#main', '#hud', '#game-dialog', '#dialog-content', '#toast', '.brand', '#metric-popover'].map(key => [key, {
    innerHTML: '', hidden: false, open: false, dataset: {}, focus() {},
    querySelector: () => focusTarget,
    showModal() { this.open = true; }, close() { this.open = false; },
    addEventListener(name, handler) { listeners[`${key}:${name}`] = handler; },
  }]));
  globalThis.document = { body: { dataset: {} },
    activeElement: focusTarget,
    querySelector: key => nodes[key] ?? focusTarget,
    querySelectorAll: () => [],
    addEventListener(name, handler) { listeners[`document:${name}`] = handler; },
  };
  globalThis.window = { scrollTo() {}, addEventListener() {} };
  globalThis.history = { replaceState() {} };
  randomCalls = 0;
  soundResults = [];
  controller = createOperationsController({
    navigate: phase => { gameState.phase = phase; renderScreen(); },
    renderScreen,
    rng: () => { randomCalls++; return 0.5; },
    onResultShown: result => soundResults.push({result,html:nodes['#game-dialog'].open ? dialog() : nodes['#main'].innerHTML}),
  });
});
afterEach(() => {
  resetGame();
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  }
});

test('publish uses the real engine once; renders never regenerate organic views', () => {
  publish();
  assert.equal(gameState.currentPerformance.isPrototype, false);
  assert.equal(gameState.currentPerformance.views, 24300);
  assert.equal(gameState.currentPerformance.followers, 700);
  assert.ok(Math.abs(gameState.currentPerformance.performanceScore - 72.4) < 1e-10);
  const before = state();
  controller.actions.publish();
  renderScreen(); renderPerformance(); renderOperation();
  assert.equal(randomCalls, 1);
  assert.deepEqual(gameState, before);
  assert.match(nodes['#main'].innerHTML, /72\.40/);
  assert.doesNotMatch(nodes['#hud'].innerHTML, /\$500/);
  toggleMetric('budget'); assert.match(nodes['#metric-popover'].innerHTML, /\$500/);
  closeMetric(); assert.equal(nodes['#metric-popover'].hidden, true);
  assert.doesNotMatch(visibleText(renderPerformance() + renderOperation()), /sample|prototype|illustrative|phase 1/i);
  accounting();
});

test('all four tiers display their distinct labels and preserve the score in details', () => {
  publish();
  const titles = [];
  for (const label of ['Cold Start', 'Average Start', 'Good Start', 'Breakout Start']) {
    gameState.currentPerformance.label = label;
    const html = renderPerformance();
    assert.ok(html.includes(label.toUpperCase()));
    assert.match(html, /72\.40/);
    titles.push(html.match(/<span class="tier-badge[^>]*>(.*?)<\/span>/s)[1]);
    assert.match(html, /<details class="more"><summary>Performance details/);
  }
  assert.equal(new Set(titles).size, 4);
});

test('promotion tier changes refresh exact deltas; confirmation commits once and updates HUD', () => {
  publish(); controller.actions['to-operation']();
  const before = state();
  open('promote');
  for (const [amount, reach] of [[50, 1.35], [100, 1.8], [150, 2.25]]) {
    controller.actions['select-promotion'](target({ amount: String(amount) }));
    assert.equal(delta('Additional views'), Math.round(24300 * (reach - 1) * 1.1));
    assert.deepEqual(gameState, before);
  }
  const views = delta('Additional views');
  const followers = delta('Additional followers');
  confirm();
  assert.equal(gameState.totalViews, before.totalViews + views);
  assert.equal(gameState.followers, before.followers + followers);
  assert.equal(gameState.budget, 350);
  assert.doesNotMatch(nodes['#hud'].innerHTML, /\$350/);
  toggleMetric('budget'); assert.match(nodes['#metric-popover'].innerHTML, /\$350/);
  closeMetric();
  assert.match(dialog(), /Current post total:|Career total:/);
  assert.doesNotMatch(visibleText(dialog()), /sample|prototype|illustrative|phase 1/i);
  const after = state(); confirm();
  assert.deepEqual(gameState, after);
  assert.equal(randomCalls, 1);
  accounting();
});

test('Pivot changes sample only on category changes; commit uses exactly the displayed preview', () => {
  publish();
  const before = state();
  open('pivot');
  assert.match(dialog(), /data-action="confirm-operation" disabled/);
  confirm(); assert.deepEqual(gameState, before);
  controller.actions['select-pivot'](target({ key: 'beauty' }));
  assert.equal(randomCalls, 2);
  controller.actions['select-pivot'](target({ key: 'beauty' }));
  assert.equal(randomCalls, 2);
  controller.actions['select-pivot'](target({ key: 'lifestyle' }));
  assert.equal(randomCalls, 3);
  const views = delta('New post views');
  const followers = delta('Additional followers');
  const html = dialog();
  assert.deepEqual(gameState, before);
  renderOperation();
  assert.equal(dialog(), html);
  confirm();
  assert.equal(randomCalls, 3);
  assert.equal(gameState.currentPerformance.views, views);
  assert.equal(gameState.currentPerformance.followers, followers);
  assert.equal(gameState.currentContent, 'lifestyle');
  assert.equal(gameState.campaignHistory[0].action, 'pivot-away');
  assert.equal(gameState.campaignHistory[1].action, 'pivot');
  assert.equal(gameState.totalViews, before.totalViews + views);
  accounting();
});

for (const action of ['promote', 'optimize', 'pivot', 'hold']) {
  test(`${action} cancellation clears pending input without changing state`, () => {
    publish(); const before = state();
    open(action);
    if (action === 'pivot') controller.actions['select-pivot'](target({ key: 'beauty' }));
    hideModal(); controller.clearPending(); confirm();
    assert.deepEqual(gameState, before);
    assert.equal(nodes['#game-dialog'].open, false);
  });
}

test('unaffordable promotion tiers and confirmation are disabled; zero-budget Hold remains usable', () => {
  publish(); gameState.budget = 49; gameState.totalSpent = 451;
  const before = state();
  open('promote');
  assert.match(dialog(), /Over budget/);
  assert.match(dialog(), /data-action="confirm-operation" disabled/);
  confirm(); assert.deepEqual(gameState, before);
  assert.match(renderOperation(), /Need \$50; available \$49/);
  gameState.budget = 0; gameState.totalSpent = 500;
  open('hold'); confirm();
  assert.equal(gameState.budget, 0);
  assert.equal(gameState.lastOperation.action, 'hold');
  accounting();
});

test('optimization limit remains visible and prevents a third controller submission', () => {
  publish();
  for (let i = 0; i < 2; i++) {
    open('optimize'); confirm(); advanceRound();
    controller.actions.publish();
  }
  assert.match(renderOperation(), /Optimization limit reached/);
  const before = state();
  open('optimize');
  assert.match(dialog(), /data-action="confirm-operation" disabled/);
  confirm(); assert.deepEqual(gameState, before);
  accounting();
});

test('stale preview fails without a partial commit and can be cancelled', () => {
  publish(); open('promote');
  gameState.sentiment++;
  const before = state();
  assert.throws(confirm, /stale/);
  assert.deepEqual(gameState, before);
  controller.clearPending(); confirm();
  assert.deepEqual(gameState, before);
});

test('legacy dialog signature remains non-mutating and does not generate a preview', () => {
  publish(); const before = state();
  for (const action of ['promote', 'optimize', 'pivot', 'hold']) renderOperationDialog(action, { pivotKey: 'beauty' });
  assert.equal(randomCalls, 1);
  assert.deepEqual(gameState, before);
});

test('actual app click/cancel handlers complete six rounds and navigate to existing Wrapped', async () => {
  const previousRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await import('../../app.js');
    const click = (action, extra = {}) => {
      const element = { dataset: { action, ...extra } };
      listeners['document:click']({ target: { closest: () => element } });
    };
    click('start'); click('onboard-done'); click('select-creator', { key: 'knowledge' }); click('confirm-creator');
    for (const [index, action] of ['promote', 'optimize', 'pivot', 'hold', 'hold', 'hold'].entries()) {
      assert.equal(gameState.phase, 'trends');
      click('to-content'); click('select-content', { key: 'study' }); click('publish');
      assert.equal(gameState.phase, 'performance');
      assert.equal(gameState.currentPerformance.isPrototype, false);
      click('to-operation');
      // Both native Escape and KEEP THINKING use existing app-owned cancellation.
      const before = state();
      click('operation', { key: 'hold' });
      listeners['#game-dialog:cancel']({ currentTarget: nodes['#game-dialog'], preventDefault() {} });
      nodes['#game-dialog'].close(); click('confirm-operation');
      assert.deepEqual(gameState, before);
      click('operation', { key: 'hold' }); click('close-modal'); click('confirm-operation');
      assert.deepEqual(gameState, before);
      click('operation', { key: action });
      if (action === 'promote') click('select-promotion', { amount: '100' });
      if (action === 'pivot') click('select-pivot', { key: 'beauty' });
      click('confirm-operation'); accounting();
      assert.equal(gameState.lastOperation.action, action);
      assert.equal(gameState.currentRound, index + 1);
      assert.match(dialog(), /data-action="next-round"/);
      click('next-round');
      // Integration: the Events checkpoint may open dialogs before the round advances.
      for (let step = 0; step < 6 && /data-action="event-/.test(dialog()); step++) {
        click(dialog().match(/data-action="(event-[a-z]+)"/)[1]); accounting();
      }
    }
    assert.equal(gameState.phase, 'wrapped');
    assert.match(nodes['#main'].innerHTML, /Creator Wrapped/);
    assert.equal(gameState.budget, 330 + gameState.brandRevenue);
    assert.equal(gameState.campaignHistory.length, 7); // Six days plus a pivot post.
    assert.deepEqual([...nodes['#main'].innerHTML.matchAll(/<span>DAY (\d+)<\/span>/g)].map(m => Number(m[1])), [1, 2, 3, 4, 5, 6]);
    assert.equal(nodes['#toast'].textContent, undefined, 'App must not report an interaction error.');
  } finally { Math.random = previousRandom; }
});

test('only committed organic and paid/free operation results trigger audio after display', () => {
  publish();
  assert.equal(soundResults.length,1);
  assert.match(soundResults[0].html,/Your video is live/);
  assert.deepEqual(soundResults[0].result,{spent:0,views:24300,followers:700});
  controller.actions.publish();
  renderScreen();
  controller.actions['to-operation']();
  open('promote');
  controller.actions['select-promotion'](target({amount:'150'}));
  assert.equal(soundResults.length,1);
  controller.clearPending();
  confirm();
  assert.equal(soundResults.length,1);
  open('promote');
  confirm();
  assert.equal(soundResults.length,2);
  assert.match(soundResults[1].html,/Promote done/);
  assert.deepEqual(soundResults[1].result,{spent:50,views:gameState.lastOperation.views,followers:gameState.lastOperation.followers});
  confirm();
  assert.equal(soundResults.length,2);
  advanceRound();
  controller.actions.publish();
  open('hold'); confirm();
  assert.equal(soundResults.length,4);
  assert.equal(soundResults[3].result.spent,0);
  assert.ok(soundResults[3].result.views>0);
  assert.match(soundResults[3].html,/Hold done/);
});
