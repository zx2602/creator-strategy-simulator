import { GAME_CONFIG } from '../../config.js';
import { icon, button, money, number, escapeHTML } from '../../shared/ui.js';
import { showModal } from '../../shared/modal.js';
import { EVENT_RULES } from './rules.js';

export function previewEvent(type) {
  const brand = type === 'brand';
  showModal(brand ? 'You’ve got brand mail!' : 'The comments are on fire!', `<div class="dialog-hero-icon">${icon(brand ? 'mail' : 'chat')}</div><p>${brand ? 'A brand noticed your latest video. They’d love to collaborate.' : 'Your latest post is getting attention, but some of the comments are getting heated.'}</p>${brand ? `<p style="margin-top:18px"><strong>Sample offer: ${money(GAME_CONFIG.prototype.brandOffer)}</strong></p>` : ''}<p class="prototype-note" style="margin-top:18px">DIALOG PREVIEW ONLY · These choices demonstrate the event interface and do not change your career. Trigger probabilities and outcomes are pending.</p><div class="dialog-actions">${brand ? button('ACCEPT', 'preview-response') + button('DECLINE', 'preview-response', '') : button('FIGHT BACK', 'preview-response', 'pink') + button('IGNORE', 'preview-response', '') + button('APOLOGIZE', 'preview-response', 'yellow')}</div>`, { eyebrow: 'EVENT COMPONENT / NON-MUTATING PREVIEW' });
}

export function renderEvent(event) {
  const brand = event.type === 'brand';
  const title = brand ? 'You’ve got brand mail!' : 'The comments are heating up.';
  let body;
  if (brand) {
    const fit = EVENT_RULES.fits[event.fit];
    body = `<p><strong>${escapeHTML(event.brandName)}</strong> would like to sponsor your next post.</p>
      <p>${escapeHTML(event.description)}</p>
      <div class="event-offer"><span>YOUR OFFER</span><strong>${money(event.offer)}</strong></div>
      <div class="event-tags"><span class="badge">${escapeHTML(fit.label)}</span><span class="badge ${event.fit === 'low' ? 'pink' : 'green'}">Public risk: ${fit.riskLabel}</span></div>
      <p class="event-hint">${event.fit === 'high' ? 'This feels close to what your audience comes for.' : event.fit === 'medium' ? 'There is a connection, but the collaboration may need some explaining.' : 'The bigger payment comes with a trade-off: your audience may question the fit.'}</p>
      <div class="dialog-actions">${button('ACCEPT', 'event-accept')}${button('DECLINE', 'event-reject', '')}</div>`;
  } else {
    body = `<span class="badge pink">${event.source === 'brand' ? 'SPONSORED POST' : 'CONTENT CONTROVERSY'}</span>
      <blockquote class="event-comment">${event.source === 'brand'
        ? `“${escapeHTML(event.brandName)}? This sponsorship feels different from your usual posts.”`
        : '“This post is getting attention, but I don’t agree with the message.”'}</blockquote>
      <p>You can join the debate, let it pass, or acknowledge the concern.</p>
      <div class="event-choices">
        ${button('FIGHT BACK', 'event-fight', 'pink')}<p>More attention, but a bigger reputation cost.</p>
        ${button('IGNORE', 'event-ignore', '')}<p>Keep the views you have. Some criticism remains.</p>
        ${button('APOLOGIZE', 'event-apologize', 'yellow')}<p>${event.round < GAME_CONFIG.rounds ? 'Rebuild trust, with a slower start next round.' : 'Rebuild trust. This is the final round, so there is no future slowdown.'}</p>
      </div>`;
  }
  showModal(title, `<section class="event-card"><div class="dialog-hero-icon">${icon(brand ? 'mail' : 'chat')}</div>${body}</section>`,
    { closeable: false, eyebrow: `ROUND ${event.round} / ${brand ? 'BRAND INVITATION' : 'BACKLASH'}` });
}

export function renderEventResult(record) {
  const labels = { accept: 'Collaboration accepted.', reject: 'You passed on this offer.', fight: 'You joined the debate.', ignore: 'You let the comments pass.', apologize: 'You acknowledged the concern.' };
  const e = record.effects;
  const rows = [];
  if (e.budget) rows.push(`<li>Budget <strong>+${money(e.budget)}</strong></li>`);
  if (e.views) rows.push(`<li>Views <strong>+${number(e.views)}</strong></li>`);
  if (e.followers) rows.push(`<li>Followers <strong>+${number(e.followers)}</strong></li>`);
  rows.push(`<li>Sentiment <strong>${e.sentiment > 0 ? '+' : ''}${e.sentiment}</strong></li>`);
  if (e.nextRoundPenalty) rows.push(`<li>Next round score <strong>${e.nextRoundPenalty}</strong></li>`);
  showModal(labels[record.response], `<section class="event-card"><div class="dialog-hero-icon">${icon('check')}</div><ul class="event-result">${rows.join('')}</ul>
    <p>Your choice is saved in your career history.</p><div class="dialog-actions">${button('CONTINUE', 'event-continue')}</div></section>`,
    { closeable: false, eyebrow: `ROUND ${record.round} / EVENT RESULT` });
}
