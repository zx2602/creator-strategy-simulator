import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';

export const getMarket = (round = gameState.currentRound) => GAME_CONFIG.markets[round - 1];

export function chooseCreator(key) {
  if (!GAME_CONFIG.creators[key]) throw new Error('Choose an available creator.');
  gameState.creatorType = key;
}
