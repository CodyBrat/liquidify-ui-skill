#!/usr/bin/env node
// Builds the /liquidify website into _site/ from the skill's own files, so the site can never
// drift from the skill: the hand-written landing page (docs/), one page per skill file, raw
// copies of every file (for agents without an installer), and a .zip of the skill folder.

import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import { build as bundle } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '_site');
const skillDir = path.join(root, 'skills', 'liquidify');
const repo = 'https://github.com/CodyBrat/liquidify-ui-skill';
const site = 'https://codybrat.github.io/liquidify-ui-skill/';

/** Pages in sidebar order. `src` is relative to the repo root. */
const pages = [
  { slug: 'skill', src: 'skills/liquidify/SKILL.md', nav: 'The skill', title: '/liquidify: the skill' },
  { slug: 'architecture', src: 'skills/liquidify/references/architecture.md', nav: 'Engine', title: 'Engine' },
  { slug: 'shader', src: 'skills/liquidify/references/shader.md', nav: 'Shader', title: 'Shader' },
  { slug: 'backdrop', src: 'skills/liquidify/references/backdrop.md', nav: 'Page capture', title: 'Page capture' },
  { slug: 'motion', src: 'skills/liquidify/references/motion.md', nav: 'Motion', title: 'Motion' },
  { slug: 'react', src: 'skills/liquidify/references/react.md', nav: 'Wiring', title: 'Wiring' },
  { slug: 'controls', src: 'skills/liquidify/references/controls.md', nav: 'Controls', title: 'Controls' },
  { slug: 'design', src: 'skills/liquidify/references/design.md', nav: 'Design', title: 'Design' },
  { slug: 'theme', src: 'skills/liquidify/references/theme.md', nav: 'Theme', title: 'Theme' },
  { slug: 'pitfalls', src: 'skills/liquidify/references/pitfalls.md', nav: 'Pitfalls', title: 'Pitfalls', search: true },
  { slug: 'other-agents', src: 'docs/other-agents.md', nav: 'Other agents', title: 'Other agents' },
];

// Where a file mentioned in the Markdown lives on the site.
const pageFor = new Map([
  ['SKILL.md', 'skill.html'],
  ['../skills/liquidify/SKILL.md', 'skill.html'],
  ['skills/liquidify/SKILL.md', 'skill.html'],
  ...pages.filter((p) => p.src.includes('/references/')).flatMap((p) => {
    const file = path.basename(p.src);
    return [[`references/${file}`, `${p.slug}.html`], [`skills/liquidify/references/${file}`, `${p.slug}.html`]];
  }),
  ['../README.md', `${repo}#readme`],
]);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function render(markdown) {
  const ids = new Map();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        let id = slugify(text) || 'section';
        const n = ids.get(id) ?? 0;
        ids.set(id, n + 1);
        if (n) id += `-${n}`;
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${text}</h${depth}>\n`;
      },
      code({ text, lang }) {
        return `<div class="code plain"><button class="code__copy" type="button">Copy</button><pre><code${lang ? ` class="language-${esc(lang)}"` : ''}>${esc(text)}</code></pre></div>\n`;
      },
      codespan({ text }) {
        const raw = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        if (/^#[0-9a-f]{6}$/i.test(raw)) {
          return `<button class="swatch" type="button" data-copy="${raw}" style="--c:${raw}" aria-label="Copy ${raw}"><span class="swatch__chip" aria-hidden="true"></span><code>${raw}</code></button>`;
        }
        const target = pageFor.get(raw);
        if (target) return `<a href="${target}"><code>${esc(raw)}</code></a>`;
        return `<code>${esc(raw)}</code>`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const target = pageFor.get(href) ?? href;
        const external = /^https?:/.test(target) && !target.startsWith(site);
        return `<a href="${esc(target)}"${title ? ` title="${esc(title)}"` : ''}${external ? ' rel="noopener"' : ''}>${text}</a>`;
      },
    },
  });
  return marked.parse(markdown);
}

function splitFrontMatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return { meta: {}, body: md };
  const meta = Object.fromEntries(m[1].split('\n').map((l) => l.match(/^(\w[\w-]*):\s*(.*)$/)).filter(Boolean).map((x) => [x[1], x[2]]));
  return { meta, body: md.slice(m[0].length) };
}

const dock = (current) => `<header class="top">
  <nav class="dock glass" aria-label="Primary" data-glass="clear" data-glass-tint="0.6" data-glass-frost="4">
    <a class="dock__mark" href="index.html" aria-label="liquidify home" data-glass="tinted" data-glass-interactive>/liquidify</a>
    <a href="skill.html"${current ? ' aria-current="page"' : ''}>Docs</a>
    <a href="index.html#install">Install</a>
    <a href="${repo}" rel="noopener">GitHub</a>
  </nav>
</header>`;

function pageHtml(page, bodyHtml, description, rawPath) {
  const nav = pages
    .map((p) => `<li><a href="${p.slug}.html"${p.slug === page.slug ? ' aria-current="page" data-glass="tinted"' : ''}>${esc(p.nav)}</a></li>`)
    .join('\n        ');
  const search = page.search
    ? `<div class="search plain"><label for="filter">Find a symptom</label><input id="filter" type="search" placeholder="flat colour, tainted, jumps, unreadable…" autocomplete="off" /><p class="search__count" aria-live="polite"></p></div>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(page.title)} · /liquidify</title>
