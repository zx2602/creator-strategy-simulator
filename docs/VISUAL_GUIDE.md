# Pixel Creator Life Sim

## Direction

Colorful, playful, cozy, strategic, and slightly nostalgic. The experience should feel like an original pixel life-simulation game. Avoid a corporate dashboard, TikTok clone, generic SaaS layout, or glassmorphism.

## Shared design rules

- Use Creator Pixel for short titles, game labels, buttons, and prominent numbers. Keep explanations readable with the shared body/monospace fonts.
- Use coordinated accents with cream/paper game panels, dark brown hard borders, and hard offset shadows.
- Reuse pixel buttons, the persistent HUD, stat cards, badges, meters, and the native game dialog.
- Use original assets only. The bundled studio, portraits, favicon, and display font are original project assets; no external game art is used.
- Keep keyboard focus visible, retain reduced-motion support, and check mobile layouts when editing a screen.
- Reuse existing tokens and components. A feature should not define a second palette, HUD, button system, or modal.

This refactor preserves the existing asset files, markup, tokens, base CSS, component CSS, and screen-rule declarations. Existing small text sizes and fixed pixel spacing were not redesigned.

## Shared CSS

| File | Purpose |
| --- | --- |
| css/tokens.css | Colors, font families, borders, shadows, spacing tokens, content width |
| css/base.css | Reset, page shell, header/footer, typography, focus, reduced motion |
| css/components.css | Buttons, panels, HUD, badges, meters, stat cards, dialogs, feedback, reusable choice controls |

## Feature CSS ownership

| File | Owner / scope |
| --- | --- |
| css/screens/start.css | Person 1: existing start screen |
| css/screens/creator-market.css | Person 1: creator, market, and content-selection presentation |
| css/screens/operations.css | Person 2: organic performance, operating desk, pivot/result layouts |
| css/screens/events.css | Person 3: future event-specific layouts; currently a documented empty extension point |
| css/screens/wrapped.css | Person 4: persona sheet, record, timeline |

Events currently need no additional styles beyond the shared dialog. Screen media queries live with their feature and retain their original declarations. Keep stylesheet link order in index.html unless the team agrees otherwise. Relative paths inside any new feature stylesheet resolve from css/screens/, not css/.

## Current tokens

Source: [css/tokens.css](../css/tokens.css). Creator Pixel loads from assets/ui/creator-pixel.ttf with font-display: swap.

| Variable | Current value |
| --- | --- |
| `--navy` | `#30466f` |
| `--sky` | `#7198c7` |
| `--grass` | `#65a866` |
| `--forest` | `#376f56` |
| `--cream` | `#fff0cf` |
| `--paper` | `#f6dfb7` |
| `--wood` | `#9a6038` |
| `--wood-dark` | `#523426` |
| `--pink` | `#e86f91` |
| `--yellow` | `#efbd55` |
| `--green` | `#65ae78` |
| `--blue` | `#5e8fc9` |
| `--purple` | `#8267aa` |
| `--ink` | `#342b32` |
| `--muted` | `#746b67` |
| `--positive` | `#376f56` |
| `--warning` | `#dda546` |
| `--danger` | `#b23e53` |
| `--page` | `#f8f3e5` |
| `--white` | `#fffaf0` |
| `--border` | `3px solid var(--wood-dark)` |
| `--shadow` | `5px 5px 0 var(--wood-dark)` |
| `--shadow-small` | `3px 3px 0 var(--wood-dark)` |
| `--font-pixel` | `'Creator Pixel', 'Courier New', monospace` |
| `--font-body` | `'Trebuchet MS', 'Segoe UI', sans-serif` |
| `--font-mono` | `'SFMono-Regular', Consolas, 'Liberation Mono', monospace` |
| `--space-1` | `0.5rem` |
| `--space-2` | `1rem` |
| `--space-3` | `1.5rem` |
| `--space-4` | `2rem` |
| `--space-5` | `3rem` |
| `--content-width` | `1240px` |

Not every existing spacing/color literal has been tokenized. Replacing those literals or changing typography is a separate visual change requiring comparison, not part of this structural baseline.
