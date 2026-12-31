---
name: setup
description: Creates your website on this Mac and puts it live, step by step, or continues a setup that stopped. In a site that already exists, checks it, updates its format and adds languages.
disable-model-invocation: true
---

# Setup

Takes an empty folder to a small website with a blog, first on this Mac, then live at a free Cloudflare address, published from the person's own GitHub account. In a site that already exists, it checks the site, updates its format or adds a language.

The person may not be an engineer. Answer in their language, in plain words, explain each technical term the first time it comes up, and do everything you can yourself. Passwords, keys and tokens are typed only by the person, in the window or page that needs them: never ask for one or pass it in a command.

A step is done when its test passes, not when a command ends or the person says so. When a test fails, find the cause and fix it before the next step.

## Where to start

Run the computer test, which changes nothing:

```
sh "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/computer.sh"
```

If it says this isn't a Mac, say that setup works only on a Mac for now, and stop.

Then look at the open folder, hidden files included:

| It has | Do |
|---|---|
| `.dashless/setup.json` without `protection` in `done` | Setup hasn't finished. Continue (Progress, below) |
| `.dashless/`, otherwise | The folder already has a site. Read `references/existing.md` and follow it instead of the steps below |
| Nothing, or only hidden files | Start at step 1 |
| Anything else | Touch nothing. Ask the person to open a new, empty folder in Claude and run `/dashless:setup` there |

## Progress

`.dashless/setup.json` lets setup stop at any point and continue later:

```json
{
  "answers": {
    "languages": ["en"],
    "name": "",
    "purpose": "",
    "pages": [{ "name": "", "about": "", "addresses": { "en": "" } }],
    "contact": { "email": "", "whatsapp": "" },
    "tone": ""
  },
  "done": []
}
```

- It's written as soon as the person gives the OK of step 2, so the file existing means the answers are approved.
- `done` receives `files`, `texts` and `open` (steps 4 to 6), then `repository`, `address`, `token`, `live` and `protection` (steps 8 to 12), each when its test passes.
- It never holds a password, key or token, nor what is installed on the computer: that is tested in every run. It isn't sent to GitHub.

To continue, with `files` in `done`, first follow `references/existing.md`, 1 to 3: an update that is pending or stopped halfway, or a language the person asks for, comes before the steps left. While `texts` isn't in `done`, a new language only joins the answers.

Then say in a sentence what is ready and what comes next. Run step 3, which is never skipped, saying what it will install and asking first, and the steps that aren't in `done`, in order. Once `texts` is in `done`, the site's files count, not the answers: the person may have changed them since. With `open` in `done` and `repository` not, repeat step 6 and go on to step 7. With `live` in `done`, the site is online: once the steps left are finished, repeat the test of step 11, so the person sees that it works.

## 1. Ask about the site

Skip what the person already said. First the languages, on their own:
- the main language, then the languages it will be translated into, if any.

Read `${CLAUDE_PLUGIN_ROOT}/shared/site-format.md`, then show the addresses the answer gives, for the home page, a page, the blog and a post in each language, with `your-site` in place of the domain. Say that changing the main language later changes the site's addresses, so links and search results that point to them stop working.

Then, in one message:
- the site's name;
- what it's for, and for whom;
- the first pages, besides the home page and the blog, and what each one should say;
- the contact it shows: an email, a WhatsApp number with country code, both or none;
- the tone of voice, with two or three short examples to choose from, which also settle how it addresses the reader (`tu` or `você`, `tú` or `usted`).

Ask again for what the site can't do without: its name, the number or address of a chosen contact, and at least one fact about each page's own subject. The name stays the same in every language, unless the person says otherwise.

The look starts neutral and can change later.

## 2. Show the plan and wait for the OK

Show in one message:
- the answers, as you understood them, with the address of each page in each language and how the texts address the reader;
- the stack, the set of programs and services behind the site, one line each with what it's for:

| Piece | What it's for |
|---|---|
| Astro | Turns the texts into the site's pages |
| Tailwind CSS | The look: colors, fonts and spacing |
| TypeScript | Finds mistakes in the site's code |
| Node.js | Runs these programs on the computer |
| Git | Keeps the history of every change |
| GitHub, with GitHub CLI and GitHub Actions | Keeps the site's private copy online, checks it and publishes it. GitHub CLI is the program that talks to it |
| Cloudflare, with Wrangler | Hosts the site. Wrangler is the program that talks to it |

- from the computer test, which programs are already installed and will be skipped, and which will be installed or updated, saying that macOS may ask for the Mac's password. An update applies to everything on the computer that uses the program;
- the folder where the site will be created, and that this OK covers only the site on this computer: accounts and going live come later, with an OK of their own.

