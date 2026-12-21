# Wiring it up: any framework

The wiring is two layers:
- **`attach.ts`:** `attachGlass(element, getOptions)` turns any element into glass and returns a
  function that takes it off again. No framework: it is plain DOM and the engine.
- **A thin framework layer:** React's `useGlass` is about ten lines around it (below), and so is
  each port.

## `attachGlass(host, getOpts)`

Turns any element into glass. `getOpts` is called on every frame, so options can change live
(call `redrawGlass()` after changing them). It:

1. Gets the shared engine. Without WebGL2 it returns and changes nothing, so the CSS look stays.
2. Marks the host `data-glass-host` and gives it `position: relative` **only if it is static**.
   Never override a position the site gave it (an absolutely placed lens, a sticky bar).
3. Prepends the glass `<canvas>` (`data-glass-canvas`, `aria-hidden`), placed past the host's box
   by a padding that scales with its height: about 0.25 h at the sides, 0.2 h on top and 0.75 h
   below, for the shadow.
4. Creates the offscreen back canvas, paints the page into it, and repaints on resize and page
   changes.
5. Works out the **surface** (the nearest opaque background) and, for tinted glass, reads the
   host's own background colour. Read it *before* `data-glass-ready` hides it.
6. Registers a view with the engine. The view's `step` advances the springs; its `frame` builds
   the lens values for this frame from the springs and options.
7. Listens to `pointerenter`, `pointermove`, `pointerleave` and `pointerdown` on the host, and
   `pointerup` and `pointercancel` on the window, for interactive glass.
8. After the first frame, sets `data-glass-ready` and `data-glass-tone`. The tone is
   `light`/`dark` from what the glass really shows: the backdrop's average colour mixed with the
   tint by its cover. CSS colours the text from it.
9. Cleans everything up on unmount.

Options: `material` (`'clear'` | `'tinted'`), `tint` (cover 0–1), `tintColor`, `frost` (px),
`interactive` (hover/press), `light` (× light and shadow).

Two CSS rules, injected once, at the lowest specificity they can have:

```css
:where([data-glass-host]) { isolation: isolate }
[data-glass-host][data-glass-ready] { background: transparent !important; border-color: transparent !important;
  box-shadow: none !important; backdrop-filter: none !important }
[data-glass-canvas] { position: absolute; pointer-events: none; z-index: -1; max-width: none }
```

The `max-width: none` matters: many resets set `canvas { max-width: 100% }`, which squeezes the
canvas inside small hosts.

## Components

- **`GlassButton`:** a real `<button>` at 32/40/48 px (`size` sm/md/lg), interactive.
- **`GlassCard`:** a `<div>`, still (no swell), frosted 3 px, tint 0.85 on light pages and 0.62
  on dark ones.

Give each a CSS look that stands on its own as the fallback: a background colour, or a
translucent fill for clear glass. For tinted glass, the host's background colour *is* the
glass's colour.

## Next.js and server rendering

Everything glass runs in the browser. Put `'use client'` at the top of the glass wiring file.
`getGlassEngine()` returns `null` on the server, and `useEffect` never runs there, so pages still
render on the server. The fallback CSS look is what the first paint shows.

## Other frameworks

Everything below `attach.ts` is plain TypeScript. A port only has to call `attachGlass` when the
element appears and the function it returns when it goes. The plain HTML version runs the
/liquidify website; the Vue and Svelte versions are short sketches of the same idea, not run in
the reference build, so check them in the browser like everything else.

**Vue:**

```ts
import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { attachGlass, redrawGlass, type GlassOptions } from './attach'

export function useGlass(el: Ref<HTMLElement | null>, opts: () => GlassOptions) {
  let detach = () => {}
  onMounted(() => { if (el.value) detach = attachGlass(el.value, opts) })
  onBeforeUnmount(() => detach())
  watch(opts, redrawGlass, { deep: true })
}
```

**Svelte** (an action, `<button use:glass={{ material: 'tinted' }}>`):

```ts
import { attachGlass, redrawGlass, type GlassOptions } from './attach'

export function glass(node: HTMLElement, opts: GlassOptions = {}) {
  let current = opts
  const detach = attachGlass(node, () => current)
  return {
    update(next: GlassOptions) { current = next; redrawGlass() },
    destroy: detach,
  }
}
```

**Plain HTML** (the /liquidify website does exactly this). Mark elements, then attach on load:

```ts
import { attachGlass, type GlassOptions } from './attach'

for (const el of document.querySelectorAll<HTMLElement>('[data-glass]')) {
  const opts: GlassOptions = {
    material: el.dataset.glass === 'tinted' ? 'tinted' : 'clear',
    tint: el.dataset.glassTint ? Number(el.dataset.glassTint) : undefined,
    frost: el.dataset.glassFrost ? Number(el.dataset.glassFrost) : undefined,
    interactive: el.dataset.glassInteractive !== undefined,
  }
  attachGlass(el, () => opts)
}
```

