# Framework specifics

The glass components are client components: they use hooks and WebGL. Render them only on
the client side of the framework.

## Next.js (App Router)

- **Client components:** components that use glass need `'use client'`. Keep pages as server
  components and pass data down.
- **PostCSS:** `postcss.config.mjs` → `{ plugins: { '@tailwindcss/postcss': {} } }`.
- **Toasts:** mount `<GlassToaster />` in `app/layout.tsx`.
- **Image proxy:**
  ```ts
  // next.config.ts
  async rewrites() { return [{ source: '/img/:path*', destination: 'https://cdn.example.com/:path*' }]; }
  ```
  Build image URLs as `/img/...`.
- **Suspense:** with Cache Components on, a client header that reads the URL
  (`usePathname`, `useSearchParams`) goes in `<Suspense fallback={null}>` in the layout.
- **Back navigation:** Next keeps a page you left in the DOM, hidden, for instant back. CSS such as
  `body:has(.checkout) .navbar { display:none }` keeps matching after you leave. Set a flag on
  `<html>` in an effect and clear it on unmount, then key the CSS off that flag:
  ```ts
  useEffect(() => { const h = document.documentElement; h.dataset.focus = 'checkout'; return () => { delete h.dataset.focus; }; }, []);
  ```
- **Links:** `GlassButton asChild` → `<Link href>`.

## Vite (React)

- **Tailwind:** `npm i -D @tailwindcss/vite`, then add `tailwindcss()` to `plugins` in
  `vite.config.ts`.
- **Image proxy in dev:**
  ```ts
  server: { proxy: { '/img': { target: 'https://cdn.example.com', changeOrigin: true, rewrite: (p) => p.replace(/^\/img/, '') } } }
  ```
  In production the host must do the same rewrite: `vercel.json` `rewrites`, Netlify
  `_redirects` (`/img/*  https://cdn.example.com/:splat  200`), or nginx `proxy_pass`.
- **Links:** with React Router, `GlassButton asChild` → `<Link to>`.

## React Router v7 / Remix

- **Toasts:** mount `<GlassToaster />` in `root.tsx`.
- **Server rendering:** components render on the server and come alive on the client. If a
  library file touches `window` at import time, use a lazy client-only import.
- **Image proxy:** a resource route that streams the upstream image, or the host's rewrite.

## Astro

- **React integration:** `npx astro add react`.
- **Client only:** render glass only inside React islands with `client:load` (or
  `client:visible` below the fold). Astro components can't use glass directly.
- **Tailwind:** add the Vite plugin in `astro.config.mjs` (`vite: { plugins: [tailwindcss()] }`).
- **Toasts:** put `<GlassToaster client:load />` in the base layout.

## Any framework: choosing the size from a media query

```ts
const NARROW = '(max-width: 640px)';
const narrow = useSyncExternalStore(
  (cb) => { const q = matchMedia(NARROW); q.addEventListener('change', cb); return () => q.removeEventListener('change', cb); },
  () => matchMedia(NARROW).matches,
  () => false,                       // server snapshot
);
```
