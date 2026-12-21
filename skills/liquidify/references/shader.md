# The glass shader

One fragment shader draws a glass control and its shadow. It runs once per pixel of the glass's
canvas. Below, each layer in the order it is applied, with what it does and the values that
make it look right. All lengths are in design units (glass 120 units tall, see
`architecture.md`).

## 1. Shape: a signed distance field

```glsl
float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
```

`dist = roundBox(local, half, radius)` is negative inside, zero on the edge and positive outside.
Everything is derived from it:
- The mask, antialiased over one pixel: `1 - smoothstep(-aa, aa, dist)`, with `aa = fwidth(dist)`.
- The outward direction of the edge: the gradient of `dist`, by finite differences, normalised.
- How deep a point is inside the rim: `-dist`.

A pill is a box whose radius is half its height.

**Melting shapes** (two buttons closer than about 6 px becoming one body, a droplet budding off)
use a smooth minimum of two distances:

```glsl
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
```

`k` is the softness of the bridge, in units. 0 means two separate shapes. The tested core does
not melt; add it when a design asks for joined groups.

## 2. Bevel: height field and normal

The rim is a curved bevel `uBevel` units wide: 0.42 × 120 ≈ 50 at rest, 62 when pressed. The
height rises from 0 at the edge to 1 a bevel's width in, along a quarter circle, eased by a
1/1.4 power:

```glsl
float t = pow(clamp(-dist / bevel, 0.0, 1.0), 1.0 / 1.4);
float h = sqrt(1.0 - (1.0 - t) * (1.0 - t));
```

The normal comes from the height's slope: `normalize(vec3(-grad(h) * 42.0, 1.0))`. The factor
42 sets how steep the rim looks. The normal drives the fresnel glow.

## 3. Refraction: what shows through

Clear glass reads the backdrop texture at a bent position:

- **Edge band:** `edge = 1 - smoothstep(0, bevel * 0.35, -dist)`. This is 1 on the rim and 0 more
  than about a third of the bevel in. The middle of the glass is not bent.
- **Bend:** `bend = -dir * refract * pow(edge, 1.6)`. Each rim point reads what lies further
  in, so the backdrop is pulled inwards round the curve. `refract` is **44** units at rest and
  **37** when pressed. The **1.6** exponent makes it fall off fast from the rim.
- **Dispersion:** red, green and blue are read at `bend × (1 ± 0.12 × 0.35)`, so colours split
  slightly along the bend. It is the thin rainbow fringe you see on real glass.
- **Blur from mip levels:** `lod = mix(0.35, 2.2, pow(edge, 1.3))`. The middle is almost sharp,
  the rim softer. Shift the level by `log2(unit × dpr / 2.27)` so blur looks the same on every
  screen density.

## 4. Frost (cards, dialogs)

Frosted glass replaces the sharp read with a gaussian blur of deviation `frost` (CSS px, like CSS
`blur()`; 3 px for a card, 10 px for a dialog). It uses 32 taps on a golden-angle spiral out to
2.5 deviations. Each tap reads a mip level about as wide as the gap between taps, so 32 taps look
smooth and stay steady while things move:

```glsl
r = sqrt(f / 32.0) * 2.5 * sigma;   angle = f * 2.39996323;   weight = exp(-0.5 r² / sigma²)
lod = log2(sigma * 0.8 * unit) - 0.5
```

## 5. Tint

- **Clear glass:** `glass = mix(seen, tintColor, cover)`. The cover is 0.6 for buttons, 0.85 for
  cards on a light page and 0.62 on a dark one. The tint colour is white on light pages and near
  black on dark ones, unless the theme says otherwise.
