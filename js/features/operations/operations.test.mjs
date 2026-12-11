import assert from 'node:assert/strict';
import { test, beforeEach } from 'node:test';
import { gameState, resetGame } from '../../state.js';
import {
  chooseContent, publishContent, previewOperation, commitOperation, applyOperation,
  calculatePromotion, applyOptimization, pivotContent, advanceRound, canOperate,
  publishPrototypeContent, applyPrototypeOperation,
} from './logic.js';

beforeEach(() => resetGame());
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
function start(creatorType = 'knowledge', contentKey = 'study', rng = () => 0) {
  gameState.creatorType = creatorType;
  chooseContent(contentKey);
  return publishContent({ rng });
}
function accounting() {
  assert.equal(gameState.totalViews, gameState.campaignHistory.reduce((sum, post) => sum + post.views, 0));
  assert.equal(gameState.followers, gameState.campaignHistory.reduce((sum, post) => sum + post.followers, 0));
  assert.equal(gameState.budget, 500 - gameState.totalSpent + gameState.brandRevenue);
  assert.ok(gameState.budget >= 0);
  assert.ok(gameState.sentiment >= 0 && gameState.sentiment <= 100);
  if (gameState.currentPerformance) {
    for (const [key, value] of Object.entries(gameState.currentPerformance)) assert.equal(gameState.campaignHistory.at(-1)[key], value, key);
  }
}
function atomicFailure(fn, message) {
  const before = structuredClone(gameState);
  assert.throws(fn, message);
  assert.deepEqual(gameState, before);
}

test('real publication commits once, preserves shared schema/reference, and returns an independent result', () => {
  const reference = gameState;
  const keys = Object.keys(gameState);
  const result = start();
  assert.equal(gameState, reference);
  assert.deepEqual(Object.keys(gameState), keys);
  near(result.performanceScore, 72.4);
  assert.equal(result.baseViews, 19800);
  assert.equal(result.followers, 570);
  assert.equal(gameState.contentPath, 'study');
  result.views = -1;
  assert.equal(gameState.currentPerformance.views, 19800);
  atomicFailure(() => publishContent(), /already published/);
  accounting();
});

// Independent expected promotion tiers: not derived from the implementation.
for (const [label, efficiency] of [['Cold Start', 0.75], ['Average Start', 0.9], ['Good Start', 1], ['Breakout Start', 1.1]]) {
  for (const [amount, reach, actionRisk] of [[50, 1.35, 1], [100, 1.8, 1.1], [150, 2.25, 1.25]]) {
    test(`Promote ${amount}, initial ${label}`, () => {
      start();
      // Synthetic initial tier fixtures exercise Cold Start too; no new schema.
      gameState.currentPerformance.label = label;
      gameState.campaignHistory.at(-1).label = label;
      const before = structuredClone(gameState);
      const preview = calculatePromotion(amount);
      assert.deepEqual(gameState, before);
      assert.equal(preview.views, Math.round(19800 * (reach - 1) * efficiency));
      assert.equal(preview.followers, Math.round(preview.views * 0.024 * 1.2 * 0.85));
      assert.equal(preview.actionRisk, actionRisk);
      assert.equal(commitOperation(preview), preview);
      assert.equal(gameState.currentPerformance.organicViews, before.currentPerformance.organicViews);
      assert.equal(gameState.currentPerformance.followers, before.currentPerformance.followers + preview.followers);
      assert.equal(gameState.currentPerformance.views, before.currentPerformance.views + preview.views);
      assert.equal(gameState.budget, 500 - amount);
      assert.equal(gameState.totalSpent, amount);
      accounting();
    });
  }
}

test('promotion efficiency uses the initial label rather than the current score', () => {
  start('lifestyle', 'beauty'); // Initial Average Start, 63.1.
  gameState.currentPerformance.performanceScore += 16;
  gameState.campaignHistory.at(-1).performanceScore += 16;
  const result = applyOperation('promote', 100);
  assert.equal(result.views, Math.round(6000 * (1.8 - 1) * 0.9));
  accounting();
});

