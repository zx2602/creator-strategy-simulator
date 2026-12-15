import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../../config.js';
import { gameState, resetGame } from '../../state.js';
import { calculatePersonaScores, calculateCreatorPersona, calculateOperatingStrengths, findBestContentLane, getWrappedSummary } from './logic.js';

const post = (round, content, views, followers, performanceScore, action = 'hold', trend = 80) =>
  ({ round, content, views, followers, performanceScore, action, trend, baseViews: views, organicViews: views, label: 'Good Start', isPrototype: false });
function career({ posts, spent = 0, revenue = 0, sentiment = 70, controversies = 0 } = {}) {
  resetGame();
  Object.assign(gameState, { creatorType: 'lifestyle', currentRound: 3, totalSpent: spent, brandRevenue: revenue,
    budget: 500 - spent + revenue, sentiment, controversies, campaignHistory: posts,
    totalViews: posts.reduce((sum, p) => sum + p.views, 0), followers: posts.reduce((sum, p) => sum + p.followers, 0) });
}
const score = key => calculatePersonaScores().find(entry => entry.key === key).score;

test('persona scores follow the GAME_RULES formulas', () => {
  // V=50, F=40, E=min(60000/200/350,1)=85.71, B=60, C=40, CR=40/1.0..., S=60
  career({ posts: [post(1, 'study', 30000, 500, 70), post(2, 'study', 30000, 500, 70)], spent: 200, revenue: 0, sentiment: 60, controversies: 1 });
  gameState.brandRevenue = 120; gameState.budget = 420;
  assert.equal(score('viral'), 46); // 50×.6 + 40×.4
  assert.equal(score('controversy'), 62); // 50×.4 + 100×.3 + 40×.3
  assert.equal(score('business'), Math.round((40 * 0.4 + (300 / 350 * 100) * 0.3 + 84 * 0.3) * 100) / 100);
  assert.equal(score('sustainable'), Math.round(((1000 / 60000) / 0.025 * 100 * 0.35 + 60 * 0.35 + 84 * 0.3) * 100) / 100);
});

test('each of the four personas is reachable', () => {
  career({ posts: [post(1, 'comedy', 120000, 2500, 80)], spent: 450, sentiment: 70 });
  assert.equal(calculateCreatorPersona().key, 'viral');
  career({ posts: [post(1, 'comedy', 60000, 300, 70)], spent: 450, sentiment: 20, controversies: 2 });
  assert.equal(calculateCreatorPersona().key, 'controversy');
  career({ posts: [post(1, 'beauty', 30000, 300, 70)], spent: 50, revenue: 320, sentiment: 60 });
  assert.equal(calculateCreatorPersona().key, 'business');
  career({ posts: [post(1, 'study', 20000, 500, 70)], spent: 0, sentiment: 85 });
  assert.equal(calculateCreatorPersona().key, 'sustainable');
});

test('the ending is the largest lead over its baseline, not the highest raw score', () => {
  // A plain, careful career: Sustainable has the highest raw score but only a typical one.
  career({ posts: [post(1, 'study', 40000, 700, 70), post(2, 'study', 40000, 700, 70)], spent: 100, sentiment: 72 });
  const scores = calculatePersonaScores();
  const top = scores.reduce((best, entry) => entry.score > best.score ? entry : best);
  const leader = scores.reduce((best, entry) => entry.lead > best.lead ? entry : best);
  assert.equal(top.key, 'sustainable');
  assert.notEqual(leader.key, 'sustainable');
  assert.equal(calculateCreatorPersona().key, leader.key);
  for (const entry of scores) assert.equal(entry.lead, Math.round((entry.score - GAME_CONFIG.wrapped.personaBaselines[entry.key]) * 100) / 100);
});

test('no-spend careers never produce Infinity or NaN', () => {
  career({ posts: [post(1, 'study', 20000, 400, 70)] });
  const summary = getWrappedSummary();
  assert.equal(summary.efficiency, null);
  assert.ok(summary.persona.scores.every(entry => Number.isFinite(entry.score)));
  career({ posts: [post(1, 'study', 0, 0, 70)], spent: 500, sentiment: 0 });
  assert.ok(calculatePersonaScores().every(entry => Number.isFinite(entry.score)));
});

test('strengths use thresholds, rank by margin, and Wrapped shows at most two', () => {
  career({ posts: [post(1, 'study', 30000, 900, 70, 'pivot-away', 86), post(1, 'beauty', 20000, 300, 80, 'pivot', 86)], spent: 100, revenue: 180, sentiment: 80 });
  const keys = calculateOperatingStrengths().map(s => s.key);
  assert.deepEqual(new Set(keys), new Set(['efficiency', 'conversion', 'sentiment', 'revenue', 'trend', 'pivot']));
  assert.equal(keys[0], 'efficiency'); // 500 views/$ is 1.67× its 300 bar
  assert.equal(getWrappedSummary().strengths.length, 2);
  career({ posts: [post(1, 'comedy', 10000, 100, 60, 'hold', 70)], spent: 150, sentiment: 60 });
  assert.deepEqual(calculateOperatingStrengths(), []);
});

test('best lane uses average performance score among used lanes', () => {
  career({ posts: [post(1, 'comedy', 90000, 900, 62), post(2, 'study', 10000, 300, 75), post(3, 'study', 12000, 300, 73)] });
  const lane = findBestContentLane();
  assert.equal(lane.key, 'study'); assert.equal(lane.average, 74); assert.equal(lane.basis, 'score');
  career({ posts: [] }); assert.equal(findBestContentLane(), null);
});

test('a no-spend career scores efficiency at the agreed neutral value', () => {
  career({ posts: [post(1, 'beauty', 30000, 300, 70)], spent: 0, revenue: 240, sentiment: 70 });
  const neutral = GAME_CONFIG.wrapped.noSpendEfficiencyScore;
  assert.equal(neutral, 50);
  // business = C×.4 + E×.3 + B×.3 with C=240/300=80, B=min(740/500,1)=100.
  assert.equal(score('business'), Math.round((80 * 0.4 + neutral * 0.3 + 100 * 0.3) * 100) / 100);
});
