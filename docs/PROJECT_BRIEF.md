# Creator Strategy Simulator

## What we are building

A browser-based Creator Strategy Simulator, written with HTML, CSS, and JavaScript. The visual direction is an original, colorful pixel life-simulation game.

The player chooses a creator identity, reads a changing fictional market, chooses content, receives organic performance, and decides whether to Promote, Optimize, Pivot, or Hold. In the completed game, contextual brand opportunities and backlash will respond to the player's decisions. After three operating rounds, Creator Wrapped reflects the whole career.

**Success as a creator can mean different things. High views, business success, controversy, and sustainable audience growth are different strategies.** Players should discover those trade-offs through decisions, not a single win condition.

## Intended flow

Start → How to play (4 cards) → Choose Creator → Day card → Plan (market and video side by side) → Organic Performance → Operation → Result → Conditional Event → Next Round → Creator Wrapped

Events will be temporary overlays, not required standalone pages. The current prototype has no automatic event checkpoint yet.

## Educational purpose

Demonstrate variables/state, functions, events, conditionals, arrays/objects, interaction patterns, and computational modeling. Keep code understandable and feature ownership clear. No framework is required.

## Current status

This is a Phase 1 visual prototype with a working shared foundation, deterministic sample results, and basic accounting. It is not the completed V1 simulation. No Phase 2 game logic was added during team preparation.

Substantially working: Creator Selection, changing Trend Briefs, content presentation, one shared gameState, persistent HUD, round progression, follower/accounting foundations, basic operation interactions, and accumulated Wrapped metrics.

Pending Phase 2: organic scoring, performance-tier promotion efficiency, optimization affecting performance, automatic brand/backlash events, event consequences and limits, Best Content Lane by performance, operating strengths, and four-persona scores.

## Fictional data

All market values, probabilities, and performance figures are simulated game-design data. This does not simulate the real TikTok algorithm or predict real creator success. The original spreadsheet is a reference; the team's executable V1 rules live in js/config.js and are documented in [GAME_RULES.md](GAME_RULES.md).

See [TEAM_WORKFLOW.md](TEAM_WORKFLOW.md) for ownership and [STATE_CONTRACT.md](STATE_CONTRACT.md) for preserved state fields and known behavior.
