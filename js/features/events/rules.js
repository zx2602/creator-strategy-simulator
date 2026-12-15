// Feature-branch proposal. Integration must approve these additions before
// moving them into shared GAME_CONFIG. Existing base probabilities stay there.
const freeze = value => {
  Object.values(value).forEach(child => {
    if (child && typeof child === 'object') freeze(child);
  });
  return Object.freeze(value);
};

export const EVENT_RULES = freeze({
  version: 'events-proposal-1',
  limitsByRound: [1, 1, 2],
  backlashFromRound: 2,
  fits: {
    high: { weight: 0.60, payMultiplier: 1, sentiment: 4, brandRisk: 0.05, label: 'Natural fit', riskLabel: 'Low' },
    medium: { weight: 0.25, payMultiplier: 1.15, sentiment: 0, brandRisk: 0.15, label: 'Some overlap', riskLabel: 'Medium' },
    low: { weight: 0.15, payMultiplier: 1.35, sentiment: -4, brandRisk: 0.30, label: 'Questionable fit', riskLabel: 'High' },
  },
});

// Every lane has brands in all three fit pools. All brands are fictional.
// Default fit is low; the same brand's fit depends on the current content lane.
export const BRANDS = freeze([
  { id: 'cozy-home', name: 'Cozy Home', description: 'Home comforts for everyday life.', high: ['lifestyle'], medium: ['beauty'] },
  { id: 'focus-note', name: 'FocusNote', description: 'A notebook app for study routines.', high: ['study'], medium: ['lifestyle'] },
  { id: 'laugh-box', name: 'LaughBox', description: 'A playful entertainment app.', high: ['comedy'], medium: ['lifestyle'] },
  { id: 'glow-lab', name: 'GlowLab', description: 'Skincare and personal style.', high: ['beauty'], medium: ['lifestyle'] },
  { id: 'daily-brew', name: 'Daily Brew', description: 'Coffee for everyday breaks.', high: [], medium: ['lifestyle', 'study', 'beauty'] },
  { id: 'mega-quest', name: 'MegaQuest', description: 'A mobile adventure game.', high: [], medium: ['comedy', 'study'] },
  { id: 'fast-coin', name: 'FastCoin', description: 'A finance app outside your usual content.', high: [], medium: [] },
]);

export function brandFit(brand, content) {
  return brand.high.includes(content) ? 'high' : brand.medium.includes(content) ? 'medium' : 'low';
}
