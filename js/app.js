import {logo,inbox,trends,stats} from './studio.js';
document.querySelector('.brand').innerHTML=logo;
import { SCREEN_FLOW } from './config.js';
import { gameState, resetGame } from './state.js';
import { advanceRound } from './features/operations/logic.js';
import { createCreatorMarketActions } from './features/creator-market/controller.js';
import { createOperationsController } from './features/operations/controller.js';
import { createEventActions, createEventsController } from './features/events/controller.js';
import { applyNextRoundPenalty } from './features/events/logic.js';
import { createWrappedActions } from './features/wrapped/controller.js';
import { renderScreen } from './shared/render.js';
import { hideModal, showFeedback } from './shared/modal.js';
import { showGuide, showRestartDialog, showOnboarding, onboardingStep, showDayCard } from './shared/shell.js';
import { markDayStart, resetTrail } from './shared/trail.js';

// Integration owns phase transitions; feature controllers own their interactions.
export function navigate(phase) {
  if (!SCREEN_FLOW.includes(phase)) throw new Error('Unknown game screen.');
  if (!['start', 'creator'].includes(phase) && !gameState.creatorType) phase = 'creator';
  if (['performance', 'operation'].includes(phase) && !gameState.currentPerformance) phase = 'content';
  gameState.phase = phase;
  history.replaceState({ phase }, '', `#${phase}`);
  // A new day starts on the planning screen: remember its numbers, then show the day card once.
  const newDay = phase === 'trends' && markDayStart();
  renderScreen();
  if (newDay) document.querySelector('.hot.h0 span').textContent=gameState.currentRound===6?'Last day · Trends':'Trends';
}

function refreshSelection(action, key) {
  renderScreen({ focus: false });
  document.querySelector(`[data-action="${action}"][data-key="${key}"]`)?.focus({ preventScroll: true });
}

const operations = createOperationsController({ navigate, renderScreen, afterPublish: () => applyNextRoundPenalty() });
// Event checkpoint runs after the operation result is acknowledged, before the round advances.
const events = createEventsController({ renderScreen, onComplete: () => navigate(advanceRound() ? 'trends' : 'wrapped') });
function restart(phase) {
  resetGame();
  resetTrail();
  operations.clearPending();
  events.reset();
  navigate(phase);
}

const actions = {
  start: () => navigate('creator'),
  Trends: trends, Stats: stats, Inbox: inbox, Create: () => {hideModal();navigate('content')}, 
  'onboard-next': () => showOnboarding(onboardingStep() + 1),
  'onboard-back': () => showOnboarding(onboardingStep() - 1),
  'onboard-done': () => { hideModal(); navigate('creator'); },
  ...createCreatorMarketActions({ navigate, refreshSelection }),
  ...operations.actions,
  ...createEventActions(),
  ...events.actions,
  ...createWrappedActions({ restart }),
  guide: showGuide,
  'close-modal': () => { hideModal(); operations.clearPending(); },
  'next-round': () => events.start(),
  'restart-from-dialog': () => { hideModal(); restart('start'); },
};

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled) return;
  try { actions[target.dataset.action]?.(target); }
  catch (error) { showFeedback(error.message || 'That move isn’t available right now.'); }
});

document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  if (!gameState.creatorType && gameState.phase !== 'creator') return navigate('start');
  showRestartDialog();
});

document.querySelector('#game-dialog').addEventListener('cancel', event => {
  if (event.currentTarget.dataset.closeable === 'false') event.preventDefault();
  else operations.clearPending();
});

// Hashes label the in-memory phase; browser Back cannot replay committed turns.
window.addEventListener('hashchange', () => {
  history.replaceState({ phase: gameState.phase }, '', `#${gameState.phase}`);
});

resetGame();
resetTrail();
navigate('start');
