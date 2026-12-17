# Random events feature branch

This is an opt-in implementation on `feature/events`, based on main `2d6c260`.
Open `js/features/events/lab.html` through a local HTTP server to test it.
The main application still uses its original non-mutating preview dialogs.
No shared state fields, configuration, app wiring, or other owners' files change.

## Rules for review

- A real operation must finish before the event checkpoint.
- Brand invitations require at least **25,000 total career views**, regardless
  of budget, followers or sentiment. Existing GAME_CONFIG exposure tiers, base
  offers, creator appeal, and content friendliness determine the probability.
  Reaching the threshold does not guarantee an offer.
- Round 1 checks brands only; round 2 checks both types but displays at most one;
  rounds 3–6 can each display two, at most one of each type. Types can recur across rounds.
  Adopted as Events V1 (Dec 2026); it replaced the old `maxPerGame: 1` caps.
- If both types trigger in round 2, select one with equal probability. Carry the
  other type/source to round 3 without rerolling its occurrence. Revalidate its
  eligibility and generate the offer using the current lane and totals; do not
  preserve stale payouts or fit. No deferrals survive the final round.
- Content backlash uses current post views (not lifetime views or all posts from
  a Pivot round), controversy / 100, creator risk, and the committed action risk.
- Sponsored backlash checks the latest earlier accepted deal that has not already
  caused sponsored backlash. Rejected offers do not unlock it. Acceptance today
  cannot cause sponsored backlash at the same checkpoint. If both backlash
  sources succeed, select one equally; they share a single backlash slot.
- Seven fictional brands have per-lane fit pools. High / medium / low fit weights
  are 60 / 25 / 15 percent, payout multipliers 1 / 1.15 / 1.35, and sentiment
  changes +4 / 0 / -4. Round payouts to the nearest $10. Decline gives +2 sentiment.
  Prefer unseen brands within the drawn fit pool; reuse only if that pool is
  exhausted. This preserves fit probabilities even when few brands remain.
- Sponsored backlash probabilities (adopted as Events V1) are
  5 / 15 / 30 percent by the fit captured at acceptance. They are independent
  of today's exposure, since they refer to that earlier sponsorship.
- Existing fight / ignore / apologize sentiment effects remain -8 / -4 / +8.
  Fight adds 15% of current post views, rounded, and normal organic follower
  conversion (a proposed accounting rule). Career, post, and history update
  together. Sentiment is clamped to 0–100; records store actual clamped changes.
- Apology sets a -6 next-round score penalty. Final-round apologies have no
  nonexistent future penalty, and the UI explicitly says so.

These rules were approved as Events V1 (Dec 2026). Every balance value above now
lives in `GAME_CONFIG.events` (`limitsByRound`, `backlashFromRound`,
`brand.fits`, `rulesVersion: 'events-v1'`). The old `maxPerGame` caps and the
friendliness ≥75 sentiment rule were removed. `rules.js` keeps only the brand
catalogue and `brandFit`.

## Integration API for Person 4

```js
import { createEventsController } from './features/events/controller.js';
import { applyNextRoundPenalty } from './features/events/logic.js';

const events = createEventsController({
  renderScreen,
  onComplete: () => navigate(advanceRound() ? 'trends' : 'wrapped'),
});
// Add ...events.actions to the app's delegated action map.
// Replace the old next-round handler with () => events.start().
// It runs only when the completed operation result is acknowledged.
// Keep the non-closeable dialog's existing Escape guard.
// On every restart call events.reset() together with resetGame().
```

`start()` opens a choice, then a result. Continue opens the second event or calls
`onComplete` once. No-event checkpoints call it immediately. `renderScreen`
must not mutate gameState or advance a round during a checkpoint. Random draws
happen once at `begin`, never during render. Stale state and duplicate responses
are rejected. The controller provides no extra global event listeners.

Coordinate one additional hook with Operations: immediately after `publishContent`
and before navigating to performance or previewing operations, call
`applyNextRoundPenalty({ rng })`. It reclassifies the new post at score -6,
samples views within the adjusted tier, synchronizes accounting, and clears the
penalty exactly once. The standalone lab demonstrates this. It currently takes
a new organic draw; the team may instead refactor Operations to accept a score
modifier before its first draw. Do not apply it to a Pivot or operated post.

The old `checkBrandDeal` / `checkBacklash` names remain explicit pending stubs
because the shared baseline smoke test asserts that legacy contract. New code
uses `getBrandEligibility`, `getBacklashEligibility`, and `createEventSession`.
Person 4 can migrate/remove these facade stubs and shared smoke assertions in
the integration PR. They are not used by the new controller or lab.

## Event history and state

Every resolved record has `id`, `type`, `round`, `content`, `response`, `effects`
and `rulesVersion`. Brand records also have `brandId`, `brandName`, `fit`, `offer`,
`chance`, `totalViewsAtOffer`. Backlash records have `source` (`brand` or `content`),
`sourceEventId`, `chance`. Deferred records include `deferredFrom`.
`effects` stores deltas: budget, brandRevenue, brandDeals, views, followers,
sentiment, controversies, nextRoundPenalty. Only resolved events enter the array.
Wrapped should consume these records and existing career counters.

Pending queues/checkpoints are session-local uncommitted plans, not duplicate
player counters. Refresh/restart clears the in-memory career, as in the main
game. Call controller.reset on restart. No localStorage, external services,
AI transcripts, or conversation files are included in this feature.

## Verification

```sh
node --test js/features/events/*.test.mjs
node --test js/features/operations/*.test.mjs
node scripts/check.mjs
node scripts/build.mjs
```

The lab's controlled scenarios are explicitly labeled fixtures. Random mode uses
real probabilities. It imports production feature logic, not a duplicate engine.
