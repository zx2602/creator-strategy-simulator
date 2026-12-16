import { gameState } from '../state.js';

// Display-only memory of each day's starting numbers, for arrows and the budget trend.
// It never feeds game logic and is not part of gameState.
const trail = [];
const snapshot = () => ({ round: gameState.currentRound, budget: gameState.budget, totalViews: gameState.totalViews, followers: gameState.followers, sentiment: gameState.sentiment });

// Returns true the first time a day is marked, so the caller can show the day card once.
export function markDayStart() {
  if (!gameState.creatorType || trail.some(entry => entry.round === gameState.currentRound)) return false;
  trail.push(snapshot());
  return true;
}
export const dayStart = (round = gameState.currentRound) => trail.find(entry => entry.round === round) ?? null;
export const budgetSeries = () => [...trail.map(entry => entry.budget), gameState.budget];
export function resetTrail() { trail.length = 0; }

// Views earned on a given day, from the career record itself.
export const dayViews = round => gameState.campaignHistory.filter(post => post.round === round).reduce((sum, post) => sum + post.views, 0);
