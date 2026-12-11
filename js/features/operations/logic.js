import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { getMarket } from '../creator-market/logic.js';
import { clamp } from '../../shared/logic.js';

export function chooseContent(key) {
  if (typeof key !== 'string' || !Object.hasOwn(GAME_CONFIG.content, key)) throw new Error('Choose an available content lane.');
  // Selection is tentative. Only publication or a committed pivot changes paths.
  gameState.currentContent = key;
}

function commitContentPath(state, key) {
  if (state.contentPath !== key) {
    state.optimizationBonus = 0;
    state.optimizationCount = 0;
    state.contentPath = key;
  }
}

export function calculateFollowers(views, contentKey, modifier = 1, creatorType = gameState.creatorType) {
  const creator = GAME_CONFIG.creators[creatorType];
  return Math.round(views * GAME_CONFIG.content[contentKey].conversion * creator.conversionMultiplier * modifier);
}

// Calculation foundations only: these functions never publish or mutate state.
export function calculatePerformanceScore({
  creatorType = gameState.creatorType,
  contentKey = gameState.currentContent,
  round = gameState.currentRound,
  optimizationBonus = gameState.optimizationBonus,
} = {}) {
  const creator = GAME_CONFIG.creators[creatorType];
  if (!creator) throw new Error('Choose an available creator.');
  if (!GAME_CONFIG.content[contentKey]) throw new Error('Choose an available content lane.');
  if (!Number.isInteger(round) || round < 1 || round > GAME_CONFIG.rounds) throw new Error('Choose an available round.');
  if (!Number.isFinite(optimizationBonus)) throw new Error('Optimization bonus must be finite.');
  const market = getMarket(round)[contentKey];
  const weights = GAME_CONFIG.performance.weights;
  return weights.baseline + market.trend * weights.trend
    + market.interest * weights.interest + creator.fit[contentKey] * weights.fit
    + market.competition * weights.competition + optimizationBonus;
}

export function classifyPerformanceTier(score) {
  if (!Number.isFinite(score)) throw new Error('Performance score must be finite.');
  // The lowest tier also covers negative scores (<55); never round for lookup.
  const tiers = GAME_CONFIG.performance.tiers;
  return tiers.findLast(tier => score >= tier.min) ?? tiers[0];
}

export function generateOrganicViews(score, {
  creatorType = gameState.creatorType,
  rng = Math.random,
} = {}) {
  const tier = classifyPerformanceTier(score);
  const creator = GAME_CONFIG.creators[creatorType];
  if (!creator) throw new Error('Choose an available creator.');
  if (typeof rng !== 'function') throw new Error('RNG must be a function.');
  const random = rng();
  if (!Number.isFinite(random) || random < 0 || random >= 1) throw new Error('RNG must return a finite number in [0, 1).');
  const [min, max] = tier.views;
  const sampledViews = min + Math.floor(random * (max - min + 1));
  // baseViews means creator-adjusted, action-free reach, as in the prototype.
  return Math.round(sampledViews * creator.viewMultiplier);
}

export function calculatePerformance({
  creatorType = gameState.creatorType,
  contentKey = gameState.currentContent,
  round = gameState.currentRound,
  optimizationBonus = gameState.optimizationBonus,
  rng = Math.random,
} = {}) {
  const performanceScore = calculatePerformanceScore({ creatorType, contentKey, round, optimizationBonus });
  const tier = classifyPerformanceTier(performanceScore);
  const views = generateOrganicViews(performanceScore, { creatorType, rng });
  return {
    round, content: contentKey, baseViews: views, organicViews: views, views,
    followers: calculateFollowers(views, contentKey, 1, creatorType),
    label: tier.label, performanceScore, isPrototype: false,
  };
}

// PHASE 1 ONLY: deterministic fixture, not the final performance model.

export function getPrototypePerformance(contentKey = gameState.currentContent, reach = 1) {
  const creator = GAME_CONFIG.creators[gameState.creatorType];
  const views = Math.round(GAME_CONFIG.prototype.organicViews[contentKey][gameState.currentRound - 1] * creator.viewMultiplier * reach);
  return { round: gameState.currentRound, content: contentKey, baseViews: views, organicViews: views, views, followers: calculateFollowers(views, contentKey), label: GAME_CONFIG.prototype.organicLabel, performanceScore: null, isPrototype: true };
}

