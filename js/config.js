// Agreed V1 values. Keep balance here, never in UI handlers or player state.
const deepFreeze = value => {
  Object.values(value).forEach(child => { if (child && typeof child === 'object') deepFreeze(child); });
  return Object.freeze(value);
};

// Days 4–6 repeat the original market and demo data without resetting the player.
const twoCycles = days => [...days, ...days];

export const GAME_CONFIG = deepFreeze({
  rounds: 6,
  initial: { budget: 500, sentiment: 70 },
  creators: {
    lifestyle: {
      name: 'Lifestyle Creator', shortName: 'Lifestyle', label: 'The everyday storyteller', color: 'pink',
      description: 'Find the magic in everyday moments. Build a warm audience and catch a brand’s eye.',
      viewMultiplier: 1, conversionMultiplier: 1, brandAppeal: 1.15, backlashRisk: 0.8,
      fit: { lifestyle: 95, study: 72, comedy: 78, beauty: 90 },
      stars: { Growth: 3, 'Follower loyalty': 3, 'Brand appeal': 5, Risk: 2 },
      bestFit: 'Lifestyle & beauty',
    },
    knowledge: {
      name: 'Knowledge Creator', shortName: 'Knowledge', label: 'The curious mind', color: 'green',
      description: 'Make a complicated world a little clearer. Trade quick reach for a loyal community.',
      viewMultiplier: 0.9, conversionMultiplier: 1.2, brandAppeal: 1.05, backlashRisk: 0.6,
      fit: { lifestyle: 76, study: 98, comedy: 62, beauty: 70 },
      stars: { Growth: 2, 'Follower loyalty': 5, 'Brand appeal': 4, Risk: 1 },
      bestFit: 'Study & productivity',
    },
    entertainment: {
      name: 'Entertainment Creator', shortName: 'Entertainment', label: 'The born entertainer', color: 'purple',
      description: 'Bring the big ideas and bigger energy. Reach new people, with a little extra risk.',
      viewMultiplier: 1.15, conversionMultiplier: 0.9, brandAppeal: 0.9, backlashRisk: 1.25,
      fit: { lifestyle: 82, study: 58, comedy: 100, beauty: 76 },
      stars: { Growth: 5, 'Follower loyalty': 2, 'Brand appeal': 3, Risk: 5 },
      bestFit: 'Comedy & trends',
    },
  },
  content: {
    lifestyle: { name: 'Lifestyle Vlog', shortName: 'Lifestyle', icon: 'camera', color: 'pink', conversion: 0.018, controversy: 15, brandFriendliness: 85, description: 'Little moments, a day in your life, and a new point of view.' },
    study: { name: 'Study / Productivity', shortName: 'Study', icon: 'book', color: 'green', conversion: 0.024, controversy: 8, brandFriendliness: 75, description: 'Study sessions, useful ideas, and making progress together.' },
    comedy: { name: 'Comedy / Trend', shortName: 'Comedy', icon: 'spark', color: 'purple', conversion: 0.013, controversy: 60, brandFriendliness: 55, description: 'A fresh take on the internet’s next big conversation.' },
    beauty: { name: 'Beauty / Fashion', shortName: 'Beauty', icon: 'flower', color: 'yellow', conversion: 0.02, controversy: 25, brandFriendliness: 90, description: 'Personal style, favorite finds, and a little transformation.' },
  },
  markets: twoCycles([
    { lifestyle: { trend: 72, competition: 60, interest: 76 }, study: { trend: 78, competition: 45, interest: 82 }, comedy: { trend: 88, competition: 82, interest: 90 }, beauty: { trend: 74, competition: 70, interest: 79 } },
    { lifestyle: { trend: 76, competition: 62, interest: 78 }, study: { trend: 86, competition: 52, interest: 88 }, comedy: { trend: 79, competition: 88, interest: 84 }, beauty: { trend: 82, competition: 68, interest: 85 } },
    { lifestyle: { trend: 80, competition: 58, interest: 81 }, study: { trend: 75, competition: 60, interest: 80 }, comedy: { trend: 92, competition: 90, interest: 93 }, beauty: { trend: 77, competition: 75, interest: 82 } },
  ]),
  performance: {
    weights: { baseline: 5, trend: 0.35, interest: 0.3, fit: 0.25, competition: -0.2 },
    tiers: [
      { min: 0, label: 'Cold Start', views: [3000, 5000], promotionEfficiency: 0.75 },
      { min: 55, label: 'Average Start', views: [6000, 10000], promotionEfficiency: 0.9 },
      { min: 64, label: 'Good Start', views: [12000, 18000], promotionEfficiency: 1 },
      { min: 72, label: 'Breakout Start', views: [22000, 32000], promotionEfficiency: 1.1 },
    ],
  },
  actions: {
    promote: { name: 'Promote', conversionModifier: 0.85, tiers: [{ cost: 50, reach: 1.35, risk: 1 }, { cost: 100, reach: 1.8, risk: 1.1 }, { cost: 150, reach: 2.25, risk: 1.25 }] },
    optimize: { name: 'Optimize', cost: 40, scoreBonus: 8, conversionModifier: 1.15, sentiment: 2, maxPerPath: 2, maxBonus: 16, extraViews: 0.65, risk: 0.8 },
    pivot: { name: 'Pivot', cost: 30, firstViews: 0.75, conversionModifier: 1, risk: 1 },
    hold: { name: 'Hold', cost: 0, extraViews: 0.35, conversionModifier: 1, risk: 0.7 },
  },
  // Events V1 (team decision, Dec 2026): the only event balance source. Person 3's
  // events-proposal-1 values were adopted unchanged and moved here from rules.js.
  events: {
    rulesVersion: 'events-v1',
    // Most events shown at each checkpoint, by round. Round 1 can show a brand offer only
    // (backlash starts in round 2); rounds 3–6 can show one of each. Brand deals and backlash
    // can recur across rounds. Replaces the old "1 per game" caps.
    limitsByRound: [1, 1, 2, 2, 2, 2],
    backlashFromRound: 2,
    brand: {
      friendlinessDivisor: 80,
      exposureTiers: [{ minViews: 0, chance: 0, offer: 0 }, { minViews: 25000, chance: 0.15, offer: 120 }, { minViews: 50000, chance: 0.3, offer: 180 }, { minViews: 80000, chance: 0.45, offer: 240 }, { minViews: 120000, chance: 0.6, offer: 320 }],
      rejectSentiment: 2,
      // Each offer draws how well the brand fits the current lane. Accepting changes sentiment
      // by the fit (replaces the old friendliness>=75 rule; content brandFriendliness still sets
      // the offer chance). brandRisk is the chance a later round brings sponsored backlash.
      fits: {
        high: { weight: 0.60, payMultiplier: 1, sentiment: 4, brandRisk: 0.05, label: 'Natural fit', riskLabel: 'Low' },
        medium: { weight: 0.25, payMultiplier: 1.15, sentiment: 0, brandRisk: 0.15, label: 'Some overlap', riskLabel: 'Medium' },
        low: { weight: 0.15, payMultiplier: 1.35, sentiment: -4, brandRisk: 0.30, label: 'Questionable fit', riskLabel: 'High' },
      },
    },
    backlash: {
      exposureTiers: [{ minViews: 0, factor: 0.15 }, { minViews: 10000, factor: 0.3 }, { minViews: 20000, factor: 0.5 }, { minViews: 40000, factor: 0.7 }],
      responses: { fight: { viewBonus: 0.15, sentiment: -8 }, ignore: { viewBonus: 0, sentiment: -4 }, apologize: { viewBonus: 0, sentiment: 8, nextRoundPenalty: -6 } },
    },
  },
  wrapped: {
    normalization: { views: 120000, followers: 2500, efficiency: 350, budget: 500, revenue: 300, conversion: 0.025 },
    strengths: { efficiency: 300, conversion: 0.02, sentiment: 75, revenue: 180, trend: 80, pivotImprovement: 8 },
    personaWeights: {
      viral: { views: 0.6, followers: 0.4 }, controversy: { views: 0.4, controversy: 0.3, negativeSentiment: 0.3 },
      business: { revenue: 0.4, efficiency: 0.3, budget: 0.3 }, sustainable: { conversion: 0.35, sentiment: 0.35, budget: 0.3 },
    },
    // TEAM DECISION (Dec 2026): E score for a career that spent $0. Halfway: never spending
    // is neither punished (0) nor treated as perfect spending (100). Final Budget already
    // rewards saving. Rare in play (~1% of random careers); baselines are unaffected.
    noSpendEfficiencyScore: 50,
    // BALANCE: typical raw score of each ending (median over 3,000 random careers, Dec 2026).
    // The ending is the one this career beats by the most, so no ending wins just because
    // its formula runs high (Sustainable used to win ~80% of random games). Re-measure after
    // changing normalization, weights or game balance.
    personaBaselines: { viral: 51, controversy: 30, business: 55, sustainable: 76 },
    personas: {
      viral: { name: 'Viral Magnet', nameZh: '流量王', subtitle: 'Everyone has seen your videos.', description: 'You chased reach and the audience followed. Big numbers are your language.' },
      controversy: { name: 'Controversy Star', nameZh: '黑红顶流', subtitle: 'Love it or hate it, they’re watching.', description: 'Heated comments came with the views. You turned attention, good and bad, into a spotlight.' },
      business: { name: 'Business Mastermind', nameZh: '商业鬼才', subtitle: 'Every dollar had a job.', description: 'Brand deals and smart spending shaped your story. You treated creating like a business.' },
      sustainable: { name: 'Sustainable Creator', nameZh: '稳健经营', subtitle: 'A little care goes a long way.', description: 'A loyal community, a healthy budget, and an audience that trusts you. You built something that lasts.' },
    },
  },
  // Existing presentation thresholds relocated from UI; no balance changes.
  presentation: {
    trendLabels: [{ min: 85, label: 'Surging ↑↑' }, { min: 75, label: 'Rising ↑' }, { min: 65, label: 'Stable →' }, { min: 0, label: 'Cooling ↓' }],
    competitionLabels: [{ min: 80, label: 'Very high' }, { min: 65, label: 'High' }, { min: 45, label: 'Medium' }, { min: 0, label: 'Low' }],
    interestLabels: [{ min: 85, label: 'Very high' }, { min: 75, label: 'High' }, { min: 65, label: 'Medium' }, { min: 0, label: 'Low' }],
    fitLabels: [{ min: 90, label: 'Natural fit' }, { min: 75, label: 'Good fit' }, { min: 65, label: 'Room to grow' }, { min: 0, label: 'A new challenge' }],
  },
  // Explicit demo fixtures, NOT agreed balance rules. Replace in Phase 2.
  prototype: {
    enabled: true,
    organicLabel: 'Good Start',
    brandOffer: 240,
    strengths: ['Finding your lane', 'Making thoughtful choices'],
    organicViews: {
      lifestyle: twoCycles([15000, 15500, 16500]), study: twoCycles([16000, 17000, 13000]),
      comedy: twoCycles([18000, 12000, 19000]), beauty: twoCycles([14000, 16500, 14500]),
    },
    additionalReach: { promote: { 50: 0.35, 100: 0.8, 150: 1.25 }, optimize: 0.65, pivot: 0.75, hold: 0.35 },
    persona: { name: 'Sustainable Creator', subtitle: 'A little care goes a long way.', description: 'This is an illustrative persona for the visual prototype. Final persona scoring will compare all four V1 routes in Phase 2.' },
  },
});

export const SCREEN_FLOW = Object.freeze(['start', 'creator', 'trends', 'content', 'performance', 'operation', 'wrapped']);
