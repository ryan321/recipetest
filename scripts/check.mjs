#!/usr/bin/env node
// Check every shared file (or the ones named). Used by contributors (`node scripts/check.mjs`)
// and by the checks on every pull request. Exits with 1 when anything is wrong.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { asks, check, checkChange, files } from './lib.mjs';

const root = path.resolve(import.meta.dirname, '..');
const named = process.argv.slice(2);
const list = named.length ? named : files(root);
let bad = 0;
const lines = ['## Shared files', '', '| File | Result | What it asks of whoever adds it |', '| --- | --- | --- |'];
const names = new Map();
// On a pull request (BASE names what it is proposed against), a changed file is compared with what is listed now.
const base = process.env.BASE || '';
const scratch = base ? mkdtempSync(path.join(tmpdir(), 'listed-')) : '';
function listed(rel) {
  if (!base) return null;
  let text;
  try { text = execFileSync('git', ['show', `${base}:${rel}`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 4 * 1024 * 1024 }).toString(); } catch { return null; } // new in this proposal
  mkdirSync(path.join(scratch, path.dirname(rel)), { recursive: true });
  writeFileSync(path.join(scratch, rel), text);
  return check(scratch, rel).item ?? null;
}
for (const rel of list) {
  const r = check(root, rel);
  if (r.item?.appId) { if (names.has(r.item.appId)) r.errors.push(`Another file (${names.get(r.item.appId)}) already uses the id ${r.item.appId}.`); else names.set(r.item.appId, rel); }
  let was = null;
  if (r.item && /^(apps|recipes)\/[a-z0-9-]+\.json$/.test(rel)) { was = listed(rel); const c = checkChange(was, r.item); r.errors.push(...c.errors); r.warnings.push(...c.warnings); }
  const what = was && was.sha256 !== r.item.sha256 ? `version ${was.version} → ${r.item.version}${r.item.changes ? `: ${r.item.changes}` : ''}. ` : r.item && base && !was ? 'New. ' : '';
  if (r.errors.length) bad++;
  console.log(`${r.errors.length ? '✗' : '✓'} ${rel}${r.item ? ` — ${r.item.name}` : ''}`);
  for (const e of r.errors) console.log(`    error: ${e}`);
  for (const w of r.warnings) console.log(`    note:  ${w}`);
  lines.push(`| \`${rel}\` | ${r.errors.length ? `❌ ${r.errors.join(' ')}` : `✅${r.warnings.length ? ` ⚠️ ${r.warnings.join(' ')}` : ''}`} | ${r.item && !r.errors.length ? `**${r.item.name}** ${r.item.version} by ${r.item.author} (${r.item.license}). ${what}${asks(r.item)}` : ''} |`);
}
if (!list.length) console.log('Nothing to check yet.');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n\nPassing these checks means a file is well formed and asks for nothing that shared apps may not. It does not mean it has been read: that is the reviewer's job.\n`);
process.exit(bad ? 1 : 0);
