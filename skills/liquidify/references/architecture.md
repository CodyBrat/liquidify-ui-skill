# Architecture: one engine, many canvases

## The pipeline, per glass control

```
host element (a <button>)                       shared engine (one WebGL2 context)
 ├─ <canvas data-glass-canvas aria-hidden>  ◀──  draw this glass, copy the pixels here
 └─ label, icon (the real content)
          │
          │ the page behind the host, painted into an offscreen 2D canvas (backdrop.ts)
          ▼
    "back" canvas  ──upload──▶  texture with mipmaps  ──▶  glass shader  ──▶  shared GL canvas
```

1. **The host** is any positioned element: a button, a link, a div. A 2D `<canvas>` goes in as
   its first child, absolutely placed a little past the host's box on every side. The padding
   gives the shadow and the hover swell room to show. The canvas sits behind the content
   (`z-index: -1` inside a host with `isolation: isolate`), takes no pointer events, and is
   `aria-hidden`.
2. **The back canvas** holds a picture of the page behind the host, the same size as the glass
   canvas. It is painted from the DOM (`references/backdrop.md`) when the glass mounts and when
   the page changes. It is not painted every frame.
3. **The engine** keeps one hidden WebGL2 canvas for the whole page. To draw one glass it:
   - sizes its viewport to that glass;
   - uploads the back canvas as a texture (only when it was repainted) and generates mipmaps.
     The mip levels are the blur: each is a pre-blurred half-size copy, and the shader picks a
     blurrier level towards the rim.
   - sets the uniforms for this glass's shape, material and light;
   - draws one full-screen triangle;
   - copies the result into that glass's own 2D canvas with `drawImage`.
4. **The loop** is driven by `requestAnimationFrame`, but only while something moves. Each
   frame, every visible glass steps its springs. A glass is drawn again if a spring moved, its
   picture was repainted, or it was marked dirty. When nothing moves, the loop stops completely.
   An idle page costs nothing.

## Why one shared context

Browsers allow about 16 live WebGL contexts per page and drop the oldest past that. A navbar,
a row of filters and a few cards are already more than 16 controls. One context that draws each
glass in turn and copies it out has no such limit. The copy (`drawImage` from the WebGL canvas
in the same task as the draw) is cheap at control sizes.

## Units: design units

The look is tuned for glass **120 units tall**. A 40 px button is 120 units, so 1 unit is
40/120 px. Every length in the shader (bevel, refraction, shadow softness) is in design units,
and `uUnit` says how many device pixels one unit is. Small and large glass therefore look like
the same material at different sizes. Convert CSS px to units with `px / (height / 120)`.

## Coordinates

- The shader works top-left origin, y down: `px = (gl_FragCoord.x, uSize.y - gl_FragCoord.y)`.
- The back canvas is uploaded as-is, without a flip, so `texture(uBack, px / uSize)` reads the
  same place as on screen.
- The shared canvas only grows. Each glass draws into its bottom-left `w × h` corner (GL's origin
  is bottom-left), and the copy reads `(0, glCanvas.height - h, w, h)`.
- Output is **premultiplied** (`rgb * a, a`), matching `premultipliedAlpha: true`, so the shadow
  composites correctly onto the page.

## Device pixel ratio

Draw at `min(devicePixelRatio, 2)`. Above 2 the cost rises and nobody can see the difference
through a bending, blurring material. Paint the back canvas at the same ratio, so one texel is
one device pixel.

## Fallbacks: never a blank box

- No WebGL2: `getGlassEngine()` returns `null`, and `useGlass` returns without touching the host.
  The host keeps its CSS look (a background colour or a translucent fill).
- Before the first frame: same. The host gets `data-glass-ready` only once a frame has been copied
  in, and only then does the CSS drop the host's own background, border and shadow:
  `[data-glass-host][data-glass-ready] { background: transparent !important; … }`.
- Context lost (GPU reset, too many tabs): every glass removes its canvas and its
  `data-glass-ready`, so the CSS look returns.

