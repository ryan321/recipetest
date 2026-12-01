// What a shared file must look like, and what is worked out from it for the list.
// Self-contained on purpose: it needs nothing but Node, so it runs the same for a contributor,
// in the checks on a pull request, and when the list is rebuilt.
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const ENTRY = 'adaptive-workspace.community-entry';
export const INDEX = 'adaptive-workspace.community-index';
export const LICENSES = ['MIT', 'CC0-1.0', 'Apache-2.0', 'CC-BY-4.0'];
const MAX_BYTES = 600 * 1024;
const CATEGORIES = ['developer', 'productivity', 'monitoring', 'tools', 'business', 'science', 'data', 'daily', 'media', 'ai', 'other'];
// What a shared app may not ask for: the permissions where one careless "yes" does real damage.
const REFUSED = [[(c) => c.startsWith('scripts.'), 'runs commands on the computer'], [(c) => c === 'ai.agent.act', 'lets an agent run commands on the computer'], [(c) => c === 'http.write', 'sends requests that change things at a website'], [(c) => c === 'mcp.call', 'uses tools of a connected service that change things']];
// Things that look like a credential someone left in by mistake.
const SECRETS = [/\bsk-[A-Za-z0-9_-]{20,}/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bxox[baprs]-[A-Za-z0-9-]{20,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./];

export const files = (root) => ['apps', 'recipes'].flatMap((dir) => { try { return readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.json')).sort().map((f) => `${dir}/${f}`); } catch { return []; } });
export const VERSION = /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/;
/** Which of two versions is newer: above zero when a is, below when b is. */
export const compareVersions = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
// Signed apps. A signature says that the holder of a key published exactly this definition. The keys
// believed here are in trusted-keys.json; the workspace has its own copy built in and does not read this one.
const canonical = (v) => Array.isArray(v) ? `[${v.map((x) => canonical(x === undefined ? null : x)).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
  : JSON.stringify(v) ?? 'null';
export const definitionDigest = (definition) => createHash('sha256').update(canonical(definition), 'utf8').digest('hex');
export function trustedKeys(root) { try { const k = JSON.parse(readFileSync(path.join(root, 'trusted-keys.json'), 'utf8')); return Array.isArray(k) ? k : []; } catch { return []; } }
/** null when the signature matches a trusted key; otherwise what is wrong with it. */
export function signatureProblem(definition, signature, keys) {
  if (!signature || typeof signature !== 'object' || typeof signature.keyId !== 'string' || typeof signature.value !== 'string') return 'The signature is not a key id and a value.';
  const key = keys.find((k) => k.id === signature.keyId);
  if (!key) return `It is signed with a key this repository does not know (${signature.keyId}). Remove the signature, or have the key added to trusted-keys.json.`;
  try {
    const pub = createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(key.publicKey, 'base64')]), format: 'der', type: 'spki' });
    const line = `adaptive-workspace.app-signature.v1\n${definition.id}\n${definition.version}\n${definitionDigest(definition)}`;
    return verify(null, Buffer.from(line, 'utf8'), pub, Buffer.from(signature.value, 'base64')) ? null : `It says it is signed by ${key.name}, but the signature does not match: the app was changed after it was signed. Sign it again, or remove the signature.`;
  } catch { return 'The signature could not be checked.'; }
}
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Check one file. Returns { errors, warnings, item }: item is what the list will say about it (absent when it has errors). */
export function check(root, rel) {
  const errors = [], warnings = [];
  const fail = (m) => { errors.push(m); return { errors, warnings }; };
  const m = /^(apps|recipes)\/([a-z0-9][a-z0-9-]{1,60})\.json$/.exec(rel);
  if (!m) return fail('The file must be apps/<name>.json or recipes/<name>.json, with a name in lower case letters, digits and hyphens.');
  const text = readFileSync(path.join(root, rel), 'utf8');
  if (Buffer.byteLength(text) > MAX_BYTES) return fail(`The file is larger than ${MAX_BYTES / 1024} KB.`);
  let o;
  try { o = JSON.parse(text); } catch { return fail('The file is not valid JSON.'); }
  if (!isObject(o) || o.format !== ENTRY || o.version !== 1) return fail(`It must be an object with "format": "${ENTRY}" and "version": 1. Use Share in the app to make one.`);
  const kind = m[1] === 'apps' ? 'app' : 'recipe';
  if (o.kind !== kind) errors.push(`A file in ${m[1]}/ must say "kind": "${kind}".`);
  if (!LICENSES.includes(o.license)) errors.push(`"license" must be one of: ${LICENSES.join(', ')}.`);
  if (!str(o.author)) errors.push('"author" is missing: a name or a GitHub handle.');
  for (const re of SECRETS) if (re.test(text)) errors.push('Something in the file looks like a credential (a key or a token). Remove it.');
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(text.replace(/"author"\s*:\s*"[^"]*"/, ''))) warnings.push('The file contains what looks like an email address. Check that it is meant to be public.');
  if (/(\/Users\/|\/home\/|[A-Z]:\\\\Users\\\\)[A-Za-z0-9._-]+/.test(text)) warnings.push('The file contains what looks like a path on someone\'s computer.');
  if (o.changes !== undefined && typeof o.changes !== 'string') errors.push('"changes" must be a sentence saying what is different in this version.');
  const item = { kind, path: rel, sha256: createHash('sha256').update(text, 'utf8').digest('hex'), author: str(o.author).slice(0, 60), license: o.license, changes: str(o.changes).replace(/\s+/g, ' ').slice(0, 300) };

  if (kind === 'recipe') {
    const r = o.recipe;
    if (!isObject(r) || r.format !== 'adaptive-workspace.recipe') return fail('"recipe" must be a recipe exported from the app.');
    if (!str(r.name)) errors.push('The recipe has no name.');
    if (str(r.instructions).length < 10) errors.push('The recipe does not describe what the app should do.');
    if (str(r.instructions).length > 5000) errors.push('The recipe\'s description is longer than 5,000 characters.');
    // a recipe's version is on the envelope: the recipe itself is only words
    if (o.recipeVersion !== undefined && !VERSION.test(str(o.recipeVersion))) errors.push('"recipeVersion" must look like 1.0.0.');
    Object.assign(item, { name: str(r.name).slice(0, 80), summary: str(r.summary).slice(0, 400) || str(r.instructions).slice(0, 200), tags: [], category: 'other', icon: '✎', version: VERSION.test(str(o.recipeVersion)) ? str(o.recipeVersion) : '1.0.0', appId: '',
      facts: { capabilities: [], origins: [], secrets: 0, connections: 0, needs: 0, addresses: 0, folders: 0, background: false, quick: false } });
  } else {
    const p = o.package, d = isObject(p) ? p.definition : null;
    if (!isObject(p) || p.format !== 'adaptive-workspace.app-package' || p.formatVersion !== 1 || !isObject(d)) return fail('"package" must be an app exported from the app.');
    if (d.schemaVersion !== 1) errors.push('The app is not written for definition format 1.');
    if (!/^[a-z0-9]+([.-][a-z0-9]+)+$/.test(str(d.id))) errors.push('The app\'s "id" must look like author.app-name.');
    if (str(d.id).startsWith('examples.')) errors.push('The app\'s id starts with "examples.", which is kept for apps that come with the workspace. Give it your own.');
    if (!str(d.name)) errors.push('The app has no name.');
    if (!VERSION.test(str(d.version))) errors.push('The app\'s "version" must look like 1.0.0: three numbers, raised each time the app changes.');
    if (!str(d.description)) errors.push('The app has no description: say in a sentence what it is for.');
    if (!isObject(d.views) || !isObject(d.views.compact)) errors.push('The app has no compact view.');
    const caps = Array.isArray(d.capabilities) ? d.capabilities.filter((c) => typeof c === 'string') : [];
    for (const [test, why] of REFUSED) if (caps.some(test)) errors.push(`Shared apps may not be ones that ${why}.`);
    const origins = Array.isArray(d.network?.origins) ? d.network.origins.filter((x) => typeof x === 'string') : [];
    for (const x of origins) if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(x)) errors.push(`"${x}" is not a plain https address.`);
    const settings = isObject(d.settings) ? Object.values(d.settings) : [];
    if (settings.some((s) => s?.type === 'address' && s.default !== undefined)) errors.push('A setting that asks for a server\'s address may not come with one filled in.');
    let signature = null;
    if (p.signature !== undefined) {
      const keys = trustedKeys(root), wrong = signatureProblem(d, p.signature, keys);
      if (wrong) errors.push(wrong); else signature = { keyId: p.signature.keyId, value: p.signature.value, digest: definitionDigest(d), name: keys.find((k) => k.id === p.signature.keyId).name };
    }
    const tags = Array.isArray(d.tags) ? d.tags.filter((t) => typeof t === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(t)).slice(0, 8) : [];
    if (!tags.length) warnings.push('The app has no tags, so it will be harder to find.');
    if (!CATEGORIES.includes(d.category)) warnings.push('The app names no category (or one that does not exist), so it will be listed under "Other".');
    Object.assign(item, { name: str(d.name).slice(0, 80), summary: str(d.description).slice(0, 400), tags, category: CATEGORIES.includes(d.category) ? d.category : 'other', icon: str(d.icon).slice(0, 8) || '▣', version: str(d.version).slice(0, 20), appId: str(d.id), signature,
      facts: { capabilities: caps, origins, secrets: Object.keys(isObject(d.secrets) ? d.secrets : {}).length, connections: Object.keys(isObject(d.connections) ? d.connections : {}).length, needs: Array.isArray(d.needs) ? d.needs.length : 0,
        addresses: settings.filter((s) => s?.type === 'address').length, folders: settings.filter((s) => s?.type === 'directoryRef').length, background: d.background === true, quick: d.quick === true } });
  }
  return errors.length ? { errors, warnings } : { errors, warnings, item };
}

/** In plain words, what an app will ask of whoever adds it: what a reviewer most needs to see. */
export function asks(item) {
  if (item.kind === 'recipe') return 'A recipe: words for the AI builder. Nothing in it runs.';
  const signed = item.signature ? `✍️ Signed by ${item.signature.name}. ` : '';
  const f = item.facts, out = [];
  if (f.origins.length) out.push(`contacts ${f.origins.map((o) => o.replace('https://', '')).join(', ')}`);
  if (f.addresses) out.push('asks for the address of a server of the user\'s own');
  if (f.secrets) out.push(`wants ${f.secrets} secret${f.secrets > 1 ? 's' : ''}`);
  if (f.connections) out.push(`uses ${f.connections} connected service${f.connections > 1 ? 's' : ''}`);
  if (f.folders) out.push('reads a folder the user chooses');
  if (f.capabilities.some((c) => c.startsWith('ai.'))) out.push('talks to an AI model');
  if (f.background) out.push('runs in the background');
  if (f.needs) out.push('feeds "Needs me"');
  return `${signed}${out.length ? out.join('; ') : 'keeps to itself: nothing outside this computer'}. Permissions: ${f.capabilities.join(', ') || 'none'}.`;
}

/**
 * A change to a file that is already listed must be a new version of the same thing. `before` is
 * what the list would have said about the file as it was (from check()); `now` is what it says now.
 */
export function checkChange(before, now) {
  const errors = [], warnings = [];
  if (!before || !now || before.sha256 === now.sha256) return { errors, warnings };
  if (before.appId !== now.appId) errors.push(`This file is already listed as the app ${before.appId}. A different app needs a file of its own.`);
  if (compareVersions(now.version, before.version) <= 0) errors.push(`This changes something already listed at version ${before.version}, but still says version ${now.version}. Raise the version: people who added it are offered the update only when it is higher.`);
  if (!now.changes) warnings.push('Say what is different in "changes": it is shown to people before they update.');
  if (before.author !== now.author) warnings.push(`The author changes from ${before.author} to ${now.author}.`);
  if (now.kind === 'app') {
    if (before.signature && !now.signature) errors.push(`The listed version is signed by ${before.signature.name}. This one is not, so people who have it could not tell it came from them. Have it signed, or offer it as a different app.`);
    const more = now.facts.capabilities.filter((c) => !before.facts.capabilities.includes(c)), sites = now.facts.origins.filter((o) => !before.facts.origins.includes(o));
    if (more.length) warnings.push(`This version asks for more than the last: ${more.join(', ')}.`);
    if (sites.length) warnings.push(`This version contacts sites the last did not: ${sites.join(', ')}.`);
  }
  return { errors, warnings };
}
