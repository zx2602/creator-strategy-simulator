import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { icon, money, badge, art, progress, button, intro, scoreLabel, fitLabel } from '../../shared/ui.js';
import { getMarket } from './logic.js';

const trendLabel = value => scoreLabel(value, GAME_CONFIG.presentation.trendLabels);
const competitionLabel = value => scoreLabel(value, GAME_CONFIG.presentation.competitionLabels);
const interestLabel = value => scoreLabel(value, GAME_CONFIG.presentation.interestLabels);

export function renderCreator() {
  return `${intro('NEW CAREER / CHOOSE YOUR CHARACTER', 'Every creator starts somewhere.', `Same little studio. Same ${money(GAME_CONFIG.initial.budget)}. A different way to make your mark.`, badge('YOUR FIRST BIG CHOICE', 'yellow'))}
    <div class="creator-grid">${Object.entries(GAME_CONFIG.creators).map(([key, creator]) => `<button type="button" class="creator-card selectable ${creator.color}" data-action="select-creator" data-key="${key}" aria-pressed="${gameState.creatorType === key}">
      <div class="creator-art">${art(key)}<span class="selection-mark" aria-hidden="true">${gameState.creatorType === key ? '✓' : ''}</span><span class="character-label">${creator.label}</span></div>
      <div class="creator-info"><h2>${creator.name}</h2><p>${creator.description}</p><dl class="star-stats">${Object.entries(creator.stars).map(([label, stars]) => `<div><dt>${label}</dt><dd aria-label="${stars} out of 5"><span>${'★'.repeat(stars)}</span><i>${'★'.repeat(5 - stars)}</i></dd></div>`).join('')}</dl><div class="best-fit">${icon('spark')} BEST FIT <strong>${creator.bestFit}</strong></div></div>
    </button>`).join('')}</div>
    <div class="screen-actions"><p class="hint">${icon('coin')} Every creator begins with <strong>${money(GAME_CONFIG.initial.budget)}</strong>, zero followers, and a fresh start. Risk stars show exposure to backlash.</p>${button('LET’S DO THIS', 'confirm-creator', 'primary', !gameState.creatorType)}</div>`;
}

export function renderTrendCard(key, market) {
  const content = GAME_CONFIG.content[key];
  return `<article class="trend-card ${content.color}"><div class="trend-card-top">${icon(content.icon)}<span class="eyebrow">${content.shortName}</span></div><h3>${content.name}</h3><div class="trend-status">${trendLabel(market.trend)}</div>
    <dl class="market-stats"><div><dt>Trend</dt><dd>${market.trend}<span>/100</span></dd></div></dl>${progress(market.trend, '', `${content.name} trend`)}
    <dl class="market-stats"><div><dt>Competition</dt><dd>${competitionLabel(market.competition)}</dd></div></dl>${progress(market.competition, 'purple', `${content.name} competition`)}
    <dl class="market-stats"><div><dt>Audience interest</dt><dd>${interestLabel(market.interest)}</dd></div></dl>${progress(market.interest, 'yellow', `${content.name} audience interest`)}
  </article>`;
}

export function renderTrends() {
  const headlines = ['Everyone’s watching. What will you make?', 'A new day. A shifting conversation.', 'One last day to make your mark.'];
  return `${intro(`DAY ${gameState.currentRound} / THE TREND BRIEF`, 'A little intel goes a long way.', 'The market is moving. Find an opportunity that fits your kind of creator.', badge('FICTIONAL MARKET', 'green'))}
    <section class="newspaper panel" aria-label="Creator market newspaper"><div class="newspaper-masthead"><span>THE DAILY<br>CREATOR EDITION</span><h2>The Creator Chronicle</h2><span>DAY ${gameState.currentRound} OF ${GAME_CONFIG.rounds}<br>YOUR STUDIO COPY</span></div><div class="newspaper-headline"><span class="eyebrow">TODAY’S MARKET PULSE</span><h3>${headlines[gameState.currentRound - 1]}</h3><p>A surging trend brings attention. Competition decides how crowded the room feels.</p></div><div class="trend-grid">${Object.entries(getMarket()).map(([key, values]) => renderTrendCard(key, values)).join('')}</div><div class="newspaper-foot">EDITOR’S NOTE <span>The biggest trend isn’t always your best fit. A loyal audience starts with content that feels like you.</span></div></section>
    <div class="screen-actions"><span class="hint">${icon('book')} Keep your creator’s strengths in mind. You’ll see your content fit next.</span>${button('FIND MY CONTENT LANE', 'to-content')}</div>`;
}

export function renderContentCard(key, { pivot = false } = {}) {
  const content = GAME_CONFIG.content[key];
  const market = getMarket()[key];
  const fit = GAME_CONFIG.creators[gameState.creatorType].fit[key];
  return `<button class="content-card selectable ${content.color}" type="button" data-action="${pivot ? 'select-pivot' : 'select-content'}" data-key="${key}" aria-pressed="${!pivot && gameState.currentContent === key}"><div class="content-card-icon">${icon(content.icon)}</div><div class="content-card-body"><div class="content-card-heading"><h2>${content.name}</h2><span class="selection-mark" aria-hidden="true">${!pivot && gameState.currentContent === key ? '✓' : ''}</span></div><p>${content.description}</p><div class="content-tags">${badge(fitLabel(fit), fit >= GAME_CONFIG.presentation.fitLabels[0].min ? 'green' : '')}${badge(trendLabel(market.trend), 'blue')}</div><div class="fit-line"><span>YOUR CREATOR FIT</span><strong>${fit}<small> / 100</small></strong></div>${progress(fit, '', `${content.name} creator fit`)}</div></button>`;
}

export function renderContent() {
  return `${intro(`DAY ${gameState.currentRound} / YOUR NEXT POST`, 'What’s your story today?', 'Match your strengths with the moment. Pick one lane for your next video.', badge(GAME_CONFIG.creators[gameState.creatorType].name, GAME_CONFIG.creators[gameState.creatorType].color))}
    <div class="content-grid">${Object.keys(GAME_CONFIG.content).map(key => renderContentCard(key)).join('')}</div>
    <div class="tip-strip">${icon('bulb')}<p><strong>A good fit has staying power.</strong> High reach and a loyal audience are different kinds of success.</p></div>
    <div class="screen-actions">${button('REVISIT THE BRIEF', 'to-trends', '')}${button(`${icon('play')} PUBLISH MY VIDEO`, 'publish', 'primary', !gameState.currentContent)}</div>`;
}
