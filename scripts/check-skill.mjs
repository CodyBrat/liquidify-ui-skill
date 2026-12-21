#!/usr/bin/env node
// The skill, its symlinks and the three manifests must agree.

import { existsSync, lstatSync, readlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = 'liquidify';
const skillDir = path.join(root, 'skills', name);
const failures = [];
const fail = (m) => failures.push(m);

// SKILL.md front matter
const skill = await readFile(path.join(skillDir, 'SKILL.md'), 'utf8');
const front = skill.match(/^---\n([\s\S]*?)\n---\n/);
if (!front) fail('SKILL.md has no front matter');
else {
  const fm = Object.fromEntries(front[1].split('\n').map((l) => l.match(/^(\w[\w-]*):\s*(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]]));
  if (fm.name !== name) fail(`SKILL.md name is "${fm.name}", expected "${name}"`);
  if (!fm.description) fail('SKILL.md has no description');
  else if (fm.description.length > 1024) fail(`SKILL.md description is ${fm.description.length} characters (max 1024)`);
}

// Every references/… file the skill mentions exists
for (const [, ref] of skill.matchAll(/`(references\/[\w.-]+)`/g)) {
  if (!existsSync(path.join(skillDir, ref))) fail(`SKILL.md mentions ${ref}, which does not exist`);
}

// Discovery symlinks
for (const dir of ['.claude', '.agents', '.opencode']) {
  const link = path.join(root, dir, 'skills', name);
  try {
    if (!lstatSync(link).isSymbolicLink()) fail(`${dir}/skills/${name} is not a symlink`);
    else if (readlinkSync(link) !== `../../skills/${name}`) fail(`${dir}/skills/${name} points at ${readlinkSync(link)}`);
  } catch {
    fail(`${dir}/skills/${name} is missing`);
  }
}

// Manifests: same name and version everywhere
const read = async (p) => JSON.parse(await readFile(path.join(root, p), 'utf8'));
const manifests = { 'plugin.json': await read('plugin.json'), '.claude-plugin/plugin.json': await read('.claude-plugin/plugin.json'), '.codex-plugin/plugin.json': await read('.codex-plugin/plugin.json') };
const versions = new Set(Object.values(manifests).map((m) => m.version));
if (versions.size !== 1) fail(`Manifest versions differ: ${[...versions].join(', ')}`);
for (const [p, m] of Object.entries(manifests)) if (m.name !== name) fail(`${p} name is "${m.name}"`);
const market = await read('.claude-plugin/marketplace.json');
if (!market.plugins?.some((p) => p.name === name)) fail('marketplace.json does not list the plugin');

if (failures.length) {
  console.error('Skill check failed:');
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log(`Skill check passed: ${name} v${[...versions][0]}, front matter, references, symlinks and manifests agree.`);
