import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameState, resetGame } from '../../state.js';
import {
  calculatePerformanceScore, classifyPerformanceTier, generateOrganicViews,
  calculatePerformance, calculateFollowers, getPrototypePerformance,
} from './logic.js';

// Independent V1 score fixtures; columns: lifestyle, study, comedy, beauty.
const scores = {
  lifestyle: [[64.75, 65.9, 65.9, 63.1], [66.35, 69.1, 59.75, 68.1], [69.45, 61.25, 66.6, 64.05]],
  knowledge: [[60, 72.4, 61.9, 58.1], [61.6, 75.6, 55.75, 63.1], [64.7, 67.75, 62.6, 59.05]],
  entertainment: [[61.5, 62.4, 71.4, 59.6], [63.1, 65.6, 65.25, 64.6], [66.2, 57.75, 72.1, 60.55]],
};
const lanes = ['lifestyle', 'study', 'comedy', 'beauty'];
const multipliers = { lifestyle: 1, knowledge: 0.9, entertainment: 1.15 };
const conversions = { lifestyle: 0.018, study: 0.024, comedy: 0.013, beauty: 0.02 };
const followerMultipliers = { lifestyle: 1, knowledge: 1.2, entertainment: 0.9 };
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

for (const [creatorType, rounds] of Object.entries(scores)) {
  [...rounds, ...rounds].forEach((row, index) => row.forEach((expected, column) => {
    const round = index + 1;
    const contentKey = lanes[column];
    test(`${creatorType} / ${contentKey} / round ${round}`, () => {
      const before = structuredClone(gameState);
      let calls = 0;
      const options = { creatorType, contentKey, round, optimizationBonus: 0, rng: () => { calls++; return 0; } };
      near(calculatePerformanceScore(options), expected);
      const result = calculatePerformance(options);
      near(result.performanceScore, expected);
      const [label, minimum] = expected < 55 ? ['Cold Start', 3000]
        : expected < 64 ? ['Average Start', 6000]
          : expected < 72 ? ['Good Start', 12000] : ['Breakout Start', 22000];
      const views = Math.round(minimum * multipliers[creatorType]);
      assert.equal(result.label, label);
      assert.equal(result.baseViews, views);
      assert.equal(result.organicViews, views);
      assert.equal(result.views, views);
      assert.equal(result.followers, Math.round(views * conversions[contentKey] * followerMultipliers[creatorType]));
      assert.equal(result.round, round);
      assert.equal(result.content, contentKey);
      assert.equal(result.isPrototype, false);
      assert.equal(calls, 1);
      assert.deepEqual(gameState, before);
    });
  }));
}

test('continuous tier boundaries preserve fractional scores', () => {
  for (const [score, label] of [
    [-6, 'Cold Start'], [0, 'Cold Start'], [54.999999, 'Cold Start'],
    [55, 'Average Start'], [55.000001, 'Average Start'], [63.5, 'Average Start'], [63.999999, 'Average Start'],
    [64, 'Good Start'], [64.000001, 'Good Start'], [71.5, 'Good Start'], [71.999999, 'Good Start'],
    [72, 'Breakout Start'], [72.000001, 'Breakout Start'], [100, 'Breakout Start'],
  ]) assert.equal(classifyPerformanceTier(score).label, label);
});

test('inclusive integer sampling reaches both ends and rounds after one creator multiplier', () => {
  for (const [score, min, max] of [[0, 3000, 5000], [55, 6000, 10000], [64, 12000, 18000], [72, 22000, 32000]]) {
    for (const [creatorType, multiplier] of Object.entries(multipliers)) {
      for (const [random, sample] of [[0, min], [0.5, (min + max) / 2], [1 - Number.EPSILON, max], [1.25 / (max - min + 1), min + 1]]) {
        assert.equal(generateOrganicViews(score, { creatorType, rng: () => random }), Math.round(sample * multiplier));
      }
    }
  }
});

