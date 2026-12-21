# Motion: springs, hover, press, light

Glass feels liquid because everything about it moves on damped springs, solved exactly for each
frame, so it is the same at 60 Hz and 120 Hz and never explodes on a slow frame.

## The spring

`stepSpring(s, target, { omega, zeta }, dt)` moves `s.x` towards `target`. `omega` is the speed
in rad/s; `zeta` is the damping ratio. Below 1 it overshoots (wobbles); at 1 it settles without
overshoot. It returns `true` while still moving, and snaps to rest once within 0.05 % of the
target, so the loop can stop. Clamp `dt` to at most 1/30 s.

## The values

| Spring | omega | zeta | Used for |
|---|---|---|---|
| press | 16 | 0.6 | The press amount (0 → 1) and the host's scale. |
| hover | 17 | 0.42 | Hover (0 → 1): a lively, slightly wobbly swell. |
| glow up | 60 | 1 | The press light coming up: quick, no overshoot. |
| glow down | 9 | 1 | The press light fading: slow. |

## What each state does

- **Rest:** scale 1, bevel 0.42 × 120 units, refraction 44, shadow amount 0.12 × 0.55, softness
  34 × 0.6, offset 22 × 0.5.
- **Hover:** the host scales to **1.04**. The rim light leans 40 % towards the pointer.
- **Press:** the host scales to **1.08**. The bevel deepens to 62, refraction eases to 37, and the
  shadow grows to its full 0.12 / 34 / 22: the glass lifts. Light is let in where it was pressed
  (see `shader.md`, press light): amount 3.55, radius 1.65 × height, spreading 3 heights more as
  it fades. It holds at least 0.2 s even for a quick tap.
- **Release:** everything springs back. The light fades on the slow spring.

Scale the host with the CSS `scale` property, not `transform`, so it composes with the site's own
transforms. Measure the glass from `offsetWidth`/`offsetHeight` (unscaled). The canvas sits
inside the host, so it scales with it.

## Sliding glass (tabs, a toggle's thumb)

Move the glass element itself, and its canvas moves with it.
- For tinted glass (its own colour), nothing needs repainting while it moves. CSS is enough:
  `transition: translate .45s cubic-bezier(.34, 1.4, .64, 1)` overshoots a little and settles.
- Clear glass that travels must repaint its picture as it goes. That costs a paint per frame, so
  prefer tinted glass for moving parts.

## Reduced motion

Under `prefers-reduced-motion: reduce`:
- springs jump to their targets;
- the host does not scale;
- there is no press light;
- a sliding lens jumps;
- dialogs only fade.

Read the media query every frame (it can change while the page is open).

## Optional: more liquid

These go beyond the tested core. Build them only when a design calls for them.

- **Gel pull.** A held button follows the pointer a little way through a rubber band
  (`offset × limit / (offset + limit)`), stretches along the pull and thins across it. When let
  go, it springs back on a bouncy spring.
- **Melting neighbours.** Two glass buttons closer than about 6 px become one body: union their
  distance fields with `melt` (`shader.md`). The bridge softness is about a third of their height.
- **Droplets.** A small circle that separates from the body's end. Animate the melt softness from
  a third of the height to 0 as it leaves.

## The springs

This is the tested spring code. Write it as `spring.ts`.

```ts
// spring.ts
// A critically or under-damped spring, solved exactly for each step (stable at any frame rate).
// omega: speed in rad/s. zeta: damping ratio (< 1 overshoots, 1 does not).

export type Spring = { x: number; v: number }

export const SPRINGS = {
  press: { omega: 16, zeta: 0.6 },
  hover: { omega: 17, zeta: 0.42 },
  glowUp: { omega: 60, zeta: 1 },
  glowDown: { omega: 9, zeta: 1 },
} as const

export function stepSpring(s: Spring, target: number, { omega, zeta }: { omega: number; zeta: number }, dt: number): boolean {
  const d = s.x - target
  if (zeta >= 0.9995) {
    const b = s.v + omega * d
    const e = Math.exp(-omega * dt)
    s.x = target + (d + b * dt) * e
    s.v = (s.v - omega * b * dt) * e
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta)
    const b = (s.v + zeta * omega * d) / wd
    const e = Math.exp(-zeta * omega * dt)
    const c = Math.cos(wd * dt)
    const s1 = Math.sin(wd * dt)
    const x = (d * c + b * s1) * e
    s.x = target + x
    s.v = e * wd * (b * c - d * s1) - zeta * omega * x
  }
  const tol = Math.max(1, Math.abs(target))
  if (Math.abs(s.x - target) < 5e-4 * tol && Math.abs(s.v) < 5e-3 * tol) {
    s.x = target
    s.v = 0
    return false
  }
  return true
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
```
