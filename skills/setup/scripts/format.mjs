// Compares a site with the plugin's format and applies the update of one format number to its files.
// Run it in the site's folder. ../updates/README.md says how an update is kept.
//
//   node format.mjs compare    the site's structure files that differ from the template. Changes nothing.
//   node format.mjs show       what every pending update would do to the site's files. Changes nothing.
//   node format.mjs apply <n>  applies update <n>. A file the site changed is merged; where both changed the
//                              same lines, the file is left alone and listed. Running it again is safe.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = join(HERE, '../../../shared/template');
const UPDATES = join(HERE, '../updates');
const NUMBER = '.dashless/format.json';

// What holds the structure. Texts, look, settings and pages are the person's, so they aren't compared.
const STRUCTURE = [
  '.github/workflows/publish.yml', '.gitignore', '.npmrc', '.nvmrc', 'astro.config.mjs', 'docs/publishing.md', 'package.json',
  'scripts/check-look.mjs', 'scripts/check.mjs', 'src/content.config.ts', 'src/i18n/index.ts', 'tsconfig.json',
];

const MEANING = {
  move: 'moves, with what the site changed in it',
  new: 'new file',
  replace: 'as dashless made it: replaced by the new version',
  merge: 'changed by the site: its changes stay and the new ones are added',
  remove: 'as dashless made it: no longer needed, removed',
  conflict: 'CHANGED BY THE SITE where the update also changes it: left alone, to settle by hand',
  keep: 'CHANGED BY THE SITE and no longer in the format: left alone, to settle by hand',
  absent: 'NOT IN THE SITE, though the update changes it: left out, to settle by hand',
};

function stop(text) {
  console.error(text);
  process.exit(2);
}

function numberIn(folder) {
  try {
    const { format } = JSON.parse(readFileSync(join(folder, NUMBER), 'utf8'));
    if (Number.isInteger(format) && format > 0) return format;
  } catch {}
  return stop(`${join(folder, NUMBER)} doesn't say the format's number.`);
}

const skipped = new Set(['.git', 'node_modules', 'dist', '.astro', '.wrangler', '.DS_Store']);
function filesIn(folder, prefix = '') {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).filter((entry) => !skipped.has(entry.name)).flatMap((entry) => {
    const path = prefix + entry.name;
    return entry.isDirectory() ? filesIn(join(folder, entry.name), `${path}/`) : [path];
  });
}

/** The site's files, with the changes kept in memory until they're written. */
function openSite() {
  const changed = new Map(); // path -> content, or undefined when removed
  return {
    changed,
    read: (path) => (changed.has(path) ? changed.get(path) : existsSync(path) && lstatSync(path).isFile() ? readFileSync(path) : undefined),
    set: (path, content) => changed.set(path, content),
    paths: () => [...new Set([...filesIn('.'), ...changed.keys()])],
  };
}

/** What both changed, or undefined when they changed the same lines. */
function merge(site, before, after) {
  const folder = mkdtempSync(join(tmpdir(), 'dashless-'));
  try {
    const files = [site, before, after].map((content, index) => {
      writeFileSync(join(folder, `${index}`), content);
      return join(folder, `${index}`);
    });
    const { status, stdout, error } = spawnSync('git', ['merge-file', '-p', ...files], { maxBuffer: 2 ** 28 });
    if (error) stop(`Git didn't run: ${error.message}`);
    return status === 0 ? stdout : undefined;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function update(number, site) {
  const folder = join(UPDATES, `${number}`);
  if (!existsSync(join(folder, 'steps.md'))) stop(`The plugin has no update to format ${number}: ${join(folder, 'steps.md')} is missing. Install the plugin again.`);
  const kept = (part, path) => (existsSync(join(folder, part, path)) ? readFileSync(join(folder, part, path)) : undefined);
  const results = [];
  const result = (kind, path) => results.push([kind, path]);

  const moves = kept('.', 'moves.json');
  for (const [from, to] of Object.entries(moves ? JSON.parse(moves) : {})) {
    for (const path of site.paths().filter((path) => path === from || path.startsWith(`${from}/`))) {
      const content = site.read(path);
      const target = to + path.slice(from.length);
      if (content === undefined) continue;
      const there = site.read(target);
      if (there?.equals(content)) {
        site.set(path, undefined);
        continue;
      }
      if (there !== undefined) {
        result('conflict', `${path} -> ${target}`);
        continue;
      }
      site.set(target, content);
      site.set(path, undefined);
      result('move', `${path} -> ${target}`);
    }
  }

  for (const path of new Set([...filesIn(join(folder, 'before')), ...filesIn(join(folder, 'after'))])) {
    const before = kept('before', path);
    const after = kept('after', path);
    const now = site.read(path);
    if (after === undefined) {
      if (now === undefined) continue;
      if (now.equals(before)) site.set(path, undefined);
      result(now.equals(before) ? 'remove' : 'keep', path);
    } else if (now === undefined) {
      if (before === undefined) site.set(path, after);
      result(before === undefined ? 'new' : 'absent', path);
    } else if (now.equals(after)) {
      continue;
    } else if (before && now.equals(before)) {
      site.set(path, after);
      result('replace', path);
    } else {
      const both = before && merge(now, before, after);
      if (both?.equals(now)) continue;
      if (both) site.set(path, both);
      result(both ? 'merge' : 'conflict', path);
    }
  }
  return results;
}

function print(number, results) {
  console.log(`\nFormat ${number}`);
  if (results.length === 0) console.log('  no file to change');
  for (const [kind, path] of results) console.log(`  ${kind.padEnd(9)}${path}  (${MEANING[kind]})`);
}

const [command, argument] = process.argv.slice(2);
const current = numberIn('.');
const newest = numberIn(TEMPLATE);
console.log(`The site follows format ${current}; the plugin's is ${newest}.`);
if (current > newest) stop('The site is newer than the plugin. Update the plugin first.');

if (command === 'compare') {
  if (current !== newest) stop('Compare works only with the same number.');
  let same = true;
  for (const path of STRUCTURE) {
    const state = !existsSync(path) ? 'missing' : readFileSync(path).equals(readFileSync(join(TEMPLATE, path))) ? '' : 'different';
    if (state) console.log(`  ${state.padEnd(10)}${path}`);
    same &&= !state;
  }
  if (same) console.log('Every structure file is as in the template.');
} else if (command === 'show') {
  const site = openSite();
  for (let number = current + 1; number <= newest; number++) print(number, update(number, site));
} else if (command === 'apply') {
  if (Number(argument) !== current + 1 || current === newest) stop(`The next update is to format ${current + 1}${current === newest ? ', which this plugin does not have' : ''}.`);
  const site = openSite();
  const results = update(current + 1, site);
  for (const [path, content] of site.changed) {
    if (content === undefined) continue;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  for (const [path, content] of site.changed) if (content === undefined) rmSync(path, { force: true });
  print(current + 1, results);
} else stop('Say compare, show or apply <number>.');
