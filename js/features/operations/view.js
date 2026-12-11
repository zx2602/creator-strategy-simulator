import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { icon, number, money, dots, badge, art, button, intro, renderStat, fitLabel } from '../../shared/ui.js';
import { canOperate } from './logic.js';
import { showModal } from '../../shared/modal.js';

const tierCopy = {
  'Cold Start': { title: 'A quiet beginning.', description: 'Your video is finding a small audience. Consider improving the idea or trying another lane.' },
  'Average Start': { title: 'A steady first step.', description: 'Your video has some traction. Weigh the cost of reaching more people against improving your next move.' },
  'Good Start': { title: 'A little spark.<br>A promising start.', description: 'People are connecting with your video. Decide how to build on that momentum.' },
  'Breakout Start': { title: 'Your story is taking off!', description: 'This video has strong early momentum. Consider amplifying its reach while keeping your budget in mind.' },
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

export function renderPerformance() {
  const perf = gameState.currentPerformance;
  const content = GAME_CONFIG.content[gameState.currentContent];
  const copy = tierCopy[perf.label] ?? tierCopy['Average Start'];
  return `${intro(`DAY ${gameState.currentRound} / THE FIRST RESULTS`, 'You put yourself out there.', 'Your video is live. Let’s see who found their way to your little corner of the internet.', badge('ORGANIC PERFORMANCE', 'yellow'))}
    <section class="performance-panel panel"><div class="panel-bar"><span>STUDIO / LIVE POST</span>${dots}</div><div class="performance-layout"><div class="video-preview ${content.color}"><div class="pixel-phone"><div class="phone-notch"></div>${art(gameState.creatorType)}<span class="phone-label">${content.shortName.toUpperCase()} DIARIES</span><span class="phone-play">${icon('play')}</span></div><span class="badge">${icon(content.icon)} ${content.name}</span></div><div class="performance-copy"><span class="badge green">${icon('spark')} ${perf.label.toUpperCase()}</span><h2>${copy.title}</h2><p>${copy.description}</p><div class="performance-stats">${renderStat('Organic views', number(perf.organicViews), 'Initial organic reach')}${renderStat('Post followers', number(perf.followers), 'Current post total')}</div><p class="prototype-note">Performance Score: <strong>${score(perf.performanceScore)}</strong> · Trend, audience interest, creator fit, competition, and your optimization bonus shape this result.</p></div></div></section>
    <div class="screen-actions"><span class="hint">${icon('coin')} Budget available: <strong>${money(gameState.budget)}</strong>. Choose one operating move for today.</span>${button('MAKE MY NEXT MOVE', 'to-operation')}</div>`;
}

export function renderOperation() {
  const options = [
    { key: 'promote', icon: 'megaphone', color: 'pink', name: 'Promote', line: 'Give your video a bigger stage.', detail: 'Spend to bring in more reach. Paid attention may convert less deeply.', cost: GAME_CONFIG.actions.promote.tiers.map(tier => money(tier.cost)).join(' / '), benefit: 'More exposure' },
    { key: 'optimize', icon: 'tools', color: 'yellow', name: 'Optimize', line: 'Make a good idea even better.', detail: 'Refine the hook, caption, or presentation. Invest in audience connection.', cost: money(GAME_CONFIG.actions.optimize.cost), benefit: `${gameState.optimizationCount} / ${GAME_CONFIG.actions.optimize.maxPerPath} used on this path` },
    { key: 'pivot', icon: 'pivot', color: 'purple', name: 'Pivot', line: 'A new lane. A fresh beginning.', detail: 'Leave this video to try a new category. A change of direction has a cost.', cost: money(GAME_CONFIG.actions.pivot.cost), benefit: 'Start a different video' },
    { key: 'hold', icon: 'plant', color: 'green', name: 'Hold', line: 'Give it a little room to grow.', detail: 'Let natural traffic do its thing. Save your budget for another day.', cost: GAME_CONFIG.actions.hold.cost === 0 ? 'FREE' : money(GAME_CONFIG.actions.hold.cost), benefit: 'Keep your options open' },
  ];
  const perf = gameState.currentPerformance;
  return `${intro(`DAY ${gameState.currentRound} / THE OPERATING DESK`, 'Your next move matters.', 'One video. Four possible directions. There’s more than one way to grow.', badge(`${GAME_CONFIG.content[gameState.currentContent].name} · LIVE`, 'green'))}
    <div class="current-post"><span>${icon('camera')} CURRENT POST TOTAL</span><strong>${number(perf.views)} views · ${number(perf.followers)} followers</strong><span>Budget available <b>${money(gameState.budget)}</b></span></div>
    <div class="operation-grid">${options.map(option => `<button type="button" class="operation-card ${option.color}" data-action="operation" data-key="${option.key}" ${!canOperate(option.key) ? 'disabled' : ''}><span class="operation-icon">${icon(option.icon)}</span><span class="operation-price">${option.cost}</span><h2>${option.name}</h2><strong>${option.line}</strong><p>${option.detail}</p><span class="operation-benefit">${restriction(option.key) || option.benefit}</span><span class="operation-select">CHOOSE ${option.name.toUpperCase()}</span></button>`).join('')}</div>
    <div class="tip-strip">${icon('bulb')}<p><strong>Attention is only one part of the story.</strong> Think about your budget, community, and the kind of creator you want to become.</p></div>
    <p class="prototype-note operation-note">One operating choice per day. Career totals: ${number(gameState.totalViews)} views · ${number(gameState.followers)} followers. Current Performance Score: ${score(perf.performanceScore)}.</p>`;
}

export function renderOperationDialog(action, { amount = GAME_CONFIG.actions.promote.tiers[0].cost, pivotKey = null, preview = null } = {}) {
  const currentKey = gameState.currentContent;
  const config = GAME_CONFIG.actions[action];
  if (action === 'promote') {
    return showModal('Give it a bigger stage.', `<p>Pick a promotion budget. Your initial ${gameState.currentPerformance.label} result determines how efficiently paid reach grows. Existing organic followers stay with you.</p><div class="option-list">${config.tiers.map(tier => `<button type="button" class="option-button" data-action="select-promotion" data-amount="${tier.cost}" aria-pressed="${tier.cost === amount}" ${tier.cost > gameState.budget ? 'disabled' : ''}><strong>${money(tier.cost)}</strong>×${tier.reach.toFixed(2)} reach${tier.cost > gameState.budget ? '<br>Over budget' : ''}</button>`).join('')}</div><p class="prototype-note">${restriction(action, amount) || 'Paid reach converts followers at a lower rate than organic reach.'}</p>${renderPreview(preview)}<div class="dialog-actions">${button(`SPEND ${money(amount)} & PROMOTE`, 'confirm-operation', 'primary', !preview || !canOperate(action, amount))}${button('KEEP THINKING', 'close-modal', '')}</div>`);
  }
  if (action === 'pivot') {
    return showModal('A fresh direction.', `<p>Spend <strong>${money(config.cost)}</strong> to stop this video’s growth and try a new content lane.</p><div class="pivot-options">${Object.keys(GAME_CONFIG.content).filter(key => key !== currentKey).map(key => `<button type="button" class="pivot-option" data-action="select-pivot" data-key="${key}" aria-pressed="${pivotKey === key}">${icon(GAME_CONFIG.content[key].icon)}<span>${GAME_CONFIG.content[key].name}</span><span>${fitLabel(GAME_CONFIG.creators[gameState.creatorType].fit[key])}</span></button>`).join('')}</div><p class="prototype-note">${restriction(action) || `Your old post’s views and followers stay. The new video starts at ${config.firstViews * 100}% of its organic base. Optimization resets only when confirmed.`}</p>${renderPreview(preview)}<div class="dialog-actions">${button(`SPEND ${money(config.cost)} & PIVOT`, 'confirm-operation', 'primary', !preview || !canOperate(action))}${button('KEEP THINKING', 'close-modal', '')}</div>`);
  }
  const optimize = action === 'optimize';
  showModal(optimize ? 'A little polish goes far.' : 'Let it find its people.', `<div class="dialog-hero-icon">${icon(optimize ? 'tools' : 'plant')}</div><p>${optimize ? `Spend <strong>${money(config.cost)}</strong> to improve your hook, caption, and presentation. Gain <strong>+${config.scoreBonus} Performance Score</strong> and <strong>+${config.sentiment} sentiment</strong>, up to 100.` : `Spend <strong>${money(config.cost)}</strong> and let natural traffic keep growing. Your budget stays ready for the next opportunity.`}</p><p class="prototype-note" style="margin-top:16px">${restriction(action) || (optimize ? `${config.maxPerPath - gameState.optimizationCount} of ${config.maxPerPath} optimizations remain on this continuous path. Existing organic views are preserved.` : `Add ${config.extraViews * 100}% of the post’s base views without increasing its optimization bonus.`)}</p>${renderPreview(preview)}<div class="dialog-actions">${button(optimize ? `SPEND ${money(config.cost)} & OPTIMIZE` : 'HOLD & SAVE MY BUDGET', 'confirm-operation', 'primary', !preview || !canOperate(action))}${button('KEEP THINKING', 'close-modal', '')}</div>`);
}

export function showOperationResult(result) {
  const last = gameState.currentRound === GAME_CONFIG.rounds;
  const perf = gameState.currentPerformance;
  showModal('Another chapter in the making.', `<span class="badge green">${GAME_CONFIG.actions[result.action].name.toUpperCase()} COMPLETE</span><div class="result-stats">${renderStat(result.action === 'pivot' ? 'New post views' : 'Additional views', `+${number(result.views)}`)}${renderStat('Additional followers', `+${number(result.followers)}`)}${renderStat('Budget left', money(gameState.budget))}</div><p>${result.action === 'hold' ? 'Sometimes giving an idea time is a strategy of its own.' : result.action === 'pivot' ? 'A new lane, a new chance to find your people. Your previous post stays in your career history.' : result.action === 'optimize' ? 'You invested a little care in your content and community.' : 'Your idea reached a few more corners of the internet.'}</p><p class="prototype-note" style="margin-top:14px">Current post total: ${number(perf.views)} views · ${number(perf.followers)} followers. Performance Score: ${score(perf.performanceScore)}.<br>Career total: ${number(gameState.totalViews)} views · ${number(gameState.followers)} followers. Spent this choice: ${money(result.cost)}.</p><div class="dialog-actions">${button(last ? 'OPEN MY CREATOR WRAPPED' : `WAKE UP TO DAY ${gameState.currentRound + 1}`, 'next-round')}</div>`, { closeable: false, eyebrow: `DAY ${gameState.currentRound} / END OF DAY` });
}
