# Controls: recipes on the glass core

Every control is an ordinary accessible element with `useGlass` on the part that should be glass.
The canvas is decoration; semantics, focus and keys come from the real element. Recipes marked
**tested** are in the reference build; the rest combine the same pieces.

## Button (tested)

`GlassButton` from `react.md`. `material="clear"` over imagery or colour, `"tinted"` with a
background colour everywhere else. Sizes: sm 32, md 40, lg 48 px.

```tsx
<GlassButton size="lg" material="tinted" className="accent">Book tickets</GlassButton>
<GlassButton>Watch trailer</GlassButton>
```

**Icon-only buttons:** square (`width` equal to the height, no padding), with an `aria-label`.

**Links** that look like buttons: put `useGlass` on the `<a>` itself (write a `GlassLink` beside
`GlassButton`, or let `GlassButton` take an `as` prop). Never nest a `<button>` in an `<a>`.

## Card (tested)

`GlassCard`: still glass, frosted 3 px, tint 0.85 on light pages and 0.62 on dark ones. Use it
for small content cards over imagery. It is not a layout panel.

## Tabs / segmented control (tested)

A `radiogroup` of real buttons, plus one **lens**: a tinted glass pill behind the selected
option that slides to it.
- The lens is absolutely placed (`left: 0; top/bottom: 4px`) and moved with
  `translate: Xpx 0` plus a `width`, measured from the selected option's
  `offsetLeft`/`offsetWidth`.
- It moves on a slightly overshooting curve: `cubic-bezier(.34, 1.4, .64, 1)`, about 0.45 s.
- Under reduced motion it jumps.
- `useGlass(lens, { material: 'tinted', interactive: false })`. It is tinted, so it needs no
  repaint while moving.
- Keys: arrows move and select, one tab stop (`tabIndex` 0 only on the checked option), and an
  `aria-label` on the group.

```tsx
// GlassTabs.tsx
// Tabs whose selection is a pill of glass that slides to the chosen option (a radiogroup).
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useGlass } from './Glass'

type Option = { value: string; label: string }
export function GlassTabs({ options, value, onChange, label }: { options: Option[]; value: string; onChange: (v: string) => void; label: string }) {
  const track = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLSpanElement>(null)
  const [box, setBox] = useState<{ x: number; w: number } | null>(null)
  // The lens is tinted glass (it shows its own colour, so it needs no picture of the page) and
  // still: it does not swell under the pointer, the options do the pressing.
  useGlass(lens, { material: 'tinted', interactive: false })

  useLayoutEffect(() => {
    const el = track.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`)
    if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth })
  }, [value, options])

  const move = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = options[(i + step + options.length) % options.length]
    onChange(next.value)
    track.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus()
  }

  return (
    <div ref={track} role="radiogroup" aria-label={label} className="glass-tabs">
      <span
        ref={lens}
        aria-hidden="true"
        className="glass-tabs__lens"
        style={box ? { width: box.w, translate: `${box.x}px 0` } : { opacity: 0 }}
      />
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          data-value={o.value}
          className="glass-tabs__option"
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => move(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
```

## Button group (a dock, a toolbar, zoom ±)

One glass body with several buttons in it: put `useGlass` on the group container, not on each
button. Each button inside is plain: transparent, with a hover fill and focus ring. Separate
groups at least 8 px apart. For buttons that *melt* together as they near each other, see
"Melting neighbours" in `motion.md`.

## Toggle / switch

A `<button role="switch" aria-checked>`.
- The track is plain CSS (filled when on). The thumb is a small tinted glass circle, white or
  paper, that slides with the same curve as the tabs lens.
- Pressing the thumb makes it grow (the interactive springs do it).

## Slider

A native `<input type="range">` for semantics and keys, visually hidden but focusable, with a
custom track. The thumb is a small glass circle positioned from the value. While dragging it is
held: keep `pressed` on so it stays grown and lit.

## Dialog

A native `<dialog>` with `showModal()`, for focus trapping, Escape and an inert page.
- The pane is a large frosted glass: `frost` about 10 px, `tint` about 0.6, radius about 38 px.
- A dim layer sits behind it (`::backdrop { background: rgb(0 0 0 / .3) }`).
- It opens with a scale from 0.96 and a fade, and only fades under reduced motion.
- Paint the backdrop picture once when it opens: the page behind it is still.
- Content rules are in `design.md`.

## Menu, dropdown, popover

A popup panel of frosted glass anchored to its trigger.
- Keep the behaviour standard: a `button` with `aria-expanded` and `aria-controls`; a list with
  `role="menu"` and `menuitem`s, or a `listbox`; arrow-key roving focus; Escape and outside
  click close it.
- It opens from the trigger (scale from the trigger's side, about 0.2 s).

## Input

The field is tinted glass (the page colour, slightly lighter), `interactive: false`. It glows on
focus: put a ring on the host's `:focus-within`, not on the input. Remove the input's own outline
inside the glass, or a white box shows. A prefix (`+91`) or an icon sits inside the host.

## Toast

A small tinted pill near the bottom of the viewport, `role="status"`, sliding up on the press
spring. On success, the glass is lit once at its centre with the press light: call the view's
glow with no pointer.

## Badge

Tiny tinted glass with one short word (about 6 letters). It does not swell. Use the theme's
accent tint.

## Slide to confirm

Only for a routine action a stray tap must not trigger.
- The track is plain. The thumb is clear glass that follows the pointer (`interactive` with a
  drag).
- Past 90 % of the track, releasing confirms. A `role="slider"` with `aria-valuenow` gives the
  keys: arrows, Home, End.
- Show pending, success and error states in a `role="status"` region.

## Search with categories

A glass search field that opens a list of results grouped by category. It needs the same
behaviour as a combobox (`role="combobox"`, `aria-activedescendant`). Build it on a headless
combobox, or carefully by hand. The results panel is frosted glass, like a menu.
