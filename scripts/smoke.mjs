import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../js/config.js';
import { gameState, resetGame } from '../js/state.js';
import { chooseCreator, chooseContent, publishPrototypeContent, applyPrototypeOperation, advanceRound, calculateFundingEfficiency, getPrototypeWrapped, canOperate, checkBrandDeal, checkBacklash, calculateCreatorPersona } from '../js/engine.js';

const stateReference = gameState;
const start = (creator = 'knowledge', content = 'study') => { resetGame(); chooseCreator(creator); chooseContent(content); };
const assertAccounting = () => {
  assert.equal(gameState.totalViews, gameState.campaignHistory.reduce((sum, post) => sum + post.views, 0));
  assert.equal(gameState.followers, gameState.campaignHistory.reduce((sum, post) => sum + post.followers, 0));
  assert.equal(gameState.budget, 500 - gameState.totalSpent + gameState.brandRevenue);
  assert.ok(gameState.budget >= 0);
  assert.ok(gameState.sentiment >= 0 && gameState.sentiment <= 100);
};

// A full six-day career per identity; all four operations are exercised.
assert.equal(GAME_CONFIG.rounds, 6);
for (const creator of Object.keys(GAME_CONFIG.creators)) {
  start(creator);
  publishPrototypeContent();
  assert.throws(() => publishPrototypeContent(), /already published/);
  applyPrototypeOperation('promote', 100);
  assert.throws(() => applyPrototypeOperation('hold'), /already complete/);
  assertAccounting();
  assert.equal(advanceRound(), true);
  publishPrototypeContent();
  applyPrototypeOperation('optimize');
  assert.equal(gameState.optimizationBonus, 8);
  assert.equal(gameState.sentiment, 72);
  advanceRound();
  publishPrototypeContent();
  applyPrototypeOperation('pivot', 50, 'beauty');
  assert.equal(gameState.optimizationBonus, 0);
  assert.equal(gameState.currentContent, 'beauty');
  assert.equal(gameState.campaignHistory.length, 4);
  assert.equal(gameState.budget, 330);
  while (advanceRound()) {
    publishPrototypeContent();
    applyPrototypeOperation('hold');
    assertAccounting();
  }
  assert.equal(gameState.currentRound, GAME_CONFIG.rounds);
  assert.ok(getPrototypeWrapped().bestLane.count > 0);
  assertAccounting();
}

// A no-spend career must never generate Infinity or count free reach twice.
start('lifestyle', 'lifestyle');
for (let day = 1; day <= GAME_CONFIG.rounds; day++) {
  publishPrototypeContent(); applyPrototypeOperation('hold'); assertAccounting();
  if (day < GAME_CONFIG.rounds) advanceRound();
}
assert.equal(gameState.budget, 500);
assert.equal(calculateFundingEfficiency(), null);
assert.equal(getPrototypeWrapped().efficiency, null);

// Optimization limits persist along a content path and reset on a change.
start();
for (let day = 1; day <= 2; day++) { publishPrototypeContent(); applyPrototypeOperation('optimize'); advanceRound(); }
publishPrototypeContent();
assert.equal(gameState.optimizationBonus, 16);
assert.equal(canOperate('optimize'), false);
const before = JSON.stringify(gameState);
assert.throws(() => applyPrototypeOperation('optimize'), /optimized twice/);
assert.equal(JSON.stringify(gameState), before);
assert.throws(() => applyPrototypeOperation('pivot', 50, 'study'), /different lane/);
assert.equal(JSON.stringify(gameState), before);
applyPrototypeOperation('hold');
assertAccounting();

// Reject unaffordable and invalid promotion choices without partial mutation.
start(); publishPrototypeContent();
gameState.budget = 0;
const poorState = JSON.stringify(gameState);
assert.throws(() => applyPrototypeOperation('promote', 50), /enough budget/);
assert.throws(() => applyPrototypeOperation('promote', 60), /valid promotion/);
assert.equal(JSON.stringify(gameState), poorState);
assert.equal(canOperate('hold'), true);

// Phase 2 endpoints are explicit stubs, and cannot secretly change stats.
const preEvents = JSON.stringify(gameState);
for (const fn of [checkBrandDeal, checkBacklash]) assert.equal(fn().implemented, false);
assert.ok(Object.hasOwn(GAME_CONFIG.wrapped.personas, calculateCreatorPersona().key));
assert.equal(JSON.stringify(gameState), preEvents);
assert.ok(Object.isFrozen(GAME_CONFIG.creators.knowledge.fit));
resetGame();
assert.equal(gameState, stateReference);
assert.equal(gameState.budget, 500);
assert.equal(gameState.campaignHistory.length, 0);
console.log('Smoke checks passed: three creator careers, all actions, accounting, reset, optimization limits, affordability, duplicate actions, legacy event stubs, and persona scoring.');
