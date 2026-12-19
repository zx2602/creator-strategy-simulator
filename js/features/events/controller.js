import { previewEvent, renderEvent, renderEventResult } from './view.js';
import { hideModal, showFeedback } from '../../shared/modal.js';
import { createEventSession } from './logic.js';
import { gameState } from '../../state.js';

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

// Opt-in API for Person 4. The existing main application still imports only
// createEventActions(), so this branch cannot interrupt its operating flow.
export function createEventsController({ onComplete = () => {}, renderScreen = () => {}, rng = Math.random, onResultShown = () => {} } = {}) {
  const session = createEventSession({ rng });
  let active = null;
  let result = null;
  let notifiedRound = null;
  const finish = () => {
    if (notifiedRound === gameState.currentRound) return;
    session.finish();
    notifiedRound = gameState.currentRound;
    hideModal();
    onComplete();
  };
  const respond = response => {
    if (!active || result) return;
    result = session.resolve(active, response);
    active = null;
    renderScreen({ focus: false });
    renderEventResult(result);
    const {budget, views, followers} = result.effects;
    onResultShown({spent:Math.max(0,-budget), views, followers});
  };
  return {
    start() {
      if (result) { renderEventResult(result); return; }
      active = session.begin();
      if (active) renderEvent(active);
      else finish();
    },
    reset() { session.reset(); active = null; result = null; notifiedRound = null; },
    actions: {
      'event-accept': () => respond('accept'),
      'event-reject': () => respond('reject'),
      'event-fight': () => respond('fight'),
      'event-ignore': () => respond('ignore'),
      'event-apologize': () => respond('apologize'),
      'event-continue': () => {
        if (!result) return;
        active = session.next();
        result = null;
        if (active) renderEvent(active);
        else finish();
      },
    },
  };
}
