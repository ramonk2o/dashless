# Site format

**Format number: 1**

Every dashless site has the structure below. `shared/template/` is a complete, neutral site that follows it. A new site is a copy of the template, hidden files included, never a generated one. Paths here are relative to the site's folder.

## Structure

| Path | Holds |
|---|---|
| `src/content/posts/<post>/<language>.md` | A post, one file per language, with its images beside it |
| `src/content/pages/<page>/<language>.md` | A page, in the same way. `home` is the home page |
| `src/i18n/<language>.json` | The site's name and description, the menu, the buttons and the blog's title in that language |
| `src/i18n/index.ts` | Languages, addresses and links between translations. Every address in the code comes from it |
| `src/components/` | Pieces of page: button, card, header, footer, language switch, post list. `CODING_STANDARDS.md` lists what each is for |
| `src/layouts/` | `Base.astro`, the frame of every page and its search and sharing tags; `theme.css`, the only place for colors, fonts, spacing and corners, each named by its role. Only the colors inside a block of code come from Astro |
| `src/pages/` | The site's addresses. `[...language]/` serves every language with the same files |
| `src/content.config.ts` | The fields of posts, pages and `src/i18n/` files |
| `public/` | Files published as they are. `_redirects` leads old addresses to new ones, one per line: `/old/ /new/ 301` |
| `CLAUDE.md` | What the site is, its stack, how to work in it and where each rule lives. Short |
| `CODING_STANDARDS.md` | How the site's code is written, and its components |
| `docs/` | `site.md`, the site description; `writing-guide.md`; `publishing.md`, the way from a request to the live site, the same in every site; `adr/`, one numbered file per decision about how the site is built. Not published |
| `.dashless/format.json` | The number of the format the site follows. `.dashless/` also holds setup's progress and tutorials, which stay on the computer |
| `site.config.json` | The site's address, languages and contact |
| `wrangler.json` | What Cloudflare publishes. `name` is the site's name there |
| `scripts/` | `check.mjs`, the check, and `check-look.mjs`, its part for colors and fonts |
| `.github/workflows/publish.yml` | What GitHub runs: the check, on every pull request and on `main`, and then, only on `main`, the publication on Cloudflare |

A site with one language has the same structure.

## Settings

`site.config.json`:
- `url`: the public address, `https://` and the domain alone. Canonical addresses, the sitemap and the RSS feed use it, so a wrong one misleads search engines. At a free Cloudflare address it's `https://<name>.<account's part>.workers.dev`, with `name` from `wrangler.json`, and the check compares them.
- `languages`: lowercase codes, such as `en` or `pt-br`. The first is the main language.
- `contact.email`, and `contact.whatsapp` with country code and digits only. `""` hides one.

## Languages and addresses

- The main language has no prefix (`/blog/<post>/`); the others do (`/en/blog/<post>/`). Changing the main language changes the site's addresses.
- The last part of an address is the folder's name, or the text's `address` field when it has one, in any language, the main one included: `about/pt-br.md` with `address: sobre` is `/pt-br/sobre/`, or `/sobre/` where `pt-br` is the main language. The home page has no `address`.
- Links in a text are written as addresses: `/blog/<post>/`, with the prefix when there is one.
- Each language needs `src/i18n/<language>.json` and `src/content/pages/home/<language>.md`. Every other page, and every post, may exist in only some languages: it then appears only in those, and the language switch leads to the home page of the others. With one language there is no switch.
- In a menu, `page` is the page's folder name (`about`, whatever its address), or `blog` for the post list. The check fails on a menu that leads to a page with no text in its language.
- To start a site, change every setting above and `name` in `wrangler.json`, which must be unique in the Cloudflare account: a deploy replaces whatever has the same name there. Keep an `en` file only if English is one of its languages: rename or copy the template's `en` files to each language's code, translate them and set `languages`. The template's texts, the post `welcome` included, are samples to replace or delete, and so are the name and the sentence at the top of `CLAUDE.md`, `docs/site.md` and the first sections of `docs/writing-guide.md`.
- To add a language later, add it at the end of `languages` with its two files.

## Fields

Between two lines of `---` at the top of each text. An unknown field stops the build, as a missing required one does.

| Field | Posts | Pages |
|---|---|---|
| `title`, `description` | required | required |
| `date` (`2026-01-31`) | required | — |
| `updated` (a date) | optional | — |
| `image` (`cover.jpg`, a file beside the text), with `imageAlt` saying what it shows. It appears at the top of the post and when the post is shared | optional | — |
| `address` (`my-post`, without slashes) | optional | optional |

The images beside a text are `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif` or `.svg`.

A post has no draft field: what isn't on `main` isn't published.

## Commands

- `npm ci` installs the exact versions in `package-lock.json`.
- `npm run dev` opens the site on the computer. When Claude runs it, it stays on in the background until `npx astro dev stop`.
- `npm run check` is the one check, the same on the computer and before a deploy. It covers folders, loose texts, languages, required fields, colors outside `theme.css`, fonts from other servers, static output, links between the site's own pages, redirects and the sitemap. It names each problem and exits with 1, or leaves the site built in `dist/`. A passing check still lists the template's settings that must change before the site goes live. `npm run check -- --live`, which GitHub runs before publishing, fails on them. Links to other sites aren't checked.

The sitemap is built with the site, as `sitemap-index.xml`, and never edited. `/sitemap.xml` leads to it.

The check of colors and fonts reads the site's code, the tags inside a text, and what `public/` publishes as pages or styles. It leaves alone images, `src/i18n/`, and what a text says or shows as a sample of code.

An approved exception changes the lists at the top of `check.mjs`, with its reason in `docs/adr/`.
