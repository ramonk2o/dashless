// The site's check: folders, languages, required fields, colors and fonts, types, static output, links and sitemap.
// It names every problem it finds and exits with 1. It never changes the site's own files.
// With --live, as GitHub runs it before publishing, a setting that is still the template's is a problem too.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLook } from './check-look.mjs';

// The site's structure. An approved exception is added here, with its reason in docs/adr/.
const ROOT_FOLDERS = ['.dashless', 'dist', 'docs', 'node_modules', 'public', 'scripts', 'src'];
const SRC_FOLDERS = ['components', 'content', 'i18n', 'layouts', 'pages'];
const SRC_FILES = ['content.config.ts'];
const CONTENT_FOLDERS = ['pages', 'posts'];
const REQUIRED = ['.dashless/format.json', '.github/workflows/publish.yml', 'CLAUDE.md', 'CODING_STANDARDS.md', 'docs/adr', 'docs/publishing.md', 'docs/site.md', 'docs/writing-guide.md', 'src/components', 'src/content/pages', 'src/content/posts', 'src/i18n', 'src/layouts', 'src/pages'];
// The only file with colors and fonts, and the files that may have colors of their own.
const THEME = 'src/layouts/theme.css';
const OWN_COLORS = [];
const IMAGES = ['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp'];
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LANGUAGE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/;

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));

const live = process.argv.includes('--live');
const problems = [];
const problem = (text) => problems.push(text);

function finish() {
  if (problems.length === 0) return;
  console.error(`\nThe check failed. ${problems.length === 1 ? '1 problem' : `${problems.length} problems`}:`);
  for (const text of [...new Set(problems)]) console.error(`- ${text}`);
  process.exit(1);
}

/** Entries of a folder, without hidden files. */
function list(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).filter((entry) => !entry.name.startsWith('.'));
}

/** Every file under a folder, as paths relative to it. */
function filesIn(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1));
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    problem(`${file}: ${existsSync(file) ? `isn't valid JSON (${error.message})` : 'is missing'}`);
    return undefined;
  }
}

// ---------------------------------------------------------------- settings

function checkSettings() {
  const format = readJson('.dashless/format.json');
  if (format && !Number.isInteger(format.format)) problem('.dashless/format.json: "format" must be the site format\'s number');

  const config = readJson('site.config.json');
  if (!config) return [];

  if (!URL.canParse(config.url) || new URL(config.url).origin !== config.url || !config.url.startsWith('https://')) {
    problem(`site.config.json: "url" must be the site's address alone, such as https://example.com, not ${JSON.stringify(config.url)}`);
  }
  const name = readJson('wrangler.json')?.name;
  if (typeof name !== 'string' || !NAME.test(name) || name.length > 63) {
    problem('wrangler.json: "name" must have only lowercase letters, numbers and hyphens, up to 63');
  } else if (/\.workers\.dev$/.test(config.url) && !new RegExp(`^https://${name}\\.[a-z0-9-]+\\.workers\\.dev$`).test(config.url)) {
    problem(`site.config.json: "url" must be https://${name}.<the account's part>.workers.dev, because "name" in wrangler.json is ${JSON.stringify(name)}`);
  }
  const { email, whatsapp } = config.contact ?? {};
  if (typeof email !== 'string' || (email && !/^[^\s@]+@[^\s@]+$/.test(email))) {
    problem('site.config.json: "contact.email" must be an email address, or "" for none');
  }
  if (typeof whatsapp !== 'string' || (whatsapp && !/^[1-9]\d{6,14}$/.test(whatsapp))) {
    problem('site.config.json: "contact.whatsapp" must be the number with country code, digits only, or "" for none');
  }

  const { languages } = config;
  if (!Array.isArray(languages) || languages.length === 0) {
    problem('site.config.json: "languages" must list at least the main language');
    return [];
  }
  for (const language of languages) {
    if (!LANGUAGE.test(language)) problem(`site.config.json: ${JSON.stringify(language)} isn't a language code in lowercase, such as "en" or "pt-br"`);
  }
  if (new Set(languages).size !== languages.length) problem('site.config.json: "languages" repeats a language');
  return languages;
}

/** What still has the template's value. The site works on the computer, but can't go live like this. */
function pendingSettings() {
  const { url, contact } = readJson('site.config.json');
  const pending = [];
  if (url === 'https://example.com') pending.push('site.config.json: "url" is still the template\'s https://example.com');
  if (contact.email === 'hello@example.com') pending.push('site.config.json: "contact.email" is still the template\'s hello@example.com');
  if (readJson('wrangler.json').name === 'site') pending.push('wrangler.json: "name" is still the template\'s "site"');
  return pending;
}

