# Updates between formats

For whoever changes the plugin. Each folder here is named after a format number and takes a site from the number before it: `2/` takes format 1 to 2. A site several numbers behind goes through each folder in order, so a released folder stays as it was. Format 1 is the first, so there is no folder yet.

The number goes up when the site's structure changes, and with any other change to `shared/template/` that existing sites need: with the same number, setup only reports what differs.

## To change the format

1. Change `shared/template/` and `shared/site-format.md`, and raise the number in both: `shared/template/.dashless/format.json` and "Format number".
2. Create `<number>/` with:

| File | Holds |
|---|---|
| `steps.md` | Always. `## What changes`: what the person gains or notices, in plain words. `## By hand`: what the files below can't do, such as a new text in every language of the site; "Nothing" when there is nothing |
| `before/` | The files the update changes or removes, as they were in the previous format, under the same paths |
| `after/` | The same files as they are now, and the new ones. A file only in `before/` is removed from the site |
| `moves.json` | Files or folders that change place: `{ "old/path": "new/path" }`. They move before the rest, so `before/` and `after/` use the new path |

3. Leave out of `before/` and `after/` the number itself, which setup raises, and what each site has its own version of: texts, `src/i18n/*.json`, `site.config.json` and `wrangler.json`. Their changes go in "By hand".
4. Run `python3 tests/format_updates.py`. It fails when a number has no folder or the last version of a file here isn't the template's.

With `before/`, `skills/setup/scripts/format.mjs` tells a file nobody touched, which it replaces, from one the site changed, which it merges or leaves for the person to decide.
