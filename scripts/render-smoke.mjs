import assert from 'node:assert/strict';
import { GAME_CONFIG, SCREEN_FLOW } from '../js/config.js';
import { gameState, resetGame } from '../js/state.js';
import { chooseCreator, chooseContent, publishPrototypeContent, applyPrototypeOperation, advanceRound } from '../js/engine.js';
import { renderScreen, renderOperationDialog, showGuide, previewEvent } from '../js/ui.js';
import { chooseCreator as featureChooseCreator } from '../js/features/creator-market/logic.js';

// A small DOM adapter checks renderer/module integration without a dependency.
// Real layout, keyboard interaction, and browser errors still need browser QA.
const previousDocument = globalThis.document;
const previousWindow = globalThis.window;
const focusTarget = { focus() {} };
const nodes = Object.fromEntries(['#main', '#hud', '#game-dialog', '#dialog-content'].map(key => [key, {
  innerHTML: '', hidden: false, open: false, dataset: {}, focus() {},
  querySelector: () => focusTarget,
  showModal() { this.open = true; }, close() { this.open = false; },
}]));
globalThis.document = { body: { dataset: {} }, querySelector: key => nodes[key], activeElement: focusTarget };
globalThis.window = { scrollTo() {} };

try {
  assert.equal(chooseCreator, featureChooseCreator, 'Facade must re-export the same feature function.');
  resetGame();
  for (const phase of ['start', 'creator']) {
    gameState.phase = phase;
    renderScreen();
    assert.match(nodes['#main'].innerHTML, /<h1/);
    assert.equal(nodes['#hud'].hidden, true);
  }
  chooseCreator('knowledge'); chooseContent('study');
  for (let round = 1; round <= GAME_CONFIG.rounds; round++) {
    for (const phase of ['trends', 'content']) {
      gameState.phase = phase; renderScreen();
      assert.match(nodes['#main'].innerHTML, phase === 'trends' ? /data-action="Create"/ : /data-action="select-content"/);
      assert.equal(document.body.dataset.time, ['day', 'sunset', 'night'][Math.floor((round - 1) / 2)]);
      assert.equal(nodes['#hud'].hidden, false);
    }
    publishPrototypeContent();
    for (const phase of ['performance', 'operation']) {
      gameState.phase = phase; renderScreen();
      assert.match(nodes['#main'].innerHTML, /<h1/);
      assert.ok(!nodes['#main'].innerHTML.includes('${'), 'UI must not contain unevaluated template strings.');
    }
    for (const action of Object.keys(GAME_CONFIG.actions)) {
      renderOperationDialog(action, { pivotKey: 'beauty' });
      assert.ok(nodes['#game-dialog'].open);
      assert.ok(!nodes['#dialog-content'].innerHTML.includes('${'));
    }
    applyPrototypeOperation('hold');
    if (round < GAME_CONFIG.rounds) advanceRound();
  }
  gameState.phase = 'wrapped'; renderScreen();
  assert.match(nodes['#main'].innerHTML, /Creator Wrapped/);
  assert.equal(SCREEN_FLOW.length, 7);
  showGuide();
  for (const event of ['brand', 'backlash']) {
    const before = JSON.stringify(gameState);
    previewEvent(event);
    assert.equal(JSON.stringify(gameState), before);
    assert.match(nodes['#dialog-content'].innerHTML, /DIALOG PREVIEW ONLY/);
  }
  console.log('Render checks passed: seven screens, six rounds, all action dialogs, HUD, and non-mutating event previews.');
} finally {
  resetGame();
  if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
  if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
}
