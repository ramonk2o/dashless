# Coding standards

`npm run check` enforces the structure. These rules cover what it can't see.

## Where things go

- **Texts:** posts in `src/content/posts/<post>/<language>.md` and pages in `src/content/pages/<page>/<language>.md`, with their images beside them.
- **Menus, buttons and other fixed words:** `src/i18n/<language>.json`, in every language. No visible text is written in the code.
- **Colors, fonts and spacing:** `src/layouts/theme.css`, and nowhere else.
- **Addresses:** the code takes every address from `src/i18n/index.ts`, never written by hand.
- **Settings:** the site's address, languages and contact are in `site.config.json`.
- **Old addresses:** when a published address changes, `public/_redirects` leads the old one to the new.

## How it's written

- Code, file names and comments are in English. Texts are in the site's languages.
- A page works without JavaScript. Use plain JavaScript only where an interaction needs it, with no interface framework.
- Every page can be used with the keyboard and a screen reader: real headings in order, links and buttons with a name, images with a description, readable contrast.
- Every page has its own title and description.
- Add a dependency only when the site can't do without it, with the owner's OK and its exact version. `package-lock.json` is committed.

## Changing the structure

A folder, a language rule or a piece of the stack changes only with the owner's OK. Record it in `docs/adr/`, as the next number (`0004-short-title.md`), with the context, the decision and its consequences, and change the lists at the top of `scripts/check.mjs` when the check has to accept it. A decision that is replaced keeps its file, with a line saying which one replaces it.
