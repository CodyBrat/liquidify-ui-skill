---
name: liquid-glass-nextjs
description: Add the Liquid Glass UI components (liquidglass.onemorethink.dev, React 19 + Tailwind v4 + @ui-sdk, one WebGL2 engine) to a Next.js App Router site that already has its own plain CSS, and convert buttons, tabs, menus, dialogs, inputs, toasts and other controls to glass. Use when someone asks for "liquid glass", "glass UI", "Apple-style glass buttons", or to use the components from that site, and when glass components render wrong: empty icons, white boxes around inputs, controls stretched across the screen, unreadable text on hover, posters not refracting, console CORS errors.
---

# Liquid Glass in a Next.js site

The Liquid Glass library is a set of React components drawn by one shared WebGL2 engine. Each
control (button, tabs, menu, dialog…) is real DOM for behaviour and accessibility; the engine
paints the glass and bends whatever sits behind it. This skill covers dropping it into an
existing Next.js site that has its own CSS, which is where almost every bug comes from.

## Ground rules

1. **Copy the library files verbatim** into `src/components/liquid-glass/`. Customise through
   props and class names only, never by editing the engine or component files. If something
   looks wrong, the cause is almost always the host site's CSS (see the pitfalls table).
2. **Review what you copy** before using it: it should make no network calls, use no storage,
   no `eval`. Check that the `@ui-sdk` packages have no install scripts.
3. **Glass elements get no background of their own** from site CSS, except a colour you mean as
   the glass tint (see "Colour" below).
4. **Verify in a real browser** after every conversion, on desktop (≈1470px) and phone (390px),
   in both OS dark and light mode, and read the console. Glass bugs are visual: types and builds
   pass while the page is broken.

## Setup

```bash
npm i @ui-sdk/core@<pinned beta> @ui-sdk/react@<pinned beta>
npm i -D tailwindcss @tailwindcss/postcss
```

Pin the exact `@ui-sdk` beta version the library's docs name. The packages are pre-1.0 and
change between betas.

`postcss.config.mjs`:
```js
const config = { plugins: { '@tailwindcss/postcss': {} } };
export default config;
```

