import {pic} from '../../studio.js';
import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { icon, number, compact, money, art, button, intro, renderStat, fitLabel, delta, deltaChip, mark } from '../../shared/ui.js';
import { canOperate } from './logic.js';
import { showModal } from '../../shared/modal.js';

const tierCopy = {
  'Cold Start': { title: 'A quiet start.', tone: 'cold' },
  'Average Start': { title: 'A steady start.', tone: 'flat' },
  'Good Start': { title: 'A promising start!', tone: 'up' },
  'Breakout Start': { title: 'It’s taking off!', tone: 'hot' },
};
const score = value => Number.isFinite(value) ? value.toFixed(2) : 'Not scored';

function restriction(action, amount = GAME_CONFIG.actions.promote.tiers[0].cost) {
  if (gameState.lastOperation?.round === gameState.currentRound) return 'Today’s operating choice is complete.';
  if (action === 'optimize' && gameState.optimizationCount >= GAME_CONFIG.actions.optimize.maxPerPath) return 'Optimization limit reached on this path.';
  const cost = action === 'promote' ? amount : GAME_CONFIG.actions[action].cost;
  return gameState.budget < cost ? `Need ${money(cost)}; available ${money(gameState.budget)}.` : '';
}

function renderPreview(preview) {
  if (!preview) return '';
  return `<div class="result-stats" aria-live="polite">${renderStat(preview.action === 'pivot' ? 'New post views' : 'Additional views', `+${number(preview.views)}`)}${renderStat('Additional followers', `+${number(preview.followers)}`)}${renderStat('Budget after choice', money(gameState.budget - preview.cost))}</div>`;
}

// Organic views of the first post on an earlier day, for a day-to-day comparison.
const organicOn = round => gameState.campaignHistory.find(post => post.round === round)?.organicViews ?? null;

export function renderPerformance() {
  const perf = gameState.currentPerformance;
  const content = GAME_CONFIG.content[gameState.currentContent];
  const copy = tierCopy[perf.label] ?? tierCopy['Average Start'];
  const yesterday = gameState.currentRound > 1 ? organicOn(gameState.currentRound - 1) : null;
  const compare = yesterday ? `${delta(perf.organicViews - yesterday)} <small>vs Day ${gameState.currentRound - 1} (${compact(yesterday)})</small>` : '';
  return `${intro(`DAY ${gameState.currentRound} · RESULTS`, 'Your video is live.')}
    <section class="performance-panel panel pop-in"><div class="performance-layout"><div class="video-preview ${content.color}"><div class="pixel-phone"><div class="phone-notch"></div>${pic('v_'+gameState.currentContent)}<span class="phone-label">${content.shortName.toUpperCase()}</span><span class="phone-play">${icon('play')}</span></div></div>
      <div class="performance-copy"><span class="tier-badge ${copy.tone}">${icon('spark')} ${perf.label.toUpperCase()}</span>
        <div class="big-number"><label>Views</label><strong>${number(perf.organicViews)}</strong><span>${compare}</span></div>
        <div class="performance-stats"><div class="stat-card"><label>New followers</label><strong>+${number(perf.followers)}</strong></div></div>
        <details class="more"><summary>Performance details</summary><div class="score-detail"><span>Performance score</span><strong>${score(perf.performanceScore)}</strong></div><p>Trend, interest, creator fit, competition and optimization shape this score.</p></details>
      </div></div></section>
    <div class="screen-actions">${button(`Pick a move ${icon('play')}`, 'to-operation')}</div>`;
}

export function renderOperation() {
  const options = [
    { key: 'promote', icon: 'megaphone', color: 'pink', name: 'Promote', line: 'Pay for more reach.', cost: `${money(GAME_CONFIG.actions.promote.tiers[0].cost)}–${money(GAME_CONFIG.actions.promote.tiers.at(-1).cost)}`, benefit: 'Paid reach' },
    { key: 'optimize', icon: 'tools', color: 'yellow', name: 'Optimize', line: 'Polish this video.', cost: money(GAME_CONFIG.actions.optimize.cost), benefit: `${gameState.optimizationCount} / ${GAME_CONFIG.actions.optimize.maxPerPath} used` },
    { key: 'pivot', icon: 'pivot', color: 'purple', name: 'Pivot', line: 'Switch to a new lane.', cost: money(GAME_CONFIG.actions.pivot.cost), benefit: 'New audience' },
    { key: 'hold', icon: 'plant', color: 'green', name: 'Hold', line: 'Wait and save money.', cost: GAME_CONFIG.actions.hold.cost === 0 ? 'FREE' : money(GAME_CONFIG.actions.hold.cost), benefit: '' },
  ];
  return `${intro(`DAY ${gameState.currentRound} · YOUR MOVE`, 'Pick one move for today.', '', '<span class="pick-tag">PICK ONE</span>')}
    <div class="operation-grid stagger">${options.map(option => { const blocked = restriction(option.key); return `<button type="button" class="operation-card choice ${option.color}" data-action="operation" data-key="${option.key}" ${!canOperate(option.key) ? 'disabled' : ''}><span class="operation-top"><span class="operation-icon">${pic(option.key)}</span><span class="operation-price">${option.cost}</span></span><h2>${option.name}</h2><span class="operation-line">${option.line}</span><span class="operation-benefit ${blocked ? 'blocked' : ''}">${blocked || option.benefit}</span><span class="operation-select">${blocked ? 'NOT AVAILABLE' : 'SEE DETAILS'}</span></button>`; }).join('')}</div>
    `;
}

