import { GAME_CONFIG } from '../../config.js';
import { icon, button, money, number, escapeHTML, deltaChip } from '../../shared/ui.js';
import { showModal } from '../../shared/modal.js';

const fitTone = { high: 'good', medium: 'mid', low: 'bad' };
const riskTone = { Low: 'good', Medium: 'mid', High: 'bad' };

// Offer, creator fit and public risk sit side by side at the same size.
function brandTiles({ offer, fitKey }) {
  const fit = GAME_CONFIG.events.brand.fits[fitKey];
  return `<div class="deal-tiles"><div class="deal-tile good"><label>Offer</label><strong>${money(offer)}</strong><small>paid now</small></div><div class="deal-tile ${fitTone[fitKey]}"><label>Creator fit</label><strong>${fit.label.replace(' fit', '')}</strong><small>${fit.sentiment > 0 ? `+${fit.sentiment}` : fit.sentiment < 0 ? `−${Math.abs(fit.sentiment)}` : '±0'} sentiment</small></div><div class="deal-tile ${riskTone[fit.riskLabel]}"><label>Public risk</label><strong>${fit.riskLabel}</strong><small>of backlash later</small></div></div>`;
}

export function previewEvent(type) {
  const brand = type === 'brand';
  showModal(brand ? 'Sample Co.' : 'Comment storm!', `${brand ? brandTiles({ offer: GAME_CONFIG.prototype.brandOffer, fitKey: 'high' }) : '<blockquote class="event-comment">“This post is getting attention, but I don’t agree with the message.”</blockquote>'}<p class="prototype-note">DIALOG PREVIEW ONLY · These buttons don’t change your career.</p><div class="dialog-actions">${brand ? button('ACCEPT', 'preview-response') + button('DECLINE', 'preview-response', '') : button('FIGHT BACK', 'preview-response', 'pink') + button('IGNORE', 'preview-response', '') + button('APOLOGIZE', 'preview-response', 'yellow')}</div>`, { eyebrow: 'EXAMPLE EVENT' });
}

export function renderEvent(event) {
  const brand = event.type === 'brand';
  if (brand) {
    showModal(`${icon('mail', 'title-icon')} ${escapeHTML(event.brandName)}`, `<section class="event-card brand-card"><p>✉ &nbsp; ${escapeHTML(event.description)}</p>${brandTiles({ offer: event.offer, fitKey: event.fit })}<div class="dialog-actions">${button('ACCEPT', 'event-accept')}${button('Decline  ♥ +2', 'event-reject', '')}</div></section>`,
      { closeable: false, eyebrow: `DAY ${event.round} · SURPRISE` });
    return;
  }
  const responses = GAME_CONFIG.events.backlash.responses;
  const sentiment = value => `${value > 0 ? '+' : '−'}${Math.abs(value)} sentiment`;
  const choices = [
    ['FIGHT BACK', 'event-fight', 'pink', `+15% views, ${sentiment(responses.fight.sentiment)}`],
    ['IGNORE', 'event-ignore', '', sentiment(responses.ignore.sentiment)],
    ['APOLOGIZE', 'event-apologize', 'yellow', `${sentiment(responses.apologize.sentiment)}${event.round < GAME_CONFIG.rounds ? ', −6 score tomorrow' : ''}`],
  ];
  showModal(`${icon('chat', 'title-icon')} Comment storm!`, `<section class="event-card"><blockquote class="event-comment">${event.source === 'brand'
    ? `“${escapeHTML(event.brandName)}? This sponsorship feels different from your usual posts.”`
    : '“This post is getting attention, but I don’t agree with the message.”'}</blockquote>
    <blockquote>Anyone else seeing this?</blockquote><div class="event-choices">${choices.map(([label, action, tone, effect]) => `<div class="event-choice">${button(label, action, tone)}<small>${effect}</small></div>`).join('')}</div></section>`,
  { closeable: false, eyebrow: `DAY ${event.round} · ${event.source === 'brand' ? 'SPONSOR BACKLASH' : 'BACKLASH'}` });
}

export function renderEventResult(record) {
  const labels = { accept: 'Collaboration accepted.', reject: 'You passed on this offer.', fight: 'You joined the debate.', ignore: 'You let the comments pass.', apologize: 'You acknowledged the concern.' };
  const e = record.effects;
  const chips = [];
  if (e.budget) chips.push(deltaChip('Budget', e.budget, money));
  if (e.views) chips.push(deltaChip('Views', e.views, number));
  if (e.followers) chips.push(deltaChip('Followers', e.followers, number));
  chips.push(deltaChip('Sentiment', e.sentiment, number));
  if (e.nextRoundPenalty) chips.push(deltaChip('Tomorrow’s score', e.nextRoundPenalty, number));
  showModal(labels[record.response], `<section class="event-card"><div class="delta-chips">${chips.join('')}</div><div class="dialog-actions">${button('CONTINUE', 'event-continue')}</div></section>`,
    { closeable: false, eyebrow: `DAY ${record.round} · RESULT` });
}
