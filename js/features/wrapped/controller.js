import { gameState } from '../../state.js';
import { showFeedback } from '../../shared/modal.js';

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

export function createWrappedActions({ restart }) {
  return { 'export-record': exportRecord, restart: () => restart('creator') };
}
