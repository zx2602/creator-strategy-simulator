import { gameState as state } from './state.js';
import { GAME_CONFIG as config } from './config.js';
import { icon, number, money, button, escapeHTML } from './shared/ui.js';
import { showModal } from './shared/modal.js';
import { getMarket } from './features/creator-market/logic.js';

const artworks = new Set([
  'lifestyle', 'knowledge', 'entertainment', 'v_lifestyle', 'v_study', 'v_comedy', 'v_beauty',
  'ending_viral', 'ending_controversy', 'ending_business', 'ending_sustainable', 'post',
  'budget', 'views', 'followers', 'sentiment', 'trends', 'create', 'inbox',
  'promote', 'optimize', 'pivot', 'hold', 'comment',
]);

// Original, locally hosted pixel illustrations. The same atlas supplies the whole studio.
export function pic(key, className = '') {
  const name = String(key).toLowerCase();
  return `<img class="pic ${className}" src="${new URL('../assets/loft/' + (artworks.has(name) ? name : 'post') + '.webp', import.meta.url).href}" alt="" aria-hidden="true" draggable="false">`;
}
export const logo = '<span class="word">CREATOR<br>LIFE<span class="title-leaf" aria-hidden="true">✦</span></span>';

let reviewedRound = null; // Interaction-only guidance; gameState remains the single career state.
let openMetric = null;
export function resetStudio() { reviewedRound = null; openMetric = null; }
export function start() {
  return `<section class="welcome"><div class="welcome-title"><h1>${logo}</h1><p>Six days to find your own kind of success.</p></div><div class="welcome-actions"><button type="button" class="go" data-action="start">START</button></div></section>`;
}

const shortTraits = {
  lifestyle: 'Everyday storyteller',
  knowledge: 'Curious educator',
  entertainment: 'Born entertainer',
};
export function creator() {
  const selected = config.creators[state.creatorType];
  return `<h1>Pick your style</h1><div class="avatars">${Object.entries(config.creators).map(([key, profile]) =>
    `<button type="button" data-action="select-creator" data-key="${key}" aria-pressed="${state.creatorType === key}">${pic(key)}<strong>${profile.shortName}</strong><small>${shortTraits[key]}</small></button>`).join('')}</div>
    ${selected ? `<div class="creator-fit"><span>Best fit</span><strong>${selected.bestFit}</strong></div><div class="ratings">${Object.entries(selected.stars).map(([label, n]) => `<div><span>${label}</span><b aria-label="${n} out of 5">${'★'.repeat(n)}<i>${'☆'.repeat(5-n)}</i></b></div>`).join('')}</div>` : ''}
    <div class="postActions">${button('LET’S GO', 'confirm-creator', 'primary', !selected)}</div>`;
}

const dock = ['Trends', 'Create', 'Inbox'];
const reviewed = () => reviewedRound === state.currentRound;
const nextAction = () => reviewed() ? 'Create' : 'Trends';
const taskText = () => reviewed() ? 'Choose and publish your video.' : 'Check today’s trends before creating.';
export function room() {
  return `<section class="studio-room" aria-label="Your creator studio"><div class="room-controls"><p id="daily-task" class="daily-task" role="status">${taskText()}</p><nav class="dock" aria-label="Studio actions">${dock.map(key =>
    `<button type="button" data-action="${key}" ${key === nextAction() ? 'class="recommended" aria-describedby="daily-task"' : ''}>${pic(key)}<span>${key}</span></button>`).join('')}</nav></div></section>`;
}
function updateRoomGuide() {
  const task = document.querySelector('#daily-task');
  if (!task) return;
  task.textContent = taskText();
  document.querySelectorAll('.dock button').forEach(el => {
    const next = el.dataset.action === nextAction();
    el.classList.toggle('recommended', next);
    if (next) el.setAttribute('aria-describedby', 'daily-task');
    else el.removeAttribute('aria-describedby');
  });
}