function recordPerformance(performance) {
  gameState.totalViews += performance.views;
  gameState.followers += performance.followers;
  gameState.campaignHistory.push({ ...performance, action: null, trend: getMarket()[performance.content].trend });
  gameState.currentPerformance = performance;
}

export function publishPrototypeContent() {
  if (!gameState.creatorType || !gameState.currentContent) throw new Error('Choose a creator and content first.');
  if (gameState.currentPerformance?.round === gameState.currentRound) throw new Error('This round is already published.');
  const performance = getPrototypePerformance();
  commitContentPath(gameState, gameState.currentContent);
  recordPerformance(performance);
  return performance;
}

export function getOperationCost(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost) {
  if (typeof action !== 'string' || !Object.hasOwn(GAME_CONFIG.actions, action)) throw new Error('Choose an available action.');
  if (action === 'promote') {
    if (!GAME_CONFIG.actions.promote.tiers.some(tier => tier.cost === amount)) throw new Error('Choose a valid promotion budget.');
    return amount;
  }
  return GAME_CONFIG.actions[action].cost;
}

export function canOperate(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost) {
  return gameState.budget >= getOperationCost(action, amount)
    && gameState.currentPerformance?.round === gameState.currentRound
    && gameState.lastOperation?.round !== gameState.currentRound
    && !(action === 'optimize' && gameState.optimizationCount >= GAME_CONFIG.actions.optimize.maxPerPath);
}

export function previewPrototypeOperation(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey = null) {
  const cost = getOperationCost(action, amount);
  const current = gameState.currentPerformance;
  if (!current) throw new Error('Publish a video first.');
  if (action === 'pivot' && (!GAME_CONFIG.content[pivotKey] || pivotKey === gameState.currentContent)) throw new Error('Choose a different lane for your pivot.');
  const factor = action === 'promote' ? GAME_CONFIG.prototype.additionalReach.promote[amount] : GAME_CONFIG.prototype.additionalReach[action];
  const views = action === 'pivot' ? getPrototypePerformance(pivotKey, factor).views : Math.round(current.baseViews * factor);
  const modifier = GAME_CONFIG.actions[action].conversionModifier;
  const followers = calculateFollowers(views, action === 'pivot' ? pivotKey : gameState.currentContent, modifier);
  return { action, cost, views, followers, pivotKey, sentiment: action === 'optimize' ? GAME_CONFIG.actions.optimize.sentiment : 0, isPrototype: true };
}

export function applyPrototypeOperation(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey = null) {
  if (gameState.lastOperation?.round === gameState.currentRound) throw new Error('This round is already complete.');
  if (!canOperate(action, amount)) throw new Error(action === 'optimize' && gameState.optimizationCount >= GAME_CONFIG.actions.optimize.maxPerPath ? 'This content path has already been optimized twice.' : 'There isn’t enough budget for that action.');
  const result = previewPrototypeOperation(action, amount, pivotKey);
  gameState.budget -= result.cost;
  gameState.totalSpent += result.cost;
  gameState.sentiment = clamp(gameState.sentiment + result.sentiment, 0, 100);
  if (action === 'optimize') {
    gameState.optimizationCount += 1;
    gameState.optimizationBonus = Math.min(GAME_CONFIG.actions.optimize.maxBonus, gameState.optimizationBonus + GAME_CONFIG.actions.optimize.scoreBonus);
  }
  if (action === 'pivot') {
    gameState.campaignHistory.at(-1).action = 'pivot-away';
    chooseContent(pivotKey);
    commitContentPath(gameState, pivotKey);
    const performance = getPrototypePerformance(pivotKey, GAME_CONFIG.actions.pivot.firstViews);
    recordPerformance(performance);
    gameState.campaignHistory.at(-1).action = action;
  } else {
    gameState.totalViews += result.views;
    gameState.followers += result.followers;
    gameState.currentPerformance.views += result.views;
    gameState.currentPerformance.followers += result.followers;
    Object.assign(gameState.campaignHistory.at(-1), {
      views: gameState.currentPerformance.views,
      followers: gameState.currentPerformance.followers,
      action,
    });
  }
  gameState.lastOperation = { ...result, round: gameState.currentRound };
  return result;
}

