# The theme

A dark, earthy base with paper-light cards, and one bright chartreuse kept for the main
action. Glass picks its colour up from the tint you give each role. Replace the hex values with
a project's brand colours if asked; keep the roles.

## Palette

| Token | Hex | Used for |
|---|---|---|
| `ground` | `#4a4d44` | Page background (moss) |
| `deep` | `#383b34` | Deeper sections, footers |
| `curtain` | `#2b2e27` | Darkest panels, focused task screens |
| `ink` | `#ffffff` | Text on dark (soft: `rgba(255,255,255,.72)`) |
| `paper` | `#f2f3ef` | Light cards and sheets (mark them `class="light"`) |
| `paper-ink` | `#23261f` | Text on paper; dark glass tint |
| `paper-muted` | `#5f645a` | Secondary text on paper |
| `mark` | `#eef1e7` | Logo / brand chip |
| `accent` | `#c9de7e` | The one primary action per screen, "on sale" badges |
| `accent-dot` | `#4f6a2a` | Badge separators on the accent |
| `success` | `#2f8a3a` | Confirm fills, switches, sliders, checkboxes |

Status colours: available `#3f7d3a`, filling fast `#c8841a`, sold out `#9a9d95`. On dark glass,
brighten them to `#9fd98a` and `#f2b54a`.

## Tint for each role

These use the core from `react.md`: `material`, `tint` (cover), `tintColor`, and for tinted glass
the host's own background colour.

| Role | Glass |
|---|---|
| Primary action (one per screen) | `material="tinted"`, background `#c9de7e`, text `#23261f` |
| Hero / large action on dark | `material="tinted"`, `size="lg"`, background `#f2f3ef`, text `#23261f` |
| Secondary action | `material="clear"` (cover 0.6) over imagery or colour |
| Navbar / dock group | `material="clear"`, `tint={0.35}`: lighter, so the page shows through |
| Brand / logo chip | `material="tinted"`, background `#eef1e7`, text `#23261f` |
| Dark control on a light card (time slots, arrows) | `material="tinted"`, background `#23261f`, text `#f1f3ec`; brighten status colours on it |
| Cards over imagery | `GlassCard`, `frost={6}`, `tint={0.25}` |
| Tabs lens | `material="tinted"`, background `#f2f3ef` on dark tracks, `#ffffff` on light |
| Status badge | `material="tinted"`, background `#c9de7e`, text `#23261f` |
| Toggle on / slider fill / confirm fill | `#2f8a3a` (plain CSS fill under a glass thumb) |
| Dialog confirm button | `material="tinted"` in the success or accent colour |

On a dark page, clear glass takes a near-black tint (`#1f211c`); on a light page, white. The core
picks this from the surface colour. Text follows `data-glass-tone`:

```css
[data-glass-tone='light'] { color: #23261f; }
[data-glass-tone='dark']  { color: #f2f3ef; }
```

## Success sweep

When a costly action succeeds (seats held, order placed), celebrate once, then confirm in words:
- light the glass that confirmed it with the press light at its centre (no pointer needed);
- swell it once on the press spring;
- show a toast that says what happened ("Seats held for 8 minutes · E1, E2 · ₹740").

A full-page colour sweep from that control in the success greens (`#1d3b22`, `#2f8a3a`,
`#86c36b`, `#e4f3dc`) can follow. Keep it under a second, and skip it under reduced motion.

## Type and shape

- **Font:** Lexend (Google Fonts), weights 300–600. Glass labels are semibold. Large display
  type is light (300) with negative tracking.
- **Radius:** controls are pills (radius half their height). Surfaces use
  `clamp(28px, 1rem + 2vw, 46px)`.
- **Easing** for site motion around the glass: `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Phones:** keep the main action on the first screen. On task screens (checkout, seat
  picking), hide the navbar and footer and give the space to the task.