test('injected RNG produces repeatable performance without using global randomness', () => {
  const options = { creatorType: 'knowledge', contentKey: 'study', round: 1, optimizationBonus: 0, rng: () => 0.5 };
  const previousRandom = Math.random;
  try {
    Math.random = () => { throw new Error('Injected RNG must be used.'); };
    const result = calculatePerformance(options);
    assert.deepEqual(calculatePerformance(options), result);
    near(result.performanceScore, 72.4);
    assert.equal(result.views, 24300); // Inclusive midpoint 27000 × 0.9.
    assert.equal(result.followers, 700);
  } finally {
    Math.random = previousRandom;
  }
});

test('optimization bonus is added exactly once without applying event penalties', () => {
  const options = { creatorType: 'lifestyle', contentKey: 'beauty', round: 1 };
  near(calculatePerformanceScore({ ...options, optimizationBonus: 0 }), 63.1);
  near(calculatePerformanceScore({ ...options, optimizationBonus: 8 }), 71.1);
  const result = calculatePerformance({ ...options, optimizationBonus: 16, rng: () => 0 });
  near(result.performanceScore, 79.1);
  assert.equal(result.label, 'Breakout Start');
});

test('follower conversion retains all creator/content/action modifiers and nearest-integer rounding', () => {
  for (const creatorType of Object.keys(multipliers)) {
    for (const contentKey of lanes) {
      for (const modifier of [1, 0.85, 1.15]) {
        for (const views of [0, 25, 125, 1001, 24300]) {
          assert.equal(calculateFollowers(views, contentKey, modifier, creatorType),
            Math.round(views * conversions[contentKey] * followerMultipliers[creatorType] * modifier));
        }
      }
    }
  }
  assert.equal(calculateFollowers(25, 'beauty', 1, 'lifestyle'), 1); // 0.5 rounds up.
  assert.equal(calculateFollowers(24, 'beauty', 1, 'lifestyle'), 0);
});

test('shared-state defaults and prototype behavior remain compatible; calculations do not mutate state', () => {
  const before = structuredClone(gameState);
  try {
    resetGame();
    Object.assign(gameState, { creatorType: 'knowledge', currentContent: 'study', currentRound: 1, optimizationBonus: 8, nextRoundPenalty: -6 });
    const snapshot = structuredClone(gameState);
    near(calculatePerformanceScore(), 80.4);
    const result = calculatePerformance({ rng: () => 0 });
    near(result.performanceScore, 80.4);
    assert.equal(result.views, 19800);
    assert.equal(calculateFollowers(10000, 'study'), 288);
    const prototype = getPrototypePerformance();
    assert.equal(prototype.views, 14400);
    assert.equal(prototype.performanceScore, null);
    assert.equal(prototype.isPrototype, true);
    assert.deepEqual(gameState, snapshot);
  } finally {
    resetGame();
    Object.assign(gameState, before);
  }
});

test('invalid calculation inputs fail before RNG is consumed', () => {
  const options = { creatorType: 'knowledge', contentKey: 'study', round: 1, optimizationBonus: 0, rng: () => { throw new Error('Unexpected RNG call'); } };
  for (const invalid of [
    { creatorType: 'missing' }, { contentKey: 'missing' }, { round: 0 }, { round: 7 }, { round: 1.5 },
    { optimizationBonus: NaN }, { optimizationBonus: Infinity },
  ]) assert.throws(() => calculatePerformance({ ...options, ...invalid }), /available|finite/);
  for (const score of [NaN, Infinity, -Infinity]) assert.throws(() => classifyPerformanceTier(score), /finite/);
  for (const value of [-0.01, 1, NaN, Infinity, '0.5']) {
    assert.throws(() => generateOrganicViews(64, { creatorType: 'knowledge', rng: () => value }), /RNG/);
  }
  assert.throws(() => generateOrganicViews(64, { creatorType: 'knowledge', rng: null }), /RNG/);
});
