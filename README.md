# dashless

A Claude Code plugin that lets someone who isn't an engineer create and maintain a small website with a blog entirely through Claude. You ask for posts and changes, review them, and approve what goes live.

It's meant for small sites that must be light, fast, cheap and easy to maintain. It leaves out sites that need a CMS, a database or a back-end.

> **Status:** in development, with no version released yet. `setup` creates a site and puts it live, at a free Cloudflare address, and keeps it up to date. `blog` publishes, edits and removes its posts.

## Skills

| Skill | What it does | State |
|---|---|---|
| `setup` | Prepares the Mac, asks about the site, creates it on the computer and, after your OK, puts it live from your own GitHub and Cloudflare accounts. In a site that already exists, it reports what is out of place, updates the site's format and adds translation languages, always on a separate copy that you approve. Only its command starts it: `/dashless:setup`, in an empty folder or in a site's | Ready |
| `blog` | Takes a post from a text or an idea to the live site: says what it would adjust without changing it, keeps drafts on GitHub, shows the post on the computer, publishes it after your OK and offers its translations. It also opens a post in Claude Docs for you to edit, brings it back and shows what changed. And it takes a post off the site, or discards a draft, after showing what goes. It runs only when you call it: `/dashless:blog` | Ready |
| `design` | Changes the look, pages and menus | Planned |
| `seo` | Connects Google Analytics and Google Search Console and checks the site's search files | Planned |

## How sites work

Content is Markdown in a GitHub repository. Astro turns it into static pages, and GitHub Actions checks the site and publishes it to Cloudflare. A site that fails the check isn't published, and the live one stays up. Every site is a copy of the same [template](shared/template), follows the same [structure](shared/site-format.md) and can have several languages. One command, `npm run check`, finds what is wrong with a site before it's published.

Each site also carries its own [publishing steps](shared/template/docs/publishing.md) and rules, so any skill, from this plugin or another, or Claude without one, is told to show you the change and wait for your OK before publishing it.

## Protection of main

`main` is the version of a site that is live. In a dashless site, recognized by its `.dashless/` folder, the plugin stops Claude when a command would push straight to `main`, and explains the approved way: push to another branch, open a pull request, and merge it after your OK. Other branches, tags and every other project aren't affected.

`main` has to reach a new repository once. While the online repository is empty, Claude Code asks you to confirm that push; after it, pushes straight to `main` are blocked.

Merging a pull request publishes too, so before Claude runs `gh pr merge` in a site, Claude Code asks you to confirm, saying in English that this publishes the change. A no leaves the site as it was. It asks at every merge, because merging is the approved way.

Where your GitHub plan allows it, `setup` also turns on GitHub's own protection of `main`. For a private repository that takes a paid plan; without it, `setup` says what stays unprotected.

The plugin's block and its question prevent accidents. They aren't a security barrier, and they can't catch:
- pushes and merges made outside Claude Code, such as in a terminal window, in another program or on GitHub's website;
- disguised commands: a push or a merge inside a script, a Git or GitHub CLI shortcut (alias) or another program, or a change made through GitHub's API;
- a merge you approve by mistake: the question only makes sure you see it;
- anything, if the plugin is turned off or its check can't run.

## Install

Once the first version is released, in Claude Code:

```
/plugin marketplace add ramonk2o/dashless
/plugin install dashless@dashless
```

## How it's built

The rules every skill follows are in [docs/principles.md](docs/principles.md). The plan and what comes next are in the [issues](https://github.com/ramonk2o/dashless/issues), starting from the [spec](https://github.com/ramonk2o/dashless/issues/1). The plugin is maintained with [sensei](https://github.com/ramonk2o/sensei).

## Contributing

Open an issue saying what you asked, what happened and what you expected.

## License

[MIT](LICENSE)
