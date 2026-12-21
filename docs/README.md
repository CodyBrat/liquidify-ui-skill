# /liquidify: website

The source of the /liquidify website. Plain HTML/CSS/JS, no framework.

- `index.html`, `styles.css`, `main.js`, `assets/`: written by hand (the landing page and the
  shared styles and scripts).
- The docs pages (`skill.html`, `theme.html`, `components.html`, `frameworks.html`,
  `pitfalls.html`, `other-agents.html`) are **generated** from the skill's own Markdown by
  `scripts/build-site.mjs`, so the site can never drift from the skill. Edit the Markdown, not
  the pages.
- The build also publishes `raw/` (every skill file as plain Markdown, for copy buttons and for
  agents that read files by URL) and `liquidify-skill.zip` (the skill folder, ready to drop into
  a skills directory).

## Build and preview

```bash
npm ci --ignore-scripts
npm run preview        # builds into _site/ and serves it at http://localhost:8000
npm run check          # skill check + build + link check (what CI runs)
```

## Deploy (GitHub Pages)

`.github/workflows/pages.yml` builds and publishes the site on every push to `main`. One-time
setup: **Settings → Pages → Source: GitHub Actions**. The site is then served at
https://codybrat.github.io/liquidify-ui-skill/.

## Adding screenshots

1. Put the images in `docs/assets/shots/` (JPEG, about 2400px wide, under 500 KB each). Keep
   other people's artwork, such as film posters, out of the frame.
2. Uncomment the gallery section in `index.html` and fill in each `src`, `alt` and caption.
3. For the README hero, add `docs/assets/hero.jpg` and uncomment the image line at the top of
   `README.md`.
4. For link previews, add a 1200×630 `docs/assets/og.jpg` and add `og:image` / `twitter:image`
   tags in `index.html` (switch `twitter:card` to `summary_large_image`).
