# dashless

A Claude Code plugin that lets someone who isn't an engineer create and maintain a small website with a blog entirely through Claude. You ask for posts and changes, review them, and approve what goes live.

It's meant for small sites that must be light, fast, cheap and easy to maintain. It leaves out sites that need a CMS, a database or a back-end.

> **Status:** in development, with no version released yet. `setup` already creates a site on the computer; it doesn't put it live yet.

## Skills

| Skill | What it does | State |
|---|---|---|
| `setup` | Prepares the Mac, asks about the site and creates it on the computer. Only its command starts it: `/dashless:setup`, in an empty folder | Ready |
| `setup`, next | Prepares the accounts, puts the site live and keeps its format up to date | Planned |
| `blog` | Creates, edits and reviews posts | Planned |
| `site` | Creates and changes pages, navigation and visual identity | Planned |
| `publish` | Shows what will go live, asks for approval and publishes it | Planned |
| `seo` | Connects Google Analytics and Google Search Console and checks the site's search files | Planned |

## How sites work

Content is Markdown in a GitHub repository. Astro turns it into static pages, and GitHub Actions will check the site and publish it to Cloudflare. Every site is a copy of the same [template](shared/template), follows the same [structure](shared/site-format.md) and can have several languages. One command, `npm run check`, finds what is wrong with a site before it's published.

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