## The wiring

This is the tested framework-free wiring. Write it as `attach.ts`.

```ts
// attach.ts
// attachGlass(): turns any positioned element into liquid glass, with no framework. A canvas goes
// in as the element's first child, behind its content; the element keeps its own CSS look (the
// fallback) until the first glass frame is drawn, then `data-glass-ready` drops its background.
// React, Vue, Svelte or plain JS call this and the function it returns.

import { onAssetLoaded, paintBackdrop, surfaceOf } from './backdrop'
import { getGlassEngine, type GlassView, type LensFrame, type Rgb } from './engine'
import { SPRINGS, clamp, lerp, stepSpring, type Spring } from './spring'

// :where() keeps these at zero specificity: the site's own rules always win.
const STYLE = `
:where([data-glass-host]){isolation:isolate}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
[data-glass-canvas]{position:absolute;pointer-events:none;z-index:-1;max-width:none}
`
let styled = false
function injectStyle() {
  if (styled || typeof document === 'undefined') return
  styled = true
  const el = document.createElement('style')
  el.textContent = STYLE
  document.head.append(el)
}

// ── One set of page watchers shared by every glass: repaint backdrops when the page changes.
const repaints = new Set<() => void>()
let watching = false
function watchPage() {
  if (watching) return
  watching = true
  let timer = 0
  const all = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => repaints.forEach((r) => r()), 60)
  }
  new MutationObserver((records) => {
    // Our own canvases changing must not trigger a repaint loop.
    if (records.every((r) => r.target instanceof HTMLCanvasElement || (r.target as Element).hasAttribute?.('data-glass-ready'))) return
    all()
  }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ['class', 'style', 'src', 'hidden'] })
  addEventListener('resize', all)
  // Scrolling moves the page under fixed and sticky glass: repaint once it settles.
  addEventListener('scroll', all, { passive: true, capture: true })
  onAssetLoaded(all)
  document.fonts?.ready.then(all)
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b

export type GlassOptions = {
  /** Default cover when `tint` is not given: [on a light page, on a dark page]. */
  defaultTint?: [number, number]
  /** clear: bends the page behind it. tinted: the element's own background colour. */
  material?: 'clear' | 'tinted'
  /** Clear glass: how much the tint colour covers what shows through (0–1). */
  tint?: number
  /** Clear glass: the tint colour (default white on light pages, near-black on dark ones). */
  tintColor?: string
  /** Frosted blur of what clear glass shows, CSS px like CSS blur(). 0 = sharp. */
  frost?: number
  /** Hover swell, press grow, press light. Off for cards and panels. */
  interactive?: boolean
  /** × light and shadow strength. */
  light?: number
}

/**
 * Make `host` glass. `getOpts` is read on every frame, so options can change live (call
 * `redrawGlass()` after changing them). Returns a function that takes the glass off again.
 */
export function attachGlass(host: HTMLElement, getOpts: () => GlassOptions): () => void {
  const engine = getGlassEngine()
  if (!engine) return () => {} // no WebGL2: the CSS look stays
  injectStyle()
  watchPage()
  host.setAttribute('data-glass-host', '')
  // The canvas is placed against the host: it must be positioned. Never override a position the
  // site gave it (an absolute lens, a sticky bar).
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative'

  const canvas = document.createElement('canvas')
  canvas.setAttribute('data-glass-canvas', '')
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)
  const back = document.createElement('canvas')
  const backCtx = back.getContext('2d')!
  // The backdrop's average colour, from a 4×4 copy: clear glass with a thin tint is as light or
  // dark as what shows through it, and its text must follow that.
  const tiny = document.createElement('canvas')
  tiny.width = tiny.height = 4
  const tinyCtx = tiny.getContext('2d', { willReadFrequently: true })!
  let backAverage: Rgb = [1, 1, 1]

  const press: Spring = { x: 0, v: 0 }
  const hover: Spring = { x: 0, v: 0 }
  const scale: Spring = { x: 1, v: 0 }
  const glow: Spring = { x: 0, v: 0 }
  let pressed = false
  let hovered = false
  let glowAt = [0, 0]
  let glowHoldUntil = 0
  let pointer: [number, number] | null = null
  let tintedColor: Rgb | null = null
  let surface: Rgb = [1, 1, 1]
  let pad = { x: 8, top: 8, bottom: 8 }
  let tone: 'light' | 'dark' = 'light'

  const measure = () => {
    const w = host.offsetWidth
    const h = host.offsetHeight
    // Room for the drop shadow below and the swell on every side.
    pad = { x: Math.ceil(h * 0.25) + 8, top: Math.ceil(h * 0.2) + 8, bottom: Math.ceil(h * 0.75) + 8 }
    canvas.style.left = `${-pad.x - host.clientLeft}px`
    canvas.style.top = `${-pad.top - host.clientTop}px`
    canvas.style.width = `${w + 2 * pad.x}px`
    canvas.style.height = `${h + pad.top + pad.bottom}px`
    return { w, h }
  }

  const repaint = () => {
    const { w, h } = measure()
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const r = host.getBoundingClientRect()
    // The host may be scaled (hover/press): find its unscaled box around the same centre.
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const region = { left: cx - w / 2 - pad.x, top: cy - h / 2 - pad.top, width: w + 2 * pad.x, height: h + pad.top + pad.bottom }
    back.width = Math.max(1, Math.round(region.width * dpr))
    back.height = Math.max(1, Math.round(region.height * dpr))
    paintBackdrop(backCtx, region, dpr, (el) => el === host || el.hasAttribute('data-glass-skip'))
    tinyCtx.clearRect(0, 0, 4, 4)
    tinyCtx.drawImage(back, 0, 0, 4, 4)
    const px = tinyCtx.getImageData(0, 0, 4, 4).data
    const sum = [0, 0, 0]
    for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += px[i + c] / 255
    backAverage = [sum[0] / 16, sum[1] / 16, sum[2] / 16]
    surface = engine.rgb(surfaceOf(host.parentElement))
    if (!host.hasAttribute('data-glass-ready')) tintedColor = engine.rgb(getComputedStyle(host).backgroundColor)
    view.backDirty = true
    view.dirty = true
    engine.wake()
  }

  const view: GlassView = {
    canvas,
    ctx: canvas.getContext('2d')!,
    back,
    backDirty: false,
    dirty: true,
    visible: true,
    step(dt, reduced) {
      const o = getOpts()
      if (reduced || o.interactive === false) {
        press.x = hover.x = glow.x = 0
        scale.x = 1
        host.style.scale = ''
        return false
      }
      const glowTarget = pressed || performance.now() < glowHoldUntil ? 1 : 0
      const a = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, dt)
      const b = stepSpring(hover, hovered ? 1 : 0, SPRINGS.hover, dt)
      const c = stepSpring(scale, pressed ? 1.08 : hovered ? 1.04 : 1, SPRINGS.press, dt)
      const d = stepSpring(glow, glowTarget, glowTarget ? SPRINGS.glowUp : SPRINGS.glowDown, dt)
      host.style.scale = scale.x === 1 ? '' : String(scale.x)
      return a || b || c || d || performance.now() < glowHoldUntil
    },
    frame(): LensFrame | null {
      const o = getOpts()
      const w = host.offsetWidth
      const h = host.offsetHeight
      if (!w || !h) return null
      const pc = clamp(press.x, -0.12, 1.15)
      const clear = (o.material ?? 'clear') === 'clear'
      const dark = luminance(surface) < 0.4
      const tintColor: Rgb = clear ? (o.tintColor ? engine.rgb(o.tintColor) : dark ? [0.12, 0.13, 0.11] : [1, 1, 1]) : (tintedColor ?? [1, 1, 1])
      const tintDark = luminance(tintColor) < 0.4
      const cover = clear ? clamp(o.tint ?? (dark ? (o.defaultTint?.[1] ?? 0.6) : (o.defaultTint?.[0] ?? 0.6))) : 1
      const seen = clear ? lerp(luminance(backAverage), luminance(tintColor), cover) : luminance(tintColor)
      tone = seen < 0.5 ? 'dark' : 'light'
      const radius = parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0
      const lightDir: [number, number] = pointer
        ? (() => {
            const r = host.getBoundingClientRect()
            const dx = pointer![0] - (r.left + r.width / 2)
            const dy = pointer![1] - (r.top + r.height / 2)
            const l = Math.hypot(dx, dy) || 1
            return [dx / l, dy / l]
          })()
        : [1, 0]
      const g = clamp(glow.x)
      return {
        width: w + 2 * pad.x,
        height: h + pad.top + pad.bottom,
        cx: pad.x + w / 2,
        cy: pad.top + h / 2,
        hx: w / 2,
        hy: h / 2,
        radius: radius > h / 2 ? h / 2 : radius,
        designHeight: h,
        bevel: lerp(120 * 0.42, 62, clamp(pc)),
        refract: lerp(44, 37, clamp(pc)),
        curve: 1.6,
        dispersion: 0.12,
        blur: [0.35, 2.2],
        frost: o.frost ?? 0,
        clear,
        tint: tintColor,
        tintCover: cover,
        surface,
        light: o.light ?? 1,
        lightDir,
        lean: clamp(hover.x),
        shadow: [0.12 * lerp(0.55, 1, clamp(pc)), 34 * lerp(0.6, 1, clamp(pc)), 22 * lerp(0.5, 1, clamp(pc))],
        glow: [glowAt[0], glowAt[1], h * (1.65 + 3 * (1 - g)), 3.55 * g],
        // Dark glass reads better with a faint bright line; light glass needs none.
        line: tintDark ? [1, 1, 1, 0.3] : [1, 1, 1, 0],
        lineWidth: 1,
      }
    },
    drawn() {
      if (!host.hasAttribute('data-glass-ready')) host.setAttribute('data-glass-ready', '')
      // Tell CSS whether the glass came out light or dark, so text can follow (data-glass-tone).
      if (host.dataset.glassTone !== tone) host.dataset.glassTone = tone
    },
    lost() {
      host.removeAttribute('data-glass-ready')
      canvas.remove()
    },
  }

  const onEnter = (e: PointerEvent) => {
    hovered = true
    pointer = [e.clientX, e.clientY]
    engine.wake()
  }
  const onMove = (e: PointerEvent) => {
    pointer = [e.clientX, e.clientY]
    view.dirty = true
    engine.wake()
  }
  const onLeave = () => {
    hovered = false
    pressed = false
    pointer = null
    engine.wake()
  }
  const onDown = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    const k = host.offsetWidth / r.width // undo the host's scale
    glowAt = [(e.clientX - (r.left + r.width / 2)) * k, (e.clientY - (r.top + r.height / 2)) * k]
    pressed = true
    glowHoldUntil = performance.now() + 200
    engine.wake()
  }
  const onUp = () => {
    pressed = false
    engine.wake()
  }
  const interactive = getOpts().interactive !== false
  if (interactive) {
    host.addEventListener('pointerenter', onEnter)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointerdown', onDown)
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
  }

  const resize = new ResizeObserver(repaint)
  resize.observe(host)
  const seen = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting
    if (view.visible) engine.wake()
  })
  seen.observe(host)
  repaints.add(repaint)
  engine.add(view)
  repaint()

  return () => {
    repaints.delete(repaint)
    resize.disconnect()
    seen.disconnect()
    host.removeEventListener('pointerenter', onEnter)
    host.removeEventListener('pointermove', onMove)
    host.removeEventListener('pointerleave', onLeave)
    host.removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointercancel', onUp)
    engine.remove(view)
    canvas.remove()
    host.removeAttribute('data-glass-ready')
    host.style.scale = ''
  }
}

/** Draw every glass again (after options change). */
export function redrawGlass() {
  getGlassEngine()?.wake()
}
```

