import { GAME_CONFIG } from '../config.js';
import { gameState } from '../state.js';
import { icon, button, money, compact, number, delta, mood, sparkline } from './ui.js';
import { showModal } from './modal.js';
import { dayStart, budgetSeries, dayViews } from './trail.js';

// Trends and content share one planning screen, so a day has three steps.
export function stepTrack() {
  if (['start', 'creator', 'wrapped'].includes(gameState.phase)) return '';
  const steps = [['Plan your post', ['trends', 'content']], ['See results', ['performance']], ['Make one move', ['operation']]];
  const index = steps.findIndex(([, phases]) => phases.includes(gameState.phase));
  return `<nav class="step-track" aria-label="Today’s steps">${steps.map(([label], i) => `${i ? '<span class="step-line" aria-hidden="true"></span>' : ''}<span class="step ${i === index ? 'active' : i < index ? 'done' : ''}" ${i === index ? 'aria-current="step"' : ''}><b>${i < index ? '✓' : i + 1}</b>${label}</span>`).join('')}</nav>`;
}

export function renderStart() {
  return `<section class="home-screen" aria-label="Welcome to Creator Life">
    <div class="hero panel pop-in">
      <div class="hero-copy">
        <span class="hero-kicker">A CREATOR STRATEGY GAME</span>
        <h1 class="hero-title">CREATOR<br><em>LIFE</em><span class="title-spark" aria-hidden="true">✦</span></h1>
        <p class="hero-tagline">${GAME_CONFIG.rounds} days. One creator. Your kind of success.</p>
        <div class="hero-cta">${button(`${icon('play')} START`, 'start')}</div>
        <div class="starter-stats"><span><strong>${GAME_CONFIG.rounds}</strong>days</span><span><strong>${money(GAME_CONFIG.initial.budget)}</strong>budget</span><span><strong>4</strong>endings</span></div>
      </div>
      <div class="hero-world"><img src="assets/backgrounds/studio.svg" class="pixel-art studio-scene" alt="An original pixel art creator studio: a sunny city window, cozy desk, camera, plants, and a sleeping cat."></div>
    </div>
  </section>`;
}

// One idea per card, shown once before the game. The header "How to play" reopens it.
const endings = () => Object.values(GAME_CONFIG.wrapped.personas).map(p => `<span class="badge purple">${p.name}</span>`).join('');
const statTiles = () => [['coin', 'Budget', 'Spend it to grow'], ['eye', 'Views', 'How many saw you'], ['people', 'Followers', 'Who stayed'], ['face-happy', 'Sentiment', 'How they feel']]
  .map(([symbol, label, hint]) => `<div class="tour-stat">${icon(symbol)}<strong>${label}</strong><small>${hint}</small></div>`).join('');
