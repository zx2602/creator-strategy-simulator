import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';

// Pure read-only calculations over the shared career. Nothing here mutates state.
const normalize = (value, max) => Math.min(Math.max(value, 0) / max, 1) * 100;
const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export function calculateFundingEfficiency(state = gameState) {
  // No spending is displayed as “No spend”, never Infinity or a fictitious score.
  return state.totalSpent > 0 ? state.totalViews / state.totalSpent : null;
}

export function calculateFollowerConversion(state = gameState) {
  return state.totalViews ? state.followers / state.totalViews : 0;
}

// Highest average Performance Score among lanes actually published. Pivot-away
// posts count: they were published. Prototype careers have no scores, so they
// fall back to average views. Ties go to more total views, then config order.
export function findBestContentLane(state = gameState) {
  const scored = state.campaignHistory.some(post => Number.isFinite(post.performanceScore));
  const lanes = Object.entries(GAME_CONFIG.content).map(([key, content]) => {
    const posts = state.campaignHistory.filter(post => post.content === key && (!scored || Number.isFinite(post.performanceScore)));
    return { key, name: content.name, count: posts.length,
      average: average(posts.map(post => scored ? post.performanceScore : post.views)),
      views: posts.reduce((sum, post) => sum + post.views, 0), basis: scored ? 'score' : 'views' };
  }).filter(lane => lane.count).sort((a, b) => b.average - a.average || b.views - a.views);
  return lanes[0] ?? null;
}

// Largest score gain from a Pivot over the post it replaced in the same round.
function bestPivotImprovement(state) {
  let best = null;
  state.campaignHistory.forEach((post, index) => {
    const previous = state.campaignHistory[index - 1];
    if (post.action !== 'pivot' || previous?.action !== 'pivot-away' || previous.round !== post.round) return;
    if (!Number.isFinite(post.performanceScore) || !Number.isFinite(previous.performanceScore)) return;
    best = Math.max(best ?? -Infinity, post.performanceScore - previous.performanceScore);
  });
  return best;
}

// Every strength that meets its GAME_RULES threshold, strongest first: the one
// furthest above its own threshold (value ÷ threshold). Ties keep this order.
export function calculateOperatingStrengths(state = gameState) {
  const t = GAME_CONFIG.wrapped.strengths;
  const candidates = [
    { key: 'efficiency', name: 'Efficient Spender', value: calculateFundingEfficiency(state), threshold: t.efficiency },
    { key: 'conversion', name: 'Community Builder', value: calculateFollowerConversion(state), threshold: t.conversion },
    { key: 'sentiment', name: 'Reputation Keeper', value: state.sentiment, threshold: t.sentiment },
    { key: 'revenue', name: 'Brand Magnet', value: state.brandRevenue, threshold: t.revenue },
    { key: 'trend', name: 'Trend Reader', value: state.campaignHistory.length ? average(state.campaignHistory.map(post => post.trend)) : null, threshold: t.trend },
    { key: 'pivot', name: 'Adaptive Strategist', value: bestPivotImprovement(state), threshold: t.pivotImprovement },
  ];
  return candidates.filter(strength => Number.isFinite(strength.value) && strength.value >= strength.threshold)
    .map(strength => ({ ...strength, margin: strength.value / strength.threshold }))
    .sort((a, b) => b.margin - a.margin);
}

// GAME_RULES normalization (0–100). E for a no-spend career comes from config.
export function calculatePersonaMetrics(state = gameState) {
  const n = GAME_CONFIG.wrapped.normalization;
  const efficiency = calculateFundingEfficiency(state);
  return {
    views: normalize(state.totalViews, n.views),
    followers: normalize(state.followers, n.followers),
    efficiency: efficiency === null ? GAME_CONFIG.wrapped.noSpendEfficiencyScore : normalize(efficiency, n.efficiency),
    budget: normalize(state.budget, n.budget),
    revenue: normalize(state.brandRevenue, n.revenue),
    conversion: normalize(calculateFollowerConversion(state), n.conversion),
    sentiment: state.sentiment,
    negativeSentiment: 100 - state.sentiment,
    controversy: state.controversies > 0 ? 100 : 0,
  };
}

export function calculatePersonaScores(state = gameState) {
  const metrics = calculatePersonaMetrics(state);
  return Object.entries(GAME_CONFIG.wrapped.personaWeights).map(([key, weights]) => ({
    key, name: GAME_CONFIG.wrapped.personas[key].name,
    // Rounded to 0.01 so floating-point noise never decides a tie.
    score: Math.round(Object.entries(weights).reduce((sum, [metric, weight]) => sum + metrics[metric] * weight, 0) * 100) / 100,
  })).map(entry => ({ ...entry, lead: Math.round((entry.score - (GAME_CONFIG.wrapped.personaBaselines?.[entry.key] ?? 0)) * 100) / 100 }));
}

// Highest score wins. Exact ties go to the earlier persona in personaWeights.
export function calculateCreatorPersona(state = gameState) {
  const scores = calculatePersonaScores(state);
  // Highest lead over its baseline wins; a tie goes to the earlier persona in config order.
  const winner = scores.reduce((best, entry) => entry.lead > best.lead ? entry : best);
  return { key: winner.key, score: winner.score, lead: winner.lead, ...GAME_CONFIG.wrapped.personas[winner.key], scores };
}

export function getWrappedSummary(state = gameState) {
  return {
    totalViews: state.totalViews,
    followers: state.followers,
    budget: state.budget,
    conversion: calculateFollowerConversion(state),
    efficiency: calculateFundingEfficiency(state),
    bestLane: findBestContentLane(state),
    strengths: calculateOperatingStrengths(state).slice(0, 2),
    persona: calculateCreatorPersona(state),
  };
}

// Compatibility name for existing engine.js imports and smoke tests.
export const getPrototypeWrapped = getWrappedSummary;
