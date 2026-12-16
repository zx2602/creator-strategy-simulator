import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { icon, number, compact, money, badge, art, button, intro, renderStat, progress } from '../../shared/ui.js';
import { getWrappedSummary } from './logic.js';

const personaIcon = { viral: 'spark', controversy: 'chat', business: 'coin', sustainable: 'plant' };

function renderPersonaScores(persona) {
  return `<ol class="persona-scores" aria-label="All four creator type scores">${persona.scores.map(entry => `<li class="${entry.key === persona.key ? 'winner' : ''}"><span>${entry.key === persona.key ? '★ ' : ''}${entry.name}</span><strong>${Math.round(entry.score)} <small class="${entry.lead >= 0 ? 'up' : 'down'}">${entry.lead >= 0 ? '▲ +' : '▼ −'}${Math.abs(Math.round(entry.lead))} vs typical</small></strong>${progress(Math.max(0, Math.min(100, Math.round(entry.score))), entry.key === persona.key ? 'purple' : 'yellow', `${entry.name} score`)}</li>`).join('')}</ol>`;
}

function renderBestLane(lane) {
  if (!lane) return 'Not yet discovered';
  return lane.basis === 'score' ? `${lane.name} · avg score ${Math.round(lane.average)}` : lane.name;
}

export function renderWrapped() {
  const summary = getWrappedSummary();
  const { persona } = summary;
  const creator = GAME_CONFIG.creators[gameState.creatorType];
  const strengths = summary.strengths.map(strength => badge(strength.name, 'green')).join('');
  const days = Array.from({ length: GAME_CONFIG.rounds }, (_, index) => index + 1).map(round => {
    const posts = gameState.campaignHistory.filter(post => post.round === round);
    const post = posts.at(-1);
    if (!post) return '';
    return `<article><span>DAY ${round}</span>${icon(GAME_CONFIG.content[post.content].icon)}<strong>${GAME_CONFIG.content[post.content].shortName}</strong><small>${GAME_CONFIG.actions[post.action]?.name ?? 'Published'} · ${compact(posts.reduce((sum, item) => sum + item.views, 0))} views</small></article>`;
  }).join('');
  return `${intro(`${creator.shortName.toUpperCase()} · DAYS 1–${GAME_CONFIG.rounds}`, 'Creator Wrapped', '', badge('YOUR ENDING', 'purple'))}
    <section class="wrapped-sheet panel"><div class="wrapped-layout">
      <div class="persona-panel"><div class="persona-card flip-card"><span class="eyebrow">You became</span><div class="wrapped-portrait">${art(gameState.creatorType)}<span>${icon(personaIcon[persona.key])}</span></div><h2>${persona.name}</h2><p class="persona-tagline">${persona.subtitle}</p>${strengths ? `<div class="strengths" aria-label="Operating strengths">${strengths}</div>` : ''}</div></div>
      <div class="wrapped-record">
        <div class="wrapped-stats stagger">${renderStat('Total views', compact(summary.totalViews))}${renderStat('Followers', number(summary.followers))}${renderStat('Final budget', money(summary.budget))}${renderStat('Sentiment', `${gameState.sentiment}/100`)}</div>
        <h3 class="wrapped-h">How close was each ending?</h3>${renderPersonaScores(persona)}
        <div class="career-timeline">${days}</div>
        <details class="more"><summary>More stats and how the ending is picked</summary>
          <dl class="record-details"><div><dt>Follower conversion</dt><dd>${(summary.conversion * 100).toFixed(2)}%</dd></div><div><dt>Funding efficiency</dt><dd>${summary.efficiency === null ? 'No spend' : `${Math.round(summary.efficiency)} views per $1`}</dd></div><div><dt>Total spent</dt><dd>${money(gameState.totalSpent)}</dd></div><div><dt>Brand revenue / deals</dt><dd>${money(gameState.brandRevenue)} / ${gameState.brandDeals}</dd></div><div><dt>Controversies</dt><dd>${gameState.controversies}</dd></div><div><dt>Best content lane</dt><dd>${renderBestLane(summary.bestLane)}</dd></div></dl>
          <p>${persona.description} Each score uses your views, followers, budget, brand revenue, conversion, sentiment and controversies. Your ending is the score that beats a typical career by the most.</p>
        </details>
      </div></div></section>
    <div class="screen-actions">${button('SAVE CAREER RECORD', 'export-record', '')}${button(`${icon('play')} PLAY AGAIN`, 'restart')}</div>`;
}
