# Team baseline verification

Verified against the original Phase 1 source at commit `223694d0f0ac5da84796a20617bd6198a325a4c0` on December 10, 2026. This is a structural refactor; no Phase 2 gameplay or balance changes were implemented.

## Preserved contracts

- `js/state.js` is byte-for-byte unchanged. All existing keys and in-place reset identity remain.
- Every existing value in `GAME_CONFIG` is unchanged. Added config fields relocate existing UI thresholds and demo label/offer/strength literals; they do not introduce new game rules.
- Original artwork, font, tokens, base CSS, and component CSS are unchanged.
- Screen CSS was separated by ownership without changing selector declarations or media-query behavior.
- Legacy engine/UI import paths remain thin re-export facades. No feature owns another player-state object.
- Known issues and illustrative results remain documented in [STATE_CONTRACT.md](STATE_CONTRACT.md), not silently fixed.

## Automated checks

`node scripts/check.mjs` passes recursive syntax checks for all 23 runtime JS modules, the unchanged existing state/accounting smoke suite, and the added renderer integration suite.

A one-time comparison against the original source also passes:

- 72 three-round careers covering all identities, content lanes, and operating choices.
- 432 exact state comparisons after publishing and actions.
- 117 exact screen/dialog markup comparisons.
- Equality of every original config value and the complete state source file.

These comparisons were run from scratch files outside the repository. The repository's repeatable checks remain in `scripts/`; no second copy of the old game is shipped as a new runtime.

`node scripts/build.mjs` regenerates ignored `dist/` recursively. The existing hosting manifest and deployment-required source/assets remain available.

## Browser verification

The original and refactored prototype were compared in the browser at matching sizes: 1280px desktop, 777px intermediate, and 390px mobile. Fourteen recorded states cover Start, Creator Selection, Trend Brief, Content Selection, Organic Performance, Operation, promotion selection/result, the next-round market, pivot selection, Wrapped, both event previews, and mobile Wrapped.

Rendered markup, HUD values, dialog content, and computed layout/typography/color properties match. Intermediate captures differed only because of viewport overrides or transient pointer-hover transforms; comparisons were repeated at matching sizes. Original hover CSS is retained.

Manual interaction verification covers all four actions, three-day progression, changing markets, HUD updates, fixed illustrative Wrapped, non-mutating event previews, successful career-download initiation, restart from Wrapped, and restart through the home dialog. No browser console errors or warnings were observed.

## Scope limits

Passing checks establish parity with Phase 1. They do not validate an implemented random-performance model, automatic events, event consequences, earned strengths, or persona scores. Those remain Phase 2 work.

GitHub publication and the final `main` commit are reported in the delivery message and repository history. No hosted Site publication or sharing change is part of this team-baseline task.
