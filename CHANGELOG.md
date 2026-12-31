# Changelog

All notable changes to this plugin are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html),
applied to how the skills behave.

## [Unreleased]

### Added
- The site format, number 1, and the template every site is copied from: a home page, pages and a blog in one or more languages, with a language switch, a neutral look, search and sharing tags, a sitemap and an RSS feed per language.
- Every site comes with the base of a design system: one file holds every color, font, space and corner, each named by its role, and a button and a card take their look from it, so they're the same on every page. The site's `CODING_STANDARDS.md` lists the components and says when a new one is justified. Only the colors inside a block of code stay as Astro brings them.
- The check stops a site with a color written outside that file, or a font that comes from another server, and names the file and the line. It leaves alone the colors of an image and what a text says about colors.
- One check for every site, `npm run check`: it stops a site with a misplaced folder or post, an unknown language, a missing required field, a broken link, an incomplete sitemap or anything that isn't static, and names the problem.
- setup: `/dashless:setup`, in an empty folder on a Mac, asks about the site, shows what each piece is for and, after your OK, installs what is missing, creates the site in its languages and opens it on the computer. It can stop at any point and continue later.
- setup: after your OK, puts the site live at a free `workers.dev` address, from a private repository in your own GitHub account. Each step you do yourself has a tutorial and a test, the key that publishes is stored only on GitHub, and nothing is published before you approve that version. It turns on GitHub's protection of `main` where your plan allows it, and otherwise says what stays unprotected.
- setup: in a site that already exists, `/dashless:setup` says what is out of place without changing anything. When the site's format is older than the plugin's, it shows what changes, updates a separate copy one number at a time, checks it and asks for your approval; what you changed in the texts, look or files is shown to you and never silently replaced. When the site's format is newer, it stops and asks you to update the plugin.
- setup: adds a translation language to a site, keeping every address it already has. Posts are translated afterwards, with `/dashless:blog`.
- blog: `/dashless:blog` takes a post from a text or an idea to the live site. It says what it would adjust, in spelling, formatting, meaning, facts and search basics, and changes nothing until you choose the corrected version or the text as you sent it. Then it shows the post on the computer and publishes it, with the day's date, after your OK. It runs only when you call it by name.
- blog: keeps each draft on GitHub, one per post and language, and lists them with title, language, last change and state. Publishing one takes no other with it.
- blog: in a site with more than one language, offers to translate a post once it's published. Each translation is a draft with its own OK.
- blog: opens a post or a draft in Claude Docs for you to edit, with its images, and brings it back when you say you finished. It shows what changed before asking to publish, marks the post as updated only when what it says changed, and offers to update the translations that fell behind. After a report, the corrected version can open there too, with the open questions as comments. Without Claude Docs, you edit in the conversation.
- blog: takes a post off the site, in every language, after showing what goes and the texts that link to it, and publishes the removal only after your OK. Its address then shows the site's "not found" page, or leads to the post you name in its place, and the links to it are fixed in the same change. It also discards a draft, after you confirm, saying that the text may not be recoverable.
- Every site's instructions name `/dashless:blog`, so Claude, asked for a post without it, follows the site's rules and says that it exists.
- Every site publishes itself when `main` changes, after passing the check. A site that fails it, or still has the template's settings, isn't published and the live one stays up.
- Every site has its own instructions: a short `CLAUDE.md`, `CODING_STANDARDS.md`, a site description, a writing guide and the decisions behind how it's built. The check stops a site that lacks one of them.
- Every site carries its publishing steps, in `docs/publishing.md`, and rules for skills from other plugins. Whichever skill changes the site shows you the change, asks for your OK, confirms that it's live and knows how to undo it.
- In a dashless site, Claude can't push straight to `main`, the live version: the push is stopped with an explanation of the approved way. Only the first push, to a repository that is still empty, goes ahead, after you confirm it. Other projects aren't affected. It prevents accidents and isn't a security barrier; the README says what it can't catch.
- In a dashless site, Claude Code asks you to confirm before Claude merges a pull request with `gh pr merge`, in any of its forms, saying that this publishes the change. A no leaves the site as it was. Other commands and other projects aren't affected.