const tour = () => [
  { icon: 'trophy', title: `Become a creator in ${GAME_CONFIG.rounds} days.`, body: `<p>Every choice shapes which creator you become. At the end, <strong>Creator Wrapped</strong> shows one of four endings.</p><div class="tour-row">${endings()}</div>` },
  { icon: 'calendar', title: 'Each day has 3 steps.', body: `<ol class="tour-steps"><li>${icon('book')}<strong>Plan</strong><small>Read the market, pick a video</small></li><li>${icon('eye')}<strong>Results</strong><small>See who watched</small></li><li>${icon('tools')}<strong>Move</strong><small>Promote, polish, switch or wait</small></li></ol>` },
  { icon: 'coin', title: 'Watch your 4 numbers.', body: `<div class="tour-stats">${statTiles()}</div><p>They stay at the top of the screen. <span class="delta up">▲ green</span> means up today, <span class="delta down">▼ red</span> means down.</p>` },
  { icon: 'mail', title: 'Surprises can happen.', body: `<p>After your move, a <strong>brand offer</strong> or a <strong>comment storm</strong> may appear. Your answer changes your numbers.</p><div class="tour-event"><div><label>Offer</label><strong>$240</strong></div><div><label>Fit</label><strong>Natural</strong></div><div><label>Risk</label><strong>Low</strong></div></div>` },
];
let tourStep = 0;
let tourFromGuide = false;
export function showOnboarding(step = 0, { fromGuide = tourFromGuide } = {}) {
  const cards = tour();
  tourStep = Math.max(0, Math.min(cards.length - 1, step));
  tourFromGuide = fromGuide;
  const card = cards[tourStep];
  const last = tourStep === cards.length - 1;
  const dotsRow = cards.map((_, i) => `<i class="${i === tourStep ? 'on' : ''}"></i>`).join('');
  const next = last
    ? (fromGuide ? button('BACK TO GAME', 'close-modal') : button(`${icon('play')} PICK MY CREATOR`, 'onboard-done'))
    : button('NEXT', 'onboard-next');
  showModal(card.title, `<div class="tour-card" data-step="${tourStep}"><div class="tour-icon">${icon(card.icon)}</div>${card.body}</div>
    <div class="tour-nav"><span class="tour-dots" aria-label="Card ${tourStep + 1} of ${cards.length}">${dotsRow}</span>${tourStep ? button('BACK', 'onboard-back', 'small') : ''}${next}</div>
    ${!last && !fromGuide ? '<button type="button" class="text-button tour-skip" data-action="onboard-done">Skip intro</button>' : ''}`,
  { eyebrow: `HOW TO PLAY · ${tourStep + 1} / ${cards.length}`, closeable: fromGuide });
}
export const onboardingStep = () => tourStep;

export function showGuide() { showOnboarding(0, { fromGuide: true }); }

// Day card: a short pause between days that shows where the career stands.
export function showDayCard() {
  const round = gameState.currentRound;
  const start = dayStart(round);
  const previous = dayStart(round - 1);
  const yesterday = round > 1 ? dayViews(round - 1) : null;
  const before = round > 2 ? dayViews(round - 2) : null;
  const rating = yesterday === null ? '' : yesterday >= 60000 ? 'Huge day' : yesterday >= 25000 ? 'Strong day' : yesterday >= 12000 ? 'Steady day' : 'Quiet day';
  const vs = (key, format) => (previous && start ? delta(start[key] - previous[key], format) : '');
  const tiles = [
    ['Budget', money(gameState.budget), vs('budget', money), sparkline(budgetSeries())],
    [round > 1 ? 'Views yesterday' : 'Views', yesterday === null ? '0' : compact(yesterday), before !== null ? delta(yesterday - before, compact, { suffix: ' vs day before' }) : '', rating ? `<span class="badge blue">${rating}</span>` : ''],
    ['Followers', compact(gameState.followers), vs('followers', compact), ''],
    ['Sentiment', String(gameState.sentiment), vs('sentiment', number), mood(gameState.sentiment)],
  ];
  const headline = round === 1 ? 'Your studio is ready.' : round === GAME_CONFIG.rounds ? 'Last day. Make it count.' : 'A new day in the studio.';
  showModal(headline, `<div class="day-card"><div class="day-flip" aria-hidden="true"><span>DAY</span><strong>${round}</strong><small>of ${GAME_CONFIG.rounds}</small></div>
    <div class="day-tiles">${tiles.map(([label, value, change, extra]) => `<div class="day-tile"><label>${label}</label><strong>${value}</strong><span>${change}</span>${extra ? `<span class="day-extra">${extra}</span>` : ''}</div>`).join('')}</div></div>
    <div class="dialog-actions">${button(`${icon('play')} START DAY ${round}`, 'close-modal')}</div>`,
  { eyebrow: `DAY ${round} / ${GAME_CONFIG.rounds}` });
}

export function showRestartDialog() {
  showModal('Start over?', '<p>This clears your current career.</p><div class="dialog-actions"><button type="button" class="pixel-button primary" data-action="restart-from-dialog">START FRESH</button><button type="button" class="pixel-button" data-action="close-modal">KEEP PLAYING</button></div>');
}
