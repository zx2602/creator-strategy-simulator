import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { icon, money, badge, art, progress, button, intro, scoreLabel, fitLabel, mark } from '../../shared/ui.js';
import { getMarket } from './logic.js';

const trendLabel = value => scoreLabel(value, GAME_CONFIG.presentation.trendLabels);
const competitionLabel = value => scoreLabel(value, GAME_CONFIG.presentation.competitionLabels);
const interestLabel = value => scoreLabel(value, GAME_CONFIG.presentation.interestLabels);
const trendTone = value => (value >= 85 ? 'hot' : value >= 75 ? 'up' : value >= 65 ? 'flat' : 'cold');

export function renderCreator() {
  const creators = Object.entries(GAME_CONFIG.creators);
  const picked = gameState.creatorType ? GAME_CONFIG.creators[gameState.creatorType] : null;
  // Only the figures and names show at first; a creator's stats open after the player taps them.
  const detail = picked
    ? `<section class="creator-detail ${picked.color}" aria-live="polite" aria-label="${picked.name} details"><div class="creator-detail-head"><h2>${picked.name}</h2><p>${picked.label}</p></div><dl class="star-stats">${Object.entries(picked.stars).map(([label, stars]) => `<div><dt>${label}</dt><dd aria-label="${stars} out of 5"><span>${'★'.repeat(stars)}</span><i>${'★'.repeat(5 - stars)}</i></dd></div>`).join('')}</dl><div class="best-fit">${icon('spark')} Best at <strong>${picked.bestFit}</strong></div></section>`
    : '<p class="creator-detail-empty" aria-live="polite">Tap a creator to see their strengths.</p>';
  return `${intro('NEW CAREER', 'Choose your creator.', '', '<span class="pick-tag">PICK ONE</span>')}
    <div class="creator-grid stagger">${creators.map(([key, creator]) => `<button type="button" class="creator-card choice ${creator.color}" data-action="select-creator" data-key="${key}" aria-pressed="${gameState.creatorType === key}">
      <div class="creator-art">${art(key)}${mark(gameState.creatorType === key)}</div>
      <span class="creator-name">${creator.name}</span>
    </button>`).join('')}</div>
    ${detail}
    <div class="screen-actions">${gameState.creatorType ? '' : '<span class="hint">Pick a creator to continue.</span>'}${button(`${icon('play')} LET’S GO`, 'confirm-creator', 'primary', !gameState.creatorType)}</div>`;
}

// Read-only market row (info). Kept as an export for older imports.
export function renderTrendCard(key, market) {
  const content = GAME_CONFIG.content[key];
  return `<article class="market-row ${content.color}" aria-label="${content.name} market"><div class="market-name">${icon(content.icon)}<strong>${content.shortName}</strong><span class="trend-chip ${trendTone(market.trend)}">${trendLabel(market.trend)}</span></div>
    <dl class="market-stats"><div><dt>Trend</dt><dd>${market.trend}</dd>${progress(market.trend, '', `${content.name} trend`)}</div><div><dt>Crowd</dt><dd>${competitionLabel(market.competition)}</dd>${progress(market.competition, 'pink', `${content.name} competition`)}</div><div><dt>Interest</dt><dd>${interestLabel(market.interest)}</dd>${progress(market.interest, 'yellow', `${content.name} audience interest`)}</div></dl></article>`;
}

// Selectable video card (choice).
export function renderContentCard(key, { pivot = false } = {}) {
  const content = GAME_CONFIG.content[key];
  const fit = GAME_CONFIG.creators[gameState.creatorType].fit[key];
  const selected = !pivot && gameState.currentContent === key;
  return `<button class="content-card choice ${content.color}" type="button" data-action="${pivot ? 'select-pivot' : 'select-content'}" data-key="${key}" aria-pressed="${selected}"><span class="content-card-icon">${icon(content.icon)}</span><span class="content-card-body"><span class="content-card-heading"><h2>${content.name}</h2>${mark(selected)}</span><span class="fit-line"><span>Your fit</span>${badge(fitLabel(fit), fit >= GAME_CONFIG.presentation.fitLabels[0].min ? 'green' : fit >= GAME_CONFIG.presentation.fitLabels[1].min ? 'blue' : '')}<strong>${fit}</strong></span>${progress(fit, 'purple', `${content.name} creator fit`)}</span></button>`;
}

// Market (left, read only) and video choice (right) side by side, one lane per row.
function renderPlan() {
  const market = getMarket();
  const chosen = gameState.currentContent ? GAME_CONFIG.content[gameState.currentContent] : null;
  return `${intro(`DAY ${gameState.currentRound} · PLAN`, 'What will you post today?', '', badge(`${icon(gameState.creatorType === 'knowledge' ? 'book' : gameState.creatorType === 'lifestyle' ? 'camera' : 'spark')} ${GAME_CONFIG.creators[gameState.creatorType].name}`, 'purple'))}
    <section class="plan-board" aria-label="Today’s market and your video choice">
      <div class="plan-head"><span class="info-tag">${icon('book')} Today’s market</span><span class="pick-tag">PICK ONE VIDEO</span></div>
      <div class="plan-rows stagger">${Object.keys(GAME_CONFIG.content).map(key => `<div class="plan-row">${renderTrendCard(key, market[key])}${renderContentCard(key)}</div>`).join('')}</div>
    </section>
    <div class="screen-actions"><details class="more plan-help"><summary>How do these numbers work?</summary><p>Trend and interest raise views. A big crowd means more competition. Your fit helps views and keeps followers.</p></details>${chosen ? '' : '<span class="hint">Pick a video to continue.</span>'}${button(`${icon('play')} ${chosen ? `PUBLISH ${chosen.shortName.toUpperCase()}` : 'PUBLISH'}`, 'publish', 'primary', !gameState.currentContent)}</div>`;
}

export const renderTrends = renderPlan;
export const renderContent = renderPlan;
