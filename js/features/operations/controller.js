import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { publishContent, previewOperation, commitOperation, canOperate } from './logic.js';
import { renderOperationDialog, showOperationResult } from './view.js';

export function createOperationsController({ navigate, renderScreen, rng = Math.random, afterPublish = () => {}, onResultShown = () => {} }) {
  // Unconfirmed modal input only. No duplicate player state lives here.
  let pendingOperation = null;
  function refreshPreview() {
    const pending = pendingOperation;
    pending.preview = null;
    if (canOperate(pending.action, pending.amount) && (pending.action !== 'pivot' || pending.pivotKey)) {
      pending.preview = previewOperation(pending.action, pending.amount, pending.pivotKey, { rng });
    }
  }
  return {
    clearPending: () => { pendingOperation = null; },
    actions: {
      publish: () => {
        if (gameState.currentPerformance?.round === gameState.currentRound) return;
        publishContent({ rng });
        // Integration hook (e.g. the Events next-round penalty) before the result is shown.
        afterPublish();
        navigate('performance');
        // Sound follows the actual (possibly penalty-adjusted) result, not a preview.
        const {organicViews, followers} = gameState.currentPerformance;
        onResultShown({spent:0, views:organicViews, followers});
      },
      'to-operation': () => navigate('operation'),
      operation: target => {
        pendingOperation = { action: target.dataset.key, amount: GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey: null };
        refreshPreview();
        renderOperationDialog(pendingOperation.action, pendingOperation);
      },
      'select-promotion': target => {
        if (pendingOperation?.action !== 'promote') return;
        const amount = Number(target.dataset.amount);
        if (pendingOperation.amount !== amount) {
          pendingOperation.amount = amount;
          refreshPreview();
        }
        renderOperationDialog('promote', pendingOperation);
        document.querySelector(`[data-action="select-promotion"][data-amount="${pendingOperation.amount}"]`)?.focus();
      },
      'select-pivot': target => {
        if (pendingOperation?.action !== 'pivot') return;
        if (pendingOperation.pivotKey !== target.dataset.key) {
          pendingOperation.pivotKey = target.dataset.key;
          refreshPreview();
        }
        renderOperationDialog('pivot', pendingOperation);
        document.querySelector(`[data-action="select-pivot"][data-key="${pendingOperation.pivotKey}"]`)?.focus();
      },
      'confirm-operation': () => {
        if (!pendingOperation?.preview) return;
        const result = commitOperation(pendingOperation.preview);
        pendingOperation = null;
        renderScreen({ focus: false });
        showOperationResult(result);
        onResultShown({spent:result.cost, views:result.views, followers:result.followers});
      },
    },
  };
}