export function advanceRound() {
  if (gameState.currentPerformance?.round !== gameState.currentRound
    || gameState.lastOperation?.round !== gameState.currentRound) throw new Error('Complete this round before advancing.');
  if (gameState.currentRound >= GAME_CONFIG.rounds) return false;
  gameState.currentRound += 1;
  gameState.currentPerformance = null;
  return true;
}

// Phase 2B provisional rules. Controllers still use the prototype flow above.
// These are uncommitted transaction plans, not a second player-state store.
const operationPlans = new WeakMap();

function assertAccounting(state) {
  for (const key of ['budget', 'totalSpent', 'brandRevenue', 'totalViews', 'followers']) {
    if (!Number.isSafeInteger(state[key]) || state[key] < 0) throw new Error(`Invalid accounting field: ${key}.`);
  }
  if (!Number.isFinite(state.sentiment) || state.sentiment < 0 || state.sentiment > 100) throw new Error('Invalid sentiment.');
  if (state.budget !== GAME_CONFIG.initial.budget - state.totalSpent + state.brandRevenue
    || state.totalViews !== state.campaignHistory.reduce((sum, post) => sum + post.views, 0)
    || state.followers !== state.campaignHistory.reduce((sum, post) => sum + post.followers, 0)) throw new Error('Inconsistent career accounting.');
  if (state.currentPerformance) {
    const post = state.campaignHistory.at(-1);
    if (!post || Object.entries(state.currentPerformance).some(([key, value]) => post[key] !== value)) throw new Error('Current post and campaign history are out of sync.');
  }
}

function assertRound() {
  if (!Number.isInteger(gameState.currentRound) || gameState.currentRound < 1
    || gameState.currentRound > GAME_CONFIG.rounds) throw new Error('Choose an available round.');
}

function recordDraftPerformance(state, performance, action = null) {
  state.totalViews += performance.views;
  state.followers += performance.followers;
  state.currentPerformance = { ...performance };
  state.campaignHistory.push({ ...performance, action, trend: getMarket(performance.round)[performance.content].trend });
}

function commitDraft(draft) {
  assertAccounting(draft);
  // All calculations and validation have succeeded before any shared writes.
  Object.assign(gameState, draft);
}

export function publishContent({ rng = Math.random } = {}) {
  assertRound();
  assertAccounting(gameState);
  if (gameState.campaignHistory.some(post => post.round === gameState.currentRound)) throw new Error('This round is already published.');
  if (gameState.currentRound > 1 && gameState.lastOperation?.round !== gameState.currentRound - 1) throw new Error('Complete the previous round first.');
  const samePath = gameState.contentPath === gameState.currentContent;
  const performance = calculatePerformance({ optimizationBonus: samePath ? gameState.optimizationBonus : 0, rng });
  const draft = structuredClone(gameState);
  commitContentPath(draft, draft.currentContent);
  recordDraftPerformance(draft, performance);
  commitDraft(draft);
  return { ...performance };
}

function validateOperation(action, amount, pivotKey) {
  assertRound();
  const cost = getOperationCost(action, amount);
  if (gameState.lastOperation?.round === gameState.currentRound) throw new Error('This round is already complete.');
  const current = gameState.currentPerformance;
  if (!current || current.round !== gameState.currentRound) throw new Error('Publish a video first.');
  if (current.isPrototype !== false) throw new Error('Publish with the real engine before using real operations.');
  if (gameState.currentContent !== current.content || gameState.contentPath !== current.content) throw new Error('Selected content does not match the published video.');
  assertAccounting(gameState);
  if (gameState.budget < cost) throw new Error('There isn’t enough budget for that action.');
  if (action === 'optimize' && gameState.optimizationCount >= GAME_CONFIG.actions.optimize.maxPerPath) throw new Error('This content path has already been optimized twice.');
  if (action === 'pivot' && (typeof pivotKey !== 'string' || !Object.hasOwn(GAME_CONFIG.content, pivotKey) || pivotKey === current.content)) throw new Error('Choose a different lane for your pivot.');
  return cost;
}

