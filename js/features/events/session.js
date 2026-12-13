import { GAME_CONFIG } from '../../config.js';
import { gameState } from '../../state.js';
import { clamp } from '../../shared/logic.js';
import { calculateFollowers, generateOrganicViews, classifyPerformanceTier } from '../operations/logic.js';
import { EVENT_RULES, BRANDS, brandFit } from './rules.js';

const tierAt = (tiers, views) => tiers.findLast(tier => views >= tier.minViews) ?? tiers[0];
const fingerprint = () => JSON.stringify(gameState);
const completed = (state, type) => state.eventHistory.some(event => event.type === type && event.round === state.currentRound);

function random(rng) {
  const value = rng();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('Random value must be in [0, 1).');
  return value;
}
const pick = (items, rng) => items[Math.floor(random(rng) * items.length)];
const roll = (chance, rng) => chance > 0 && random(rng) < chance;

function validContext(state) {
  return Object.hasOwn(GAME_CONFIG.creators, state.creatorType)
    && Object.hasOwn(GAME_CONFIG.content, state.currentPerformance?.content)
    && state.currentPerformance?.isPrototype === false
    && state.currentPerformance.round === state.currentRound
    && state.lastOperation?.round === state.currentRound
    && state.lastOperation.isPrototype === false;
}

function actionRisk(state) {
  const operation = state.lastOperation;
  return operation.action === 'promote'
    ? GAME_CONFIG.actions.promote.tiers.find(tier => tier.cost === operation.cost)?.risk
    : GAME_CONFIG.actions[operation.action]?.risk;
}

// Pure inspection: no random draw, writes, or automatic invitations.
export function getBrandEligibility(state = gameState) {
  const tier = tierAt(GAME_CONFIG.events.brand.exposureTiers, state.totalViews);
  if (!validContext(state)) return { eligible: false, chance: 0, reason: 'Complete an operating move first.', offer: 0 };
  if (tier.chance === 0) return { eligible: false, chance: 0, reason: 'Reach 25,000 total views to unlock brand invitations.', offer: 0 };
  if (completed(state, 'brand')) return { eligible: false, chance: 0, reason: 'A brand invitation already appeared this round.', offer: 0 };
  const creator = GAME_CONFIG.creators[state.creatorType];
  const content = GAME_CONFIG.content[state.currentPerformance.content];
  return { eligible: true, chance: clamp(tier.chance * creator.brandAppeal * content.brandFriendliness / GAME_CONFIG.events.brand.friendlinessDivisor, 0, 1), offer: tier.offer, reason: 'Eligible does not guarantee an invitation.' };
}

export function getBacklashEligibility(state = gameState) {
  const none = { eligible: false, contentChance: 0, brandChance: 0, brandEvent: null };
  if (!validContext(state) || state.currentRound < EVENT_RULES.backlashFromRound || completed(state, 'backlash')) return none;
  const risk = actionRisk(state);
  if (!Number.isFinite(risk)) throw new Error('Unknown operation risk.');
  const creator = GAME_CONFIG.creators[state.creatorType];
  const content = GAME_CONFIG.content[state.currentPerformance.content];
  const exposure = tierAt(GAME_CONFIG.events.backlash.exposureTiers, state.currentPerformance.views).factor;
  const contentChance = clamp(content.controversy / 100 * exposure * creator.backlashRisk * risk, 0, 1);
  // A sponsored controversy refers to an actual accepted offer, never a rejected
  // offer or today's newly accepted one. Each deal can be cited at most once.
  const brandEvent = state.eventHistory.findLast(event => event.type === 'brand'
    && event.response === 'accept' && event.round < state.currentRound
    && Object.hasOwn(EVENT_RULES.fits, event.fit)
    && !state.eventHistory.some(other => other.sourceEventId === event.id));
  const brandChance = brandEvent ? EVENT_RULES.fits[brandEvent.fit].brandRisk : 0;
  return { eligible: contentChance > 0 || brandChance > 0, contentChance, brandChance, brandEvent: brandEvent ?? null };
}

