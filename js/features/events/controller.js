import { previewEvent } from './view.js';
import { hideModal, showFeedback } from '../../shared/modal.js';

export function createEventActions() {
  return {
    'preview-brand': () => previewEvent('brand'),
    'preview-backlash': () => previewEvent('backlash'),
    'preview-response': () => {
      hideModal();
      showFeedback('Event dialog preview complete. Your career stats haven’t changed.');
    },
  };
}
