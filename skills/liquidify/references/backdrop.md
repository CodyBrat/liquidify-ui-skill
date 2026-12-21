# The backdrop: painting the page behind the glass

WebGL cannot read what the browser has drawn on screen. To bend the page, the glass needs a
picture of it, so we paint the DOM behind the control into a 2D canvas ourselves. That canvas
becomes the texture the shader reads.

## What gets painted

Walk the DOM from `<body>`, in document order. For every element whose box meets the region
behind the glass:

| What | How |
|---|---|
| `<html>` and `<body>` backgrounds | Fill the whole viewport first. |
| Background colour | `fillRect`, clipped to `border-radius` (`roundRect` + `clip`). |
| `linear-gradient`, `repeating-linear-gradient` | Parse the angle (or `to …`) and the stops. Build a canvas gradient along the CSS gradient line, of length `|w sin a| + |h cos a|`. For repeating, lay the stops again every period. |
| `radial-gradient`, `repeating-radial-gradient` | Parse `circle`/`ellipse` and `at x y`. Draw a circle gradient, scaled for an ellipse. |
| `background-image: url()` | Load once with `crossOrigin = 'anonymous'`, cache, draw `cover`/`contain`. |
| `<img>`, `<video>` | `drawImage` with `object-fit`. A cross-origin `<img>` is loaded again with CORS (see below). |
| `<canvas>` | `drawImage` (skip our own glass canvases: `data-glass-canvas`). |
| Inline `<svg>` icons | Clone, set `width`/`height` and `color` (so `currentColor` resolves), serialise to a `data:image/svg+xml` URL, load, draw. |
| Text | Word by word: a `Range` over each word gives its box on its own line, then `fillText` with the element's computed font, colour, letter spacing and `text-transform`. |
| Borders | Stroke the rounded box inset by half the border width. |
| Opacity | Multiply `globalAlpha` down the tree. |
| `overflow` not `visible` | Clip the children to the rounded box. |

**Skip:** the glass's own host and everything inside it (`skip(el)`), and anything marked
`data-glass-skip`. Also skip `display: none`, `visibility: hidden` and opacity ≈ 0.

**Not painted** (a limitation the user should know): `box-shadow`, `filter`, `::before` and
`::after`, transforms and rotation, conic gradients, and masks. The glass bends and blurs what it
shows, so the picture only has to be good enough to read as the page.

## Speed

- **Skip subtrees early.** A box that misses the region and clips its children
  (`overflow` not `visible`) is skipped whole. Children of a box with visible overflow are still
  visited, because positioned children can sit anywhere.
- **Repaint on change, not on a timer:**
  - once on mount, and when the host resizes (`ResizeObserver`);
  - when the page changes. One shared `MutationObserver` watches `class`, `style`, `src`,
    `hidden`, child lists and text, and repaints every glass after a 60 ms quiet period. Ignore
    mutations on the glass's own canvases and hosts, or it loops.
  - on window resize and on scroll (after it settles), for fixed and sticky glass;
  - when an image or icon finishes loading, and when `document.fonts.ready` resolves.
- **Repaint every frame only if content really moves behind the glass** (a video, a carousel).
  Make it an opt-in `live` option.

## Images from other sites (CORS)

One cross-origin pixel drawn without CORS **taints** the canvas. A tainted canvas cannot be
uploaded to WebGL, and the upload throws a `SecurityError`. So:

- Load every image used by the painter with `img.crossOrigin = 'anonymous'`.
- For an `<img>` already on the page from another origin without `crossorigin`, load a second copy
  with CORS and draw that.
- If the server sends no `Access-Control-Allow-Origin`, the CORS load fails. Leave that image out
  rather than tainting the canvas.
- **The real fix:** serve those images from the site's own origin through a rewrite or proxy:
  - Next.js: `rewrites()` in `next.config`.
  - Vite in development: `server.proxy`.
  - In production: the host's rewrite (`vercel.json`, Netlify `_redirects`, nginx).

  Then the glass can bend them.

## The surface colour

The glass also needs the colour of what it sits on: the nearest opaque background at or above
the host's parent. It fills gaps in the picture, and the theme uses it to pick dark or light
tint.

## The painter

This is the tested painter. Write it as `backdrop.ts`.

