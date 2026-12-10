import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';
import { icon, money, compact } from './ui.js';

export function updateHUD() {
  const host = document.querySelector('#hud');
  host.hidden = !gameState.creatorType || ['start', 'creator'].includes(gameState.phase);
  if (host.hidden) return;
  const cells = [
    ['calendar', 'Your career', `DAY ${gameState.currentRound} / ${GAME_CONFIG.rounds}`],
    ['coin', 'Budget', money(gameState.budget)],
    ['eye', 'Total views', compact(gameState.totalViews)],
    ['people', 'Followers', compact(gameState.followers)],
    ['heart', 'Sentiment', `${gameState.sentiment} / 100`],
  ];
  host.innerHTML = `<aside class="hud" aria-label="Your creator stats">${cells.map(([symbol, label, value]) => `<div class="hud-stat">${icon(symbol)}<label>${label}</label><strong>${value}</strong></div>`).join('')}</aside>`;
}
