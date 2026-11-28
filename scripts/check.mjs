#!/usr/bin/env node
// Check every shared file (or the ones named). Used by contributors (`node scripts/check.mjs`)
// and by the checks on every pull request. Exits with 1 when anything is wrong.
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { asks, check, files } from './lib.mjs';

const root = path.resolve(import.meta.dirname, '..');
const named = process.argv.slice(2);
const list = named.length ? named : files(root);
let bad = 0;
const lines = ['## Shared files', '', '| File | Result | What it asks of whoever adds it |', '| --- | --- | --- |'];
const names = new Map();
for (const rel of list) {
  const r = check(root, rel);
  if (r.item?.appId) { if (names.has(r.item.appId)) r.errors.push(`Another file (${names.get(r.item.appId)}) already uses the id ${r.item.appId}.`); else names.set(r.item.appId, rel); }
  if (r.errors.length) bad++;
  console.log(`${r.errors.length ? '✗' : '✓'} ${rel}${r.item ? ` — ${r.item.name}` : ''}`);
  for (const e of r.errors) console.log(`    error: ${e}`);
  for (const w of r.warnings) console.log(`    note:  ${w}`);
  lines.push(`| \`${rel}\` | ${r.errors.length ? `❌ ${r.errors.join(' ')}` : `✅${r.warnings.length ? ` ⚠️ ${r.warnings.join(' ')}` : ''}`} | ${r.item && !r.errors.length ? `**${r.item.name}** by ${r.item.author} (${r.item.license}). ${asks(r.item)}` : ''} |`);
}
if (!list.length) console.log('Nothing to check yet.');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n\nPassing these checks means a file is well formed and asks for nothing that shared apps may not. It does not mean it has been read: that is the reviewer's job.\n`);
process.exit(bad ? 1 : 0);
