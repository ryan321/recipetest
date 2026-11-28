#!/usr/bin/env node
// Ratings: one issue per listed app or recipe, where anyone with a GitHub account leaves a 👍 or a
// 👎 (one each: that is how reactions work) and can say why in a comment. This script makes the
// issue for anything newly listed, counts the reactions, and writes ratings.json, which the app
// reads. The "Count the ratings" workflow runs it; it needs GITHUB_TOKEN and GITHUB_REPOSITORY.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const RATINGS = 'adaptive-workspace.community-ratings';
const repo = process.env.GITHUB_REPOSITORY, token = process.env.GITHUB_TOKEN;
if (!repo || !token) { console.error('GITHUB_REPOSITORY and GITHUB_TOKEN are needed.'); process.exit(1); }
const api = async (method, url, body) => {
  const res = await fetch(`https://api.github.com${url}`, { method, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok && !(method === 'POST' && res.status === 422)) throw new Error(`${method} ${url}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.status === 422 ? null : res.json();
};
const marker = (id) => `<!-- rating:${id} -->`;
const index = JSON.parse(readFileSync(path.join(root, 'index.json'), 'utf8'));
const ids = new Map(index.items.map((i) => [i.path.replace(/\.json$/, ''), i]));

await api('POST', `/repos/${repo}/labels`, { name: 'rating', color: 'fbca04', description: 'Where an app or recipe is rated: 👍 or 👎 on the first post' });
// every rating issue there is, open or closed (a closed one still counts: closing is not a way to hide a rating)
const issues = new Map();
for (let page = 1; page < 50; page++) {
  const got = await api('GET', `/repos/${repo}/issues?labels=rating&state=all&per_page=100&page=${page}`);
  for (const i of got) { const m = /<!-- rating:((?:apps|recipes)\/[a-z0-9-]+) -->/.exec(i.body ?? ''); if (m && !i.pull_request && !issues.has(m[1])) issues.set(m[1], i); }
  if (got.length < 100) break;
}
const items = {};
for (const [id, item] of ids) {
  let issue = issues.get(id);
  if (!issue) {
    issue = await api('POST', `/repos/${repo}/issues`, { title: `Rate: ${item.name} (${item.kind})`, labels: ['rating'], body: `${marker(id)}\n**${item.name}** by ${item.author} — [\`${item.path}\`](https://github.com/${repo}/blob/main/${item.path})\n\n> ${item.summary}\n\nUsed it? Leave a 👍 or a 👎 **on this post** (the smiley at its corner). One each per person; you can change it.\nIf something is wrong with it, or it could be better, say so in a comment: the author and the next person both read it.\n\nThe counts are collected a few times a day and shown in the app.` });
    console.log(`made the place to rate ${id}: #${issue.number}`);
  }
  // the counts are the author's too when they react: GitHub does not say who, here, and one vote does not matter
  items[id] = { up: issue.reactions?.['+1'] ?? 0, down: issue.reactions?.['-1'] ?? 0, issue: issue.number };
}
const file = path.join(root, 'ratings.json');
let before = '';
try { before = JSON.stringify(JSON.parse(readFileSync(file, 'utf8')).items); } catch { /* none yet */ }
if (before === JSON.stringify(items)) { console.log('The ratings are unchanged.'); process.exit(0); }
writeFileSync(file, `${JSON.stringify({ format: RATINGS, version: 1, generatedAt: new Date().toISOString().slice(0, 10), items }, null, 1)}\n`);
console.log(`ratings.json: ${Object.keys(items).length} rated`);
