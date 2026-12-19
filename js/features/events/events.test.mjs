import test from 'node:test';
import assert from 'node:assert/strict';
import { gameState, resetGame } from '../../state.js';
import { GAME_CONFIG } from '../../config.js';
import { createEventSession, getBrandEligibility, getBacklashEligibility, applyNextRoundPenalty } from './logic.js';
import { chooseCreator } from '../creator-market/logic.js';
import { chooseContent, publishContent, applyOperation, advanceRound } from '../operations/logic.js';
import { BRANDS, brandFit } from './rules.js';
import { createEventsController } from './controller.js';

function setup({ round = 1, views = 30000, content = 'lifestyle', creator = 'lifestyle', action = 'hold', cost = 0 } = {}) {
  resetGame();
  Object.assign(gameState, { creatorType: creator, currentRound: round, currentContent: content, contentPath: content,
    phase: 'operation', totalViews: views, followers: 100, budget: 500 - cost, totalSpent: cost,
    lastOperation: { action, cost, round, isPrototype: false },
    currentPerformance: { round, content, views, baseViews: views, organicViews: views, followers: 100,
      performanceScore: 70, label: 'Good Start', isPrototype: false } });
  gameState.campaignHistory.push({ ...gameState.currentPerformance, action, trend: 80 });
}
function nextRound(views = 30000) {
  assert.equal(advanceRound(), true);
  const round = gameState.currentRound;
  gameState.currentPerformance = { round, content: gameState.currentContent, views, baseViews: views, organicViews: views,
    followers: 100, performanceScore: 70, label: 'Good Start', isPrototype: false };
  gameState.campaignHistory.push({ ...gameState.currentPerformance, action: 'hold', trend: 80 });
  gameState.totalViews += views;
  gameState.followers += 100;
  gameState.lastOperation = { action: 'hold', cost: 0, round, isPrototype: false };
}
function accounting() {
  assert.equal(gameState.totalViews, gameState.campaignHistory.reduce((sum, p) => sum + p.views, 0));
  assert.equal(gameState.followers, gameState.campaignHistory.reduce((sum, p) => sum + p.followers, 0));
  assert.equal(gameState.budget, 500 - gameState.totalSpent + gameState.brandRevenue);
  for (const [key, value] of Object.entries(gameState.currentPerformance)) assert.equal(gameState.campaignHistory.at(-1)[key], value);
  assert.ok(gameState.sentiment >= 0 && gameState.sentiment <= 100);
}
function draws(...values) {
  let i = 0;
  return () => {
    assert.ok(i < values.length, 'Unexpected extra random draw');
    return values[i++];
  };
}

test('brand invitations require growth, not money or sentiment', () => {
  for (const views of [0, 1, 24999]) {
    setup({ views });
    gameState.budget = 10500; gameState.brandRevenue = 10000; gameState.sentiment = 100;
    assert.equal(getBrandEligibility().eligible, false);
    const session = createEventSession({ rng: () => { throw new Error('Must not draw below threshold'); } });
    assert.equal(session.begin(), null);
    assert.equal(gameState.eventHistory.length, 0);
  }
  setup({ views: 25000 });
  assert.equal(getBrandEligibility().eligible, true);
  assert.equal(getBrandEligibility().offer, 120);
  assert.ok(Math.abs(getBrandEligibility().chance - 0.18328125) < 1e-10);
});

test('all brand tier boundaries use career totals and correct offers', () => {
  for (const [views, offer] of [[49999, 120], [50000, 180], [79999, 180], [80000, 240], [119999, 240], [120000, 320]]) {
    setup({ views }); assert.equal(getBrandEligibility().offer, offer);
  }
  setup(); nextRound(1000);
  assert.equal(getBrandEligibility().eligible, true);
  assert.equal(gameState.currentPerformance.views, 1000);
});

test('pre-operation checks are ineligible and non-mutating', () => {
  resetGame();
  const before = JSON.stringify(gameState);
  assert.equal(getBrandEligibility().chance, 0);
  assert.equal(getBacklashEligibility().eligible, false);
  assert.throws(() => createEventSession().begin(), /Complete/);
  assert.equal(JSON.stringify(gameState), before);
});