Before an explicit OK, create and install nothing, not even `.dashless/`. A reply that changes something isn't the OK: show what changed and ask again. On the OK, write `.dashless/setup.json`.

## 3. Prepare the Mac

Run the computer test again. When every line says `ok`, go on. Otherwise read `references/install.md` and install what is `old` or `missing`, one program at a time. If the person hasn't approved installing it in this conversation, ask first.

**Test:** the computer test ends with `Everything is ready`. A `Use:` line gives the start for every later command, because some program is outside this session's path.

## 4. Copy the site (`files`)

In the project's folder:

```
cp -R "${CLAUDE_PLUGIN_ROOT}/shared/template/." .
```

If a previous run stopped here, copy again: nothing in the site has been changed yet.

**Test:** this prints nothing.

```
diff -rq "${CLAUDE_PLUGIN_ROOT}/shared/template" . | grep -v '^Only in \.'
```

## 5. Write the settings and texts (`texts`)

Follow `${CLAUDE_PLUGIN_ROOT}/shared/site-format.md`, Languages and addresses, "To start a site". If a previous run stopped here, finish what is missing and keep every sentence already written, even one the answers don't mention: the person may have added it. Ask about a doubtful one in step 7. From the answers:
- **`site.config.json`:** `languages` and `contact`, with `""` for a contact the person didn't choose. `url` keeps the template's value until the site has an address.
- **`wrangler.json`:** `name`, the site's name in lowercase letters, numbers and hyphens.
- **`src/i18n/`:** one file per language, with everything translated and the menu leading to the pages that exist.
- **`src/content/pages/`:** the home page and each first page, in every language. The folder takes the page's name in the main language; the other languages give theirs in `address`. Delete a sample page the person didn't ask for.
- **`src/content/posts/welcome/`:** delete it.
- **`CLAUDE.md`:** the name and the sentence at the top. Keep the rest.
- **`docs/site.md` and `docs/writing-guide.md`:** fill in every section in the person's language, headings included, because they're for the person to read and correct.

`CODING_STANDARDS.md`, `docs/publishing.md` and `docs/adr/` stay as copied.

Write the pages as short, finished texts in the chosen tone. Use only facts the person gave: with few of them, a page is two or three sentences. List what is missing for them at the end, instead of inventing it or leaving a gap on the page.

**Test:** read each file above again: it's complete, and nothing in it contradicts the answers. Then this, which looks for the template's samples, prints nothing, or only sentences that are really the site's:

```
grep -rnE "Site name|One sentence about the site|One or two sentences that say|Say here|Tell the story|hello@example" CLAUDE.md docs src site.config.json
```

## 6. Open the site (`open`)

1. `npm ci`.
2. `npm run check`. Fix what it names and run it again until it passes. That `url` is still the template's is expected; nothing else may be listed.
3. `npm run dev`. Request the home page, the blog and each page in every language: each one answers 200 and shows its title.
4. Open the home page for the person, in the session's own browser or, without one, with `open <address>`.

**Test:** the check passes and every address answers as above.

## 7. Show it and ask about going live

Tell the person:
- that the site is ready on this computer, at which address, and that nobody else can see it yet;
- its pages, in each language, and what is missing from the texts;
- where their choices are written: `docs/site.md` and `docs/writing-guide.md`;
- that they can ask for changes to the texts now. Leave the site open while they look, and close it with `npx astro dev stop` when they finish.

Then ask whether to put it live now, saying what that involves:
- an account on GitHub and one on Cloudflare, both free and in their name, created or signed in to by them, with a tutorial for each part;
- a private repository, the site's folder on GitHub, which only they see;
- a key that lets GitHub publish on Cloudflare, stored only on GitHub;
- a free address ending in `workers.dev`, whose middle part they choose. A domain of their own isn't available in this version of dashless;
- that they still see and approve the version before it's published;
- where their GitHub plan allows it, GitHub's own protection of `main`, the live version: from then on, nobody changes it without passing the check, not even them.

Wait for an explicit OK, given after hearing this: having asked for the site to go live isn't it. Without one, stop here: the site stays on the computer, and `/dashless:setup` in this folder continues from this point.

## 8 to 12. Put it live

Read `references/live.md` and follow it: GitHub, Cloudflare and the address, the token, the first publication and the protection of `main`.

## 13. Finish

Read the protection again, as in the test of step 12. Then tell the person the public address, what protects the live version and what doesn't, and how it changes from now on: they ask Claude, or call `/dashless:blog` for a post, see the result, and it goes live only after their OK, which Claude Code asks them to confirm once more, in English, before each publication.
