# Creator Life · Cozy Pixel Loft

**Final integrated project — Design with Code & Computation**

[Play the final game](https://creator-life-cozy-loft.manchizixuan.chatgpt.site/)

Creator Life is an original pixel-art browser simulation of a creator's career. It explores how changing audience interests, content decisions, promotion budgets, and platform feedback shape growth. All market data and probabilities are fictional; the game is an educational model, not a prediction of real platform success.

## How to play

1. Choose one of three creator identities and begin with $500.
2. Review the current Trend Brief to compare popularity, market change, competition, and audience fit.
3. Publish content, review organic performance, and choose Promote, Optimize, Pivot, or Hold.
4. Continue across six days, responding to changing trends and behavior-dependent brand or backlash events.
5. Review your Creator Wrapped: career statistics, strategy strengths, content lane, and one of four creator personas. Start a new career to explore a different strategy.

The final Cozy Loft interface uses original, coordinated pixel art, a day calendar, tap-to-reveal career metrics, a compact studio dock, and next-step guidance. Music and sound effects can be controlled separately. Button clicks, confirmed spending, and actual increases in views or followers have distinct sounds. The original instrumental loop and effects are generated locally with Web Audio.

## Run locally

No dependencies or external asset services are required. From the repository root:

```sh
npm start
# Or: python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/. Use an HTTP server rather than opening index.html directly because the game uses JavaScript modules.

```sh
npm run check
npm run build
```

The checks exercise module syntax, gameplay, operations, events, Wrapped, audio, and rendering. The build generates the static `dist/` directory, which is intentionally Git-ignored. The hosted final game uses the same runtime source and assets as this release.

## Source structure

| Path | Responsibility |
| --- | --- |
| `index.html`, `studio.css`, `css/` | Page and shared visual system |
| `assets/loft/` | Original Cozy Loft artwork and icons |
| `js/config.js`, `js/state.js` | Shared game rules and state |
| `js/app.js`, `js/studio.js` | Navigation, interaction and final studio interface |
| `js/features/creator-market/` | Creator, market and content selection |
| `js/features/operations/` | Organic performance, decisions and accounting |
| `js/features/events/` | Brand and backlash triggers and consequences |
| `js/features/wrapped/` | Career analysis and outcome |
| `js/shared/` | Shared UI, dialogs, feedback and audio |
| `scripts/` | Checks, smoke tests and static build |

The features share one gameState. Calculations and mutations belong in logic modules, feature presentation in view modules, and user actions in controllers. Configuration centralizes game rules and thresholds. New work should preserve these contracts.

## Team contributions

| Team role | Scope |
| --- | --- |
| 1 | Creator selection, market research, content selection and visual consistency |
| 2 | Organic performance, four operation choices, budget and growth accounting |
| 3 | Brand deals, backlash events and event consequences |
| 4 | Creator Wrapped, persona and strategy analysis, integration and testing |

The final main branch integrates the team's feature work, the six-day expansion, the original Cozy Loft redesign, and the subsequent audio improvements. Development branches, pull requests, and commit history remain available as records of the process. For future changes, branch from main, make a focused commit, and open a pull request; coordinate edits to shared state, configuration, and UI.

## Design and development documentation

These documents preserve the team's original design decisions, logic sheet, implementation contracts, and prototype history. Historical descriptions of earlier phases should not be interpreted as limitations of the final game.

- [Project brief](docs/PROJECT_BRIEF.md)
- [Game rules and data](docs/GAME_RULES.md)
- [Visual guide](docs/VISUAL_GUIDE.md)
- [Team workflow](docs/TEAM_WORKFLOW.md)
- [State contract](docs/STATE_CONTRACT.md)
- [Baseline verification](docs/VERIFICATION.md)

[Earlier Pixel Studio prototype (archive)](https://creator-life-studio.heatherma1026.chatgpt.site/)
