import { GAME_CONFIG } from './config.js';

const createInitialState = () => ({
  creatorType: null,
  currentRound: 1,
  phase: 'start',
  currentContent: null,
  budget: GAME_CONFIG.initial.budget,
  totalViews: 0,
  followers: 0,
  sentiment: GAME_CONFIG.initial.sentiment,
  totalSpent: 0,
  brandRevenue: 0,
  brandDeals: 0,
  controversies: 0,
  optimizationBonus: 0,
  optimizationCount: 0,
  contentPath: null,
  nextRoundPenalty: 0,
  currentPerformance: null,
  lastOperation: null,
  eventHistory: [],
  campaignHistory: [],
});

// Single mutable object: all contributors import this same reference.
export const gameState = createInitialState();

export function resetGame() {
  Object.keys(gameState).forEach(key => delete gameState[key]);
  Object.assign(gameState, createInitialState());
}
