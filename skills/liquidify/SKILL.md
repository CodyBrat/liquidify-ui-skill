---
name: liquidify
description: Give any React web app a refracting Liquid Glass theme. It uses the Liquid Glass component library (liquidglass.onemorethink.dev, one WebGL2 engine, Tailwind v4, @ui-sdk) and a ready colour theme, and turns buttons, navbars, tabs, menus, selects, search, dialogs, inputs, accordions, badges, toasts, sliders and switches into glass. Works with Next.js, Vite, React Router/Remix and Astro React islands, including sites that already have their own CSS. Use when someone says "/liquidify", "liquidify this", asks for "the glass theme", "liquid glass", "glass UI", "Apple-style glass", or wants their app to look like glass. Also use when glass components render wrong: empty icons, white boxes in inputs, controls stretched across the screen, text that disappears on hover, images that don't refract, CORS errors in the console.
---

# /liquidify

Make it glass. Turn the app in this project into refracting Liquid Glass, in one pass.

## Invocation

- `/liquidify`: the whole app, with the theme in `references/theme.md`.
- `/liquidify <page, folder or component>`: only that part.
- `/liquidify --brand`: keep the project's own brand colours; only the role mapping in
  `references/theme.md` applies.
- `/liquidify --check`: change nothing. Run the verification step and report what renders wrong,
  with fixes from `references/pitfalls.md`.

Before editing, tell the user in one or two lines what you found (framework, Tailwind or not,
existing CSS) and what you are about to convert.


This skill turns an app's controls into real refracting glass and gives them a consistent
colour theme. Each control stays ordinary accessible DOM (built on `@ui-sdk`). One shared
WebGL2 engine paints the glass and bends whatever sits behind it.

**Requirements:** React 19 and a bundler that can run Tailwind CSS v4 (PostCSS or the Vite
plugin). The glass is real WebGL, so it needs React components. On a non-React site, say so
and offer a React island (Astro) or a CSS-only frosted fallback instead.

## Workflow

1. **Detect the stack.** Check the framework (Next.js, Vite, React Router/Remix, Astro), whether
   Tailwind is already there, and whether the site has its own global CSS. Read
   `references/frameworks.md` for the framework's section.
