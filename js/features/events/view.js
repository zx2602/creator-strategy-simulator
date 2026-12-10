import { GAME_CONFIG } from '../../config.js';
import { icon, button, money } from '../../shared/ui.js';
import { showModal } from '../../shared/modal.js';

export function previewEvent(type) {
  const brand = type === 'brand';
  showModal(brand ? 'You’ve got brand mail!' : 'The comments are on fire!', `<div class="dialog-hero-icon">${icon(brand ? 'mail' : 'chat')}</div><p>${brand ? 'A brand noticed your latest video. They’d love to collaborate.' : 'Your latest post is getting attention, but some of the comments are getting heated.'}</p>${brand ? `<p style="margin-top:18px"><strong>Sample offer: ${money(GAME_CONFIG.prototype.brandOffer)}</strong></p>` : ''}<p class="prototype-note" style="margin-top:18px">DIALOG PREVIEW ONLY · These choices demonstrate the event interface and do not change your career. Trigger probabilities and outcomes are pending.</p><div class="dialog-actions">${brand ? button('ACCEPT', 'preview-response') + button('DECLINE', 'preview-response', '') : button('FIGHT BACK', 'preview-response', 'pink') + button('IGNORE', 'preview-response', '') + button('APOLOGIZE', 'preview-response', 'yellow')}</div>`, { eyebrow: 'EVENT COMPONENT / NON-MUTATING PREVIEW' });
}
