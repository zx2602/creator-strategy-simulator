import { GAME_CONFIG } from './config.js';
import { gameState } from './state.js';
import { getMarket, getPrototypeWrapped, canOperate } from './engine.js';

const icons = {
  play: '<path d="M7 3h3v3h3v3h3v3h3v3h-3v3h-3v3H7z"/>',
  camera: '<path d="M7 3h10v3h5v15H2V6h5zm2 5v2H7v7h2v2h6v-2h2v-7h-2V8zm1 3h4v5h-4z"/>',
  book: '<path d="M2 4h8l2 2 2-2h8v16h-8l-2 2-2-2H2zm3 3v10h5V8zm9 1v9h5V7z"/>',
  spark: '<path d="M10 1h4v6h3v3h6v4h-6v3h-3v6h-4v-6H7v-3H1v-4h6V7h3z"/>',
  flower: '<path d="M9 2h6v5h5v6h-5v5H9v-5H4V7h5zm1 7v3h4V9zm1 10h3v5h-3z"/>',
  coin: '<path d="M7 2h10v3h4v14h-4v3H7v-3H3V5h4zm2 3v3H7v8h3v3h5v-3h2v-3h-5v-2h5V8h-3V5z"/>',
  eye: '<path d="M6 5h12v3h3v3h3v3h-3v3h-3v3H6v-3H3v-3H0v-3h3V8h3zm3 3v9h6V8z"/>',
  people: '<path d="M5 2h6v7H5zM2 11h12v11H2zM15 5h5v6h-5zm1 8h7v9h-7z"/>',
  heart: '<path d="M2 4h7v3h6V4h7v3h2v8h-3v3h-3v3h-3v3H9v-3H6v-3H3v-3H0V7h2z"/>',
  calendar: '<path d="M5 1h3v4h8V1h3v4h4v18H1V5h4zm-1 10v9h16v-9zm3 2h4v4H7z"/>',
  bulb: '<path d="M7 1h10v3h4v9h-4v5H7v-5H3V4h4zm2 4v7h6V5zM8 20h8v3H8z"/>',
  megaphone: '<path d="M18 2h4v18h-4v-3h-6v-3H7v7H3v-9H0V6h12V4h6z"/>',
  tools: '<path d="M2 1h5v6h5V1h5v10h-4v12H6V11H2zm17 13h4v9h-4z"/>',
  pivot: '<path d="M10 1h4v6h6v4H9V7H5v12h8v4H1V3h9zm7 14h6v8h-4v-4h-6v-4z"/>',
  plant: '<path d="M1 3h7v3h3v5H4V8H1zm15 2h7v6h-3v3h-6V8h2zM10 12h4v6h5v4H6v-4h4z"/>',
  trophy: '<path d="M4 2h16v3h4v9h-6v3h-4v4h5v3H5v-3h5v-4H6v-3H0V5h4zm0 6H3v3h3zm16 0h-2v3h3V8z"/>',
  mail: '<path d="M1 4h22v17H1zm3 3v3h3v3h3v3h4v-3h3v-3h3V7h-3v3h-3v3h-4v-3H7V7z"/>',
  chat: '<path d="M1 2h22v16H10v3H6v3H2V2zm4 4v8h14V6zm3 2h3v3H8zm6 0h3v3h-3z"/>',
  check: '<path d="M18 3h5v5h-4v4h-4v4h-4v5H6v-5H2v-5h5v4h3v-4h4V7h4z"/>',
};