2. **Get the library.** Copy the Liquid Glass component folder, from the docs at
   liquidglass.onemorethink.dev/docs, **verbatim** into `src/components/liquid-glass/` (or the
   project's components folder). Review it before using it: it should make no network calls,
   use no storage and no `eval`, and the `@ui-sdk` packages should have no install scripts.
   Never edit the engine or component files afterwards. Customise only through props and
   class names.
3. **Install and wire the CSS** (next section).
4. **Apply the theme.** Read `references/theme.md`. It gives the palette and which tint each role
   gets (primary action, secondary, toolbar, dark-on-light, success). Use the project's brand
   colours instead if the user asks; the role mapping still applies.
5. **Convert the controls.** Work page by page, using the mapping table below and the snippets
   in `references/components.md`.
6. **Verify in a real browser.** Check desktop (about 1470px wide) and phone (390px), with the
   OS in dark and in light mode, and read the console. Glass bugs are visual: type checks and
   builds pass while the page looks broken. Fix anything you see with
   `references/pitfalls.md`.

## Install and CSS wiring

```bash
npm i @ui-sdk/core@<exact beta the docs name> @ui-sdk/react@<same>
npm i -D tailwindcss @tailwindcss/postcss      # Vite: @tailwindcss/vite instead
```
Pin the exact `@ui-sdk` beta. The packages are pre-1.0.

At the very top of the global stylesheet, before any of the site's own rules:
```css
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);   /* required: the components assume it */
@import "tailwindcss/utilities.css" layer(utilities);
@source "../components";                           /* path to the components, relative to this file */
/* dark: follows the page, not the OS setting */
@custom-variant dark (&:where(.dark, .dark *):not(:where(.light, .light *)));
```
If the project already imports `tailwindcss` whole, keep that and add only the
`@custom-variant` line.

If the site has its own CSS:
- **Layer the resets.** Wrap its element resets (`*`, `body`, `a`, `button`, `input`, `img`…) in
  `@layer base { … }`. Un-layered CSS beats every layer and silently overrides the components'
  utilities.
- **Limit max-width to media:** `img, picture, video { max-width: 100%; }`. Never apply it to
  `svg` or `canvas`: icons and canvas controls collapse to zero width.
- **Rename utility-name classes.** Rename any site class that shares a name with a Tailwind
  utility (`.grid`, `.flex`, `.hidden`, `.container`…). The check command is in
  `references/pitfalls.md`.

**Dark and light:** add `class="dark"` to `<html>` when the app is mostly dark. Add
`class="light"` to any light surface inside it (a card, a sheet) whose glass should use the
light look. Without this, a visitor whose OS is in dark mode gets dark glass on light cards,
and hover text turns white and vanishes.

**Toasts:** mount `<GlassToaster offset={20} />` once in the root layout. Call `toast()`,
`toast.success()` and `toast.error()` anywhere.

**Images from another domain** (CDN posters, avatars) must be served same-origin, through a
proxy or rewrite. The engine reads the pixels behind the glass, and a cross-origin image
without CORS headers can't be read: the console fills with errors. The recipe for each
framework is in `references/frameworks.md`.

## What becomes what

| Element | Glass component |
|---|---|
| Primary / secondary buttons, CTA links | `GlassButton` (`asChild` around the router's link) |
| Submit with pending and success states | `GlassActionButton` |
| Segmented filters, date strips, sort | `GlassTabs` |
| Navbar, dock, toolbars, zoom ± | `GlassButtonGroup` + `GlassButtonGroupItem` (`reveal="Label"` shows a label on hover) |
| City / account / language dropdown | `GlassDropdownMenu` (the trigger can be an `asChild` group item) |
| Action menu (share…), multi-select filter | `GlassMenu` (+ `GlassMenuGroup`, `GlassMenuCheckboxItem`) |
| Single select | `GlassSelect` |
| Search with categories | `GlassSearch` with `layers` |
| Text inputs with prefix and error | `GlassInput` + `GlassInputError` in `Field` from `@ui-sdk/react/field` |
| Short info tips | `GlassPopover` |
| Modals, step flows, pickers | `GlassDialog` (with a controller to await a result) |
| FAQ | `GlassAccordion` |
| Cards, promos, tiles | `GlassCard` |
| Status chip ("New", "On sale") | `GlassBadge` (scrolls its text: size it per the pitfalls) |
| Confirm a costly action | `GlassSlideToConfirm` |
| Totals, counts | `GlassCounter` |
| Date picking | `GlassDateReel`, inside a `GlassDialog` |
| Toggle, checkbox, range | `controls/Switch`, `controls/Checkbox`, `controls/RangeSlider` |
| Notices | `toast` |
| Celebrating a completed action | `sweepPage` + `sweepFrom` from `glass-sweep` |

Leave content as content: body text, images and data tables stay as they are. The glass is
for controls and floating surfaces.

## Rules that keep it looking right

- **Tint:** `material="tinted"` plus a background class is the glass tint
  (`className="bg-[#c9de7e] text-[#23261f]"`). If the site's own CSS sets that element's
  background, the site rule wins: put the colour in that rule instead.
- **No extra backgrounds, borders or shadows** on glass elements from site CSS. The engine
  draws the rim and the depth.
- **Pick sizes in JS, not CSS.** Choose `sm`/`md` with a media-query hook, because the engine
  measures the element. At 390px use `sm`, hide text labels in groups and keep the icons.
- **Focus the input yourself.** When a control opens an input (search), move focus to the input.
- **Respect reduced motion.** The library handles it. Don't add motion of your own on top of
  glass.
- Don't edit the library. Any oddity comes from the host CSS: see `references/pitfalls.md`.

## References

- `references/theme.md`: the palette, the tint for each role, typography, sweep colours.
- `references/components.md`: snippets for every component.
- `references/frameworks.md`: Next.js, Vite, React Router/Remix and Astro specifics (image
  proxy, client boundaries, layouts).
- `references/pitfalls.md`: symptom → cause → fix.
