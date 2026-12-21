# /liquidify: site

The static launch page for `/liquidify`. Plain HTML/CSS/JS, no framework, no build step. This
folder is the GitHub Pages deploy root.

## Local preview

```bash
python3 -m http.server 8000
open http://localhost:8000
```

## Sanity check

```bash
node ../scripts/check-docs.mjs
```

This checks that every local link and asset path in `index.html` exists.

## Deploy (GitHub Pages)

In the repo's **Settings → Pages**, set the source to **Deploy from a branch**, branch `main`,
folder **`/docs`**. The site is then served at https://codybrat.github.io/liquidify-ui-skill/.

## Adding screenshots

1. Put the images in `docs/assets/shots/` (JPEG, about 2400px wide, under 500 KB each). Keep
   other people's artwork, such as film posters, out of the frame.
2. Uncomment the gallery section in `index.html` and fill in each `src`, `alt` and caption.
3. For the README hero, add `docs/assets/hero.jpg` and uncomment the image line at the top of
   `README.md`.
4. For link previews, add a 1200×630 `docs/assets/og.jpg` and add `og:image` / `twitter:image`
   tags in `index.html` (switch `twitter:card` to `summary_large_image`).