test('every lane has all fit pools; exact fit boundaries and rounded offers', () => {
  for (const lane of Object.keys(GAME_CONFIG.content)) {
    for (const fit of ['high', 'medium', 'low']) assert.ok(BRANDS.some(b => brandFit(b, lane) === fit));
  }
  for (const [roll, fit, offer] of [[0.5999, 'high', 180], [0.60, 'medium', 210], [0.8499, 'medium', 210], [0.85, 'low', 240]]) {
    setup({ views: 60000 });
    const session = createEventSession({ rng: draws(0, roll, 0) });
    const event = session.begin();
    assert.equal(event.fit, fit); assert.equal(event.offer, offer);
    const before = JSON.stringify(gameState);
    assert.equal(session.begin(), event); // render/reopen cannot reroll
    assert.equal(JSON.stringify(gameState), before);
    assert.throws(() => session.resolve(event, 'negotiate'), /available/);
    assert.equal(JSON.stringify(gameState), before);
  }
});

test('accept/reject update exact counters once, clamp sentiment and unlock only accepted deals', () => {
  for (const [choice, payment, deals, sentiment] of [['accept', 120, 1, 100], ['reject', 0, 0, 100]]) {
    setup(); gameState.sentiment = 99;
    const session = createEventSession({ rng: () => 0 });
    const event = session.begin();
    session.resolve(event, choice);
    assert.equal(gameState.budget, 500 + payment);
    assert.equal(gameState.brandRevenue, payment);
    assert.equal(gameState.brandDeals, deals);
    assert.equal(gameState.sentiment, sentiment);
    assert.equal(gameState.eventHistory.length, 1);
    assert.throws(() => session.resolve(event, choice), /no longer/);
    session.finish();
    nextRound();
    assert.equal(getBacklashEligibility().brandChance, choice === 'accept' ? 0.05 : 0);
    accounting();
  }
});

test('low fit accepts pay more and reduce sentiment', () => {
  setup({ views: 60000 });
  const session = createEventSession({ rng: draws(0, 0.9, 0) });
  session.resolve(session.begin(), 'accept');
  assert.equal(gameState.brandRevenue, 240);
  assert.equal(gameState.sentiment, 66);
  nextRound(); assert.equal(getBacklashEligibility().brandChance, 0.30);
});

test('content backlash does not require a sponsorship, uses post views and promotion risk', () => {
  setup({ round: 2, views: 40000, content: 'comedy', creator: 'entertainment', action: 'promote', cost: 150 });
  const risk = getBacklashEligibility();
  assert.ok(Math.abs(risk.contentChance - 0.65625) < 1e-10);
  assert.equal(risk.brandChance, 0);
  const session = createEventSession({ rng: draws(0.99, 0) });
  assert.equal(session.begin().source, 'content');
});

test('round 2 selects one event and defers the other to round 3 without duplicate types', () => {
  setup({ round: 2 });
  const session = createEventSession({ rng: () => 0 });
  const brand = session.begin();
  assert.equal(brand.type, 'brand');
  session.resolve(brand, 'reject');
  assert.equal(session.next(), null);
  session.finish(); nextRound();
  const backlash = session.begin();
  assert.equal(backlash.type, 'backlash');
  assert.equal(backlash.deferredFrom, 2);
  session.resolve(backlash, 'ignore');
  const next = session.next();
  assert.equal(next.type, 'brand');
  session.resolve(next, 'accept');
  assert.equal(session.next(), null); session.finish();
  assert.equal(gameState.eventHistory.filter(e => e.round === 3).length, 2);
  accounting();
});

test('deferred brand recalculates offer and fit for the current lane', () => {
  setup({ round: 2, views: 30000 });
  let rng = draws(0, 0, 0, 0, 0.99);
  const session = createEventSession({ rng: () => rng() });
  const first = session.begin(); assert.equal(first.type, 'backlash');
  session.resolve(first, 'ignore'); session.finish();
  gameState.currentContent = 'study'; gameState.contentPath = 'study'; nextRound(60000);
  rng = draws(0, 0, 0.99);
  const offer = session.begin();
  assert.equal(offer.deferredFrom, 2); assert.equal(offer.content, 'study');
  assert.equal(offer.brandName, 'FocusNote'); assert.equal(offer.offer, 240);
});

