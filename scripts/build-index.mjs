#!/usr/bin/env node
// Rebuild index.json: the list the app reads. Run after anything in apps/ or recipes/ changes
// (the "Rebuild the list" workflow does it on every push to main).
//   node scripts/build-index.mjs <commit>
// <commit> is the commit the files are read from: the app fetches each file at exactly that
// commit and refuses it unless its SHA-256 matches, so what was reviewed is what is installed.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { check, files, INDEX } from './lib.mjs';

const root = path.resolve(import.meta.dirname, '..');
const commit = process.argv[2] || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim();
if (!/^[0-9a-f]{40}$/.test(commit)) { console.error('Give the full commit id.'); process.exit(1); }
const items = [];
for (const rel of files(root)) {
  const r = check(root, rel);
  if (r.errors.length) { console.error(`Left out of the list (it has errors): ${rel}`); continue; }
  // when it last changed, from the history (absent in a copy without one)
  let updated = '';
  try { updated = execFileSync('git', ['log', '-1', '--format=%cs', '--', rel], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* no history here */ }
  items.push({ ...r.item, updated });
}
items.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
writeFileSync(path.join(root, 'index.json'), `${JSON.stringify({ format: INDEX, version: 1, commit, generatedAt: new Date().toISOString().slice(0, 10), items }, null, 1)}\n`);
console.log(`index.json: ${items.length} item${items.length === 1 ? '' : 's'} at ${commit.slice(0, 7)}`);
