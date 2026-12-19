# Creator Life · Cozy Pixel Loft

[Play the previous Pixel Studio version](https://creator-life-studio.heatherma1026.chatgpt.site/)

## Cozy Pixel Loft update

This review branch is based on `feature/pixel-studio`. It preserves the six-day game rules, state model, operation accounting, event probabilities and persona scoring. The original team branch and deployed demo remain available for comparison.

- Original low-saturation loft art with three coordinated lighting states and one consistent sprite style.
- Day calendar and four individually revealed career metrics, plus a three-button studio dock.
- Per-day Trends → Create guidance; reviewing the market highlights the next action.
- Prioritized market, performance, strategy and Wrapped information. Detailed numbers remain available on demand.
- All assets are local under `assets/loft/`; `npm run build` does not require the older sprite sheets.
- Original looped cozy instrumental score and soft button sounds generated locally with Web Audio. Music starts after the first control activation, continues across the six days, and pauses in background tabs. Separate music and sound-effect toggles beside the guide remember the player’s settings. Confirmed spending makes a short coin clink; actual new views or followers make an ascending chime after the result appears. Paid growth plays both in sequence. Previews, cancelled actions and zero growth do not produce outcome sounds.

Run `npm start` and open http://127.0.0.1:4173/. Run `npm run check` and `npm run build` before deployment.

The historical prototype status below describes Phase 1 rather than the current integrated logic.

An original pixel-style browser life simulator built with HTML, CSS, and JavaScript. Choose a creator, read a changing fictional market, publish content, and decide whether to Promote, Optimize, Pivot, or Hold across six rounds. Creator Wrapped records the resulting career.

Team source: [zx2602/creator-strategy-simulator](https://github.com/zx2602/creator-strategy-simulator).

**This is the Phase 1 prototype and verified team-development baseline, not the completed V1 game.** All market data and probabilities are fictional; this does not reproduce TikTok or predict creator success. No framework, package installation, external font service, or third-party asset is required.

## Project documentation

- [Project brief](docs/PROJECT_BRIEF.md): concept, intended experience, educational purpose, current status.
- [Game Logic V1](docs/GAME_RULES.md): agreed values and formulas from `GAME_CONFIG`, with explicit prototype exceptions.
- [Visual guide](docs/VISUAL_GUIDE.md): original pixel direction, reusable styles, tokens, and CSS ownership.
- [Team workflow](docs/TEAM_WORKFLOW.md): four roles, branches, PR process, shared-file rules, build/deployment workflow.
- [State contract](docs/STATE_CONTRACT.md): every existing state field, overlapping data, and known behavior deliberately preserved.
- [Baseline verification](docs/VERIFICATION.md): what was compared and tested during this refactor.

## Run locally

From this folder:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173`. Serve over HTTP: JavaScript modules do not reliably load by double-clicking `index.html`. Runtime files are ready to serve without building.

Node.js is used only for development checks and static packaging:

```sh
node scripts/check.mjs
node scripts/build.mjs
```

If npm is installed, `npm start`, `npm run check`, and `npm run build` invoke the same commands. No dependency installation is needed.

## Current status

Substantially working: Creator Selection, two cycles of the three-round market, Content Selection presentation, one shared `gameState`, persistent HUD, round progression, follower conversion and accounting foundations, basic operation interactions, accumulated Wrapped metrics, reset, and JSON career export.

Phase 2 remains pending: real Organic Performance scoring, performance-tier promotion efficiency, optimization affecting real performance, automatic Brand Deal/backlash events, real event consequences and once-per-game limits, Best Content Lane by performance, Operating Strength calculations, and all four persona scores.

Organic views still use deterministic fixtures. Event dialogs remain non-mutating previews. Wrapped persona and strengths are fixed illustrations. The existing content-selection optimization-reset issue is documented and preserved; fixing it belongs in a separate feature PR.

## Source structure

```text
index.html
assets/
  backgrounds/             Original studio scene
  characters/              Three original portraits
  icons/                   Original favicon
  ui/                      Bundled original pixel font
css/
  tokens.css               Shared design tokens
  base.css                 Reset, page shell, typography, accessibility
  components.css           Shared buttons, HUD, panels, meters, dialogs
  screens/
    start.css              Original start screen
    creator-market.css     Creator, market, and content presentation
    operations.css         Organic result and operating desk
    events.css             Event-specific extension point
    wrapped.css            Career record, persona sheet, timeline
js/
  config.js                Frozen V1 rules + explicitly separate demo data
  state.js                 One shared gameState; in-place reset
  app.js                   Initialization, navigation, feature wiring
  engine.js                Thin compatibility exports; no implementation
  ui.js                    Thin compatibility exports; no implementation
  shared/
    ui.js                  Reusable primitives, formatting, presentation labels
    hud.js                 Persistent player stats
    modal.js               Dialog lifecycle, focus, feedback
    logic.js               Generic clamp and pending-result helper
    render.js              Integration-owned screen registry and render shell
    shell.js               Start, 3-step day track, how-to-play cards, day card, restart dialog
    trail.js               Display-only day-start numbers for HUD arrows and the budget trend
  features/
    creator-market/
      logic.js             Creator selection and current market access
      view.js              Creator selection; market and video choice side by side (Plan screen)
      controller.js        Feature input handlers
    operations/
      logic.js             Content path, followers, performance/action demos
      view.js              Organic result, operations, action/result dialogs
      controller.js        Publishing/actions and unconfirmed modal choices
    events/
      logic.js             Pending V1 event entry points
      view.js              Existing brand/backlash dialog previews
      controller.js        Preview interactions
    wrapped/
      logic.js             Actual accumulated metrics + illustrative results
      view.js              Creator Wrapped
      controller.js        Career export and restart action
scripts/
  check.mjs                Recursive syntax checks + both smoke suites
  smoke.mjs                Existing accounting/operation checks
  render-smoke.mjs         Screen/dialog module integration checks
  build.mjs                Rebuilds static dist/ from source
docs/                     Team documentation listed above
.openai/hosting.json        Existing private Site deployment identity
```

## Four-person ownership

| Person | Branch | Scope |
| --- | --- | --- |
| 1 | `feature/creator-market` | Creator + Market, Content Selection presentation, shared visual consistency |
| 2 | `feature/core-operations` | Organic Performance, all four actions, followers, budget/views/history accounting |
| 3 | `feature/events` | Brand/backlash triggers, responses, event history and limits |
| 4 | `feature/wrapped-integration` | Wrapped metrics, strengths/personas, integration, testing, PR review/merging |

Each feature owns its `logic.js`, `view.js`, `controller.js`, and screen stylesheet. Person 1 owns the start-screen styles; shared shell and registry changes are coordinated with Person 4.

## Shared contracts

Always import the existing `gameState` from `js/state.js`; never recreate money, views, followers, sentiment, or round state in a feature. Its fields and reset identity are unchanged. Fixed balance and presentation thresholds live in `GAME_CONFIG` in `js/config.js`; UI displays derive costs and limits from it.

`logic.js` owns calculations/mutations. `view.js` owns feature markup. `controller.js` connects feature events to logic and receives navigation/render callbacks. `app.js` owns overall phase flow. Shared UI, HUD, and modal code are reused rather than copied.

The old `js/engine.js` and `js/ui.js` paths remain small re-export facades so existing imports/tests continue working. New code should import the relevant feature/shared module directly. Pending V1 functions still return `{ implemented: false, phase: 2, function: '…' }`.

## Branch workflow

`main` is the stable shared baseline. Pull latest `main`, switch to your feature branch, work, commit, push, open a PR targeting `main`, review, then merge. New gameplay work does not go directly on `main`.

Coordinate changes to `state.js`, `config.js`, `app.js`, shared UI/CSS, the render registry, and test/build files. See [TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) for copyable commands and the content-presentation/accounting boundary between Persons 1 and 2.

## Generated output and deployment

`dist/` is generated and Git-ignored. It was removed from tracking to prevent duplicate branch conflicts; required deployment files were not removed from the source or build workflow.

Run checks, then `node scripts/build.mjs` before deployment. The build recursively copies all runtime source/assets into `dist/`, including nested feature modules and stylesheets. `.openai/hosting.json` still points to that output for the existing private Site. Do not edit `dist/` manually or change the hosted Site identity when connecting GitHub.

This team-preparation task creates a source baseline; it does not add Phase 2 gameplay or change Site sharing. Browser/layout verification is distinct from the lightweight render smoke tests.
