# Pitfalls: symptom → cause → fix

Every row was met while converting a real site. Fix the host site, never the library.

| Symptom | Cause | Fix |
|---|---|---|
| Icons missing; glass circles empty (search layers, nav glyphs) | Site reset `svg { max-width: 100% }`; inside a flex/grid cell the SVG's available width is 0 | Limit `max-width: 100%` to `img, picture, video`. Give icons an explicit `width`/`height` and `max-width: none` if needed |
| White rectangle inside a glass input | Tailwind preflight missing (browser default input border) plus the site's global `:focus-visible` outline | Import `tailwindcss/preflight.css` in the base layer; add `.your-glass-scope input:focus-visible { outline: none; }` (the glass draws its own focus) |
| Buttons have no padding / wrong font / odd sizes | Un-layered site resets beat layered Tailwind utilities | Wrap the site's element resets in `@layer base { … }` |
| A control (date reel, flex row) is hundreds of pixels wide, spreads across the viewport | Site class collides with a Tailwind utility name: `.grid`, `.flex`, `.hidden`, `.container`, `.block`… The library uses those as utilities | Rename the site's class (`.grid` → `.layout-grid`). Grep the site CSS for any class that matches a Tailwind utility |
| Canvas-based control (date reel, slider) shrinks to 0 | `canvas { max-width: 100% }` in a zero-width cell | Same as the SVG fix: no max-width on canvas |
| Hover text turns white and vanishes on a light card | `dark:` follows OS dark mode | `@custom-variant dark (&:where(.dark, .dark *):not(:where(.light, .light *)));` + `dark` on `<html>`, `light` on light surfaces |
| Tint class ignored (glass stays white) | Site rule for that element sets `background` and is un-layered | Put the tint colour in the site's rule (`.slot.slot--glass { background: #23261f }`) |
| Console: CORS / tainted canvas errors; images don't bend through glass | Engine reads cross-origin images | Serve them same-origin through a proxy or rewrite (see frameworks.md) |
| `<MenuGroupLabel> must be used inside <MenuGroup>` crash on open | `GlassMenuLabel` placed directly in `GlassMenuContent` | Wrap label + items in `GlassMenuGroup` |
| Checkboxes inside a popover look broken and dim | Popover isn't meant for a form list | Use `GlassMenu` + `GlassMenuCheckboxItem` for multi-select |
| Date reel overflows or clips | Put inside a popover | Put `GlassDateReel` in a `GlassDialog`; give the wheels a sized wrapper (`position: relative; display: flex; height: 17rem`) |
| Badge text cut mid-word ("ow showing • Now") | `GlassBadge` is a ticker by design: text scrolls, still only under reduced motion | Width ≥ about 2 × (text width + 12px) so one whole word is always visible; `speed={0.25}` to calm it; keep the word short |
| Pressing Enter after opening search does nothing | Focus stayed on the button that opened it | After opening, focus the input in an effect (`setTimeout(() => el.querySelector('input')?.focus(), 60)`) |
| Navbar overflows at 390px | `md` sizes | `size={narrow ? 'sm' : 'md'}`, hide text labels under 640px, keep icons |
| A 1–10 tab row runs past a phone dialog | Fixed item widths | On phones swap to − / + buttons around `GlassCounter` |
| Accordion triggers have ragged widths | Pills size to their text by design | Leave it, or keep questions similar in length |
| Page-specific CSS keeps applying after navigating back | The router keeps the old page hidden in the DOM (Next.js does this) | Flag on `<html>` set/cleared in an effect, not `:has()` |

## Checking for the class-name collision

```bash
grep -oE '^\.[a-z-]+' path/to/global.css | sort -u \
  | grep -xE '\.(grid|flex|hidden|block|inline|container|table|contents|relative|absolute|fixed|sticky|static|isolate|truncate|underline|uppercase|lowercase|capitalize|italic|visible|invisible|border|rounded|shadow|ring|outline|transition|transform|filter|blur|grow|shrink|order-[0-9]+)'
```
Any hit is a class the library also uses as a utility. Rename it on the site side.
