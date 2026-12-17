# Game Logic V1

Source of truth: [js/config.js](../js/config.js), GAME_CONFIG. These are the agreed fictional simulation values, not real platform data. Tables below were checked against the executable config during team preparation. No existing V1 balance values were changed and no discrepancy with the original agreed brief was found.

**Rules below describe intended V1 behavior. They are not a claim that every calculation is implemented.** See the final section for the active prototype exceptions.

## Starting state

6 rounds. Every creator begins with $500, 0 views, 0 followers, and 70 sentiment. Sentiment stays between 0 and 100. Budget carries between rounds. See [STATE_CONTRACT.md](STATE_CONTRACT.md) for all fields.

## Creator types

| Creator | View multiplier | Follower multiplier | Brand appeal | Backlash risk |
| --- | --- | --- | --- | --- |
| Lifestyle Creator | 1.00 | 1.00 | 1.15 | 0.80 |
| Knowledge Creator | 0.90 | 1.20 | 1.05 | 0.60 |
| Entertainment Creator | 1.15 | 0.90 | 0.90 | 1.25 |

Creator × content fit:

| Creator | Lifestyle Vlog | Study / Productivity | Comedy / Trend | Beauty / Fashion |
| --- | --- | --- | --- | --- |
| Lifestyle Creator | 95 | 72 | 78 | 90 |
| Knowledge Creator | 76 | 98 | 62 | 70 |
| Entertainment Creator | 82 | 58 | 100 | 76 |

## Content categories

| Content | Base conversion | Controversy | Brand friendliness |
| --- | --- | --- | --- |
| Lifestyle Vlog | 1.8% | 15 | 85 |
| Study / Productivity | 2.4% | 8 | 75 |
| Comedy / Trend | 1.3% | 60 | 55 |
| Beauty / Fashion | 2% | 25 | 90 |

## Six-round market

Rounds 4–6 reuse the market values for rounds 1–3 in order. All player progress carries over.

| Round | Content | Trend | Competition | Audience interest |
| --- | --- | --- | --- | --- |
| 1 | Lifestyle Vlog | 72 | 60 | 76 |
| 1 | Study / Productivity | 78 | 45 | 82 |
| 1 | Comedy / Trend | 88 | 82 | 90 |
| 1 | Beauty / Fashion | 74 | 70 | 79 |
| 2 | Lifestyle Vlog | 76 | 62 | 78 |
| 2 | Study / Productivity | 86 | 52 | 88 |
| 2 | Comedy / Trend | 79 | 88 | 84 |
| 2 | Beauty / Fashion | 82 | 68 | 85 |
| 3 | Lifestyle Vlog | 80 | 58 | 81 |
| 3 | Study / Productivity | 75 | 60 | 80 |
| 3 | Comedy / Trend | 92 | 90 | 93 |
| 3 | Beauty / Fashion | 77 | 75 | 82 |

Trend language: 85+ Surging ↑↑; 75–84 Rising ↑; 65–74 Stable →; below 65 Cooling ↓.

Competition: 80+ Very high; 65–79 High; 45–64 Medium; below 45 Low.

Audience interest: 85+ Very high; 75–84 High; 65–74 Medium; below 65 Low.

Creator-fit display labels are presentation aids, not a second performance formula: 90+ Natural fit; 75–89 Good fit; 65–74 Room to grow; below 65 A new challenge. All label thresholds now live in GAME_CONFIG.presentation.

## Organic Performance

```text
Performance Score = 5
  + Trend × 0.35
  + Audience Interest × 0.30
  + Creator-Content Fit × 0.25
  - Competition × 0.20
  + Optimization Bonus
```

| Level | Lower score bound | Base organic views | Promotion efficiency |
| --- | --- | --- | --- |
| Cold Start | 0 | 3,000–5,000 | ×0.75 |
| Average Start | 55 | 6,000–10,000 | ×0.90 |
| Good Start | 64 | 12,000–18,000 | ×1.00 |
| Breakout Start | 72 | 22,000–32,000 | ×1.10 |