function createBrandEvent(state, rng, round) {
  const eligibility = getBrandEligibility(state);
  if (!eligibility.eligible) return null;
  const draw = random(rng);
  const high = EVENT_RULES.fits.high.weight;
  const fit = draw < high ? 'high' : draw < high + EVENT_RULES.fits.medium.weight ? 'medium' : 'low';
  const lane = state.currentPerformance.content;
  const pool = BRANDS.filter(brand => brandFit(brand, lane) === fit);
  const unseen = pool.filter(brand => !state.eventHistory.some(event => event.brandId === brand.id && event.type === 'brand'));
  const brand = pick(unseen.length ? unseen : pool, rng);
  return Object.freeze({ id: `r${round}-brand`, type: 'brand', round, content: lane, brandId: brand.id,
    brandName: brand.name, description: brand.description, fit,
    offer: Math.round(eligibility.offer * EVENT_RULES.fits[fit].payMultiplier / 10) * 10,
    chance: eligibility.chance, totalViewsAtOffer: state.totalViews });
}

function createBacklashEvent(state, source, round, deferredFrom = null) {
  const eligibility = getBacklashEligibility(state);
  if (!eligibility.eligible || (source === 'brand' && !eligibility.brandEvent)) return null;
  return Object.freeze({ id: `r${round}-backlash`, type: 'backlash', round, content: state.currentPerformance.content,
    source, sourceEventId: source === 'brand' ? eligibility.brandEvent.id : null,
    brandName: source === 'brand' ? eligibility.brandEvent.brandName : null,
    chance: source === 'brand' ? eligibility.brandChance : eligibility.contentChance, deferredFrom });
}

function assertAccounting(state) {
  for (const key of ['budget', 'totalViews', 'followers', 'totalSpent', 'brandRevenue', 'brandDeals', 'controversies']) {
    if (!Number.isSafeInteger(state[key]) || state[key] < 0) throw new Error(`Invalid accounting: ${key}.`);
  }
  if (!Number.isFinite(state.sentiment) || state.sentiment < 0 || state.sentiment > 100
    || !Number.isFinite(state.nextRoundPenalty)) throw new Error('Invalid reputation or penalty.');
  if (state.budget !== GAME_CONFIG.initial.budget - state.totalSpent + state.brandRevenue
    || state.totalViews !== state.campaignHistory.reduce((sum, post) => sum + post.views, 0)
    || state.followers !== state.campaignHistory.reduce((sum, post) => sum + post.followers, 0)) throw new Error('Career accounting is inconsistent.');
  const post = state.campaignHistory.at(-1);
  if (!post || Object.entries(state.currentPerformance).some(([key, value]) => post[key] !== value)) throw new Error('Current post and history are out of sync.');
}

