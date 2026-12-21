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

| Role | Component and props |
|---|---|
| Primary action (one per screen) | `GlassButton material="tinted" className="bg-[#c9de7e] text-[#23261f]"` |
| Hero / large action on dark | `GlassButton material="tinted" size="lg" className="bg-[#f2f3ef] text-[#23261f]"` |
| Secondary action | `GlassButton` with `material="clear"` (the backdrop shows through) |
| Navbar groups | `GlassButtonGroup material="clear" tint={0.35}` |
| Brand / logo chip | `GlassButtonGroup material="tinted" className="bg-[#eef1e7] text-[#23261f]"` |
| Dark control on a light card (time slots, arrows) | `material="tinted"` with `#23261f` background and `#f1f3ec` text |
| Cards over imagery | `GlassCard tint={0.25} blur={6}` |
| Status badge | `GlassBadge className="bg-[#c9de7e] text-[#23261f]" dotColor="#4f6a2a" speed={0.25}` |
| Confirm slider fill | `fillClassName="bg-[#2f8a3a] text-white"` |
| Switch / slider / checkbox | `theme="dark" color="#2f8a3a"` (`theme="light"` on paper) |
| Dialog confirm button | `GlassDialogClose variant="solid"` |

## Success sweep

When a costly action succeeds (seats held, order placed), sweep the page from the control
that confirmed it, then toast:
```ts
sweepPage({ ...sweepFrom(el, 'center'), colors: ['#1d3b22', '#2f8a3a', '#86c36b', '#e4f3dc'],
  work: Promise.resolve(), change: () => setDone(result) });
toast.success('Done', { description: '…' });
```

## Type and shape

- **Font:** Lexend (Google Fonts), weights 300–600. Glass labels are semibold. Large display
  type is light (300) with negative tracking.
- **Radius:** controls are pills (the library's own shape). Surfaces use
  `clamp(28px, 1rem + 2vw, 46px)`.
- **Easing** for site motion around the glass: `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Phones:** keep the main action on the first screen. On task screens (checkout, seat
  picking), hide the navbar and footer and give the space to the task.