- **Tinted glass** shows its own colour (the host's background) instead of the page, thinning
  slightly towards the page colour at the rim: `mix(surface, color, 1 - edge * 0.2)`.

## 6. Light and shade

The shading below is designed as darkening in linear light, so each factor is applied to sRGB
values as `k^(1/2.2)` (the `dimBy` helper). Applied in this order:

1. **Top reflection:** a soft band over the upper part of the glass, slightly warmer
   (`vec3(1, 1, 0.72)`), at 0.3 × 0.6, plus a 0.02 base. It fades from the top edge to three
   quarters down.
2. **Inner shading just inside the rim**, using the edge direction (up, down, left, right):
   - a thin band (0.024 to 0.19 of the bevel in), strongest at the top and left;
   - a deeper band on the left (0.13 to 0.73 of the bevel in);
   - a ring around 0.45 of the bevel in, strongest on the right.

   The overall strength is 0.1. This gives the rim its depth.
3. **Rim light:** a line about 1.1 device px wide, 1.8 line-widths inside the edge, at 0.55.
   - Its direction is a "studio" light: strongest on the right (falling off with height), weaker
     on the left and bottom.
   - While the pointer is over the glass, it leans 40 % towards a light aimed from the pointer.
4. **Fresnel:** `pow(1 - normal.z, 6) × 0.02`, on the lit side. A faint glow where the bevel
   turns away from you.
5. **Press light:** light let in where the glass is pressed. It brightens what is there without
   painting white over it. Luminance `L` becomes `L^(1/(1+a))`, so black stays black, white
   stays white and colours keep their hue.
   - The amount is `a = 3.55` at the centre of the press, with a gaussian falloff of radius
     1.65 × the glass height. The radius spreads by another 3 heights as the light fades.
6. **Caustic:** warm light (`vec3(1, 0.92, 0.86)`) gathered inside the bottom edge, at 0.08.
7. **Rim line (optional):** a flat 1 px line just inside the edge. Dark glass reads better with
   white at about 0.3 alpha; light glass needs none.

## 7. Shadow

Two layers below the glass: a tight one and an ambient one.
- The tight one uses the shape offset down by `offset` and softened over `softness`. The ambient
  one is offset 1.6× further and softened 1.5× more.
- The shadow fades out towards the top of the glass (`smoothstep(-0.1, 0.9, ny)`). It starts a
  little off the edge, and fades out 14 px before the canvas edge so it is never clipped.
- **At rest:** amount 0.12 × 0.55, softness 34 × 0.6, offset 22 × 0.5. **Pressed:** 0.12, 34 and
  22, so the shadow deepens and spreads as the glass lifts.

Outside the glass only the shadow is drawn, and the shader returns early. About half of every
canvas is shadow, so this matters.

## The shader

This is the tested shader. Write it as `shader.ts` (the GLSL as exported strings).

```ts
// shader.ts
// The glass shader. Every length is in "design units": the look is tuned for glass 120 units
// tall, and uUnit says how many device pixels one unit is, so small and large glass match.
// Coordinates: origin at the canvas's top-left, y down (we flip gl_FragCoord ourselves).

export const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

export const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uBack;     // what lies behind the glass, painted from the DOM (mipmapped)
uniform vec2  uSize;         // canvas size, device px
uniform float uUnit;         // device px per design unit
uniform vec2  uCenter;       // body centre (design units)
uniform vec2  uHalf;         // body half size (design units)
uniform float uRadius;       // corner radius (design units)
uniform float uBevel;        // width of the curved rim (design units)
uniform float uRefract;      // how far the rim pulls the backdrop inwards (design units)
uniform float uCurve;        // falloff of that pull from the rim inwards (exponent)
uniform float uDisp;         // colour split along the pull (share of it)
uniform vec2  uBlur;         // backdrop blur in mip levels: centre, rim
uniform float uFrost;        // frosted glass: gaussian sigma (design units), 0 = clear
uniform vec4  uTint;         // tint colour + how much it covers what shows through (0..1)
uniform float uClear;        // 1 = clear glass bends the backdrop; 0 = tinted (flat colour)
uniform vec3  uSurface;      // the page colour under the glass
uniform float uLight;        // overall strength of light and shadow (1)
uniform vec2  uLightDir;     // where the rim light comes from (unit vector, y down)
uniform float uLean;         // 0 = studio light, 1 = light aimed by uLightDir (pointer)
uniform vec3  uShadow;       // amount, softness, offset (design units)
uniform vec4  uGlow;         // press light: centre (rel. body centre), radius, amount
uniform vec4  uLine;         // rim line colour + alpha
uniform float uLineWidth;    // rim line width (design units)
out vec4 outColor;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float shape(vec2 p) { return roundBox(p, uHalf, uRadius); }

// Height of the bevel: 0 at the edge rising to 1 a bevel's width in, along a quarter circle.
float height(vec2 p) {
  float t = pow(clamp(-shape(p) / uBevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}

vec3 backdrop(vec2 d, float lod) {
  vec2 st = clamp(d * uUnit / uSize, vec2(0.001), vec2(0.999));
  vec4 c = textureLod(uBack, st, lod);
  return c.rgb + (1.0 - c.a) * uSurface;
}

// Frost: a gaussian gathered from 32 taps on a golden-angle spiral, each from a mip about as
// wide as the gap between taps, so it stays smooth and cheap.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(p + r * vec2(cos(a), sin(a)), lod) * w;
    total += w;
  }
  return sum / total;
}

// sRGB-friendly darkening (shading is designed in linear light).
vec3 dimBy(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float dimBy(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 p = px / uUnit;              // design units, canvas space
  vec2 local = p - uCenter;         // relative to the body centre
  float dist = shape(local);        // < 0 inside the glass
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  float ny = local.y / uHalf.y;     // -1 top .. 1 bottom
  float nx = local.x / uHalf.x;

  // ── Drop shadow: a tight one and an ambient one, below the glass, fading out at the top.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  float outside = smoothstep(-4.0, 14.0, dist);
  float nearS = 1.0 - smoothstep(-6.0, uShadow.y, shape(local - vec2(0.0, uShadow.z)));
  float farS = 1.0 - smoothstep(-10.0, uShadow.y * 1.5, shape(local - vec2(0.0, uShadow.z * 1.6)));
  float edgeRoom = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y));
  float sh = clamp((nearS + farS) * uShadow.x * uLight * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, edgeRoom);
  vec4 shadowCol = vec4(0.0, 0.0, 0.0, 1.0 - dimBy(1.0 - sh));
  if (mask <= 0.0) { outColor = shadowCol; return; }

  // ── Surface: normal from the bevel height field, and the outward direction of the edge.
  float e = 1.25;
  float h = height(local);
  vec2 grad = vec2(height(local + vec2(e, 0.0)) - h, height(local + vec2(0.0, e)) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0, 1.0));
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);
  float edge = 1.0 - smoothstep(0.0, uBevel * 0.35, -dist);   // 1 at the rim, 0 inside the bend band

  // ── What shows through.
  vec3 glass;
  if (uClear > 0.5) {
    vec2 bend = -dir * uRefract * pow(edge, uCurve);          // pull inwards, strongest at the rim
    float lod = max(mix(uBlur.x, uBlur.y, pow(edge, 1.3)), 0.0);
    if (uFrost > 0.0) {
      glass = frosted(p + bend, uFrost);
    } else {
      float split = uDisp * 0.35;
      glass = vec3(
        backdrop(p + bend * (1.0 + split), lod).r,
        backdrop(p + bend, lod).g,
        backdrop(p + bend * (1.0 - split), lod).b);
    }
    glass = mix(glass, uTint.rgb, uTint.a);                   // the tint covers it
  } else {
    glass = mix(uSurface, uTint.rgb, 1.0 - edge * 0.2);       // tinted: its colour, thinning at the rim
  }

  // ── Top reflection: a soft brightening band over the upper part.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * 0.3 * 0.6 + 0.02) * uLight;
  glass *= dimBy(1.0 - vec3(1.0, 1.0, 0.72) * top);

  // ── Inner shading just inside the rim: a band, a deeper band on the left, a ring.
  float up = clamp(-dir.y, 0.0, 1.0), down = clamp(dir.y, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0), right = clamp(dir.x, 0.0, 1.0);
  float inner = 0.1 * uLight;
  float band = smoothstep(uBevel * -0.19, uBevel * -0.024, dist);
  glass *= dimBy(1.0 - band * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deep = smoothstep(uBevel * -0.73, uBevel * -0.13, dist);
  glass *= dimBy(1.0 - deep * left * inner * 2.0);
  float hx = (dist + uBevel * 0.45) / (uBevel * 0.26);
  glass *= dimBy(1.0 - exp(-hx * hx) * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // ── Rim light: a thin bright line just inside the edge, plus a fresnel glow on the lit side.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(1.1 / uUnit, 1.0);
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(local.y / 30.0) * (local.y / 30.0));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float facing = clamp(dot(dir, uLightDir), 0.0, 1.0);
  float away = clamp(-dot(dir, uLightDir), 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float rimDir = mix(studio, aimed, uLean * 0.4);
  float front = mix(right, facing, uLean * 0.4);
  glass += (rimLine * rimDir * 0.55 * uLight + fresnel * front * 0.02);

  // ── Press light: brightens what is there (luminance L -> L^(1/(1+a))), keeping its colour.
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    float a = uGlow.w * exp(-dot(gd, gd));
    float L = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    glass *= pow(L, 1.0 / (1.0 + a)) / L;
  }

  // ── Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, 1.0 - h) * down * 0.08 * uLight;

  // ── Optional flat rim line (dark glass reads better with a faint white one).
  glass = mix(glass, uLine.rgb, smoothstep(-uLineWidth - aa, -uLineWidth + aa, dist) * uLine.a);

  vec4 col = mix(shadowCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask);
  outColor = vec4(col.rgb * col.a, col.a);   // premultiplied
}
`
```
