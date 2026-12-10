# Shared state contract and known prototype behavior

Recorded before the team-preparation refactor. No existing state fields are removed or renamed by that refactor.

`js/state.js` exports exactly one `gameState` object. All runtime modules import this reference. `resetGame()` replaces its properties in place rather than replacing the object. Keep every money, view, follower, sentiment, and round value here; do not create independent feature-local player state.

## Existing fields

| Fields | Meaning |
| --- | --- |
| `creatorType`, `currentRound`, `phase`, `currentContent` | Identity, career day, active screen, selected category |
| `budget`, `totalSpent`, `totalViews`, `followers`, `sentiment` | Career totals and current audience relationship |
| `brandRevenue`, `brandDeals`, `controversies` | Event totals; remain zero in Phase 1 |
| `optimizationBonus`, `optimizationCount`, `contentPath` | Current category path and its optimization progress |
| `nextRoundPenalty` | Reserved for event consequences; unused in Phase 1 |
| `currentPerformance` | Active post, including base/organic/current views, followers, round, content, sample label, null performance score, and prototype flag |
| `lastOperation` | Most recently committed operation, including its round; prevents a second operation that day |
| `eventHistory` | Reserved event records; empty in Phase 1 |
| `campaignHistory` | One record per published video; a pivot creates a second record on that day |

## Overlapping data that must stay consistent

Career totals overlap with post totals in `campaignHistory`. `currentPerformance` and the latest history entry are separate objects. Their values do not synchronize automatically. Operations currently update both; future events must preserve the same accounting invariants:

```text
totalViews = sum(campaignHistory[*].views)
followers = sum(campaignHistory[*].followers)
budget = initial budget - totalSpent + brandRevenue
```

`currentContent` describes the selected/active lane; `contentPath` identifies the lane whose optimization is tracked. `lastOperation` is not a new history store. A pivot records the old post as `pivot-away` and a new post as `pivot`.

## Known behavior deliberately preserved

- Selecting a different content category resets optimization immediately. Switching back before publication does not restore the bonus. This is a known issue for a future feature PR, not a fix in the team-preparation refactor.
- Every organic result uses deterministic fixtures and the label “Good Start”; `performanceScore` is null. Stored optimization bonuses do not affect those results.
- `GAME_CONFIG.prototype.enabled` is descriptive metadata, not a switch to a completed engine.
- Event previews never mutate player state, trigger automatically, or enforce occurrence limits.
- Wrapped always shows an illustrative persona and strengths. Best lane compares average final sample views per post. A pivot-day timeline labels the final lane while displaying all that day’s views.
- The organic-screen copy says no money has been spent even on later days; this existing copy is preserved.
- Refreshing starts a new in-memory career. Hashes label phases and cannot replay completed turns.

Discuss state/schema changes with all owners before implementation. Person 4 owns integration of shared contracts; Person 2 owns post and career accounting.