<meta name="description" content="${esc(description)}" />
<meta name="theme-color" content="#2b2e27" />
<link rel="canonical" href="${site}${page.slug}.html" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="styles.css" />
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml" />
</head>
<body class="docs">
<a class="skip-link" href="#doc">Skip to content</a>
<div class="field" aria-hidden="true"><span class="blob blob--a"></span><span class="blob blob--b"></span><span class="blob blob--c"></span></div>
${dock(true)}
<div class="doc-layout">
  <aside class="sidebar">
    <nav class="sidebar__nav plain" aria-label="Skill files">
      <ul>
        ${nav}
      </ul>
      <div class="sidebar__actions">
        <a class="pill pill--accent" href="liquidify-skill.zip" download data-glass="tinted" data-glass-interactive>Download skill (.zip)</a>
        <button class="pill" type="button" data-copy-url="raw/SKILL.md" data-glass="clear" data-glass-interactive><span class="label">Copy SKILL.md</span></button>
      </div>
    </nav>
  </aside>
  <main id="doc" class="doc">
    <div class="doc__tools">
      <button class="pill" type="button" data-copy-url="${rawPath}" data-glass="clear" data-glass-interactive><span class="label">Copy page as Markdown</span></button>
      <a class="pill" href="${rawPath}" data-glass="clear" data-glass-interactive>View raw</a>
      <a class="pill" href="${repo}/blob/main/${page.src}" rel="noopener" data-glass="clear" data-glass-interactive>On GitHub</a>
    </div>
    ${search}
    <article class="prose">
${bodyHtml}
    </article>
  </main>
</div>
<footer class="foot">
  <p>Generated from <a href="${repo}/blob/main/${page.src}" rel="noopener"><code>${esc(page.src)}</code></a>. Glass components by <a href="https://liquidglass.onemorethink.dev/docs" rel="noopener">Liquid Glass</a>. <a href="${repo}/blob/main/LICENSE" rel="noopener">MIT</a>.</p>
</footer>
<script src="main.js" defer></script>
<script type="module" src="glass.js"></script>
</body>
</html>
`;
}

// ── build ──
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

// Landing page, styles, script and assets from docs/ (Markdown there becomes pages, and the
// glass boot script is bundled below: neither is copied as it is).
for (const entry of await readdir(path.join(root, 'docs'), { withFileTypes: true })) {
  if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.ts'))) continue;
  if (entry.name.startsWith('.')) continue;
  await cp(path.join(root, 'docs', entry.name), path.join(out, entry.name), { recursive: true });
}

// Raw copies of the skill, for copy buttons and for agents that read files by URL.
await cp(skillDir, path.join(out, 'raw'), { recursive: true });
await cp(path.join(root, 'docs', 'other-agents.md'), path.join(out, 'raw', 'other-agents.md'));

for (const page of pages) {
  const md = await readFile(path.join(root, page.src), 'utf8');
  const { meta, body } = splitFrontMatter(md);
  let html = render(body);
  const firstPara = body.split('\n').find((l) => l && !l.startsWith('#') && !l.startsWith('|') && !l.startsWith('`'))?.replace(/[*`_[\]]/g, '') ?? '';
  const rawPath = page.src.startsWith('docs/') ? `raw/${path.basename(page.src)}` : `raw/${path.relative(skillDir, path.join(root, page.src))}`;
  await writeFile(path.join(out, `${page.slug}.html`), pageHtml(page, html, (meta.description ?? firstPara).slice(0, 300), rawPath));
}

// The skill as a download: liquidify/SKILL.md + references/, ready to drop into a skills folder.
execFileSync('zip', ['-qr', '-X', path.join(out, 'liquidify-skill.zip'), 'liquidify', '-x', '*.DS_Store'], { cwd: path.join(root, 'skills') });

// The site's glass is the skill's own code: take each named code block (```ts // engine.ts …)
// out of the reference Markdown, then bundle docs/glass-boot.ts with it into glass.js.
const work = path.join(root, '_build');
await rm(work, { recursive: true, force: true });
await mkdir(path.join(work, 'glass'), { recursive: true });
const extracted = [];
for (const file of await readdir(path.join(skillDir, 'references'))) {
  const md = await readFile(path.join(skillDir, 'references', file), 'utf8');
  for (const [, name, code] of md.matchAll(/```tsx?\n\/\/ ([\w.]+\.ts)\n([\s\S]*?)\n```/g)) {
    await writeFile(path.join(work, 'glass', name), code + '\n');
    extracted.push(name);
  }
}
for (const need of ['attach.ts', 'engine.ts', 'shader.ts', 'backdrop.ts', 'spring.ts']) {
  if (!extracted.includes(need)) throw new Error(`The skill has no code block for ${need}: the site's glass cannot be built.`);
}
await cp(path.join(root, 'docs', 'glass-boot.ts'), path.join(work, 'boot.ts'));
await bundle({ entryPoints: [path.join(work, 'boot.ts')], bundle: true, format: 'esm', minify: true, target: 'es2020', outfile: path.join(out, 'glass.js'), logLevel: 'warning' });
await rm(work, { recursive: true, force: true });

await writeFile(path.join(out, '.nojekyll'), '');
console.log(`Built ${pages.length} pages, raw files, liquidify-skill.zip and glass.js (from the skill's ${extracted.length} code files) into _site/`);
