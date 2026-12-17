import { GAME_CONFIG } from '../../config.js';
import { gameState, resetGame } from '../../state.js';
import { createEventsController } from './controller.js';
import { getBrandEligibility, getBacklashEligibility, applyNextRoundPenalty } from './logic.js';
import { advanceRound, chooseContent, publishContent, applyOperation } from '../operations/logic.js';
import { renderStat, number, money, escapeHTML } from '../../shared/ui.js';

let plannedDraws = [];
let checkpointFinished = false;
const status = message => { document.querySelector('#status').textContent = message; };
const percent = probability => `${(probability * 100).toFixed(1)}%`;

function render() {
  document.querySelector('#stats').innerHTML = [
    renderStat('Round', gameState.currentRound), renderStat('Total views', number(gameState.totalViews)),
    renderStat('Budget', money(gameState.budget)), renderStat('Sentiment', gameState.sentiment),
    renderStat('Brand deals', gameState.brandDeals), renderStat('Controversies', gameState.controversies),
  ].join('');
  document.querySelector('#event-log').innerHTML = gameState.eventHistory.length
    ? gameState.eventHistory.map(record => `<li>Round ${record.round}: ${escapeHTML(record.brandName ?? 'Content controversy')} — ${escapeHTML(record.response)}${record.fixture ? ' (sample earlier decision)' : ''}</li>`).join('')
    : '<li>No decisions yet.</li>';
  document.querySelector('#records').textContent = JSON.stringify(gameState.eventHistory, null, 2);
  document.querySelector('#next').disabled = !checkpointFinished || gameState.currentRound >= GAME_CONFIG.rounds;
}

const controller = createEventsController({
  rng: () => plannedDraws.length ? plannedDraws.shift() : Math.random(),
  renderScreen: render,
  onComplete() {
    checkpointFinished = true;
    status(gameState.currentRound === GAME_CONFIG.rounds ? 'Final checkpoint complete. Try another scenario to compare your choices.'
      : 'Checkpoint complete. You can continue to the next round or try another scenario.');
    render();
  },
});

// Test fixtures are intentionally confined to this standalone page.
function seedScenario(scenario) {
  controller.reset(); resetGame(); checkpointFinished = false;
  const round = scenario === 'late' ? 3 : ['content', 'sponsor'].includes(scenario) ? 2 : 1;
  const views = scenario === 'locked' ? 24999 : 60000;
  const content = scenario === 'content' || scenario === 'late' ? 'comedy' : 'lifestyle';
  Object.assign(gameState, { creatorType: 'lifestyle', currentContent: content, contentPath: content,
    currentRound: round, phase: 'operation', totalViews: views, followers: 1000,
    currentPerformance: { round, content, views, organicViews: views, baseViews: views, followers: 1000,
      performanceScore: 70, label: 'Good Start', isPrototype: false },
    lastOperation: { action: 'hold', cost: 0, round, isPrototype: false } });
  gameState.campaignHistory.push({ ...gameState.currentPerformance, action: 'hold', trend: 80 });
  if (scenario === 'sponsor') {
    gameState.brandRevenue = 160; gameState.budget += 160; gameState.brandDeals = 1;
    gameState.eventHistory.push({ id: 'r1-brand', type: 'brand', round: 1, content: 'lifestyle', brandId: 'mega-quest',
      brandName: 'MegaQuest', fit: 'low', offer: 160, response: 'accept', fixture: true,
      effects: { budget: 160, brandRevenue: 160, brandDeals: 1, sentiment: -4 } });
    gameState.sentiment -= 4;
  }
}

function showChances() {
  const brand = getBrandEligibility();
  const backlash = getBacklashEligibility();
  document.querySelector('#chances').textContent = `Actual chances before this checkpoint: Brand ${percent(brand.chance)} · Content backlash ${percent(backlash.contentChance)} · Sponsored backlash ${percent(backlash.brandChance)}.`;
}

document.querySelector('#run').addEventListener('click', () => {
  try {
    const scenario = document.querySelector('#scenario').value;
    const fit = { high: 0.1, medium: 0.7, low: 0.95 }[document.querySelector('#fit').value];
    seedScenario(scenario);
    const samples = { locked: [], brand: [0, fit, 0], content: [0.99, 0], sponsor: [0.99, 0.99, 0], late: [0, fit, 0, 0] };
    plannedDraws = document.querySelector('#mode').value === 'guided' ? samples[scenario] : [];
    render(); showChances(); controller.start();
    if (scenario === 'locked') status('Brands locked: 24,999 total views is below the 25,000-view threshold. More budget or sentiment does not unlock invitations.');
  } catch (error) { status(error.message); }
});

document.querySelector('#next').addEventListener('click', () => {
  if (!checkpointFinished) return;
  try {
    if (!advanceRound()) return;
    checkpointFinished = false; plannedDraws = [];
    chooseContent(gameState.currentContent); publishContent(); applyNextRoundPenalty(); applyOperation('hold');
    render(); showChances(); controller.start();
  } catch (error) { status(error.message); }
});

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled) return;
  try { controller.actions[target.dataset.action]?.(); }
  catch (error) { status(error.message); }
});
document.querySelector('#game-dialog').addEventListener('cancel', event => {
  if (event.currentTarget.dataset.closeable === 'false') event.preventDefault();
});
render();