And the React layer on top of it. Write it as `Glass.tsx`.

```tsx
// Glass.tsx
// React wiring: useGlass() is attachGlass() for React, and GlassButton / GlassCard are the two
// basic controls built on it.

import { forwardRef, useEffect, useImperativeHandle, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { attachGlass, redrawGlass, type GlassOptions } from './attach'

export type { GlassOptions } from './attach'

export function useGlass(hostRef: React.RefObject<HTMLElement | null>, opts: GlassOptions) {
  const optsRef = useRef(opts)
  optsRef.current = opts

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    // Options are read through optsRef on every frame; only `interactive` changes the wiring.
    return attachGlass(host, () => optsRef.current)
  }, [hostRef, opts.interactive])

  // Options that change the look: draw again.
  useEffect(redrawGlass, [opts.material, opts.tint, opts.tintColor, opts.frost, opts.light])
}

// ── Components ────────────────────────────────────────────────────────────────

type ButtonProps = ComponentPropsWithoutRef<'button'> & GlassOptions & { size?: 'sm' | 'md' | 'lg'; children?: ReactNode }
const HEIGHTS = { sm: 32, md: 40, lg: 48 }

export const GlassButton = forwardRef<HTMLButtonElement, ButtonProps>(function GlassButton(
  { material, tint, tintColor, frost, light, size = 'md', style, className = '', children, ...rest },
  ref,
) {
  const host = useRef<HTMLButtonElement>(null)
  useImperativeHandle(ref, () => host.current!)
  useGlass(host, { material, tint, tintColor, frost, light, interactive: true })
  return (
    <button ref={host} className={`glass-btn ${className}`} style={{ height: HEIGHTS[size], ...style }} {...rest}>
      {children}
    </button>
  )
})

type CardProps = ComponentPropsWithoutRef<'div'> & GlassOptions
export function GlassCard({ material, tint, tintColor, frost = 3, light, className = '', children, ...rest }: CardProps) {
  const host = useRef<HTMLDivElement>(null)
  useGlass(host, { material, tint, defaultTint: [0.85, 0.62], tintColor, frost, light, interactive: false })
  return (
    <div ref={host} className={`glass-card ${className}`} {...rest}>
      {children}
    </div>
  )
}
```
