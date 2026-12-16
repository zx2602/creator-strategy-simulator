import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';
import { icon, money, compact, delta, mood, moodOf, sparkline } from './ui.js';
import { dayStart, budgetSeries } from './trail.js';

// The HUD keeps Day, Budget, Views, Followers and Sentiment in one fixed place.
// Arrows show the change since this day started.
export function updateHUD() {
  const host = document.querySelector('#hud');
  host.hidden = !gameState.creatorType || ['start', 'creator'].includes(gameState.phase);
  if (host.hidden) return;
  const start = dayStart();
  const change = key => (start && gameState[key] !== start[key] ? delta(gameState[key] - start[key], key === 'budget' ? money : compact) : '');
  const pips = Array.from({ length: GAME_CONFIG.rounds }, (_, i) => `<i class="${i < gameState.currentRound ? 'on' : ''}"></i>`).join('');
  host.innerHTML = `<aside class="hud" aria-label="Your creator stats">
    <div class="hud-stat day">${icon('calendar')}<label>Day</label><strong>${gameState.currentRound} / ${GAME_CONFIG.rounds}</strong><span class="day-pips" aria-hidden="true">${pips}</span></div>
    <div class="hud-stat budget">${icon('coin')}<label>Budget ${change('budget')}</label><strong>${money(gameState.budget)}</strong><span class="hud-extra">${sparkline(budgetSeries())}</span></div>
    <div class="hud-stat views">${icon('eye')}<label>Views ${change('totalViews')}</label><strong>${compact(gameState.totalViews)}</strong></div>
    <div class="hud-stat followers">${icon('people')}<label>Followers ${change('followers')}</label><strong>${compact(gameState.followers)}</strong></div>
    <div class="hud-stat sentiment">${icon(`face-${moodOf(gameState.sentiment)}`, `mood-face ${moodOf(gameState.sentiment)}`)}<label>Sentiment ${change('sentiment')}</label><strong>${gameState.sentiment}</strong><span class="hud-extra">${mood(gameState.sentiment, { face: false })}</span></div>
  </aside>`;
}