// ---------------------------------------------------------------- folders

function checkFolders() {
  for (const path of [...REQUIRED, THEME]) if (!existsSync(path)) problem(`${path}: is missing`);

  for (const entry of list('.')) {
    if (entry.isDirectory() && !ROOT_FOLDERS.includes(entry.name)) {
      problem(`${entry.name}/: folder out of place. The site's folders are ${ROOT_FOLDERS.filter((name) => !['dist', 'node_modules'].includes(name)).join(', ')}`);
    }
    // README.md, CLAUDE.md and the like are instructions, not posts.
    if (entry.isFile() && /\.mdx?$/.test(entry.name) && !/^[A-Z][A-Z_-]*(\.local)?\.md$/.test(entry.name)) looseText(entry.name);
  }
  for (const entry of list('src')) {
    if (entry.isDirectory() && !SRC_FOLDERS.includes(entry.name)) {
      problem(`src/${entry.name}/: folder out of place. The folders in src/ are ${SRC_FOLDERS.join(', ')}`);
    }
    if (entry.isFile() && !SRC_FILES.includes(entry.name)) {
      if (/\.mdx?$/.test(entry.name)) looseText(`src/${entry.name}`);
      else problem(`src/${entry.name}: file out of place. It belongs in one of ${SRC_FOLDERS.join(', ')}`);
    }
  }
  for (const folder of ['public', ...SRC_FOLDERS.filter((name) => name !== 'content').map((name) => `src/${name}`)]) {
    for (const file of filesIn(folder)) if (/\.mdx?$/.test(file)) looseText(`${folder}/${file}`);
  }
}

function looseText(file) {
  problem(`${file}: loose text, so it isn't published as a post. A post goes in src/content/posts/<post>/<language>.md and a page in src/content/pages/<page>/<language>.md`);
}

// ---------------------------------------------------------------- content and languages