test('Optimize updates score/bonus/sentiment without resampling or overwriting organic reach', () => {
  const initial = start('lifestyle', 'beauty');
  gameState.sentiment = 99;
  const preview = previewOperation('optimize', 50, null, { rng: () => { throw new Error('Must not sample'); } });
  assert.equal(preview.views, 3900);
  assert.equal(preview.followers, 90);
  assert.equal(preview.actionRisk, 0.8);
  commitOperation(preview);
  near(gameState.currentPerformance.performanceScore, initial.performanceScore + 8);
  assert.equal(gameState.currentPerformance.label, initial.label);
  assert.equal(gameState.currentPerformance.baseViews, initial.baseViews);
  assert.equal(gameState.currentPerformance.organicViews, initial.organicViews);
  assert.equal(gameState.optimizationBonus, 8);
  assert.equal(gameState.optimizationCount, 1);
  assert.equal(gameState.sentiment, 100);
  assert.equal(gameState.budget, 460);
  accounting();
});

test('two optimizations persist across continuous rounds and a third is rejected atomically', () => {
  start();
  applyOptimization(); accounting(); advanceRound();
  chooseContent('study');
  const second = publishContent({ rng: () => 0 });
  near(second.performanceScore, 83.6);
  applyOptimization(); accounting(); advanceRound();
  const third = publishContent({ rng: () => 0 });
  near(third.performanceScore, 83.75);
  assert.equal(gameState.optimizationBonus, 16);
  assert.equal(gameState.optimizationCount, 2);
  assert.equal(canOperate('optimize'), false);
  atomicFailure(() => applyOptimization(), /optimized twice/);
  applyOperation('hold'); accounting();
});

test('temporary selections preserve bonuses; confirmed category change resets the continuous path', () => {
  start(); applyOptimization(); advanceRound();
  chooseContent('beauty');
  assert.equal(gameState.optimizationBonus, 8);
  assert.equal(gameState.optimizationCount, 1);
  assert.equal(gameState.contentPath, 'study');
  chooseContent('study');
  near(publishContent({ rng: () => 0 }).performanceScore, 83.6);
  applyOperation('hold'); advanceRound();
  chooseContent('beauty');
  atomicFailure(() => publishContent({ rng: () => 1 }), /RNG/);
  assert.equal(gameState.optimizationBonus, 8);
  const performance = publishContent({ rng: () => 0 });
  near(performance.performanceScore, 59.05);
  assert.equal(gameState.contentPath, 'beauty');
  assert.equal(gameState.optimizationBonus, 0);
  assert.equal(gameState.optimizationCount, 0);
  accounting();
});

test('Pivot preview samples once; commit preserves old post and uses the exact preview', () => {
  start(); applyOptimization(); advanceRound(); publishContent({ rng: () => 0 });
  const oldPost = structuredClone(gameState.campaignHistory.at(-1));
  const before = structuredClone(gameState);
  let samples = 0;
  const preview = previewOperation('pivot', 50, 'beauty', { rng: () => { samples++; return 0.5; } });
  assert.deepEqual(gameState, before);
  assert.equal(samples, 1);
  assert.equal(preview.views, 5400); // Round 2 Knowledge/Beauty: 8000 × .9 × .75.
  assert.equal(preview.followers, 130);
  assert.equal(preview.actionRisk, 1);
  commitOperation(preview);
  assert.equal(samples, 1);
  assert.deepEqual(gameState.campaignHistory.at(-2), { ...oldPost, action: 'pivot-away' });
  assert.equal(gameState.campaignHistory.at(-1).action, 'pivot');
  assert.equal(gameState.currentPerformance.baseViews, 7200);
  assert.equal(gameState.currentPerformance.organicViews, preview.views);
  assert.equal(gameState.currentPerformance.followers, preview.followers);
  assert.equal(gameState.lastOperation.views, preview.views);
  assert.equal(gameState.optimizationBonus, 0);
  assert.equal(gameState.optimizationCount, 0);
  assert.equal(gameState.contentPath, 'beauty');
  assert.equal(gameState.budget, 430);
  near(gameState.currentPerformance.performanceScore, 63.1);
  accounting();
});

