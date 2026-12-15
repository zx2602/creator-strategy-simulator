import { gameState } from '../../state.js';
import { showFeedback } from '../../shared/modal.js';
import { getWrappedSummary } from './logic.js';

function exportRecord() {
  const record = {
    title: 'Creator Life — Career Record',
    disclaimer: 'Fictional simulation. All market data, probabilities and results are invented for learning.',
    wrapped: getWrappedSummary(),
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
  showFeedback('Your career record is ready to save.');
}

export function createWrappedActions({ restart }) {
  return { 'export-record': exportRecord, restart: () => restart('creator') };
}
