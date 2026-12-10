import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { pending } from '../../shared/logic.js';

export function calculateFundingEfficiency() {
  // No spending is displayed as “No spend”, never Infinity or a fictitious score.
  return gameState.totalSpent > 0 ? gameState.totalViews / gameState.totalSpent : null;
}

export function getPrototypeWrapped() {
  const lanes = Object.entries(GAME_CONFIG.content).map(([key, content]) => {
    const posts = gameState.campaignHistory.filter(post => post.content === key);
    return { key, name: content.name, average: posts.length ? posts.reduce((sum, post) => sum + post.views, 0) / posts.length : 0, count: posts.length };
  }).filter(lane => lane.count).sort((a, b) => b.average - a.average);
  return {
    conversion: gameState.totalViews ? gameState.followers / gameState.totalViews : 0,
    efficiency: calculateFundingEfficiency(),
    bestLane: lanes[0] ?? null,
    persona: GAME_CONFIG.prototype.persona,
    // Strengths are intentionally illustrative until the V1 score engine ships.
    strengths: [...GAME_CONFIG.prototype.strengths],
  };
}



export const calculateCreatorPersona = () => pending('calculateCreatorPersona');