test('pivotContent convenience flow uses the same engine and 30 dollar cost', () => {
  start();
  const result = pivotContent('beauty', { rng: () => 0 });
  assert.equal(result.cost, 30);
  assert.equal(gameState.budget, 470);
  assert.equal(gameState.currentPerformance.content, 'beauty');
  accounting();
});

test('Hold adds normal organic growth for free and preserves optimization progress', () => {
  start(); applyOptimization(); advanceRound(); publishContent({ rng: () => 0 });
  const before = structuredClone(gameState);
  const result = applyOperation('hold');
  assert.equal(result.cost, 0);
  assert.equal(result.views, 6930);
  assert.equal(result.followers, 200);
  assert.equal(result.actionRisk, 0.7);
  assert.equal(gameState.budget, before.budget);
  assert.equal(gameState.optimizationBonus, before.optimizationBonus);
  assert.equal(gameState.currentPerformance.performanceScore, before.currentPerformance.performanceScore);
  accounting();
});

test('invalid actions, spend tiers and pivot categories fail without partial mutation', () => {
  start();
  for (const action of ['unknown', 'toString', '__proto__', null, ['hold']]) atomicFailure(() => applyOperation(action), /available action/);
  for (const amount of [0, 60, -50, '50', NaN, Infinity]) atomicFailure(() => applyOperation('promote', amount), /valid promotion/);
  for (const key of [null, 'unknown', 'study', 'toString', ['beauty']]) atomicFailure(() => pivotContent(key), /different lane/);
  atomicFailure(() => pivotContent('beauty', { rng: () => { throw new Error('Sampling failed'); } }), /Sampling failed/);
  atomicFailure(() => chooseContent('toString'), /available content/);
  accounting();
});

test('all action previews can be repeated or abandoned without mutating shared state', () => {
  start();
  const before = structuredClone(gameState);
  for (const action of ['promote', 'optimize', 'pivot', 'hold']) {
    const first = previewOperation(action, 100, 'beauty', { rng: () => 0.5 });
    const second = previewOperation(action, 100, 'beauty', { rng: () => 0.5 });
    assert.deepEqual(first, second);
    assert.deepEqual(gameState, before);
  }
  accounting();
});

test('prototype publication also commits path changes without losing tentative-selection bonuses', () => {
  gameState.creatorType = 'knowledge'; chooseContent('study');
  publishPrototypeContent(); applyPrototypeOperation('optimize'); advanceRound();
  chooseContent('beauty'); chooseContent('study');
  assert.equal(gameState.optimizationBonus, 8);
  publishPrototypeContent();
  assert.equal(gameState.optimizationBonus, 8);
  applyPrototypeOperation('hold'); advanceRound();
  chooseContent('beauty');
  assert.equal(gameState.optimizationBonus, 8);
  publishPrototypeContent();
  assert.equal(gameState.optimizationBonus, 0);
  assert.equal(gameState.optimizationCount, 0);
  assert.equal(gameState.contentPath, 'beauty');
  accounting();
});

for (const [action, cost, pivotKey] of [['promote', 50, null], ['optimize', 40, null], ['pivot', 30, 'beauty']]) {
  test(`${action} requires sufficient funds; exact budget is permitted`, () => {
    start();
    // Existing prior spend, with the cash invariant kept valid.
    gameState.budget = cost - 1;
    gameState.totalSpent = 500 - gameState.budget;
    atomicFailure(() => applyOperation(action, 50, pivotKey, { rng: () => 0 }), /enough budget/);
    gameState.budget++;
    gameState.totalSpent--;
    applyOperation(action, 50, pivotKey, { rng: () => 0 });
    assert.equal(gameState.budget, 0);
    accounting();
  });
}

