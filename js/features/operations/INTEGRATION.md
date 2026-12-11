# Operations integration — Phase 2C

The live Operations controller now uses the real engine. Prototype exports remain
available for compatibility. The Phase 2B action formulas remain provisional team
decisions; this integration does not change them.

## Entry points

Import directly from `js/features/operations/logic.js`:

- `publishContent({ rng })` commits a real post once per round.
- `previewOperation(action, amount, pivotKey, { rng })` returns an immutable,
  uncommitted result. `commitOperation(preview)` commits that exact result once.
- `applyOperation(...)` combines preview and commit when no displayed preview is
  needed. Never use it after showing a Pivot preview: commit the displayed token.
- `advanceRound()` requires the current round's operation to be complete. It
  returns false after the third round so the existing app can open Wrapped.

The existing `createOperationsController({ navigate, renderScreen })` interface
is preserved, with optional `rng` injection for tests. `clearPending()` abandons
uncommitted input. Existing app close/Escape/restart handlers already call it.
Views never draw random values. Re-selecting the same Pivot category preserves
its preview; changing category or reopening a cancelled choice makes a new one.
Any shared state change invalidates an outstanding preview, including a phase
change. Commit before navigating or applying event consequences.

## Shared data available to Events and Wrapped

No shared fields were added or renamed. Always import `gameState` from state.js.

- `currentPerformance`: `round`, `content`, `baseViews`, `organicViews`, `views`,
  `followers`, `label`, `performanceScore`, `isPrototype`.
- `label` preserves the initial organic tier; `performanceScore` includes any
  Optimize applied to that post. `baseViews` is creator-adjusted, before actions;
  Pivot scales initial `organicViews` and `views` by 0.75, retaining that base.
- `campaignHistory`: each post has those fields plus `action` and `trend`.
  Pivot preserves the old post as `pivot-away` and creates a new `pivot` record.
- `lastOperation`: `action`, `cost`, `views`, `followers`, `pivotKey`, `sentiment`,
  `round`, `isPrototype`. Its views/followers are increments, not career totals.
- Career totals: `budget`, `totalSpent`, `totalViews`, `followers`, `sentiment`,
  `brandRevenue`, `brandDeals`, `controversies`; reserved `eventHistory` and
  `nextRoundPenalty` are unchanged and not used by Operations.
- `contentPath`, `optimizationBonus`, `optimizationCount` track the continuous
  committed category. Tentative selections do not reset them.

## actionRisk without conflicting state

`previewOperation()` and `commitOperation()` return `actionRisk` from GAME_CONFIG.
It is not added to shared state. A future event checkpoint can consume the
committed result directly. Until an app-owned checkpoint is coordinated, Person 3
can derive the identical value from shared `lastOperation` and frozen config:

```js
const operation = gameState.lastOperation;
const actionRisk = operation.action === 'promote'
  ? GAME_CONFIG.actions.promote.tiers.find(tier => tier.cost === operation.cost).risk
  : GAME_CONFIG.actions[operation.action].risk;
```

Only use this after a successful operation in the current round. Do not store a
second risk/career counter. No Events callback or automatic checkpoint is wired.
Event outcomes must keep career totals, current post, and its history record
synchronized; a shared event accounting interface remains to be agreed.

## Pending ownership coordination

- Person 3/4: post-operation event checkpoint, event ordering and exposure scope,
  outcome accounting, and penalty consumption. Do not navigate before events end.
- Person 4: Wrapped still uses its existing illustrative persona/strengths and
  average-view best lane. Real scores/history are now available for its own work.
- Shared header, Field Guide, README, and global Phase 1 wording still describe
  the baseline. Their owners must approve updates; Operations does not edit them.
- The shared check script is unchanged. Run independent tests explicitly with
  `node --test js/features/operations/*.test.mjs`, plus `node scripts/check.mjs`.