export function previewOperation(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey = null, { rng = Math.random } = {}) {
  const cost = validateOperation(action, amount, pivotKey);
  const current = gameState.currentPerformance;
  const config = GAME_CONFIG.actions[action];
  const fingerprint = JSON.stringify(gameState);
  const draft = structuredClone(gameState);
  let views, followers;
  let actionRisk = config.risk;
  if (action === 'pivot') {
    const performance = calculatePerformance({ contentKey: pivotKey, optimizationBonus: 0, rng });
    // Keep the full creator-adjusted base; only initial reach is reduced by 0.75.
    views = Math.round(performance.baseViews * config.firstViews);
    followers = calculateFollowers(views, pivotKey, config.conversionModifier);
    Object.assign(performance, { organicViews: views, views, followers });
    draft.campaignHistory.at(-1).action = 'pivot-away';
    draft.currentContent = pivotKey;
    commitContentPath(draft, pivotKey);
    recordDraftPerformance(draft, performance, 'pivot');
  } else {
    let factor;
    let efficiency = 1;
    if (action === 'promote') {
      const spendTier = config.tiers.find(tier => tier.cost === amount);
      // label remains the initial organic result, even after score improvements.
      const initialTier = GAME_CONFIG.performance.tiers.find(tier => tier.label === current.label);
      if (!initialTier) throw new Error('Initial organic performance tier is unavailable.');
      factor = spendTier.reach - 1;
      efficiency = initialTier.promotionEfficiency;
      actionRisk = spendTier.risk;
    } else factor = config.extraViews;
    views = Math.round(current.baseViews * factor * efficiency);
    followers = calculateFollowers(views, current.content, config.conversionModifier);
    if (action === 'optimize') {
      draft.optimizationCount += 1;
      draft.optimizationBonus = Math.min(config.maxBonus, draft.optimizationBonus + config.scoreBonus);
      draft.currentPerformance.performanceScore += config.scoreBonus;
    }
    draft.currentPerformance.views += views;
    draft.currentPerformance.followers += followers;
    Object.assign(draft.campaignHistory.at(-1), draft.currentPerformance, { action });
    draft.totalViews += views;
    draft.followers += followers;
  }
  const sentiment = action === 'optimize' ? config.sentiment : 0;
  draft.budget -= cost;
  draft.totalSpent += cost;
  draft.sentiment = clamp(draft.sentiment + sentiment, 0, 100);
  // actionRisk is returned for future Events consumers; shared schema is intact.
  const result = Object.freeze({ action, cost, views, followers, pivotKey, sentiment, actionRisk, round: gameState.currentRound, isPrototype: false });
  draft.lastOperation = { action, cost, views, followers, pivotKey, sentiment, round: result.round, isPrototype: false };
  assertAccounting(draft);
  operationPlans.set(result, { fingerprint, draft, sourcePerformance: current });
  return result;
}

export function commitOperation(preview) {
  const plan = operationPlans.get(preview);
  if (!plan) throw new Error('Use an original, uncommitted operation preview.');
  if (gameState.currentPerformance !== plan.sourcePerformance
    || JSON.stringify(gameState) !== plan.fingerprint) throw new Error('Operation preview is stale. Preview again.');
  commitDraft(plan.draft);
  operationPlans.delete(preview);
  return preview;
}

export function applyOperation(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey = null, options = {}) {
  return commitOperation(previewOperation(action, amount, pivotKey, options));
}

export function calculatePromotion(amount = GAME_CONFIG.actions.promote.tiers[0].cost) {
  return previewOperation('promote', amount);
}

export function applyOptimization() {
  return applyOperation('optimize');
}

export function pivotContent(contentKey, options = {}) {
  return applyOperation('pivot', GAME_CONFIG.actions.promote.tiers[0].cost, contentKey, options);
}
