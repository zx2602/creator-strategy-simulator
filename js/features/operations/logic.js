import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { getMarket } from '../creator-market/logic.js';
import { clamp, pending } from '../../shared/logic.js';

export function chooseContent(key) {
  if (!GAME_CONFIG.content[key]) throw new Error('Choose an available content lane.');
  if (gameState.contentPath !== key) {
    gameState.optimizationBonus = 0;
    gameState.optimizationCount = 0;
    gameState.contentPath = key;
  }
  gameState.currentContent = key;
}

export function calculateFollowers(views, contentKey, modifier = 1) {
  const creator = GAME_CONFIG.creators[gameState.creatorType];
  return Math.round(views * GAME_CONFIG.content[contentKey].conversion * creator.conversionMultiplier * modifier);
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
  recordPerformance(performance);
  return performance;
}

export function getOperationCost(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost) {
  if (!GAME_CONFIG.actions[action]) throw new Error('Choose an available action.');
  if (action === 'promote') {
    if (!GAME_CONFIG.actions.promote.tiers.some(tier => tier.cost === amount)) throw new Error('Choose a valid promotion budget.');
    return amount;
  }
  return GAME_CONFIG.actions[action].cost;
}

export function canOperate(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost) {
  return gameState.budget >= getOperationCost(action, amount)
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
  if (gameState.currentRound >= GAME_CONFIG.rounds) return false;
  gameState.currentRound += 1;
  gameState.currentPerformance = null;
  return true;
}

export const calculatePerformance = () => pending('calculatePerformance');
export const calculatePromotion = () => pending('calculatePromotion');
export const applyOptimization = () => pending('applyOptimization');
export const pivotContent = () => pending('pivotContent');
