import { GAME_CONFIG, SCREEN_FLOW } from './config.js';
import { gameState, resetGame } from './state.js';
import { chooseCreator, chooseContent, publishPrototypeContent, applyPrototypeOperation, advanceRound } from './engine.js';
import { renderScreen, showModal, hideModal, showFeedback, showGuide, previewEvent, renderOperationDialog, showOperationResult } from './ui.js';

// Controller-only transient UI state. Player data always lives in gameState.
let pendingOperation = null;

export function navigate(phase) {
  if (!SCREEN_FLOW.includes(phase)) throw new Error('Unknown game screen.');
  if (!['start', 'creator'].includes(phase) && !gameState.creatorType) phase = 'creator';
  if (['performance', 'operation'].includes(phase) && !gameState.currentPerformance) phase = 'content';
  gameState.phase = phase;
  history.replaceState({ phase }, '', `#${phase}`);
  renderScreen();
}

function refreshSelection(action, key) {
  renderScreen({ focus: false });
  document.querySelector(`[data-action="${action}"][data-key="${key}"]`)?.focus({ preventScroll: true });
}

function exportRecord() {
  const record = {
    title: 'Creator Life — Phase 1 Career Record',
    disclaimer: 'Fictional visual prototype. Performance and reach use demo fixtures; no event probabilities or final persona scores are implemented.',
    ...gameState,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'creator-life-career-record.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showFeedback('Your Phase 1 career record is ready to save.');
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled) return;
  const { action, key } = target.dataset;
  try {
    switch (action) {
      case 'start': navigate('creator'); break;
      case 'select-creator': chooseCreator(key); refreshSelection(action, key); break;
      case 'confirm-creator': if (gameState.creatorType) navigate('trends'); break;
      case 'to-trends': navigate('trends'); break;
      case 'to-content': navigate('content'); break;
      case 'select-content': chooseContent(key); refreshSelection(action, key); break;
      case 'publish': publishPrototypeContent(); navigate('performance'); break;
      case 'to-operation': navigate('operation'); break;
      case 'operation':
        pendingOperation = { action: key, amount: 50, pivotKey: null };
        renderOperationDialog(key, pendingOperation);
        break;
      case 'select-promotion':
        pendingOperation.amount = Number(target.dataset.amount);
        renderOperationDialog('promote', pendingOperation);
        document.querySelector(`[data-action="select-promotion"][data-amount="${pendingOperation.amount}"]`)?.focus();
        break;
      case 'select-pivot':
        pendingOperation.pivotKey = key;
        renderOperationDialog('pivot', pendingOperation);
        document.querySelector(`[data-action="select-pivot"][data-key="${key}"]`)?.focus();
        break;
      case 'confirm-operation': {
        if (!pendingOperation) break;
        const result = applyPrototypeOperation(pendingOperation.action, pendingOperation.amount, pendingOperation.pivotKey);
        pendingOperation = null;
        renderScreen({ focus: false });
        showOperationResult(result);
        break;
      }
      case 'next-round':
        hideModal();
        navigate(advanceRound() ? 'trends' : 'wrapped');
        break;
      case 'guide': showGuide(); break;
      case 'close-modal': hideModal(); pendingOperation = null; break;
      case 'preview-brand': previewEvent('brand'); break;
      case 'preview-backlash': previewEvent('backlash'); break;
      case 'preview-response': hideModal(); showFeedback('Event dialog preview complete. Your career stats haven’t changed.'); break;
      case 'export-record': exportRecord(); break;
      case 'restart': resetGame(); pendingOperation = null; navigate('creator'); break;
    }
  } catch (error) {
    showFeedback(error.message || 'That move isn’t available right now.');
  }
});

document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  if (!gameState.creatorType && gameState.phase !== 'creator') return navigate('start');
  showModal('A fresh little beginning?', '<p>Starting again clears this prototype career.</p><div class="dialog-actions"><button class="pixel-button primary" data-action="restart-from-dialog">START FRESH</button><button class="pixel-button" data-action="close-modal">KEEP MY CAREER</button></div>');
});
document.addEventListener('click', event => {
  if (event.target.closest('[data-action="restart-from-dialog"]')) { hideModal(); resetGame(); pendingOperation = null; navigate('start'); }
});

document.querySelector('#game-dialog').addEventListener('cancel', event => {
  if (event.currentTarget.dataset.closeable === 'false') event.preventDefault();
  else pendingOperation = null;
});

// A refresh starts a new in-memory prototype. Hashes label the active screen;
// they cannot replay committed publishes or operations via browser history.
window.addEventListener('hashchange', () => {
  history.replaceState({ phase: gameState.phase }, '', `#${gameState.phase}`);
});

resetGame();
navigate('start');