## Off-screen glass

An `IntersectionObserver` per host sets `view.visible`. Invisible glass is skipped by the loop
and costs nothing until it scrolls back in.

## The engine

This is the tested engine. Write it as `engine.ts` (adapt names to the codebase).

```ts
// engine.ts
// One WebGL2 context draws every glass on the page. Each glass owns a plain 2D <canvas>; the
// engine renders that glass on its shared GPU canvas and copies the pixels across. A page full
// of glass therefore never hits the browser's limit on WebGL contexts (about 16).
//
// The loop runs only while a spring moves or a glass is dirty, and stops completely at rest.
// Without WebGL2 (or after the context is lost) every glass keeps its plain CSS look.

import { FRAGMENT, VERTEX } from './shader'

export type Rgb = [number, number, number]

/** One frame of one glass. Lengths in CSS px, origin at the glass canvas's top-left. */
export type LensFrame = {
  width: number // canvas size, CSS px
  height: number
  cx: number // body centre
  cy: number
  hx: number // body half size
  hy: number
  radius: number
  designHeight: number // the height the look is scaled to (the body's own height, usually)
  bevel: number // design units (glass 120 tall)
  refract: number // design units
  curve: number
  dispersion: number
  blur: [number, number] // mip levels, centre and rim
  frost: number // CSS px sigma, 0 = clear
  clear: boolean
  tint: Rgb
  tintCover: number
  surface: Rgb
  light: number
  lightDir: [number, number]
  lean: number
  shadow: [number, number, number] // amount, softness, offset (design units)
  glow: [number, number, number, number] // x, y (CSS px from body centre), radius (CSS px), amount
  line: [number, number, number, number] // rgb + alpha
  lineWidth: number // CSS px
}

export type GlassView = {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  /** The page behind the glass, painted at canvas resolution. */
  back: HTMLCanvasElement
  /** Set when `back` was repainted: it is uploaded again. */
  backDirty: boolean
  /** Set when anything else changed: the glass is drawn again. */
  dirty: boolean
  visible: boolean
  /** Advance springs; return true while anything still moves. */
  step: (dt: number, reducedMotion: boolean) => boolean
  frame: () => LensFrame | null
  drawn: () => void
  lost: () => void
}

export type GlassEngine = {
  add: (v: GlassView) => void
  remove: (v: GlassView) => void
  wake: () => void
  /** Parse any CSS colour (oklch, var-resolved, named…) to 0..1 RGB. */
  rgb: (css: string) => Rgb
}

const DESIGN = 120

let engine: GlassEngine | null | undefined

export function getGlassEngine(): GlassEngine | null {
  if (engine !== undefined) return engine
  engine = typeof window === 'undefined' ? null : createEngine()
  return engine
}

function createEngine(): GlassEngine | null {
  const glCanvas = document.createElement('canvas')
  const context = glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false })
  if (!context) return null
  const gl: WebGL2RenderingContext = context

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
    return s
  }
  const program = gl.createProgram()!
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link')
  gl.useProgram(program)

  // One triangle that covers the viewport.
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const loc = new Map<string, WebGLUniformLocation | null>()
  const u = (name: string) => {
    if (!loc.has(name)) loc.set(name, gl.getUniformLocation(program, name))
    return loc.get(name)!
  }
  const set = (name: string, ...v: number[]) => {
    const l = u(name)
    if (v.length === 1) gl.uniform1f(l, v[0])
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1])
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2])
    else gl.uniform4f(l, v[0], v[1], v[2], v[3])
  }
  gl.uniform1i(u('uBack'), 0)

  const views = new Set<GlassView>()
  const textures = new Map<GlassView, WebGLTexture>()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let raf = 0
  let last = 0
  let alive = true

  // Colour parsing: let a 1×1 canvas resolve any CSS colour.
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const rgb = (css: string): Rgb => {
    probe.clearRect(0, 0, 1, 1)
    probe.fillStyle = '#000'
    probe.fillStyle = css
    probe.fillRect(0, 0, 1, 1)
    const d = probe.getImageData(0, 0, 1, 1).data
    return [d[0] / 255, d[1] / 255, d[2] / 255]
  }

  function upload(v: GlassView) {
    let tex = textures.get(v)
    if (!tex) {
      tex = gl.createTexture()!
      textures.set(v, tex)
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (v.backDirty) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v.back)
      // Mipmaps are the blur: each level is a cheap, pre-blurred half-size copy.
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      v.backDirty = false
    }
  }

  function draw(v: GlassView) {
    const m = v.frame()
    const dpr = Math.min(devicePixelRatio || 1, 2)
    if (!m) {
      v.ctx.clearRect(0, 0, v.canvas.width, v.canvas.height)
      return
    }
    const w = Math.max(1, Math.round(m.width * dpr))
    const h = Math.max(1, Math.round(m.height * dpr))
    if (v.canvas.width !== w || v.canvas.height !== h) {
      v.canvas.width = w
      v.canvas.height = h
    }
    // The shared canvas only grows; each glass draws into its bottom-left corner.
    if (glCanvas.width < w || glCanvas.height < h) {
      glCanvas.width = Math.max(glCanvas.width, w)
      glCanvas.height = Math.max(glCanvas.height, h)
    }
    gl.viewport(0, 0, w, h)
    upload(v)

    const unit = m.designHeight / DESIGN // CSS px per design unit
    const du = (px: number) => px / unit
    set('uSize', w, h)
    set('uUnit', unit * dpr)
    set('uCenter', du(m.cx), du(m.cy))
    set('uHalf', Math.max(du(m.hx), 0.5), Math.max(du(m.hy), 0.5))
    set('uRadius', du(Math.min(m.radius, m.hx, m.hy)))
    set('uBevel', Math.max(m.bevel, 2))
    set('uRefract', m.refract)
    set('uCurve', m.curve)
    set('uDisp', m.dispersion)
    // Blur levels are tuned for ~2.27 device px per design unit; denser screens read deeper mips.
    const shift = Math.log2(Math.max((unit * dpr) / 2.27, 1e-3))
    set('uBlur', m.blur[0] + shift, m.blur[1] + shift)
    set('uFrost', du(m.frost))
    set('uTint', ...m.tint, m.tintCover)
    set('uClear', m.clear ? 1 : 0)
    set('uSurface', ...m.surface)
    set('uLight', m.light)
    set('uLightDir', ...m.lightDir)
    set('uLean', m.lean)
    set('uShadow', m.shadow[0], m.shadow[1], m.shadow[2])
    set('uGlow', du(m.glow[0]), du(m.glow[1]), du(m.glow[2]), m.glow[3])
    set('uLine', ...m.line)
    set('uLineWidth', du(m.lineWidth))

    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    v.ctx.clearRect(0, 0, w, h)
    // GL's origin is bottom-left: our w×h sits at the bottom of the shared canvas.
    v.ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h)
    v.drawn()
  }

  function frame(t: number) {
    raf = 0
    if (!alive) return
    const dt = last ? Math.min((t - last) / 1000, 1 / 30) : 1 / 60
    last = t
    let moving = false
    for (const v of views) {
      if (!v.visible) continue
      const still = !v.step(dt, reduced.matches)
      if (!still) moving = true
      if (!still || v.dirty || v.backDirty) {
        v.dirty = false
        draw(v)
      }
    }
    if (moving) wake()
    else last = 0
  }

  function wake() {
    if (!raf && alive) raf = requestAnimationFrame(frame)
  }

  glCanvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    alive = false
    for (const v of views) v.lost()
  })

  return {
    add(v) {
      views.add(v)
      v.dirty = true
      wake()
    },
    remove(v) {
      views.delete(v)
      const tex = textures.get(v)
      if (tex) gl.deleteTexture(tex)
      textures.delete(v)
    },
    wake,
    rgb,
  }
}
```
