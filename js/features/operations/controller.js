import { GAME_CONFIG } from '../../config.js';
import { publishPrototypeContent, applyPrototypeOperation } from './logic.js';
import { renderOperationDialog, showOperationResult } from './view.js';

export function createOperationsController({ navigate, renderScreen }) {
  // Unconfirmed modal input only. No duplicate player state lives here.
  let pendingOperation = null;
  return {
    clearPending: () => { pendingOperation = null; },
    actions: {
      publish: () => { publishPrototypeContent(); navigate('performance'); },
      'to-operation': () => navigate('operation'),
      operation: target => {
        pendingOperation = { action: target.dataset.key, amount: GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey: null };
        renderOperationDialog(pendingOperation.action, pendingOperation);
      },
      'select-promotion': target => {
        pendingOperation.amount = Number(target.dataset.amount);
        renderOperationDialog('promote', pendingOperation);
        document.querySelector(`[data-action="select-promotion"][data-amount="${pendingOperation.amount}"]`)?.focus();
      },
      'select-pivot': target => {
        pendingOperation.pivotKey = target.dataset.key;
        renderOperationDialog('pivot', pendingOperation);
        document.querySelector(`[data-action="select-pivot"][data-key="${pendingOperation.pivotKey}"]`)?.focus();
      },
      'confirm-operation': () => {
        if (!pendingOperation) return;
        const result = applyPrototypeOperation(pendingOperation.action, pendingOperation.amount, pendingOperation.pivotKey);
        pendingOperation = null;
        renderScreen({ focus: false });
        showOperationResult(result);
      },
    },
  };
}