test('brand backlash cannot happen in acceptance round; both sources share one crisis slot', () => {
  setup(); const early = createEventSession({ rng: () => 0 });
  early.resolve(early.begin(), 'accept'); early.finish();
  assert.equal(getBacklashEligibility().brandChance, 0);
  nextRound();
  // Brand roll fails; both sources succeed; choose the brand source.
  const session = createEventSession({ rng: draws(0.99, 0, 0, 0.99) });
  const event = session.begin(); assert.equal(event.source, 'brand');
  assert.equal(event.sourceEventId, 'r1-brand');
  session.resolve(event, 'ignore'); session.finish();
  nextRound(); assert.equal(getBacklashEligibility().brandChance, 0);
});

test('fight back synchronizes current post, history and lifetime totals, including pivot history', () => {
  resetGame(); chooseCreator('entertainment'); chooseContent('comedy'); publishContent({ rng: () => 0.5 });
  applyOperation('hold'); advanceRound(); chooseContent('comedy'); publishContent({ rng: () => 0.5 });
  applyOperation('pivot', 50, 'beauty', { rng: () => 0.5 });
  const previous = structuredClone(gameState.campaignHistory.slice(0, -1));
  const views = gameState.currentPerformance.views;
  const session = createEventSession({ rng: draws(0.99, 0) });
  session.resolve(session.begin(), 'fight');
  assert.equal(gameState.currentPerformance.views, views + Math.round(views * 0.15));
  assert.deepEqual(gameState.campaignHistory.slice(0, -1), previous);
  assert.equal(gameState.controversies, 1); accounting();
  session.finish(); advanceRound(); chooseContent('beauty'); publishContent({ rng: () => 0.4 });
  applyOperation('hold'); accounting();
});

test('apology applies next-round penalty exactly once and final-round apology has no phantom penalty', () => {
  setup({ round: GAME_CONFIG.rounds - 1 });
  const session = createEventSession({ rng: draws(0.99, 0) });
  session.resolve(session.begin(), 'apologize'); session.finish();
  assert.equal(gameState.nextRoundPenalty, -6);
  assert.throws(() => applyNextRoundPenalty(), /newly published/);
  advanceRound(); chooseContent('lifestyle'); publishContent({ rng: () => 0.5 });
  const score = gameState.currentPerformance.performanceScore;
  assert.equal(applyNextRoundPenalty({ rng: () => 0.5 }), true);
  assert.equal(gameState.currentPerformance.performanceScore, score - 6);
  assert.equal(gameState.nextRoundPenalty, 0);
  assert.equal(applyNextRoundPenalty(), false);
  accounting(); applyOperation('hold'); accounting();
  const final = createEventSession({ rng: draws(0.99, 0) });
  final.resolve(final.begin(), 'apologize');
  assert.equal(gameState.nextRoundPenalty, 0);
});

test('random failures, stale decisions and broken accounting cannot partially apply an event', () => {
  setup();
  const before = JSON.stringify(gameState);
  for (const value of [-0.1, 1, NaN, Infinity]) {
    assert.throws(() => createEventSession({ rng: () => value }).begin(), /Random/);
    assert.equal(JSON.stringify(gameState), before);
  }
  const session = createEventSession({ rng: () => 0 }); const event = session.begin();
  gameState.sentiment = 50;
  const changed = JSON.stringify(gameState);
  assert.throws(() => session.resolve(event, 'accept'), /state changed/);
  assert.equal(JSON.stringify(gameState), changed);
  setup(); gameState.totalViews += 1;
  assert.throws(() => createEventSession().begin(), /inconsistent/);
});

test('reset rejects stale event objects and allows a fresh career', () => {
  setup(); const session = createEventSession({ rng: () => 0 });
  const old = session.begin();
  setup(); session.reset();
  const fresh = session.begin();
  assert.throws(() => session.resolve(old, 'accept'), /no longer/);
  session.resolve(fresh, 'accept');
  assert.equal(gameState.brandDeals, 1);
});

test('six-round real career permits recurring brands and maintains accounting after every response', () => {
  resetGame(); chooseCreator('entertainment'); chooseContent('comedy');
  const session = createEventSession({ rng: () => 0 });
  for (let round = 1; round <= GAME_CONFIG.rounds; round++) {
    publishContent({ rng: () => 0.9 }); applyNextRoundPenalty({ rng: () => 0.9 }); applyOperation('hold');
    let event = session.begin();
    while (event) {
      session.resolve(event, event.type === 'brand' ? 'accept' : 'fight'); accounting();
      event = session.next();
    }
    session.finish(); if (round < GAME_CONFIG.rounds) advanceRound();
  }
  assert.ok(gameState.brandDeals >= 2);
  for (let round = 1; round <= GAME_CONFIG.rounds; round++) {
    const records = gameState.eventHistory.filter(e => e.round === round);
    assert.equal(records.length, GAME_CONFIG.events.limitsByRound[round - 1]);
    assert.equal(new Set(records.map(e => e.type)).size, records.length);
  }
});