test('Hold remains available at zero budget', () => {
  start(); gameState.budget = 0; gameState.totalSpent = 500;
  assert.equal(canOperate('hold'), true);
  applyOperation('hold'); accounting();
});

test('publication, operations and round advancement enforce lifecycle guards', () => {
  assert.equal(canOperate('hold'), false);
  atomicFailure(() => publishContent(), /creator/);
  atomicFailure(() => applyOperation('hold'), /Publish/);
  atomicFailure(() => advanceRound(), /Complete/);
  start();
  atomicFailure(() => advanceRound(), /Complete/);
  const preview = previewOperation('hold');
  commitOperation(preview);
  atomicFailure(() => commitOperation(preview), /uncommitted/);
  atomicFailure(() => applyOperation('hold'), /already complete/);
  atomicFailure(() => publishContent(), /already published/);
  assert.equal(canOperate('hold'), false);
  assert.equal(advanceRound(), true);
  atomicFailure(() => applyOperation('hold'), /Publish/);
  atomicFailure(() => advanceRound(), /Complete/);
  accounting();
});

test('preview tokens are immutable, reject copies and become stale after state changes or reset', () => {
  start();
  const preview = previewOperation('pivot', 50, 'beauty', { rng: () => 0 });
  assert.ok(Object.isFrozen(preview));
  atomicFailure(() => commitOperation({ ...preview }), /original/);
  gameState.sentiment++;
  atomicFailure(() => commitOperation(preview), /stale/);
  resetGame(); start();
  atomicFailure(() => commitOperation(preview), /stale/);
  accounting();
});

test('another committed preview invalidates earlier previews', () => {
  start();
  const old = previewOperation('pivot', 50, 'beauty', { rng: () => 0 });
  commitOperation(previewOperation('hold'));
  atomicFailure(() => commitOperation(old), /stale/);
  accounting();
});

test('real operations reject prototype posts and mismatched active selections', () => {
  gameState.creatorType = 'knowledge'; chooseContent('study'); publishPrototypeContent();
  atomicFailure(() => applyOperation('hold'), /real engine/);
  resetGame(); start(); chooseContent('beauty');
  atomicFailure(() => applyOperation('hold'), /does not match/);
});

test('invalid round/publication and inconsistent accounting fail before shared writes', () => {
  gameState.creatorType = 'knowledge'; chooseContent('study');
  atomicFailure(() => publishContent({ rng: () => NaN }), /RNG/);
  gameState.currentRound = 2;
  atomicFailure(() => publishContent(), /previous round/);
  gameState.currentRound = 4;
  atomicFailure(() => publishContent(), /available round/);
  resetGame(); start(); gameState.totalViews++;
  atomicFailure(() => applyOperation('hold'), /accounting/);
  resetGame(); start(); gameState.campaignHistory.at(-1).performanceScore++;
  atomicFailure(() => applyOperation('hold'), /out of sync/);
});

for (const creator of ['lifestyle', 'knowledge', 'entertainment']) {
  for (const action of ['promote', 'optimize', 'pivot', 'hold']) {
    test(`three-round ${creator} career using ${action} preserves accounting at every step`, () => {
      gameState.creatorType = creator;
      chooseContent('study');
      const stateKeys = Object.keys(gameState);
      for (let round = 1; round <= 3; round++) {
        publishContent({ rng: () => 0.5 }); accounting();
        const choice = action === 'optimize' && round === 3 ? 'hold' : action;
        const pivotKey = gameState.currentContent === 'beauty' ? 'study' : 'beauty';
        applyOperation(choice, 150, pivotKey, { rng: () => 0.25 }); accounting();
        assert.equal(advanceRound(), round < 3);
        assert.deepEqual(Object.keys(gameState), stateKeys);
      }
    });
  }
}