```ts
// backdrop.ts
// Paints the page behind a glass element into a 2D canvas, so WebGL can read it as a texture.
// WebGL cannot read the screen, so we redraw the DOM ourselves: background colours, linear and
// radial gradients, background images, <img>, <canvas>, inline <svg> and text. Not a browser:
// no box-shadow, filters, ::before/::after, transforms or conic gradients. Good enough, because
// the glass bends and blurs what it shows.
//
// Cross-origin images are fetched again with CORS. One that refuses is skipped: a single
// tainted pixel makes the whole canvas unusable as a WebGL texture.

export type Region = { left: number; top: number; width: number; height: number } // viewport CSS px

const images = new Map<string, HTMLImageElement | null>() // url -> loaded image (null = unusable)
const svgs = new Map<string, HTMLImageElement | null>()
let onAsset: () => void = () => {}
/** Called when an image or icon finishes loading, so glass can repaint. */
export function onAssetLoaded(fn: () => void) {
  onAsset = fn
}

function loadImage(url: string, cache: Map<string, HTMLImageElement | null>): HTMLImageElement | null {
  if (cache.has(url)) return cache.get(url)!
  cache.set(url, null)
  const img = new Image()
  if (!url.startsWith('data:')) img.crossOrigin = 'anonymous'
  img.decoding = 'async'
  img.onload = () => {
    cache.set(url, img)
    onAsset()
  }
  img.onerror = () => cache.set(url, null)
  img.src = url
  return null
}

const visible = (c: string) => !!c && c !== 'transparent' && !/rgba?\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c)

function radiusOf(s: CSSStyleDeclaration, w: number, h: number) {
  const r = parseFloat(s.borderTopLeftRadius) || 0
  return Math.min(r, w / 2, h / 2)
}

/** Split on commas that are not inside parentheses. */
function splitTop(text: string) {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (text[i] === ',' && depth === 0) {
      out.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  out.push(text.slice(start).trim())
  return out.filter(Boolean)
}

/** "rgb(1 2 3) 40%" -> stops for a canvas gradient. Positions without a value are spread evenly. */
function addStops(g: CanvasGradient, parts: string[], length: number, repeat = false) {
  const stops = parts.map((p) => {
    const m = p.match(/^(.*?)(?:\s+(-?[\d.]+)(%|px))?$/)!
    const pos = m[2] === undefined ? undefined : m[3] === '%' ? parseFloat(m[2]) / 100 : parseFloat(m[2]) / Math.max(length, 1)
    return { color: m[1].trim(), pos }
  })
  stops.forEach((s, i) => {
    if (s.pos === undefined) s.pos = stops.length === 1 ? 0 : i / (stops.length - 1)
  })
  // repeating-*-gradient: lay the pattern again and again along the whole length.
  const period = repeat ? Math.max(stops[stops.length - 1].pos! - stops[0].pos!, 1e-3) : 1
  const copies = repeat ? Math.ceil(1 / period) : 1
  for (let k = 0; k < copies; k++) {
    for (const s of stops) {
      const at = s.pos! + k * period
      if (at > 1 + 1e-6) break
      try {
        g.addColorStop(Math.min(1, Math.max(0, at)), s.color)
      } catch {
        /* a colour the canvas cannot parse: skip that stop */
      }
    }
  }
}

function paintGradient(ctx: CanvasRenderingContext2D, layer: string, x: number, y: number, w: number, h: number) {
  const inner = layer.slice(layer.indexOf('(') + 1, layer.lastIndexOf(')'))
  const parts = splitTop(inner)
  const repeat = layer.startsWith('repeating-')
  if (repeat) layer = layer.slice('repeating-'.length)
  if (layer.startsWith('linear-gradient')) {
    let angle = Math.PI // CSS default: to bottom
    const first = parts[0]
    if (/deg$/.test(first)) angle = (parseFloat(first) * Math.PI) / 180
    else if (/^to /.test(first)) {
      const map: Record<string, number> = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270, 'to top right': 45, 'to right top': 45, 'to bottom right': 135, 'to right bottom': 135, 'to bottom left': 225, 'to left bottom': 225, 'to top left': 315, 'to left top': 315 }
      angle = ((map[first] ?? 180) * Math.PI) / 180
    }
    const stopsFrom = /deg$|^to /.test(first) ? 1 : 0
    const len = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))
    const cx = x + w / 2
    const cy = y + h / 2
    const dx = (Math.sin(angle) * len) / 2
    const dy = (-Math.cos(angle) * len) / 2
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy)
    addStops(g, parts.slice(stopsFrom), len, repeat)
    ctx.fillStyle = g
    ctx.fillRect(x, y, w, h)
  } else if (layer.startsWith('radial-gradient')) {
    // "circle at 30% 20%" / "ellipse at center" / none. Ellipses are drawn as circles scaled.
    let px = 0.5
    let py = 0.5
    let stopsFrom = 0
    const first = parts[0]
    if (/^(circle|ellipse|closest|farthest)|\bat\b/.test(first)) {
      stopsFrom = 1
      const at = first.split(/\bat\b/)[1]?.trim().split(/\s+/)
      const pos = (t: string | undefined, d: number) => (!t ? 0.5 : t.endsWith('%') ? parseFloat(t) / 100 : t === 'left' || t === 'top' ? 0 : t === 'right' || t === 'bottom' ? 1 : t === 'center' ? 0.5 : parseFloat(t) / d)
      if (at) {
        px = pos(at[0], w)
        py = pos(at[1] ?? at[0], h)
      }
    }
    const cx = x + px * w
    const cy = y + py * h
    const rx = Math.max(px, 1 - px) * w * Math.SQRT2
    const ry = Math.max(py, 1 - py) * h * Math.SQRT2
    const circle = /^circle/.test(first)
    const r = circle ? Math.hypot(Math.max(px, 1 - px) * w, Math.max(py, 1 - py) * h) : rx
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    addStops(g, parts.slice(stopsFrom), r, repeat)
    ctx.save()
    ctx.translate(cx, cy)
    if (!circle) ctx.scale(1, ry / rx)
    ctx.fillStyle = g
    ctx.fillRect(-cx + x - 1, (-cy + y) * (circle ? 1 : rx / ry) - 1, w + 2, h * (circle ? 1 : rx / ry) + 2)
    ctx.restore()
  }
}

function drawFitted(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, x: number, y: number, w: number, h: number, fit: string) {
  if (!sw || !sh) return
  if (fit === 'cover' || fit === 'contain') {
    const k = fit === 'cover' ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh)
    const dw = sw * k
    const dh = sh * k
    ctx.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  } else ctx.drawImage(src, x, y, w, h)
}

function paintBackground(ctx: CanvasRenderingContext2D, s: CSSStyleDeclaration, x: number, y: number, w: number, h: number) {
  if (visible(s.backgroundColor)) {
    ctx.fillStyle = s.backgroundColor
    ctx.fillRect(x, y, w, h)
  }
  if (s.backgroundImage === 'none') return
  // Layers are listed top first: paint bottom first.
  for (const layer of splitTop(s.backgroundImage).reverse()) {
    if (layer.includes('gradient(')) paintGradient(ctx, layer, x, y, w, h)
    else {
      const url = layer.match(/url\(["']?(.*?)["']?\)/)?.[1]
      const img = url ? loadImage(url, images) : null
      if (img) drawFitted(ctx, img, img.naturalWidth, img.naturalHeight, x, y, w, h, s.backgroundSize === 'contain' ? 'contain' : 'cover')
    }
  }
}

function paintSvg(ctx: CanvasRenderingContext2D, el: SVGSVGElement, s: CSSStyleDeclaration, r: DOMRect) {
  const clone = el.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(r.width))
  clone.setAttribute('height', String(r.height))
  clone.style.color = s.color // currentColor resolves to the icon's colour
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
  const img = loadImage(url, svgs)
  if (img) ctx.drawImage(img, r.left, r.top, r.width, r.height)
}

function paintText(ctx: CanvasRenderingContext2D, node: Text, s: CSSStyleDeclaration, region: Region) {
  const text = node.data
  if (!text.trim() || !visible(s.color)) return
  ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
  ctx.fillStyle = s.color
  ctx.textBaseline = 'middle'
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing
  const upper = s.textTransform === 'uppercase'
  const range = document.createRange()
  // Word by word: each word knows its own place on its own line.
  const re = /\S+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    range.setStart(node, m.index)
    range.setEnd(node, m.index + m[0].length)
    const r = range.getBoundingClientRect()
    if (r.right < region.left || r.left > region.left + region.width || r.bottom < region.top || r.top > region.top + region.height) continue
    ctx.fillText(upper ? m[0].toUpperCase() : m[0], r.left, r.top + r.height / 2)
  }
}

function paintElement(ctx: CanvasRenderingContext2D, el: Element, region: Region, skip: (el: Element) => boolean, alpha: number) {
  if (skip(el)) return
  const s = getComputedStyle(el)
  if (s.display === 'none' || s.visibility === 'hidden') return
  const opacity = alpha * parseFloat(s.opacity || '1')
  if (opacity <= 0.01) return
  const r = el.getBoundingClientRect()
  const hits = !(r.right < region.left || r.left > region.left + region.width || r.bottom < region.top || r.top > region.top + region.height)
  // Children usually sit inside their parent: a box that misses the region is skipped whole,
  // unless it lets its children out (fixed/absolute children of a static box can be anywhere).
  if (!hits && s.overflow !== 'visible') return
  ctx.save()
  ctx.globalAlpha = opacity
  const radius = radiusOf(s, r.width, r.height)
  if (hits) {
    ctx.save()
    if (radius > 0) {
      ctx.beginPath()
      ctx.roundRect(r.left, r.top, r.width, r.height, radius)
      ctx.clip()
    }
    paintBackground(ctx, s, r.left, r.top, r.width, r.height)
    if (el instanceof HTMLImageElement && el.complete && el.naturalWidth) {
      const clean = el.crossOrigin !== null || new URL(el.currentSrc || el.src, location.href).origin === location.origin
      const src = clean ? el : loadImage(el.currentSrc || el.src, images)
      if (src) drawFitted(ctx, src, el.naturalWidth, el.naturalHeight, r.left, r.top, r.width, r.height, s.objectFit)
    } else if (el instanceof HTMLCanvasElement && !el.hasAttribute('data-glass-canvas')) {
      try {
        ctx.drawImage(el, r.left, r.top, r.width, r.height)
      } catch {
        /* a tainted canvas: leave it out */
      }
    } else if (el instanceof HTMLVideoElement && el.readyState >= 2) {
      drawFitted(ctx, el, el.videoWidth, el.videoHeight, r.left, r.top, r.width, r.height, s.objectFit)
    } else if (el instanceof SVGSVGElement) {
      paintSvg(ctx, el, s, r)
    }
    ctx.restore()
    const bw = parseFloat(s.borderTopWidth) || 0
    if (bw > 0 && visible(s.borderTopColor) && s.borderTopStyle !== 'none') {
      ctx.strokeStyle = s.borderTopColor
      ctx.lineWidth = bw
      ctx.beginPath()
      ctx.roundRect(r.left + bw / 2, r.top + bw / 2, r.width - bw, r.height - bw, Math.max(0, radius - bw / 2))
      ctx.stroke()
    }
  }
  if (el instanceof SVGSVGElement || el instanceof HTMLImageElement || el instanceof HTMLCanvasElement) {
    ctx.restore()
    return
  }
  if (s.overflow !== 'visible') {
    ctx.beginPath()
    ctx.roundRect(r.left, r.top, r.width, r.height, radius)
    ctx.clip()
  }
  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      if (hits) paintText(ctx, child as Text, s, region)
    } else if (child.nodeType === Node.ELEMENT_NODE) paintElement(ctx, child as Element, region, skip, opacity)
  }
  ctx.restore()
}

/**
 * Paint everything under `root` that lies in `region` (viewport CSS px) into `ctx`, at
 * `scale` device px per CSS px, leaving out the elements `skip` says (the glass's own host).
 * The canvas's top-left is the region's top-left.
 */
export function paintBackdrop(ctx: CanvasRenderingContext2D, region: Region, scale: number, skip: (el: Element) => boolean, root: Element = document.body) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(scale, 0, 0, scale, -region.left * scale, -region.top * scale)
  // The page itself: <html> and <body> backgrounds cover the whole viewport.
  for (const el of [document.documentElement, document.body]) {
    const s = getComputedStyle(el)
    paintBackground(ctx, s, 0, 0, innerWidth, innerHeight)
  }
  for (const child of root.children) paintElement(ctx, child, region, skip, 1)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
}

/** The nearest opaque background colour at or above `el`: what the glass lies on. */
export function surfaceOf(el: Element | null): string {
  for (let e = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor
    if (visible(c)) return c
  }
  return 'rgb(255, 255, 255)'
}
```
