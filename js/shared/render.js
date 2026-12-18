import { gameState } from '../state.js';
import { updateHUD } from './hud.js';
import { renderStart, stepTrack } from './shell.js';
import { renderCreator, renderTrends, renderContent } from '../features/creator-market/view.js';
import { renderPerformance, renderOperation } from '../features/operations/view.js';
import { renderWrapped } from '../features/wrapped/view.js';

// Integration-owned registry: feature owners export renderers, never duplicate state.
import {start,creator,content,room,hud} from '../studio.js';
const screens = { start, creator, trends:room, content, performance: renderPerformance, operation: renderOperation, wrapped: renderWrapped };

export function renderScreen({ focus = true } = {}) {
  document.body.dataset.phase=gameState.phase;
  document.body.dataset.time=['day','sunset','night'][Math.floor((gameState.currentRound-1)/2)];
  hud();
  const main = document.querySelector('#main');
  main.innerHTML = screens[gameState.phase]();
  document.title = `${gameState.phase === 'start' ? 'Creator Life' : { creator: 'Choose Your Creator', trends: 'Plan Your Post', content: 'Plan Your Post', performance: 'First Results', operation: 'Your Next Move', wrapped: 'Creator Wrapped' }[gameState.phase]} · Strategy Simulator`;
  if (focus) { main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
}
