# Creator Life — Phase 1

A dependency-free, original pixel-style visual prototype for the Creator Strategy Simulator. All market data, probabilities, and outcomes are fictional. The project brief is the agreed V1 source; no balance values have been replaced.

## Run locally

From this folder:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173`. Serve the folder over HTTP: native JavaScript modules cannot reliably load by double-clicking `index.html`.

Node.js is only needed for development checks and deployment packaging, not to play:

```sh
node scripts/check.mjs
node scripts/build.mjs
```

If npm is installed, `npm start`, `npm run check`, and `npm run build` run the same commands. No install step or third-party dependencies are needed.

## Structure

```text
index.html
assets/
  backgrounds/studio.svg
  characters/{lifestyle,knowledge,entertainment}.svg
  icons/favicon.svg
  ui/creator-pixel.ttf
css/
  tokens.css       Shared palette, typefaces, spacing, borders, shadows
  base.css         Reset, page shell, typography, responsive header/footer
  components.css   Buttons, panels, HUD, meters, badges, dialogs
  screens.css      Screen-specific layouts and responsive variants
js/
  config.js        Deep-frozen V1 rules, screen names, separate demo fixtures
  state.js         The one gameState object and in-place reset
  engine.js        All state mutations, demo calculations, Phase 2 stubs
  ui.js            Shared components, screens, HUD, modal rendering, formatting
  app.js           Controller, navigation, events, and transient UI selection
scripts/
  check.mjs        Syntax checks followed by state smoke checks
  smoke.mjs        Accounting and career-flow checks
  build.mjs        Copies runtime files into dist/
.openai/
  hosting.json     Private Sites identity and static output configuration
dist/             Generated static deployment output
```

## Phase 1 scope

Working: seven named screens, three-day navigation, three selectable creator identities, exact V1 market tables, four content lanes, creator fit, deterministic sample organic views, follower conversion, a persistent HUD, basic promotion/optimization/pivot/hold demos, working budget/spending accounting, reusable native modal dialogs, non-mutating event previews in the Field Guide, an illustrative Wrapped, JSON career export, and reset.

Each operation commits once per round. Publishing cannot be replayed to inflate stats. Optimization is limited to twice per content path. A pivot preserves existing totals, starts a separate sample post at 75% reach, and resets path optimization. Nothing is saved across refreshes.

Deliberate placeholders: performance scores, organic randomness, promotion tier efficiency, optimization effects on performance, contextual event probabilities and outcomes, next-round penalties, earned operating strengths, and final four-persona scoring. The Wrapped persona and strengths are always illustrative, clearly labeled, and are not inferred from strategy. Brand and backlash dialogs do not mutate state. Best lane temporarily compares average sample views per published video; Phase 2 should compare average performance scores.

Demo data lives only in `GAME_CONFIG.prototype`. It is not a second balance system. The prototype deliberately implements enough accounting to make the framework reviewable, without completing the final simulation.

## Shared contracts

Import the state; never recreate it:

```js
import { gameState } from './state.js';
import { GAME_CONFIG } from './config.js';
```

`resetGame()` mutates the existing object in place, preserving every module’s reference. `gameState` holds current player facts, including budget, totalSpent, currentRound, currentPerformance, optimizationCount, eventHistory, and campaignHistory. `GAME_CONFIG` holds world rules and is recursively frozen. Do not introduce screen-local copies of money, followers, sentiment, or histories.

Engine functions own calculations and state changes. `app.js` connects DOM events to those functions, then calls UI rendering. UI-only modal choices such as a pending promotion amount live in the controller and are not a second player state.

`campaignHistory` contains one entry per published video. Pivoting produces an additional entry in that day. Every post tracks its own views/followers; their sums equal career totals. `currentPerformance` describes the active post. `lastOperation` records the committed operation and round. Phase 1 records `performanceScore: null` rather than inventing a final score.

## Navigation

```text
start → creator → trends → content → performance → operation
                      ↑                               │
                      └──────── next day ──────────────┘
                                             day 3 → wrapped
```

`navigate(phase)` in `app.js` is the single navigation entry point. Routes are named in `SCREEN_FLOW`; `gameState.phase` is authoritative. The URL hash labels the active screen. History uses replace semantics so browser Back cannot replay completed publishes. Content selection can revisit the current market before publication. Deep linking and persistence are intentionally deferred.

Events are overlays, never standalone routes. `showModal`, `hideModal`, `updateHUD`, `renderStat`, `renderTrendCard`, `renderContentCard`, and `showFeedback` are reusable exports in `ui.js`. Dialogs use native focus trapping, keyboard support, and labeled headings. End-of-day dialogs require their continue action so a committed turn cannot strand the player.

## Suggested team handoff

| Module owner | Extend | Shared contracts |
| --- | --- | --- |
| Creator + market | Creator/trend renderers in `ui.js`; content selection | `GAME_CONFIG.creators`, `getMarket()`, `chooseCreator()` |
| Performance + operations | Replace demo calls with V1 engine functions | `currentPerformance`, path optimization, campaign accounting |
| Events + Wrapped | Event checks/resolution and four-persona scoring | `eventHistory`, `campaignHistory`, shared modal and HUD |

Screen renderers may later move into `js/screens/` without changing state ownership. Keep common components in `ui.js` and all CSS values in the existing shared tokens.

The Phase 2 functions `calculatePerformance`, `calculatePromotion`, `applyOptimization`, `pivotContent`, `checkBrandDeal`, `checkBacklash`, and `calculateCreatorPersona` currently return `{ implemented: false, phase: 2, function: '…' }`. Replace these intentionally; do not mistake them for working calculations. `calculateFundingEfficiency` is active and returns `null` for zero spend so the UI shows “No spend”.

## Visual ownership and verification

The studio, portraits, favicon, and bitmap display font are original project assets, authored for this prototype. No external image, font CDN, framework, or game asset is used. Use the display font for short labels; body copy uses readable system fonts. The page respects reduced motion and provides visible keyboard focus.

Verified: all five JS modules pass syntax checks; smoke checks cover all identities, all operations, accounting, no-spend handling, optimization limits, affordability, repeated actions, reset reference integrity, and explicit Phase 2 stubs. Browser walkthroughs cover Start through three-day Wrapped, all four operations, both event-dialog previews, reset, and a successful JSON career download. Responsive inspection covers 390px mobile layouts and the 1280px desktop market; the mobile market has no horizontal overflow. No browser errors or warnings were reported.
