# Changelog

All notable changes to this plugin are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html),
applied to how the skills behave.

## [Unreleased]

### Added
- The site format, number 1, and the template every site is copied from: a home page, pages and a blog in one or more languages, with a language switch, a neutral look, search and sharing tags, a sitemap and an RSS feed per language.
- One check for every site, `npm run check`: it stops a site with a misplaced folder or post, an unknown language, a missing required field, a broken link, an incomplete sitemap or anything that isn't static, and names the problem.
- setup: `/dashless:setup`, in an empty folder on a Mac, asks about the site, shows what each piece is for and, after your OK, installs what is missing, creates the site in its languages and opens it on the computer. It can stop at any point and continue later. It doesn't put the site live yet.
- Every site has its own instructions: a short `CLAUDE.md`, `CODING_STANDARDS.md`, a site description, a writing guide and the decisions behind how it's built. The check stops a site that lacks one of them.
- In a dashless site, Claude can't push straight to `main`, the live version: the push is stopped with an explanation of the approved way. Only the first push, to a repository that is still empty, goes ahead, after you confirm it. Other projects aren't affected. It prevents accidents and isn't a security barrier; the README says what it can't catch.