Top of `src/app/globals.css` (before any of the site's own rules):
```css
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);   /* required: the components assume it */
@import "tailwindcss/utilities.css" layer(utilities);
@source "../components";
/* dark: follows the page, not the OS (see "Dark and light") */
@custom-variant dark (&:where(.dark, .dark *):not(:where(.light, .light *)));
```

Then move the site's element resets (`*`, `body`, `a`, `button`, `input`, `img`…) into
`@layer base { … }`. Un-layered CSS beats every layer, so an un-layered `button { padding: 0 }`
silently overrides the components' Tailwind utilities.

In the site's reset, give **only** media a max width:
```css
img, picture, video, canvas, svg { display: block; }
img, picture, video { max-width: 100%; }   /* NOT canvas or svg */
```

Mount the toaster once in the root layout: `<GlassToaster offset={20} />` from
`liquid-glass/glass-toast`. Call `toast()`, `toast.success()` and `toast.error()` from anywhere.

## Cross-origin images

The engine re-reads the pixels behind a glass surface to refract them. A cross-origin `<img>`
without CORS headers can't be read, so the glass shows flat and the console fills with errors.
Serve those images from your own origin through a rewrite:

```ts
// next.config.ts
async rewrites() {
  return [{ source: '/img/:path*', destination: 'https://cdn.example.com/:path*' }];
}
```
Then build image URLs as `/img/...`. This was TMDB's `image.tmdb.org/t/p` in the original project.

## Dark and light

The components style themselves with Tailwind `dark:` classes. By default those follow the OS
setting, so a visitor in dark mode gets dark glass even on a light card. Symptom: tab text turns
white on hover over a paper background. Fix: make `dark:` follow the page:

- the `@custom-variant` line above;
- `className="dark"` on `<html>` if the site is mostly dark (or nothing if mostly light);
- `className="light"` on light surfaces inside a dark page (cards, sheets) whose glass
  should use the light look.

Dialogs, menus and toasts portal to `<body>`, so they take the page-level theme.

## Colour

- `material="tinted"` plus a background class is the glass tint: `bg-[#c9de7e]`. If the site
  already styles that element's background (e.g. a `.slot { background: … }` rule), the
  un-layered rule wins: put the tint in the site's rule for that element instead.
- `material="clear"` (with `tint` 0–1 where offered) lets the backdrop show.
- Text inside glass keeps the site's colours. When a glass control goes dark on a light page,
  lighten its status colours too (e.g. green #3f7d3a → #9fd98a) so they still read.

## Responsive sizes

Controls come in `sm`/`md` sizes. Choose with a media query hook rather than CSS, because the
engine measures the element:

```ts
const NARROW = '(max-width: 640px)';
const narrow = useSyncExternalStore(
  (cb) => { const q = matchMedia(NARROW); q.addEventListener('change', cb); return () => q.removeEventListener('change', cb); },
  () => matchMedia(NARROW).matches,
  () => false,
);
<GlassButtonGroup size={narrow ? 'sm' : 'md'} … />
```

If a row of tabs still overflows at 390px (10 options won't fit), switch control on phones:
for example, − / + `GlassButtonGroupItem`s around a `GlassCounter` instead of `GlassTabs`.

## Converting a site: what maps to what

Read `references/components.md` for the full catalogue with working snippets. Short version:

| Site element | Glass component |
|---|---|
| Primary / secondary buttons, CTA links | `GlassButton` (`asChild` around `<Link>`) |
| Submit with pending/success states | `GlassActionButton` |
| Segmented filters, date strips, sort | `GlassTabs` |
| Navbar, toolbars, zoom ± | `GlassButtonGroup` + `GlassButtonGroupItem` (`reveal="Label"` shows a label on hover) |
| City / account dropdown | `GlassDropdownMenu` (trigger can be an `asChild` group item) |
| Multi-select filter | `GlassMenu` + `GlassMenuGroup` + `GlassMenuCheckboxItem` |
| Single select | `GlassSelect` |
| Search box with category layers | `GlassSearch` |
| Text input with prefix and error | `GlassInput` + `GlassInputError` inside `Field` from `@ui-sdk/react/field` |
| Info tips | `GlassPopover` |
| Modals and step flows | `GlassDialog` with a controller |
| FAQ | `GlassAccordion` |
| Cards, promos | `GlassCard` |
| Status chip | `GlassBadge` (scrolls its text: see pitfalls) |
| Confirm a costly action | `GlassSlideToConfirm` |
| Animated numbers (totals, counts) | `GlassCounter` |
| Date picking | `GlassDateReel`, inside a `GlassDialog` |
| Toggles, checkboxes, ranges | `controls/Switch`, `controls/Checkbox`, `controls/RangeSlider` |
| Notices | `toast` |
| Celebrate a completed action | `sweepPage({...sweepFrom(el,'center'), colors, work, change})` from `glass-sweep` |

## When something looks wrong

Read `references/pitfalls.md`: symptom → cause → fix for every issue met in practice (empty
icon circles, white rectangle in inputs, controls stretched across the screen, menu crash,
cropped badges, invisible hover text, CORS errors, focus lost on search open).

## Next.js App Router notes

- Components are client components; keep server pages server-side and pass data down.
- With Cache Components on, a client header that reads the URL must sit in
  `<Suspense fallback={null}>` in the layout.
- Next keeps a page you navigated away from in the DOM, hidden, for instant back. CSS that
  detects the page with `:has(.some-page)` keeps matching after you leave. Set a flag on
  `<html>` in an effect (`document.documentElement.dataset.focus = 'x'`, cleaned up on unmount)
  and key CSS off that instead.
