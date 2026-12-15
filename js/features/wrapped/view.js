import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { icon, number, compact, money, dots, badge, art, button, intro, renderStat, progress } from '../../shared/ui.js';
import { getWrappedSummary } from './logic.js';

const personaIcon = { viral: 'spark', controversy: 'chat', business: 'coin', sustainable: 'plant' };

function renderPersonaScores(persona) {
  return `<ol class="persona-scores" aria-label="All four creator type scores">${persona.scores.map(entry => `<li class="${entry.key === persona.key ? 'winner' : ''}"><span>${entry.name}</span><strong>${Math.round(entry.score)} <small>${entry.lead >= 0 ? '+' : '−'}${Math.abs(Math.round(entry.lead))} vs typical</small></strong>${progress(Math.round(entry.score), entry.key === persona.key ? '' : 'yellow', `${entry.name} score`)}</li>`).join('')}</ol>`;
}

function renderBestLane(lane) {
  if (!lane) return 'Not yet discovered';
  return lane.basis === 'score' ? `${lane.name} · avg score ${Math.round(lane.average)}` : lane.name;
}

export function renderWrapped() {
  const summary = getWrappedSummary();
  const { persona } = summary;
  const creator = GAME_CONFIG.creators[gameState.creatorType];
  const strengths = summary.strengths.length
    ? summary.strengths.map(strength => badge(strength.name, 'green')).join('')
    : '<p class="prototype-note">No operating strength crossed its bar this time. Try a different move next chapter.</p>';
  return `${intro('YOUR THREE-DAY CREATOR CHAPTER', 'Creator Wrapped', 'A little career, a few big choices, and a story that’s yours.', badge('CAREER RECORD', 'purple'))}
    <section class="wrapped-sheet panel"><div class="panel-bar"><span>CREATOR RECORD / ${creator.shortName.toUpperCase()} / DAYS 1–${GAME_CONFIG.rounds}</span>${dots}</div><div class="wrapped-layout"><div class="persona-panel"><span class="eyebrow">YOUR CREATOR TYPE</span><div class="wrapped-portrait">${art(gameState.creatorType)}<span>${icon(personaIcon[persona.key])}</span></div><h2>${persona.name}</h2><p class="persona-tagline">${persona.subtitle}</p><p class="prototype-note">${persona.description}</p><div class="strengths" aria-label="Operating strengths">${strengths}</div>${renderPersonaScores(persona)}</div><div class="wrapped-record"><div class="wrapped-stats">${renderStat('Total views', compact(summary.totalViews))}${renderStat('Followers gained', number(summary.followers))}${renderStat('Final budget', money(summary.budget))}${renderStat('Audience sentiment', `${gameState.sentiment}/100`)}${renderStat('Follower conversion', `${(summary.conversion * 100).toFixed(2)}%`)}${renderStat('Funding efficiency', summary.efficiency === null ? 'No spend' : `${Math.round(summary.efficiency)}`, summary.efficiency === null ? 'Budget preserved' : 'views per $1 spent')}</div><dl class="record-details"><div><dt>Total spent</dt><dd>${money(gameState.totalSpent)}</dd></div><div><dt>Brand revenue / deals</dt><dd>${money(gameState.brandRevenue)} / ${gameState.brandDeals}</dd></div><div><dt>Controversies</dt><dd>${gameState.controversies}</dd></div><div><dt>Best content lane</dt><dd>${renderBestLane(summary.bestLane)}</dd></div></dl><p class="prototype-note">Each of the four scores is built from your views, followers, budget, brand revenue, conversion, sentiment, and controversies. Your creator type is the score that beats a typical career by the most. Strengths show up to two habits that cleared their bar.</p></div></div><div class="career-timeline"><h3>YOUR LITTLE CAREER</h3><div>${Array.from({ length: GAME_CONFIG.rounds }, (_, index) => index + 1).map(round => { const posts = gameState.campaignHistory.filter(post => post.round === round); const post = posts.at(-1); if (!post) return ''; return `<article><span>DAY ${round}</span>${icon(GAME_CONFIG.content[post.content].icon)}<strong>${GAME_CONFIG.content[post.content].name}</strong><small>${GAME_CONFIG.actions[post.action]?.name ?? 'Published'} · ${compact(posts.reduce((sum, item) => sum + item.views, 0))} views</small></article>`; }).join('')}</div></div></section>
    <div class="screen-actions"><p class="hint">${icon('heart')} High views, a loyal community, or a healthy budget. What would you try next?</p><div class="wrapped-buttons">${button('SAVE CAREER RECORD', 'export-record', '')}${button('START A NEW CHAPTER', 'restart')}</div></div>`;
}