export const icon = (name, extraClass = '') => `<svg class="pixel-icon ${extraClass}" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${icons[name] ?? icons.spark}</svg>`;
export const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const number = value => new Intl.NumberFormat('en-US').format(value);
export const compact = value => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
export const money = value => `$${number(value)}`;
const dots = '<span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
const badge = (text, color = '') => `<span class="badge ${color}">${text}</span>`;
const art = (key, className = '') => `<img class="pixel-art ${className}" src="assets/characters/${key}.svg" alt="Original pixel portrait of the ${GAME_CONFIG.creators[key].name}">`;
const progress = (value, color = '', label = '') => `<div class="meter ${color}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>`;
const button = (text, action, className = 'primary', disabled = false) => `<button type="button" class="pixel-button ${className}" data-action="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const trendLabel = n => n >= 85 ? 'Surging ↑↑' : n >= 75 ? 'Rising ↑' : n >= 65 ? 'Stable →' : 'Cooling ↓';
const competitionLabel = n => n >= 80 ? 'Very high' : n >= 65 ? 'High' : n >= 45 ? 'Medium' : 'Low';
const interestLabel = n => n >= 85 ? 'Very high' : n >= 75 ? 'High' : n >= 65 ? 'Medium' : 'Low';
const fitLabel = n => n >= 90 ? 'Natural fit' : n >= 75 ? 'Good fit' : n >= 65 ? 'Room to grow' : 'A new challenge';

export function updateHUD() {
  const host = document.querySelector('#hud');
  host.hidden = !gameState.creatorType || ['start', 'creator'].includes(gameState.phase);
  if (host.hidden) return;
  const cells = [
    ['calendar', 'Your career', `DAY ${gameState.currentRound} / ${GAME_CONFIG.rounds}`],
    ['coin', 'Budget', money(gameState.budget)],
    ['eye', 'Total views', compact(gameState.totalViews)],
    ['people', 'Followers', compact(gameState.followers)],
    ['heart', 'Sentiment', `${gameState.sentiment} / 100`],
  ];
  host.innerHTML = `<aside class="hud" aria-label="Your creator stats">${cells.map(([symbol, label, value]) => `<div class="hud-stat">${icon(symbol)}<label>${label}</label><strong>${value}</strong></div>`).join('')}</aside>`;
}

function stepTrack() {
  if (['start', 'creator', 'wrapped'].includes(gameState.phase)) return '';
  const phases = ['trends', 'content', 'performance', 'operation'];
  const labels = ['Read the market', 'Make content', 'First results', 'Your next move'];
  const index = phases.indexOf(gameState.phase);
  return `<nav class="step-track" aria-label="Round progress">${phases.map((phase, i) => `${i ? '<span class="step-line" aria-hidden="true"></span>' : ''}<span class="step ${i === index ? 'active' : i < index ? 'done' : ''}" ${i === index ? 'aria-current="step"' : ''}>${labels[i]}</span>`).join('')}</nav>`;
}

function intro(kicker, title, description, tag = '') {
  return `<div class="screen-intro"><div><p class="eyebrow">${kicker}</p><h1>${title}</h1><p>${description}</p></div>${tag}</div>`;
}

export function renderStat(label, value, caption = '') {
  return `<div class="stat-card"><label>${label}</label><strong>${value}</strong>${caption ? `<small>${caption}</small>` : ''}</div>`;
}

function renderStart() {
  return `<section class="home-screen" aria-label="Welcome to Creator Life">
    <div class="home-topline"><span class="eyebrow">WELCOME TO YOUR NEXT CHAPTER</span><span class="save-label">${icon('spark')} NEW GAME. YOUR RULES.</span></div>
    <div class="hero panel">
      <div class="hero-copy">
        <div class="hero-kicker"><span></span>A COZY CREATOR STRATEGY SIM</div>
        <h1 class="hero-title">CREATOR<br><em>LIFE</em><span class="title-spark">✦</span></h1>
        <p class="hero-tagline">Small studio.<br>Big possibilities.</p>
        <p class="hero-description">Turn a little creativity into your own kind of success. Read the trends, make your next move, and see where your story goes.</p>
        <div class="hero-cta">${button(`${icon('play')} START YOUR CAREER`, 'start')}<span>No followers. No problem.</span></div>
        <div class="starter-stats"><span><strong>3</strong> career days</span><span><strong>4</strong> content lanes</span><span><strong>$500</strong> to begin</span></div>
      </div>
      <div class="hero-world"><img src="assets/backgrounds/studio.svg" class="pixel-art studio-scene" alt="An original pixel art creator studio: a sunny city window, cozy desk, camera, plants, and a sleeping cat."><div class="world-note"><span class="note-pin"></span><span>EVERY BIG STORY<br>STARTS SOMEWHERE.</span>${icon('heart')}</div><div class="world-caption">${icon('plant')} YOUR FIRST STUDIO <span>EST. TODAY</span></div></div>
    </div>
    <div class="home-features">
      <div class="feature-card"><div class="feature-icon pink">${icon('camera')}</div><div><h2>FIND YOUR LANE</h2><p>Three creator identities.<br>A story only you can make.</p></div></div>
      <div class="feature-card"><div class="feature-icon yellow">${icon('bulb')}</div><div><h2>MAKE YOUR MOVE</h2><p>Chase a trend or trust your gut.<br>Every choice has a trade-off.</p></div></div>
      <div class="feature-card"><div class="feature-icon green">${icon('trophy')}</div><div><h2>DEFINE SUCCESS</h2><p>Views aren’t the whole story.<br>Discover your Creator Wrapped.</p></div></div>
    </div>
    <div class="home-bottom"><span>${icon('heart')} A SMALL GAME ABOUT BIG CREATOR CHOICES</span><span>PHASE 1 · INTERACTIVE VISUAL PROTOTYPE</span></div>
  </section>`;
}

function renderCreator() {
  return `${intro('NEW CAREER / CHOOSE YOUR CHARACTER', 'Every creator starts somewhere.', 'Same little studio. Same $500. A different way to make your mark.', badge('YOUR FIRST BIG CHOICE', 'yellow'))}
    <div class="creator-grid">${Object.entries(GAME_CONFIG.creators).map(([key, creator]) => `<button type="button" class="creator-card selectable ${creator.color}" data-action="select-creator" data-key="${key}" aria-pressed="${gameState.creatorType === key}">
      <div class="creator-art">${art(key)}<span class="selection-mark" aria-hidden="true">${gameState.creatorType === key ? '✓' : ''}</span><span class="character-label">${creator.label}</span></div>
      <div class="creator-info"><h2>${creator.name}</h2><p>${creator.description}</p><dl class="star-stats">${Object.entries(creator.stars).map(([label, stars]) => `<div><dt>${label}</dt><dd aria-label="${stars} out of 5"><span>${'★'.repeat(stars)}</span><i>${'★'.repeat(5 - stars)}</i></dd></div>`).join('')}</dl><div class="best-fit">${icon('spark')} BEST FIT <strong>${creator.bestFit}</strong></div></div>
    </button>`).join('')}</div>
    <div class="screen-actions"><p class="hint">${icon('coin')} Every creator begins with <strong>$500</strong>, zero followers, and a fresh start. Risk stars show exposure to backlash.</p>${button('LET’S DO THIS', 'confirm-creator', 'primary', !gameState.creatorType)}</div>`;
}

export function renderTrendCard(key, market) {
  const content = GAME_CONFIG.content[key];
  return `<article class="trend-card ${content.color}"><div class="trend-card-top">${icon(content.icon)}<span class="eyebrow">${content.shortName}</span></div><h3>${content.name}</h3><div class="trend-status">${trendLabel(market.trend)}</div>
    <dl class="market-stats"><div><dt>Trend</dt><dd>${market.trend}<span>/100</span></dd></div></dl>${progress(market.trend, '', `${content.name} trend`)}
    <dl class="market-stats"><div><dt>Competition</dt><dd>${competitionLabel(market.competition)}</dd></div></dl>${progress(market.competition, 'purple', `${content.name} competition`)}
    <dl class="market-stats"><div><dt>Audience interest</dt><dd>${interestLabel(market.interest)}</dd></div></dl>${progress(market.interest, 'yellow', `${content.name} audience interest`)}
  </article>`;
}

function renderTrends() {
  const headlines = ['Everyone’s watching. What will you make?', 'A new day. A shifting conversation.', 'One last day to make your mark.'];
  return `${intro(`DAY ${gameState.currentRound} / THE TREND BRIEF`, 'A little intel goes a long way.', 'The market is moving. Find an opportunity that fits your kind of creator.', badge('FICTIONAL MARKET', 'green'))}
    <section class="newspaper panel" aria-label="Creator market newspaper"><div class="newspaper-masthead"><span>THE DAILY<br>CREATOR EDITION</span><h2>The Creator Chronicle</h2><span>DAY ${gameState.currentRound} OF 3<br>YOUR STUDIO COPY</span></div><div class="newspaper-headline"><span class="eyebrow">TODAY’S MARKET PULSE</span><h3>${headlines[gameState.currentRound - 1]}</h3><p>A surging trend brings attention. Competition decides how crowded the room feels.</p></div><div class="trend-grid">${Object.entries(getMarket()).map(([key, values]) => renderTrendCard(key, values)).join('')}</div><div class="newspaper-foot">EDITOR’S NOTE <span>The biggest trend isn’t always your best fit. A loyal audience starts with content that feels like you.</span></div></section>
    <div class="screen-actions"><span class="hint">${icon('book')} Keep your creator’s strengths in mind. You’ll see your content fit next.</span>${button('FIND MY CONTENT LANE', 'to-content')}</div>`;
}

export function renderContentCard(key, { pivot = false } = {}) {
  const content = GAME_CONFIG.content[key];
  const market = getMarket()[key];
  const fit = GAME_CONFIG.creators[gameState.creatorType].fit[key];
  return `<button class="content-card selectable ${content.color}" type="button" data-action="${pivot ? 'select-pivot' : 'select-content'}" data-key="${key}" aria-pressed="${!pivot && gameState.currentContent === key}"><div class="content-card-icon">${icon(content.icon)}</div><div class="content-card-body"><div class="content-card-heading"><h2>${content.name}</h2><span class="selection-mark" aria-hidden="true">${!pivot && gameState.currentContent === key ? '✓' : ''}</span></div><p>${content.description}</p><div class="content-tags">${badge(fitLabel(fit), fit >= 90 ? 'green' : '')}${badge(trendLabel(market.trend), 'blue')}</div><div class="fit-line"><span>YOUR CREATOR FIT</span><strong>${fit}<small> / 100</small></strong></div>${progress(fit, '', `${content.name} creator fit`)}</div></button>`;
}

function renderContent() {
  return `${intro(`DAY ${gameState.currentRound} / YOUR NEXT POST`, 'What’s your story today?', 'Match your strengths with the moment. Pick one lane for your next video.', badge(GAME_CONFIG.creators[gameState.creatorType].name, GAME_CONFIG.creators[gameState.creatorType].color))}
    <div class="content-grid">${Object.keys(GAME_CONFIG.content).map(key => renderContentCard(key)).join('')}</div>
    <div class="tip-strip">${icon('bulb')}<p><strong>A good fit has staying power.</strong> High reach and a loyal audience are different kinds of success.</p></div>
    <div class="screen-actions">${button('REVISIT THE BRIEF', 'to-trends', '')}${button(`${icon('play')} PUBLISH MY VIDEO`, 'publish', 'primary', !gameState.currentContent)}</div>`;
}

function renderPerformance() {
  const perf = gameState.currentPerformance;
  const content = GAME_CONFIG.content[gameState.currentContent];
  return `${intro(`DAY ${gameState.currentRound} / THE FIRST RESULTS`, 'You put yourself out there.', 'Your video is live. Let’s see who found their way to your little corner of the internet.', badge('SAMPLE ORGANIC RESULT', 'yellow'))}
    <section class="performance-panel panel"><div class="panel-bar"><span>STUDIO / LIVE POST</span>${dots}</div><div class="performance-layout"><div class="video-preview ${content.color}"><div class="pixel-phone"><div class="phone-notch"></div>${art(gameState.creatorType)}<span class="phone-label">${content.shortName.toUpperCase()} DIARIES</span><span class="phone-play">${icon('play')}</span></div><span class="badge">${icon(content.icon)} ${content.name}</span></div><div class="performance-copy"><span class="badge green">${icon('spark')} ${perf.label.toUpperCase()}</span><h2>A little spark.<br>A promising start.</h2><p>People are finding your video organically. Now you get to decide what happens next.</p><div class="performance-stats">${renderStat('Organic views', number(perf.organicViews), 'No paid promotion')}${renderStat('New followers', `+${number(perf.followers)}`, 'A few new familiar faces')}</div><p class="prototype-note">PHASE 1 SAMPLE · Deterministic preview values. The full V1 performance score and randomness arrive in Phase 2.</p></div></div></section>
    <div class="screen-actions"><span class="hint">${icon('coin')} You haven’t spent a thing yet. Your next choice is an operating decision.</span>${button('MAKE MY NEXT MOVE', 'to-operation')}</div>`;
}

function renderOperation() {
  const options = [
    { key: 'promote', icon: 'megaphone', color: 'pink', name: 'Promote', line: 'Give your video a bigger stage.', detail: 'Spend to bring in more reach. Paid attention may convert less deeply.', cost: '$50 / $100 / $150', benefit: 'More exposure' },
    { key: 'optimize', icon: 'tools', color: 'yellow', name: 'Optimize', line: 'Make a good idea even better.', detail: 'Refine the hook, caption, or presentation. Invest in audience connection.', cost: '$40', benefit: `${gameState.optimizationCount} / 2 used on this path` },
    { key: 'pivot', icon: 'pivot', color: 'purple', name: 'Pivot', line: 'A new lane. A fresh beginning.', detail: 'Leave this video to try a new category. A change of direction has a cost.', cost: '$30', benefit: 'Start a different video' },
    { key: 'hold', icon: 'plant', color: 'green', name: 'Hold', line: 'Give it a little room to grow.', detail: 'Let natural traffic do its thing. Save your budget for another day.', cost: 'FREE', benefit: 'Keep your options open' },
  ];
  return `${intro(`DAY ${gameState.currentRound} / THE OPERATING DESK`, 'Your next move matters.', 'One video. Four possible directions. There’s more than one way to grow.', badge(`${GAME_CONFIG.content[gameState.currentContent].name} · LIVE`, 'green'))}
    <div class="current-post"><span>${icon('camera')} YOUR CURRENT VIDEO</span><strong>${compact(gameState.currentPerformance.views)} views</strong><span>Budget available <b>${money(gameState.budget)}</b></span></div>
    <div class="operation-grid">${options.map(option => `<button type="button" class="operation-card ${option.color}" data-action="operation" data-key="${option.key}" ${!canOperate(option.key) ? 'disabled' : ''}><span class="operation-icon">${icon(option.icon)}</span><span class="operation-price">${option.cost}</span><h2>${option.name}</h2><strong>${option.line}</strong><p>${option.detail}</p><span class="operation-benefit">${option.benefit}</span><span class="operation-select">CHOOSE ${option.name.toUpperCase()}</span></button>`).join('')}</div>
    <div class="tip-strip">${icon('bulb')}<p><strong>Attention is only one part of the story.</strong> Think about your budget, community, and the kind of creator you want to become.</p></div>
    <p class="prototype-note operation-note">PHASE 1 · Action costs are active. Reach changes are illustrative; promotion efficiency, optimization score effects, and contextual event probabilities are pending.</p>`;
}

function renderWrapped() {
  const summary = getPrototypeWrapped();
  const creator = GAME_CONFIG.creators[gameState.creatorType];
  return `${intro('YOUR THREE-DAY CREATOR CHAPTER', 'Creator Wrapped', 'A little career, a few big choices, and a story that’s yours.', badge('PHASE 1 CAREER RECORD', 'purple'))}
    <section class="wrapped-sheet panel"><div class="panel-bar"><span>CREATOR RECORD / ${creator.shortName.toUpperCase()} / DAYS 1–3</span>${dots}</div><div class="wrapped-layout"><div class="persona-panel"><span class="eyebrow">YOUR CREATOR TYPE · ILLUSTRATIVE</span><div class="wrapped-portrait">${art(gameState.creatorType)}<span>${icon('plant')}</span></div><h2>${summary.persona.name}</h2><p class="persona-tagline">${summary.persona.subtitle}</p><p class="prototype-note">${summary.persona.description}</p><div class="strengths">${summary.strengths.map(strength => badge(strength, 'green')).join('')}</div></div><div class="wrapped-record"><div class="wrapped-stats">${renderStat('Total views', compact(gameState.totalViews))}${renderStat('Followers gained', number(gameState.followers))}${renderStat('Final budget', money(gameState.budget))}${renderStat('Audience sentiment', `${gameState.sentiment}/100`)}${renderStat('Follower conversion', `${(summary.conversion * 100).toFixed(2)}%`)}${renderStat('Funding efficiency', summary.efficiency === null ? 'No spend' : `${Math.round(summary.efficiency)}`, summary.efficiency === null ? 'Budget preserved' : 'views per $1 spent')}</div><dl class="record-details"><div><dt>Total spent</dt><dd>${money(gameState.totalSpent)}</dd></div><div><dt>Brand revenue / deals</dt><dd>${money(gameState.brandRevenue)} / ${gameState.brandDeals}</dd></div><div><dt>Controversies</dt><dd>${gameState.controversies}</dd></div><div><dt>Best content lane</dt><dd>${summary.bestLane?.name ?? 'Not yet discovered'}</dd></div></dl><p class="prototype-note">Best lane uses average demo views per published video. V1 will use average performance score. Events, earned strengths, and four-persona scoring are not yet active.</p></div></div><div class="career-timeline"><h3>YOUR LITTLE CAREER</h3><div>${[1, 2, 3].map(round => { const posts = gameState.campaignHistory.filter(post => post.round === round); const post = posts.at(-1); return `<article><span>DAY ${round}</span>${icon(GAME_CONFIG.content[post.content].icon)}<strong>${GAME_CONFIG.content[post.content].name}</strong><small>${GAME_CONFIG.actions[post.action]?.name ?? 'Published'} · ${compact(posts.reduce((sum, item) => sum + item.views, 0))} views</small></article>`; }).join('')}</div></div></section>
    <div class="screen-actions"><p class="hint">${icon('heart')} High views, a loyal community, or a healthy budget. What would you try next?</p><div class="wrapped-buttons">${button('SAVE CAREER RECORD', 'export-record', '')}${button('START A NEW CHAPTER', 'restart')}</div></div>`;
}

const screens = { start: renderStart, creator: renderCreator, trends: renderTrends, content: renderContent, performance: renderPerformance, operation: renderOperation, wrapped: renderWrapped };

export function renderScreen({ focus = true } = {}) {
  updateHUD();
  const main = document.querySelector('#main');
  main.innerHTML = stepTrack() + screens[gameState.phase]();
  document.title = `${gameState.phase === 'start' ? 'Creator Life' : { creator: 'Choose Your Creator', trends: 'Trend Brief', content: 'Choose Content', performance: 'First Results', operation: 'Your Next Move', wrapped: 'Creator Wrapped' }[gameState.phase]} · Strategy Simulator`;
  if (focus) { main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
}

let previousFocus;
export function showModal(title, body, { eyebrow = 'CREATOR LIFE / STUDIO DIALOG', closeable = true } = {}) {
  const dialog = document.querySelector('#game-dialog');
  if (!dialog.open) previousFocus = document.activeElement;
  document.querySelector('#dialog-content').innerHTML = `<div class="panel-bar"><span>${eyebrow}</span>${closeable ? '<button type="button" class="dialog-close" data-action="close-modal" aria-label="Close dialog">×</button>' : dots}</div><div class="dialog-body"><h2 id="dialog-title">${title}</h2>${body}</div>`;
  dialog.dataset.closeable = String(closeable);
  if (!dialog.open) dialog.showModal();
  (dialog.querySelector('.dialog-body button:not(:disabled)') ?? dialog.querySelector('button'))?.focus();
}

export function hideModal() {
  document.querySelector('#game-dialog').close();
  if (previousFocus?.isConnected) previousFocus.focus();
}

let toastTimer;
export function showFeedback(message) {
  const toast = document.querySelector('#toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

export function renderOperationDialog(action, { amount = 50, pivotKey = null } = {}) {
  const currentKey = gameState.currentContent;
  const config = GAME_CONFIG.actions[action];
  if (action === 'promote') {
    return showModal('Give it a bigger stage.', `<p>Pick a promotion budget. Strong videos will use paid reach more efficiently in the full game.</p><div class="option-list">${config.tiers.map(tier => `<button type="button" class="option-button" data-action="select-promotion" data-amount="${tier.cost}" aria-pressed="${tier.cost === amount}" ${tier.cost > gameState.budget ? 'disabled' : ''}><strong>${money(tier.cost)}</strong>×${tier.reach.toFixed(2)} reach</button>`).join('')}</div><p class="prototype-note">V1 reach targets shown. This preview applies a simplified reach increase.</p><div class="dialog-actions">${button(`SPEND ${money(amount)} & PROMOTE`, 'confirm-operation')}${button('KEEP THINKING', 'close-modal', '')}</div>`);
  }
  if (action === 'pivot') {
    return showModal('A fresh direction.', `<p>Spend <strong>$30</strong> to stop this video’s growth and try a new content lane.</p><div class="pivot-options">${Object.keys(GAME_CONFIG.content).filter(key => key !== currentKey).map(key => `<button type="button" class="pivot-option" data-action="select-pivot" data-key="${key}" aria-pressed="${pivotKey === key}">${icon(GAME_CONFIG.content[key].icon)}<span>${GAME_CONFIG.content[key].name}</span><span>${fitLabel(GAME_CONFIG.creators[gameState.creatorType].fit[key])}</span></button>`).join('')}</div><p class="prototype-note">Your existing views stay. The new video starts at 75% of its sample organic reach. Optimization resets.</p><div class="dialog-actions">${button('SPEND $30 & PIVOT', 'confirm-operation', 'primary', !pivotKey)}${button('KEEP THINKING', 'close-modal', '')}</div>`);
  }
  const optimize = action === 'optimize';
  showModal(optimize ? 'A little polish goes far.' : 'Let it find its people.', `<div class="dialog-hero-icon">${icon(optimize ? 'tools' : 'plant')}</div><p>${optimize ? 'Spend <strong>$40</strong> to improve your hook, caption, and presentation. Gain sample reach and <strong>+2 sentiment</strong>.' : 'Spend <strong>$0</strong> and let natural traffic keep growing. Your budget stays ready for the next opportunity.'}</p><p class="prototype-note" style="margin-top:16px">${optimize ? `This path has ${2 - gameState.optimizationCount} optimization${2 - gameState.optimizationCount === 1 ? '' : 's'} available. The V1 +8 score bonus is stored for future engine integration.` : 'This preview adds 35% of the sample base views. Contextual event risk is not active.'}</p><div class="dialog-actions">${button(optimize ? 'SPEND $40 & OPTIMIZE' : 'HOLD & SAVE MY BUDGET', 'confirm-operation')}${button('KEEP THINKING', 'close-modal', '')}</div>`);
}

export function showGuide() {
  showModal('Your little creator field guide.', `<p>Three days to explore your own version of creator success.</p><ol class="dialog-list"><li><strong>Pick your creator.</strong> Each identity has different strengths.</li><li><strong>Read the market.</strong> Trends and competition change each day.</li><li><strong>Publish a video.</strong> See an illustrative organic result.</li><li><strong>Make one operating choice.</strong> Promote, optimize, pivot, or hold.</li><li><strong>Open your Wrapped.</strong> Look back at your three-day story.</li></ol><p class="prototype-note">PHASE 1 · Costs and shared state work. Performance uses deterministic samples. Event probabilities, earned strengths, and persona scores are Phase 2 stubs. No account or save is required; refreshing starts over. All values are fictional.</p><div class="dialog-actions">${button('GOT IT', 'close-modal')}${button('PREVIEW A BRAND EVENT', 'preview-brand', '')}${button('PREVIEW BACKLASH', 'preview-backlash', '')}</div>`, { eyebrow: 'THE FIELD GUIDE / PHASE 1' });
}

export function previewEvent(type) {
  const brand = type === 'brand';
  showModal(brand ? 'You’ve got brand mail!' : 'The comments are on fire!', `<div class="dialog-hero-icon">${icon(brand ? 'mail' : 'chat')}</div><p>${brand ? 'A brand noticed your latest video. They’d love to collaborate.' : 'Your latest post is getting attention, but some of the comments are getting heated.'}</p>${brand ? '<p style="margin-top:18px"><strong>Sample offer: $240</strong></p>' : ''}<p class="prototype-note" style="margin-top:18px">DIALOG PREVIEW ONLY · These choices demonstrate the event interface and do not change your career. Trigger probabilities and outcomes are pending.</p><div class="dialog-actions">${brand ? button('ACCEPT', 'preview-response') + button('DECLINE', 'preview-response', '') : button('FIGHT BACK', 'preview-response', 'pink') + button('IGNORE', 'preview-response', '') + button('APOLOGIZE', 'preview-response', 'yellow')}</div>`, { eyebrow: 'EVENT COMPONENT / NON-MUTATING PREVIEW' });
}

export function showOperationResult(result) {
  const last = gameState.currentRound === GAME_CONFIG.rounds;
  showModal('Another chapter in the making.', `<span class="badge green">${GAME_CONFIG.actions[result.action].name.toUpperCase()} COMPLETE</span><div class="result-stats">${renderStat('Additional views', `+${compact(result.views)}`)}${renderStat('New followers', `+${number(result.followers)}`)}${renderStat('Budget left', money(gameState.budget))}</div><p>${result.action === 'hold' ? 'Sometimes giving an idea time is a strategy of its own.' : result.action === 'pivot' ? 'A new lane, a new chance to find your people.' : result.action === 'optimize' ? 'You invested a little care in your content and community.' : 'Your idea reached a few more corners of the internet.'}</p><p class="prototype-note" style="margin-top:14px">Illustrative results. No automatic events are active in Phase 1.</p><div class="dialog-actions">${button(last ? 'OPEN MY CREATOR WRAPPED' : `WAKE UP TO DAY ${gameState.currentRound + 1}`, 'next-round')}</div>`, { closeable: false, eyebrow: `DAY ${gameState.currentRound} / END OF DAY` });
}