function withDialog(run) {
  const original = globalThis.document;
  const focusTarget = { focus() {}, isConnected: true };
  const nodes = {
    '#dialog-content': { innerHTML: '' },
    '#game-dialog': { open: false, dataset: {}, querySelector: () => focusTarget,
      showModal() { this.open = true; }, close() { this.open = false; } },
  };
  globalThis.document = { activeElement: focusTarget, querySelector: selector => nodes[selector] };
  try { run(nodes); } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
}

test('controller completes each no-event round once, including consecutive empty rounds', () => withDialog(() => {
  setup({ views: 10000 }); let completions = 0;
  const controller = createEventsController({ rng: () => 0.99, onComplete: () => { completions++; } });
  for (let round = 1; round <= GAME_CONFIG.rounds; round++) {
    controller.start(); controller.start();
    assert.equal(completions, round);
    if (round < GAME_CONFIG.rounds) nextRound(1000);
  }
}));

test('controller double clicks cannot duplicate payments or skip the second event', () => withDialog(nodes => {
  setup({ round: 3 }); let completions = 0;
  const controller = createEventsController({ rng: () => 0, onComplete: () => { completions++; } });
  controller.start();
  controller.actions['event-accept'](); controller.actions['event-accept']();
  assert.equal(gameState.brandDeals, 1);
  controller.start(); // Result remains visible on repeated start.
  assert.match(nodes['#dialog-content'].innerHTML, /Collaboration accepted/);
  controller.actions['event-continue'](); controller.actions['event-continue']();
  assert.equal(completions, 0);
  assert.match(nodes['#dialog-content'].innerHTML, /event-fight/);
  controller.actions['event-ignore'](); controller.actions['event-ignore']();
  assert.equal(gameState.controversies, 1);
  controller.actions['event-continue'](); controller.actions['event-continue']();
  assert.equal(completions, 1); assert.equal(nodes['#game-dialog'].open, false);
  setup(); controller.reset(); controller.start(); controller.actions['event-reject']();
  controller.actions['event-continue']();
  assert.equal(completions, 2); assert.equal(gameState.brandRevenue, 0);
}));

test('GAME_CONFIG.events is the single event balance source', () => {
  const events = GAME_CONFIG.events;
  assert.equal(events.rulesVersion, 'events-v1');
  assert.deepEqual([...events.limitsByRound], [1, 1, 2, 2, 2, 2]);
  assert.equal(events.limitsByRound.length, GAME_CONFIG.rounds);
  for (const legacy of ['maxPerGame', 'friendlyThreshold', 'friendlySentiment', 'otherSentiment']) {
    assert.equal(Object.hasOwn(events.brand, legacy), false, legacy);
    assert.equal(Object.hasOwn(events.backlash, legacy), false, legacy);
  }
  const fits = Object.values(events.brand.fits);
  assert.equal(Math.round(fits.reduce((sum, fit) => sum + fit.weight, 0) * 100), 100);
  assert.deepEqual(fits.map(fit => fit.brandRisk), [0.05, 0.15, 0.30]);
  assert.deepEqual(fits.map(fit => fit.sentiment), [4, 0, -4]);
});

test('event growth invokes the result cue once after resolving and displaying effects', () => withDialog(nodes => {
  setup({round:3,views:55000,content:'comedy',creator:'entertainment'});
  const heard=[];
  const controller=createEventsController({rng:()=>0,onResultShown:result=>heard.push({result,html:nodes['#dialog-content'].innerHTML})});
  controller.start();
  assert.equal(heard.length,0);
  controller.actions['event-accept']();
  assert.equal(heard.length,1);
  assert.deepEqual(heard[0].result,{spent:0,views:0,followers:0});
  controller.start(); // reopening an existing result is silent
  assert.equal(heard.length,1);
  controller.actions['event-continue']();
  controller.actions['event-fight']();
  assert.equal(heard.length,2);
  assert.ok(heard[1].result.views>0 && heard[1].result.followers>0);
  assert.match(heard[1].html,/You joined the debate/);
  controller.actions['event-fight']();
  assert.equal(heard.length,2);
}));