Use each configured lower bound until the next tier's lower bound. Apply the creator's view multiplier after choosing base views. Controlled randomness within the configured ranges is planned, not active. Rounding and random sampling should be agreed when the performance engine is implemented; this refactor does not add a new rule.

## Followers

```text
Followers gained = New Views × Content Conversion
  × Creator Conversion Multiplier × Action Conversion Modifier
```

Promote uses ×0.85 on additional paid reach; Optimize uses ×1.15; Pivot and Hold use ×1.00. Organic views use ×1.00. The current prototype rounds each awarded follower increment to the nearest integer.

## Promote

| Spend | Reach multiplier | Conversion on paid reach | Action risk |
| --- | --- | --- | --- |
| $50 | ×1.35 | ×0.85 | ×1.00 |
| $100 | ×1.80 | ×0.85 | ×1.10 |
| $150 | ×2.25 | ×0.85 | ×1.25 |

The video's starting performance tier supplies the promotion-efficiency factor in the level table. Those factors are stored but not applied by Phase 1. Paid reach has lower follower conversion; organic followers are not retroactively reduced.

## Optimize

Cost $40. Add 8 to performance score, up to 2 optimizations per content path and 16 total bonus. Additional current-round views = Base Views ×0.65. Follower modifier ×1.15. Sentiment +2. Action risk ×0.80.

## Pivot

Cost $30. Stop the old video's growth, keep its earned totals, choose another category, and reset optimization. The new video's initial views = its Base Views ×0.75. Follower modifier ×1.00; action risk ×1.00.

## Hold

Cost $0. Additional views = Base Views ×0.35. No added optimization bonus. Follower modifier ×1.00; action risk ×0.70. Preserve budget for later choices.

## Event limits (Events V1)

Events are checked after each round's operating move. Round 1 can show at most 1 event (brand offers only). Round 2 can show at most 1 (brand or backlash). Rounds 3–6 can each show at most 2, one of each type. Brand deals and backlash can recur across rounds. If two events trigger in round 2, one is shown and the other carries to round 3. All event balance values live in `GAME_CONFIG.events`; see `js/features/events/INTEGRATION.md` for the detailed flow.

## Brand Deal

Base probabilities and offers use total career views:

| Total views: lower bound | Base probability | Offer |
| --- | --- | --- |
| 0 | 0% | $0 |
| 25,000 | 15% | $120 |
| 50,000 | 30% | $180 |
| 80,000 | 45% | $240 |
| 120,000 | 60% | $320 |

```text
Final chance = Base chance × Creator Brand Appeal
  × Content Brand Friendliness / 80
```

Each offer draws how well the brand fits the current content lane:

| Fit | Chance | Offer × | Sentiment on accept | Later sponsored-backlash chance |
| --- | --- | --- | --- | --- |
| Natural fit | 60% | ×1.00 | +4 | 5% |
| Some overlap | 25% | ×1.15 | 0 | 15% |
| Questionable fit | 15% | ×1.35 | -4 | 30% |

Accept: add the offer (rounded to $10) to budget and brand revenue; add one brand deal; sentiment changes by the fit. Reject: no payment; sentiment +2.

## Hater Backlash

Backlash can happen from round 2. Content backlash uses the current post's views for its exposure factor:

| Post views: lower bound | Exposure factor |
| --- | --- |
| 0 | ×0.15 |
| 10,000 | ×0.30 |
| 20,000 | ×0.50 |
| 40,000 | ×0.70 |

```text
Chance = Content Controversy / 100 × Exposure Factor
  × Creator Backlash Risk × Action Risk
```

Action risk: Hold ×0.70, Optimize ×0.80, Pivot ×1.00, promotion as listed above.

