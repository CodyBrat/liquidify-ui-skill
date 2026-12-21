#!/usr/bin/env node
// Every local src/href in docs/index.html must point at a file that exists.

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
// Ignore commented-out sections (the screenshot gallery waits there until images exist).
const html = (await readFile(path.join(docs, 'index.html'), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');

const isLocal = (v) => v && !v.startsWith('#') && !v.startsWith('//') && !/^[a-z][a-z0-9+.-]*:/i.test(v);
const failures = [];
let checked = 0;
for (const [, ref] of html.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/g)) {
  if (!isLocal(ref)) continue;
  checked++;
  if (!existsSync(path.join(docs, ref.split(/[?#]/, 1)[0]))) failures.push(`Missing local reference: ${ref}`);
}

for (const [, id] of html.matchAll(/href=["']#([^"']+)["']/g)) {
  if (!new RegExp(`id=["']${id}["']`).test(html)) failures.push(`Anchor #${id} has no matching id`);
}

if (failures.length) {
  console.error('Docs check failed:');
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log(`Docs check passed: ${checked} local references and all anchors exist.`);