function checkContent(languages) {
  const unknown = (path, language) =>
    problem(`${path}: unknown language "${language}". The site's languages, in site.config.json, are ${languages.join(', ')}`);

  for (const entry of list('src/content')) {
    if (entry.isDirectory() && !CONTENT_FOLDERS.includes(entry.name)) {
      problem(`src/content/${entry.name}/: folder out of place. The folders in src/content/ are ${CONTENT_FOLDERS.join(', ')}`);
    }
    if (entry.isFile()) looseText(`src/content/${entry.name}`);
  }

  for (const kind of CONTENT_FOLDERS) {
    const addresses = new Map();
    for (const entry of list(`src/content/${kind}`)) {
      const folder = `src/content/${kind}/${entry.name}`;
      if (!entry.isDirectory()) {
        looseText(folder);
        continue;
      }
      if (!NAME.test(entry.name)) problem(`${folder}/: the folder's name becomes an address, so it takes only lowercase letters, numbers and hyphens`);

      const inside = list(folder);
      if (!inside.some((file) => file.name.endsWith('.md'))) problem(`${folder}/: has no text. It needs a <language>.md file, such as ${languages[0]}.md`);
      for (const file of inside) {
        const path = `${folder}/${file.name}`;
        const extension = extname(file.name);
        if (file.isDirectory()) problem(`${path}/: folder out of place. Texts and images go directly in ${folder}/`);
        else if (extension === '.md') checkText(path, entry.name, file.name.slice(0, -3));
        else if (!IMAGES.includes(extension.toLowerCase())) problem(`${path}: file out of place. This folder holds only <language>.md files and images`);
      }
    }

    function checkText(path, name, language) {
      if (!languages.includes(language)) {
        unknown(path, language);
        return;
      }
      const parts = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(readFileSync(path, 'utf8'));
      if (!parts) {
        problem(`${path}: has no fields at the top (title, description), between two lines of ---`);
        return;
      }
      const [, fields, body = ''] = parts;
      if (kind === 'posts' && !body.trim()) problem(`${path}: the post has no text after its fields`);

      const own = /^address:[ \t]*["']?([^"'\s#]+)/m.exec(fields)?.[1];
      if (kind === 'pages' && name === 'home') {
        if (own) problem(`${path}: the home page can't have an "address"`);
        return;
      }
      const address = own ?? name;
      if (kind === 'pages' && ['blog', '404', ...languages].includes(address)) problem(`${path}: the address "${address}" is reserved. Choose another`);
      const key = `${language}/${address}`;
      if (addresses.has(key)) problem(`${path}: has the same address as ${addresses.get(key)}. Change the "address" of one`);
      addresses.set(key, path);
    }
  }

  for (const entry of list('src/i18n')) {
    if (entry.isFile() && entry.name.endsWith('.json') && !languages.includes(entry.name.slice(0, -5))) unknown(`src/i18n/${entry.name}`, entry.name.slice(0, -5));
  }
  for (const language of languages) {
    for (const file of [`src/i18n/${language}.json`, `src/content/pages/home/${language}.md`]) {
      if (!existsSync(file)) problem(`${file}: is missing. Every language of the site needs it`);
    }
    if (!existsSync(`src/i18n/${language}.json`)) continue;
    const { menu } = readJson(`src/i18n/${language}.json`) ?? {};
    for (const item of Array.isArray(menu) ? menu : []) {
      if (item.page && item.page !== 'blog' && !existsSync(`src/content/pages/${item.page}/${language}.md`)) {
        problem(`src/i18n/${language}.json: the menu leads to the page "${item.page}", which doesn't exist in this language`);
      }
    }
  }
}

// ---------------------------------------------------------------- colors and fonts

function checkColors() {
  if (!existsSync(THEME)) return;
  const files = ['src', 'public'].flatMap((folder) => filesIn(folder).map((file) => `${folder}/${file}`.replaceAll('\\', '/')));
  const written = files.filter((file) => /\.(?:astro|css|html|md|[cm]?[jt]sx?)$/.test(file));
  checkLook(['astro.config.mjs', ...written].filter((file) => existsSync(file)), { theme: THEME, free: OWN_COLORS, problem });
}

// ---------------------------------------------------------------- static output

function checkStaticSource() {
  const astro = existsSync('astro.config.mjs') ? readFileSync('astro.config.mjs', 'utf8') : '';
  if (!astro) problem('astro.config.mjs: is missing');
  if (/^\s*output:\s*['"](?!static)/m.test(astro)) problem('astro.config.mjs: the site must be static, so "output" must be "static"');
  if (/^\s*adapter\b/m.test(astro)) problem('astro.config.mjs: the site must be static, so it takes no "adapter"');
  for (const file of filesIn('src/pages')) {
    if (/^\s*export\s+const\s+prerender\s*=\s*false/m.test(readFileSync(`src/pages/${file}`, 'utf8'))) {
      problem(`src/pages/${file}: the site must be static, so no page can have "prerender = false"`);
    }
  }
  const wrangler = readJson('wrangler.json');
  if (wrangler?.main) problem('wrangler.json: the site must be static, so it takes no "main" program');
  if (wrangler && wrangler.assets?.directory !== './dist') problem('wrangler.json: "assets.directory" must be "./dist"');
}

function run(what, command, ...args) {
  console.log(`\n${what}`);
  const { status } = spawnSync(process.execPath, [command, ...args], { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  if (status !== 0) problem(`${what} stopped. The reason is in the messages above`);
  return status === 0;
}

// ---------------------------------------------------------------- the built site

function checkBuilt() {
  const origin = new URL(readJson('site.config.json').url).origin;
  const files = new Set(filesIn('dist').map((file) => file.replaceAll('\\', '/')));
  const read = (file) => readFileSync(`dist/${file}`, 'utf8');
  const html = [...files].filter((file) => file.endsWith('.html'));

  if (files.has('_worker.js') || [...files].some((file) => file.startsWith('_worker.js/') || /^server\/.*\.m?js$/.test(file))) {
    problem('dist/: the build produced a server program. The site must be static');
  }
  if (!files.has('index.html')) problem('dist/index.html: is missing, so the site has no home page');

  const fileOf = (path) => {
    let name;
    try {
      name = decodeURIComponent(path).slice(1);
    } catch {
      return undefined;
    }
    return [name.endsWith('/') || !name ? `${name}index.html` : name, `${name}/index.html`].find((file) => files.has(file));
  };

  // Links
  const redirects = new Map();
  if (files.has('_redirects')) {
    for (const line of read('_redirects').split(/\r?\n/)) {
      const [from, to] = line.trim().split(/\s+/);
      if (from && !from.startsWith('#')) redirects.set(from, to);
    }
  }
  const pages = new Map(html.map((file) => [file, parse(read(file))]));
  const broken = (link, base) => {
    if (!URL.canParse(link, base)) return "isn't a valid address";
    const url = new URL(link, base);
    if (url.origin !== origin) return undefined;
    if (redirects.has(url.pathname)) return undefined;
    const file = fileOf(url.pathname);
    if (!file) return "doesn't exist";
    const id = decodeURIComponent(url.hash.slice(1));
    if (id && id !== 'top' && pages.has(file) && !pages.get(file).ids.has(id)) return `has no section "${id}"`;
    return undefined;
  };
  for (const [file, { links }] of pages) {
    const base = `${origin}/${file.replace(/index\.html$/, '')}`;
    for (const link of links) {
      const reason = broken(link, base);
      if (reason) problem(`Broken link in ${base.slice(origin.length)}: ${link} ${reason}`);
    }
  }
  for (const [from, to] of redirects) {
    if (!to) problem(`public/_redirects: ${from} has no new address`);
    else if (!/[:*]/.test(to.replace(/^https?:/, '')) && broken(to, `${origin}/`)) problem(`public/_redirects: ${from} leads to ${to}, which doesn't exist`);
    if (fileOf(from)) problem(`public/_redirects: ${from} is a page of the site, so redirecting it would hide the page`);
  }

  // Sitemap
  if (!files.has('sitemap-index.xml')) {
    problem('dist/sitemap-index.xml: the sitemap is missing. It comes from "sitemap()" in astro.config.mjs');
    return;
  }
  const locations = (file) => [...read(file).matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, link]) => decode(link));
  const listed = new Set();
  for (const part of locations('sitemap-index.xml')) {
    const file = part.startsWith(`${origin}/`) ? part.slice(origin.length + 1) : '';
    if (files.has(file)) for (const link of locations(file)) listed.add(link);
    else problem(`dist/sitemap-index.xml: lists ${part}, which doesn't exist`);
  }
  const ownFiles = new Set(filesIn('public').map((file) => file.replaceAll('\\', '/')));
  for (const [file, { noindex }] of pages) {
    // Not a page: a file published as it is, such as the one that proves to Google who owns the site.
    if (ownFiles.has(file)) continue;
    const address = encodeURI(`${origin}/${file.replace(/index\.html$/, '')}`);
    if (!noindex && !listed.delete(address)) problem(`Incomplete sitemap: ${address.slice(origin.length)} isn't in it`);
    if (noindex) listed.delete(address);
  }
  for (const link of listed) problem(`Sitemap: lists ${link}, which isn't a page of the site`);
}

const decode = (text) => text.replaceAll('&quot;', '"').replaceAll('&#34;', '"').replaceAll('&#39;', "'").replaceAll('&#38;', '&').replaceAll('&amp;', '&');

/** Links and section names of a page, read from its tags. */
function parse(source) {
  const links = new Set();
  const ids = new Set();
  let noindex = false;
  const visible = source.replace(/<!--[\s\S]*?-->/g, '').replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, '$1');
  for (const [tag] of visible.matchAll(/<[a-z](?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attributes = {};
    for (const [, name, , double, single, bare] of tag.matchAll(/\s([a-z:-]+)=("([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      attributes[name.toLowerCase()] = decode(double ?? single ?? bare ?? '');
    }
    for (const name of ['href', 'src', 'poster']) if (name in attributes) links.add(attributes[name].trim());
    for (const part of attributes.srcset?.split(/,\s+/) ?? []) links.add(part.trim().split(/\s/)[0]);
    if (/^og:(image|url)$/.test(attributes.property)) links.add(attributes.content);
    if (attributes.id) ids.add(attributes.id);
    if (attributes.name === 'robots' && /noindex/.test(attributes.content)) noindex = true;
  }
  return { links, ids, noindex };
}

// ----------------------------------------------------------------

const languages = checkSettings();
checkFolders();
if (languages.length > 0) checkContent(languages);
checkColors();
checkStaticSource();
if (live && problems.length === 0) for (const text of pendingSettings()) problem(text);
finish();

if (!existsSync('node_modules/astro')) {
  problem("The site's programs aren't installed. Run: npm ci");
  finish();
}
// Start from nothing, so a page removed since the last build can't hide a problem.
rmSync('dist', { recursive: true, force: true });
if (!run('Checking texts and code', 'node_modules/astro/bin/astro.mjs', 'check')) finish();
if (!run('Building the site', 'node_modules/astro/bin/astro.mjs', 'build')) finish();
checkBuilt();
finish();
console.log('\nThe check passed: the site is built in dist/.');
const pending = pendingSettings();
if (pending.length > 0) {
  console.log('\nBefore it goes live, change:');
  for (const text of pending) console.log(`- ${text}`);
}
