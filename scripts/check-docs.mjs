#!/usr/bin/env node
// Checks the built site (_site/, from scripts/build-site.mjs): every local src/href on every page
// points at a file that exists, and every same-page #anchor has a matching id.

import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, '_site');
if (!existsSync(site)) {
  console.error('No _site/ folder. Run `node scripts/build-site.mjs` first.');
  process.exit(1);
}

const isLocal = (v) => v && !v.startsWith('//') && !/^[a-z][a-z0-9+.-]*:/i.test(v);
const failures = [];
let checked = 0;
const pages = (await readdir(site)).filter((f) => f.endsWith('.html'));

for (const page of pages) {
  // Commented-out sections (the screenshot gallery) wait there until their images exist.
  const html = (await readFile(path.join(site, page), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
  const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]));
  for (const [, ref] of html.matchAll(/\b(?:src|href|poster|data-copy-url)=["']([^"']+)["']/g)) {
    if (!isLocal(ref)) continue;
    checked++;
    const [file, hash] = ref.split('#');
    if (file === '') {
      if (!ids.has(hash)) failures.push(`${page}: #${hash} has no matching id`);
      continue;
    }
    const target = path.join(site, file.split('?')[0]);
    if (!existsSync(target)) failures.push(`${page}: missing ${ref}`);
    else if (hash && target.endsWith('.html')) {
      const other = await readFile(target, 'utf8');
      if (!new RegExp(`\\bid=["']${hash}["']`).test(other)) failures.push(`${page}: ${ref} has no matching id`);
    }
  }
}

if (failures.length) {
  console.error('Site check failed:');
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log(`Site check passed: ${pages.length} pages, ${checked} local references, all present.`);