// One session per career/controller. Local values only hold uncommitted event
// plans. Player counters and resolved history always live in shared gameState.
export function createEventSession({ rng = Math.random } = {}) {
  let round = 0;
  let queue = [];
  let deferred = null;
  let expected = null;
  let finished = false;
  let careerPost = null;

  function assertCurrent() {
    if (gameState.currentRound !== round || fingerprint() !== expected) throw new Error('Event state changed. Finish events before advancing or changing the game.');
  }

  return {
    reset() { round = 0; queue = []; deferred = null; expected = null; finished = false; careerPost = null; },
    begin() {
      if (!validContext(gameState)) throw new Error('Complete an operating move before checking events.');
      assertAccounting(gameState);
      if (round === gameState.currentRound) { assertCurrent(); return queue[0] ?? null; }
      if (round && (!finished || gameState.currentRound !== round + 1)) throw new Error('Finish this event checkpoint before starting the next round.');
      const nextRound = gameState.currentRound;
      const candidates = [];
      if (deferred && nextRound === deferred.round + 1) {
        const carried = deferred.type === 'brand' ? createBrandEvent(gameState, rng, nextRound)
          : createBacklashEvent(gameState, deferred.source, nextRound, deferred.round);
        if (carried) candidates.push(Object.freeze({ ...carried, deferredFrom: deferred.round }));
      }
      const brand = getBrandEligibility();
      if (!candidates.some(event => event.type === 'brand') && roll(brand.chance, rng)) candidates.push(createBrandEvent(gameState, rng, nextRound));
      const backlash = getBacklashEligibility();
      if (!candidates.some(event => event.type === 'backlash')) {
        const sources = [];
        if (roll(backlash.contentChance, rng)) sources.push('content');
        if (roll(backlash.brandChance, rng)) sources.push('brand');
        if (sources.length) candidates.push(createBacklashEvent(gameState, sources.length === 1 ? sources[0] : pick(sources, rng), nextRound));
      }
      const limit = EVENT_RULES.limitsByRound[nextRound - 1];
      let nextDeferred = null;
      if (candidates.length > limit) {
        const selected = pick(candidates, rng);
        nextDeferred = candidates.find(event => event !== selected);
        candidates.splice(0, candidates.length, selected);
      }
      // Assign only after every draw and validation succeeds.
      round = nextRound;
      queue = candidates;
      deferred = nextRound < GAME_CONFIG.rounds ? nextDeferred : null;
      finished = queue.length === 0;
      expected = fingerprint();
      careerPost = gameState.currentPerformance;
      return queue[0] ?? null;
    },
    resolve(event, response) {
      assertCurrent();
      if (!event || queue[0] !== event || gameState.currentPerformance !== careerPost) throw new Error('This event is no longer awaiting a response.');
      const choices = event.type === 'brand' ? ['accept', 'reject'] : ['fight', 'ignore', 'apologize'];
      if (!choices.includes(response)) throw new Error('Choose an available event response.');
      assertAccounting(gameState);
      const draft = structuredClone(gameState);
      const effects = { budget: 0, brandRevenue: 0, brandDeals: 0, views: 0, followers: 0, sentiment: 0, controversies: 0, nextRoundPenalty: 0 };
      let desiredSentiment;
      if (event.type === 'brand') {
        if (response === 'accept') {
          effects.budget = effects.brandRevenue = event.offer;
          effects.brandDeals = 1;
          desiredSentiment = EVENT_RULES.fits[event.fit].sentiment;
        } else desiredSentiment = GAME_CONFIG.events.brand.rejectSentiment;
      } else {
        const rule = GAME_CONFIG.events.backlash.responses[response];
        desiredSentiment = rule.sentiment;
        effects.controversies = 1;
        effects.views = Math.round(draft.currentPerformance.views * rule.viewBonus);
        // Proposal: controversy traffic uses the normal organic conversion rate.
        effects.followers = calculateFollowers(effects.views, draft.currentPerformance.content);
        effects.nextRoundPenalty = round < GAME_CONFIG.rounds ? rule.nextRoundPenalty ?? 0 : 0;
      }
      effects.sentiment = clamp(draft.sentiment + desiredSentiment, 0, 100) - draft.sentiment;
      for (const field of ['budget', 'brandRevenue', 'brandDeals', 'sentiment', 'controversies', 'nextRoundPenalty']) draft[field] += effects[field];
      draft.totalViews += effects.views;
      draft.followers += effects.followers;
      draft.currentPerformance.views += effects.views;
      draft.currentPerformance.followers += effects.followers;
      Object.assign(draft.campaignHistory.at(-1), draft.currentPerformance);
      const record = { ...event, response, effects: { ...effects }, rulesVersion: EVENT_RULES.version };
      draft.eventHistory.push(record);
      assertAccounting(draft);
      Object.assign(gameState, draft);
      queue.shift();
      expected = fingerprint();
      careerPost = gameState.currentPerformance;
      return structuredClone(record);
    },
    next() { assertCurrent(); return queue[0] ?? null; },
    finish() { assertCurrent(); if (queue.length) throw new Error('Respond to all events first.'); finished = true; },
  };
}

// Optional Operations integration hook: call immediately AFTER publishContent,
// BEFORE any operation preview or commit. No hook is installed in app.js here.
export function applyNextRoundPenalty({ rng = Math.random } = {}) {
  if (gameState.nextRoundPenalty === 0) return false;
  const current = gameState.currentPerformance;
  if (!current || current.isPrototype !== false || current.round !== gameState.currentRound
    || gameState.lastOperation?.round === gameState.currentRound) throw new Error('Apply the penalty to a newly published post before operations.');
  assertAccounting(gameState);
  const draft = structuredClone(gameState);
  const penalty = draft.nextRoundPenalty;
  const performanceScore = current.performanceScore + penalty;
  const baseViews = generateOrganicViews(performanceScore, { rng });
  const followers = calculateFollowers(baseViews, current.content);
  Object.assign(draft.currentPerformance, { performanceScore, baseViews, organicViews: baseViews, views: baseViews,
    followers, label: classifyPerformanceTier(performanceScore).label });
  draft.totalViews += baseViews - current.views;
  draft.followers += followers - current.followers;
  Object.assign(draft.campaignHistory.at(-1), draft.currentPerformance);
  draft.nextRoundPenalty = 0;
  assertAccounting(draft);
  Object.assign(gameState, draft);
  return true;
}
