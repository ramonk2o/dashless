# Site name

One sentence about the site.

This is a small static site with a blog, created and maintained through Claude with the dashless plugin. Its owner may not be an engineer: answer in their language, in plain words, and explain a technical term the first time it comes up.

## Stack

| Piece | What it's for |
|---|---|
| Astro | Turns the Markdown texts into static pages |
| Tailwind CSS | The look, from the values in `src/layouts/theme.css` |
| TypeScript | Finds mistakes in the site's code |
| GitHub, with GitHub Actions | Once connected, keeps every version, checks the site and publishes it |
| Cloudflare, with Wrangler | Once connected, hosts the site |

## How to work here

- The site is online once `git ls-remote origin main` shows a version. Until then, a change stays in this folder and nothing is pushed: the site is still being set up, and `/dashless:setup` continues that. Say so instead of improvising a way to publish.
- Once it's online, every change, however small, follows `docs/publishing.md`: read it before you start.
- `main` is what goes live: merging into it publishes. Nothing reaches it before the owner sees the change and gives an explicit OK.
- Posts have a skill of their own, `/dashless:blog`: it reviews a text, keeps drafts, publishes, edits, translates and takes posts off the site. It runs only when the owner calls it by name. Asked for a post without it, do the work by the rules here and say that it exists.
- `npm run dev` opens the site on the computer, and `npx astro dev stop` closes it.
- To check the whole site, update its format or add a language, the owner runs `/dashless:setup` in this folder.
- Run `npm run check` after every change. The change is done only when it passes.
- Keys, tokens and passwords never go in this folder.

## Skills from other plugins

Any skill can change this site. Where one disagrees with this file, `docs/publishing.md` or `CODING_STANDARDS.md`, these win. In particular, such a skill:

- makes one branch and one pull request per request, or per language of a post as `docs/publishing.md` says, and never commits on `main`;
- adds no test framework, tickets or specs for a site change;
- loads no fonts or files from other servers;
- leaves its reports outside this folder;
- never writes by hand what the site generates: the sitemap, `robots.txt`, and the title, canonical and language tags.

## Where each rule lives

| File | Holds | Read it before |
|---|---|---|
| `docs/publishing.md` | The way from a request to the live site, and how to undo a change | any change |
| `docs/site.md` | What the site is for, who reads it, its languages and pages | deciding what goes in it |
| `docs/writing-guide.md` | The voice and the writing rules | writing or changing a text |
| `CODING_STANDARDS.md` | Where each kind of code goes, which components exist and how code is written | changing anything besides texts |
| `docs/adr/` | Why the site is built this way | changing the structure or a piece of the stack |
| `.dashless/` | The number of the site's format | never edited by hand |
