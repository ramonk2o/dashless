# Coding standards

`npm run check` enforces the structure, and that colors and fonts stay in their place. These rules also cover what it can't see.

## Where things go

- **Texts:** posts in `src/content/posts/<post>/<language>.md` and pages in `src/content/pages/<page>/<language>.md`, with their images beside them.
- **Menus, buttons and other fixed words:** `src/i18n/<language>.json`, in every language. No visible text is written in the code.
- **Colors, fonts, spacing and corners:** `src/layouts/theme.css`, and nowhere else. Each value is named by its role, and the code uses the name (`bg-accent`, `mt-stack`, `rounded-card`), never Tailwind's own sizes (`mt-4`, `text-sm`, `rounded-lg`) or a measure (`p-[13px]`). The check finds a color or a font out of place, but not a space, a corner or a text size. When no role fits, add one there, with a comment saying what it's for.
- **The colors inside a block of code:** Astro's own, so they don't follow `theme.css`.
- **An image's own colors:** in the image's file, such as `public/favicon.svg`. A drawing written in the code takes `currentColor` or a color of `theme.css`.
- **Fonts:** a font's file is kept in `public/fonts/` and named in `theme.css` with `@font-face`. None comes from another server.
- **Addresses:** the code takes every address from `src/i18n/index.ts`, never written by hand.
- **Settings:** the site's address, languages and contact are in `site.config.json`.
- **Old addresses:** when a published address changes, `public/_redirects` leads the old one to the new.

## Components

What appears on more than one page is a component, in `src/components/`. Read this list before creating one:

| Component | What it's for |
|---|---|
| `Button.astro` | The site's one button. `<Button href="...">` goes to an address; `<Button>` does something on the page |
| `Card.astro` | A box that sets one thing apart, such as an item of a list. `as` picks the element: `<Card as="li">` |
| `PostList.astro` | Posts, each in a card |
| `Header.astro`, `Footer.astro`, `LanguageSwitch.astro` | The parts every page has. `src/layouts/Base.astro` places them |

- **Reuse before creating.** A difference in text, address or element is a property of the component that exists, and so is a variation of its look.
- **Create one** only when nothing in the list does the job, even with a new property, and either it appears in two places or it does something of its own that would clutter the page. Otherwise, write it in the page.
- A component takes every color, font, space and corner from `theme.css`, works with the keyboard and a screen reader, and types its properties. `class` only places it (`<Button class="mt-stack">`), never changes how it looks.
- A link goes to an address and a button does something: use the element that says so, whatever it looks like.
- Add a new component to this list in the same change.

## How it's written

- Code, file names and comments are in English. Texts are in the site's languages.
- A page works without JavaScript. Use plain JavaScript only where an interaction needs it, with no interface framework.
- Every page can be used with the keyboard and a screen reader: real headings in order, links and buttons with a name, images with a description, readable contrast.
- Every page has its own title and description.
- The code passes TypeScript's strictest rules (`tsconfig.json`). Fix what they find instead of silencing it with `any` or `@ts-ignore`.
- Add a dependency only when the site can't do without it, with the owner's OK and its exact version. `package-lock.json` is committed.

## Changing the structure

A folder, a language rule or a piece of the stack changes only with the owner's OK. Record it in `docs/adr/`, as the next number (`0004-short-title.md`), with the context, the decision and its consequences, and change the lists at the top of `scripts/check.mjs` when the check has to accept it. A file that must have colors of its own, also with the owner's OK and a record, goes in `OWN_COLORS` there. A decision that is replaced keeps its file, with a line saying which one replaces it.
