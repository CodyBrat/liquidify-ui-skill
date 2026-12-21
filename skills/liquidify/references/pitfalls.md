# Pitfalls: symptom → cause → fix

Each row was met while building and testing the glass core.

| Symptom | Cause | Fix |
|---|---|---|
| Clear glass shows a flat colour where stripes, a gradient or an image should bend | The backdrop painter does not draw that element: a `repeating-*-gradient`, a conic gradient, a `::before`, a `box-shadow`, a filter | Add support to `backdrop.ts` (repeating gradients repeat their stops every period) or accept the limit. Check by drawing the back canvas on screen for one glass. |
| Console: `SecurityError` / "tainted canvas" on `texImage2D` | A cross-origin image was drawn into the back canvas without CORS | Load painter images with `crossOrigin = 'anonymous'`, skip those that refuse, and serve your images same-origin through a rewrite (`backdrop.md`). |
| A glass element jumps or pushes its siblings | The glass CSS forced `position: relative` over the site's `position: absolute` (a tabs lens) | Only set `position: relative` when the computed position is `static`. Keep injected rules at zero specificity with `:where()`. |
| Glass canvas squeezed or cut off inside small hosts | The site's reset has `canvas { max-width: 100% }` | `[data-glass-canvas] { max-width: none }` |
| Text inside the glass unreadable (white on light glass) | The tone came from the tint colour alone; thin clear glass mostly shows the backdrop | Tone = luminance of (backdrop average mixed with tint by cover). Set `data-glass-tone` and colour text from it. |
| Frosted card nearly black on a dark page | Dark tint at 0.85 cover | 0.62 cover on dark pages, 0.85 on light. |
| A white rectangle inside a glass input | The input's own focus outline or the browser's default border | Remove the input's outline and border inside the glass; draw the focus ring on the host's `:focus-within`. |
| Glass blank until hovered, or stale after content changes | The back canvas was not repainted, or the loop was not woken | Repaint on mount, resize, page mutations (debounced), image/font load, and settled scroll. Call `engine.wake()` after any change. |
| The page stutters while scrolling | Repainting every glass on every scroll event | Repaint after scroll settles (about 60 ms quiet). Only fixed/sticky glass needs it. |
| A repaint loop: CPU busy with nothing moving | The `MutationObserver` sees the glass's own changes (canvas size, `data-glass-*`, `style.scale`) | Ignore mutations whose target is a glass canvas or a glass host; filter attributes to `class`, `style`, `src`, `hidden`. |
| After about 16 glass controls, older ones go blank | One WebGL context per control | One shared context; copy each result out with `drawImage` (`architecture.md`). |
| Glass jagged at the edge, or too soft | Missing antialiasing, or the wrong device pixel ratio | Mask with `smoothstep(-fwidth, fwidth, dist)`; draw at `min(devicePixelRatio, 2)` and paint the back canvas at the same ratio. |
| Shadow cut off at the canvas edge | Not enough canvas padding below the glass | Pad about 0.75 × height below, 0.25 × at the sides; fade the shadow out 14 px before the canvas edge. |
| Glass upside down, or bending the wrong part of the page | Mixed coordinate origins | Shader: `y = uSize.y - gl_FragCoord.y`. Upload the back canvas without a flip. Copy from `(0, glCanvas.height - h)`. |
| Dark halo around the glass on light pages | Output not premultiplied while the context expects it | Output `vec4(rgb * a, a)` with `premultipliedAlpha: true`. |
| Hover/press does nothing, or the host jitters | Measuring the scaled box: `getBoundingClientRect()` includes the host's `scale` | Measure from `offsetWidth`/`offsetHeight`; find the unscaled region around the scaled box's centre. |
| The tinted colour is wrong (transparent) | The host's background was read after `data-glass-ready` made it transparent | Read the host's background colour before the first frame, and cache it. |
| Nothing at all on some machines | WebGL2 unavailable, or the GPU context lost | `getGlassEngine()` returns `null`; the host keeps its CSS look. On `webglcontextlost`, remove canvases and `data-glass-ready`. |
| Next.js: "window is not defined" | Glass code ran on the server | `'use client'` on the wiring file; touch `window`/`document` only inside effects; the engine getter returns `null` on the server. |
| Glass looks grey over a plain panel | Clear glass has nothing to bend there | Use tinted glass on plain surfaces (`design.md`). |
| A glass button loses its glass after its text changes ("Copied!") | `el.textContent = …` or `innerHTML` on the host deletes every child, the glass canvas included | Put the words in a child (`<span class="label">`) and change that. In React, let React render the text; never set the host's `textContent` yourself. |
| The page scrolls sideways on phones | The glass canvas reaches past its control (room for the shadow and swell); near the screen edge it spills out | `html { overflow-x: clip }`, and remove any `overflow-x: hidden` on `body`: with both, `body` becomes its own scroll box and sticky headers stop sticking. Or keep glass controls the canvas padding away from the edge. |
| Glass navbar unreadable while text scrolls under it | A thin tint over sharp text: the nav labels and the page text fight | Raise the cover (about 0.6) and add a light frost (3 to 4 px) to glass that floats over text. |