const lanes = () => Object.entries(getMarket());
const metrics = (key, market) => [
  ['Trend', market.trend, 'trend'], ['Fit', config.creators[state.creatorType].fit[key], 'fit'],
  ['Interest', market.interest, 'interest'], ['Competition', market.competition, 'crowd']
];
const meter = ([label, n, tone]) => `<div class="metric ${tone}"><span>${label}</span><i aria-hidden="true"><b style="width:${n}%"></b></i><strong>${n}</strong></div>`;
export function content() {
  const key = state.currentContent;
  return `<div class="headline"><h1>New post</h1><button type="button" class="exit" aria-label="Back to studio" data-action="to-trends">×</button></div>
    <div class="photos">${lanes().map(([id]) => `<button type="button" data-action="select-content" data-key="${id}" aria-pressed="${id === key}">${pic('v_' + id)}<strong>${config.content[id].shortName}</strong></button>`).join('')}</div>
    ${key ? `<section class="content-metrics" aria-label="Market and fit"><div class="meters major">${metrics(key, getMarket()[key]).slice(0,2).map(meter).join('')}</div><div class="meters minor">${metrics(key, getMarket()[key]).slice(2).map(meter).join('')}</div></section>` : ''}
    <div class="postActions">${button('Trends', 'Trends', '')}${button('Publish', 'publish', 'primary', !key)}</div>`;
}
export function trends() {
  reviewedRound = state.currentRound;
  updateRoomGuide();
  const previous = state.currentRound > 1 ? getMarket(state.currentRound - 1) : null;
  const changes = (key, m) => {
    if (!previous) return '';
    const d = m.trend - previous[key].trend;
    return `<small class="trend-change ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲ +' + d : d < 0 ? '▼ ' + Math.abs(d) : '– 0'}</small>`;
  };
  showModal('Today’s trends', `<div class="market-table-wrap"><table class="market-table"><thead><tr><th scope="col">Lane</th><th scope="col" class="important">Trend</th><th scope="col" class="important">Fit</th><th scope="col">Interest</th><th scope="col">Competition</th></tr></thead><tbody>
    ${lanes().map(([key, market]) => `<tr><th scope="row">${config.content[key].shortName}</th>${metrics(key, market).map(([, n, tone], i) => `<td class="${tone} ${i < 2 ? 'important' : ''}"><strong>${n}</strong>${i === 0 ? changes(key, market) : ''}<i style="width:${n}%"></i></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="market-hint">Higher trend, fit and interest help. Higher competition makes growth harder.</p>
    <div class="dialog-actions">${button('Create a post', 'Create')}</div>`, { eyebrow: 'MARKET BRIEF' });
}
export function inbox() {
  const entries = state.eventHistory.slice().reverse();
  showModal('Inbox', entries.length ? `<div class="message-list">${entries.map(event => `<article>${pic(event.type === 'brand' ? 'inbox' : 'comment')}<div><small>Day ${event.round}</small><strong>${escapeHTML(event.brandName || 'Comment storm')}</strong><span>${escapeHTML(event.response)}</span></div></article>`).join('')}</div>` : '<p>No messages yet. Offers and comments arrive after your daily move.</p>', { eyebrow: 'MESSAGES' });
}

const metricData = () => [
  { key: 'budget', label: 'Budget', value: money(state.budget), detail: 'Available to spend' },
  { key: 'views', label: 'Views', value: number(state.totalViews), detail: 'Career total' },
  { key: 'followers', label: 'Followers', value: number(state.followers), detail: 'Your audience' },
  { key: 'sentiment', label: 'Sentiment', value: state.sentiment + ' / 100', detail: 'Audience trust' },
];
export function hud() {
  const el = document.querySelector('#hud');
  el.hidden = ['creator', 'start'].includes(state.phase);
  openMetric = null;
  el.innerHTML = el.hidden ? '' : `<div class="calendar-card" aria-label="Day ${state.currentRound} of ${config.rounds}"><div class="calendar-rings" aria-hidden="true"><i></i><i></i></div><span>DAY</span><strong>${state.currentRound}</strong><small>OF ${config.rounds}</small></div>
    <aside class="metric-rail" aria-label="Career stats">${metricData().map(({key,label}) => `<button type="button" class="metric-button" data-action="metric" data-key="${key}" aria-label="${label}" title="${label}" aria-controls="metric-popover" aria-expanded="false">${pic(key)}<span class="metric-tooltip" aria-hidden="true">${label}</span></button>`).join('')}<div class="metric-popover" id="metric-popover" hidden role="status"></div></aside>`;
}
export function closeMetric() {
  if (!openMetric) return;
  const popover = document.querySelector('#metric-popover');
  if (popover) { popover.hidden = true; popover.innerHTML = ''; }
  document.querySelectorAll('.metric-button').forEach(el => el.setAttribute('aria-expanded', 'false'));
  openMetric = null;
}
export function toggleMetric(key) {
  if (openMetric === key) { closeMetric(); return; }
  const item = metricData().find(m => m.key === key);
  if (!item) return;
  closeMetric();
  openMetric = key;
  const popover = document.querySelector('#metric-popover');
  popover.innerHTML = `<div class="metric-popover-title"><span>${item.label}</span><button type="button" data-action="close-metric" aria-label="Close ${item.label}">×</button></div><strong>${item.value}</strong><small>${item.detail}</small>`;
  popover.hidden = false;
  document.querySelector(`.metric-button[data-key="${key}"]`)?.setAttribute('aria-expanded', 'true');
}
// Compatibility export for the older feature lab. The live studio has individual buttons only.
export function stats() { toggleMetric('budget'); }
