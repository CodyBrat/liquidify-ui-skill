---
name: liquidify
description: Build real refracting liquid glass (Apple-style) into a web app from scratch, with no glass library. One shared WebGL2 engine bends a live picture of the page behind each control, with a curved bevel, rim light, colour split, frost, shadow, press light and spring motion, plus a colour theme. Turns buttons, navbars, tabs, cards, dialogs, menus and other controls into glass. Works in React (Next.js, Vite, Remix, Astro islands) and adapts to Vue, Svelte or plain JS. Use when someone says "/liquidify", "liquidify this", asks for "the glass theme", "liquid glass", "glass UI", "Apple-style glass" or "refracting glass buttons", or wants their app to look like glass. Also use when self-built glass renders wrong: flat or grey glass, images missing behind it, a tainted canvas or CORS error, blurry or jagged rims, layout shifts.
---

# /liquidify

Make it glass. Build liquid glass into this app, from scratch, and use it the way it works best.

## What you are building

Real glass, not a blur filter. CSS `backdrop-filter` can only blur. Liquid glass **bends** what
lies behind it: magnified in the middle, pulled inwards at a curved rim, colours split slightly at
the edge, lit along the rim, shadowed below. Doing that needs the page as a picture the GPU can
read, so the build has four parts:

1. **A picture of the page behind each control.** WebGL cannot read the screen, so paint the DOM
   behind the control into a 2D canvas: backgrounds, gradients, images, icons, text.
   (`references/backdrop.md`)
2. **One shared WebGL2 engine.** It uploads each picture as a mipmapped texture, runs the glass
   shader for each control, and copies the result into that control's own 2D canvas. One
   context for the whole page avoids the browser's limit of about 16. It draws only while
   something moves. (`references/architecture.md`)
3. **The glass shader.** A rounded-box distance field gives the shape. A bevel height field gives
   the normal. Refraction, dispersion, mip-level blur, tint, top reflection, inner shading, rim
   light, fresnel, caustic, press light and a two-layer shadow are drawn in that order.
   (`references/shader.md`)
4. **Motion and wiring.** Damped springs swell the glass on hover, grow it on press and let light
   in where it is pressed. A host element keeps its own CSS look until the first glass frame is
   drawn. (`references/motion.md`, `references/react.md`)

The reference code in these files was written for this skill and tested in a fresh app: it
renders, it bends, it responds, with no console errors. Write it into the project as the user's
own code, adapting names and structure to the codebase. Never pull in a glass library or copy
one: this skill exists to build it.

## Invocation

- `/liquidify`: build the glass core, then convert the app's controls.
- `/liquidify <page, folder or component>`: build the core if missing, convert only that part.
- `/liquidify --brand`: keep the project's own colours; apply only the role mapping in
  `references/theme.md`.
- `/liquidify --check`: change nothing. Verify the existing glass and report problems with fixes
  from `references/pitfalls.md`.

Before editing, tell the user in one or two lines what you found (framework, styling approach,
whether glass code exists already) and what you are about to build or convert.

## Workflow

1. **Read the project.** Framework, React or not, TypeScript or not, CSS approach (plain CSS,
   CSS modules, Tailwind, styled), where components live, the main background colours. Check
   whether images come from another origin (a CDN, an API): the glass will need them
   same-origin (`references/backdrop.md`, "Images from other sites").
2. **Build the core** in one folder (for example `src/glass/`), in this order, each from its
   reference:
   - `spring.ts` (`references/motion.md`)
   - `shader.ts` (`references/shader.md`)
   - `engine.ts` (`references/architecture.md`)
   - `backdrop.ts` (`references/backdrop.md`)
   - `attach.ts`: `attachGlass(element, options)`, the framework-free wiring
     (`references/react.md`)
   - the framework layer: `Glass.tsx` with `useGlass`, `GlassButton`, `GlassCard` for React; a
     composable, an action or a few lines of plain JS otherwise ("Other frameworks" there)
3. **Prove it before converting anything.** Put one clear glass button over something colourful
   (stripes or an image), open it in a real browser, and check: it bends the colours at its rim,
   swells on hover, grows and lights up on press, and the console is clean. Only then go on.
4. **Apply the theme** (`references/theme.md`): which tint each role gets, the palette, text tone.
5. **Convert the controls** page by page with `references/controls.md`, following the rules in
   `references/design.md`: glass is for controls, not for layout.
6. **Verify** (below). Fix what you see with `references/pitfalls.md`.

## Rules that make it look right

- **Glass is for controls.** Buttons, the navbar, tabs, toggles, small cards, menus, dialogs.
  Panels, sidebars and page sections stay plain. A page made of glass panels is mush.
- **Clear glass needs something behind it.** Over a flat panel it reads as a grey pill: use tinted
  glass there (its own colour). Clear glass belongs over imagery and colour.
- **The host keeps a real CSS look until the glass draws.** Without WebGL2, before the first
  frame, or if the GPU context is lost, the control must still look like a finished button.
  Never a blank box.
- **The canvas is decoration.** It is `aria-hidden`, has no pointer events, and sits behind the
  content. The real `<button>`, link or input carries the meaning, focus and keyboard.
- **Respect reduced motion.** Springs stand still, nothing swells, a sliding lens jumps.
- **Do not animate the blur or repaint the page every frame** unless content really moves behind
  the glass. Repaint the picture when the page changes, not on a timer.
- **Sizes come from a size prop** (32, 40, 48 px rows), not from ad-hoc heights.
- **Keep separate glass controls at least 8 px apart.**

## Verify

In a real browser (Playwright with `--use-gl=angle --enable-unsafe-swiftshader` works headless):

- Desktop (about 1440 px wide) and phone (390 px), OS light and dark mode.
- Every glass host gets `data-glass-ready`, and the console has no errors (a tainted-canvas or
  CORS error means an image needs to come from the same origin).
- Clear glass over stripes or an image visibly bends them at the rim. If it shows a flat colour,
  the picture of the page is missing that element: see `references/backdrop.md`.
- Hover swells, press grows and lights up, release settles. With reduced motion, nothing moves.
- Text stays readable: hosts carry `data-glass-tone="light" | "dark"`, and text colour follows it.
- Turn WebGL off (`--disable-gpu --disable-software-rasterizer`) and check the CSS fallback
  still looks finished.

## References

- `references/architecture.md`: the shared engine, the per-control canvas, the draw loop, fallbacks.
- `references/shader.md`: every optical layer, its maths and constants, and the full shader.
- `references/backdrop.md`: painting the page behind the glass; images, CORS, when to repaint.
- `references/motion.md`: springs, hover, press, press light, reduced motion.
- `references/react.md`: `attachGlass` (no framework), `useGlass`/`GlassButton`/`GlassCard` for React, and Vue, Svelte and plain HTML ports.
- `references/controls.md`: recipes for each control (buttons, tabs, cards, dialogs, menus…).
- `references/design.md`: where glass goes, sizes, spacing, choosing controls, accessibility.
- `references/theme.md`: the palette and the tint for each role.
- `references/pitfalls.md`: symptom → cause → fix.