export function renderOperationDialog(action, { amount = GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey = null, preview = null } = {}) {
  const currentKey = gameState.currentContent;
  const config = GAME_CONFIG.actions[action];
  const eyebrow = `DAY ${gameState.currentRound} · ${config.name.toUpperCase()}`;
  if (action === 'promote') {
    return showModal('Promote: pick a budget.', `<div class="option-list">${config.tiers.map(tier => `<button type="button" class="option-button choice" data-action="select-promotion" data-amount="${tier.cost}" aria-pressed="${tier.cost === amount}" ${tier.cost > gameState.budget ? 'disabled' : ''}><strong>${money(tier.cost)}</strong>×${tier.reach.toFixed(2)} reach${tier.cost > gameState.budget ? '<br>Over budget' : ''}</button>`).join('')}</div><p class="prototype-note">${restriction(action, amount) || 'Strong organic posts earn more paid reach. Paid viewers follow less often.'}</p>${renderPreview(preview)}<div class="dialog-actions">${button(`SPEND ${money(amount)} & PROMOTE`, 'confirm-operation', 'primary', !preview || !canOperate(action, amount))}${button('BACK', 'close-modal', '')}</div>`, { eyebrow });
  }
  if (action === 'pivot') {
    return showModal(`Pivot for ${money(config.cost)}: pick a new lane.`, `<div class="pivot-options">${Object.keys(GAME_CONFIG.content).filter(key => key !== currentKey).map(key => `<button type="button" class="pivot-option choice" data-action="select-pivot" data-key="${key}" aria-pressed="${pivotKey === key}">${pic('v_' + key, 'pivot-art')}<span>${GAME_CONFIG.content[key].name}</span><span class="badge">${fitLabel(GAME_CONFIG.creators[gameState.creatorType].fit[key])}</span>${mark(pivotKey === key)}</button>`).join('')}</div><p class="prototype-note">${restriction(action) || `Keep this post’s views. The new lane starts at ${config.firstViews * 100}% reach.`}</p>${renderPreview(preview)}<div class="dialog-actions">${button(`SPEND ${money(config.cost)} & PIVOT`, 'confirm-operation', 'primary', !preview || !canOperate(action))}${button('BACK', 'close-modal', '')}</div>`, { eyebrow });
  }
  const optimize = action === 'optimize';
  showModal(optimize ? `Optimize for ${money(config.cost)}?` : 'Hold and save your budget?', `<p>${optimize ? `Better hook and caption: <strong>+${config.scoreBonus} score</strong> and <strong>+${config.sentiment} sentiment</strong>.` : 'Free natural growth.'}</p><p class="prototype-note">${restriction(action) || (optimize ? `${config.maxPerPath - gameState.optimizationCount} of ${config.maxPerPath} polishes left in this lane.` : `Adds ${config.extraViews * 100}% of this video’s base views.`)}</p>${renderPreview(preview)}<div class="dialog-actions">${button(optimize ? `SPEND ${money(config.cost)} & OPTIMIZE` : 'HOLD & SAVE MY BUDGET', 'confirm-operation', 'primary', !preview || !canOperate(action))}${button('BACK', 'close-modal', '')}</div>`, { eyebrow });
}

export function showOperationResult(result) {
  const last = gameState.currentRound === GAME_CONFIG.rounds;
  const line = { hold: 'You gave it room to grow.', pivot: 'New lane, new audience.', optimize: 'A little polish went a long way.', promote: 'Your video reached more people.' }[result.action];
  showModal(`${GAME_CONFIG.actions[result.action].name} done.`, `<div class="delta-chips">${deltaChip(result.action === 'pivot' ? 'New post views' : 'Views', result.views)}${deltaChip('Followers', result.followers)}${deltaChip('Budget', -result.cost, money)}</div><details class="more"><summary>Career totals</summary><p>Career total: ${number(gameState.totalViews)} views · ${number(gameState.followers)} followers · ${money(gameState.budget)} left.</p></details><div class="dialog-actions">${button(last ? 'OPEN MY CREATOR WRAPPED' : 'END THE DAY', 'next-round')}</div>`, { closeable: false, eyebrow: `DAY ${gameState.currentRound} / END OF DAY` });
}
