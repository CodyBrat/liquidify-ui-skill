// The website's glass: the skill's own code. At build time scripts/build-site.mjs takes engine.ts,
// shader.ts, backdrop.ts, spring.ts and attach.ts out of skills/liquidify/references/*.md, so this
// page runs exactly what /liquidify teaches. Then it attaches glass the plain-HTML way (react.md,
// "Other frameworks"): every element marked data-glass becomes glass.
//
//   data-glass="clear" | "tinted"   material
//   data-glass-tint="0.35"          how much the tint covers (clear glass)
//   data-glass-frost="6"            frosted blur in px
//   data-glass-interactive          swell on hover, grow and light up on press

import { attachGlass, type GlassOptions } from './glass/attach'

function optionsOf(el: HTMLElement): GlassOptions {
  return {
    material: el.dataset.glass === 'tinted' ? 'tinted' : 'clear',
    tint: el.dataset.glassTint ? Number(el.dataset.glassTint) : undefined,
    frost: el.dataset.glassFrost ? Number(el.dataset.glassFrost) : undefined,
    interactive: el.dataset.glassInteractive !== undefined,
  }
}

for (const el of document.querySelectorAll<HTMLElement>('[data-glass]')) {
  const opts = optionsOf(el)
  attachGlass(el, () => opts)
}

// Install tabs: a tinted glass lens that slides to the selected tab (controls.md, "Tabs").
for (const list of document.querySelectorAll<HTMLElement>('[role="tablist"]')) {
  const lens = list.querySelector<HTMLElement>('.tabs__lens')
  if (!lens) continue
  const place = () => {
    const on = list.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!on) return
    lens.style.width = `${on.offsetWidth}px`
    lens.style.translate = `${on.offsetLeft}px 0`
  }
  place()
  new MutationObserver(place).observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] })
  addEventListener('resize', place)
  document.fonts?.ready.then(place)
}
