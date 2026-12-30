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

- The site is online once `git ls-remote origin main` shows a version. Until then, push nothing: it's still being set up, and `/dashless:setup` continues that. Say so instead of improvising a way to publish.
- Once it's online, a change goes to its own branch and a pull request, a request to bring it into `main`. Merging it, on the owner's OK, publishes it: GitHub runs `npm run check -- --live` and sends the site to Cloudflare. A failed check leaves the live version as it was.
- `main` is what goes live. Nothing reaches it without the owner's explicit OK.
- `npm run dev` opens the site on the computer, and `npx astro dev stop` closes it.
- To check the whole site, update its format or add a language, the owner runs `/dashless:setup` in this folder.
- Run `npm run check` after every change. The change is done only when it passes.
- Keys, tokens and passwords never go in this folder.

## Where each rule lives

| File | Holds | Read it before |
|---|---|---|
| `docs/site.md` | What the site is for, who reads it, its languages and pages | deciding what goes in it |
| `docs/writing-guide.md` | The voice and the writing rules | writing or changing a text |
| `CODING_STANDARDS.md` | Where each kind of code goes and how it's written | changing anything besides texts |
| `docs/adr/` | Why the site is built this way | changing the structure or a piece of the stack |
| `.dashless/` | The number of the site's format | never edited by hand |