Sponsored backlash: an earlier accepted brand deal can cause backlash in a later round, with the chance set by that deal's fit (table above). Each deal can cause it at most once. Content and sponsored backlash share one backlash slot per round.

Fight Back: current views +15%; sentiment -8. Ignore: no view bonus; sentiment -4. Apologize / Take Down: sentiment +8; next-round performance -6.

## Creator Wrapped

Report total views, followers gained, final budget, total spent, brand revenue, deals, controversies, sentiment, follower conversion, funding efficiency, best lane, strengths, and final persona.

Follower Conversion = Followers Gained ÷ Total Views.

Funding Efficiency = Total Views ÷ Total Spent, in views per dollar. Wrapped displays “No spend” when total spending is zero. For persona scoring, a no-spend career gets an efficiency score of 50 (`GAME_CONFIG.wrapped.noSpendEfficiencyScore`): never spending is neither punished nor treated as perfect spending, and Final Budget already rewards saving. Never use Infinity.

Best Content Lane: compare average performance scores among the categories actually used. Do not choose an unused lane.

Operating Strengths:

| Strength | Threshold |
| --- | --- |
| Efficient Spender | Funding efficiency ≥300 views/$1 |
| Community Builder | Follower conversion ≥2% |
| Reputation Keeper | Sentiment ≥75 |
| Brand Magnet | Brand revenue ≥$180 |
| Trend Reader | Average chosen-content trend ≥80 |
| Adaptive Strategist | A pivot improves Performance Score by ≥8 |

Show the strongest one or two strengths. Final selection/tie handling is not implemented yet.

## Four Creator Personas

Normalize each metric to 0–100:

| Symbol | Normalization |
| --- | --- |
| V | min(Total Views / 120000, 1) ×100 |
| F | min(Followers / 2500, 1) ×100 |
| E | min(Views per Dollar / 350, 1) ×100 |
| B | min(Final Budget / 500, 1) ×100 |
| C | min(Brand Revenue / 300, 1) ×100 |
| CR | min(Follower Conversion / 2.5%, 1) ×100 |
| S | Sentiment |

For the controversy signal, backlash happened = 100; no backlash = 0.

| Persona | Score |
| --- | --- |
| Viral Magnet / 流量王 | V ×60% + F ×40% |
| Controversy Star / 黑红顶流 | V ×40% + Controversy ×30% + (100 − S) ×30% |
| Business Mastermind / 商业鬼才 | C ×40% + E ×30% + B ×30% |
| Sustainable Creator / 稳健经营 | CR ×35% + S ×35% + B ×30% |

Do not pick the highest raw score: the four formulas run at different levels, so Sustainable Creator would win about 80% of random games. Instead subtract each persona's baseline (its typical score, the median over 3,000 random careers) and choose the persona with the largest lead. Baselines live in `GAME_CONFIG.wrapped.personaBaselines`: Viral 51, Controversy 30, Business 55, Sustainable 76. In the original three-round simulation, random careers ended about 26% Viral, 22% Controversy, 25% Business and 26% Sustainable. Re-measure the baselines whenever normalization, weights or game balance change. A tie goes to the earlier persona in this table's order.

## Active Phase 1 exceptions

The prototype uses GAME_CONFIG.prototype fixtures for organic views and additional reach. Organic results always say “Good Start” and have a null score. Optimize stores its bonus but that bonus does not affect views. Promotion efficiency and all event risk are inactive. Event dialogs are manually opened previews; their decisions do nothing to career state. The preview brand offer is $240.

Wrapped shows the fixed illustrative persona “Sustainable Creator” and strengths “Finding your lane” and “Making thoughtful choices”. Best lane currently uses average final sample views. None of these fixture values are a replacement for the V1 rules above.

The descriptive prototype.enabled flag does not select between engines. Phase 2 entry points return explicit pending results. Known preserved behavior and accounting overlap are listed in [STATE_CONTRACT.md](STATE_CONTRACT.md).
