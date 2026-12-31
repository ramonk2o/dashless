# Adding a language

Adds a translation to a site in the plugin's current format. Every address the site already has stays the same. Read `${CLAUDE_PLUGIN_ROOT}/shared/site-format.md`, Languages and addresses, first.

Changing the main language isn't offered, nor is reordering `languages`: every address would change, and links and search results that point to the site would stop working. If the person asks for it, say so and offer the language as a translation.

1. **Ask** which language, and how it addresses the reader (`tu` or `você`, `tú` or `usted`) when it has more than one way. Show the addresses it gives, for the home page, a page and the blog. Say what will be translated: the menu, the buttons and every page. Posts stay in the languages they have, so the blog starts empty in the new one: once it's live, `/dashless:blog` translates the posts they choose.

   If a page's address is the language's own code, such as `/it/`, use a longer code (`it-it`): the page's address doesn't change.
2. **The addresses of now.** Prepare the branch `add-<language>` (`existing.md`, On a branch), then, before changing a file, `npm ci`, `npm run check` and:

   ```
   list() { find dist -type f ! -path 'dist/_astro/*' | sort; }
   list > "$(git rev-parse --git-dir)/addresses-before"
   ```

   If the check fails here, the problem is already in the site: fix it first, with the person's OK. To continue a branch that already has changes and no such list, build it from `main` before going on.
3. **Write the language:**
   - **`site.config.json`:** the code, at the end of `languages`.
   - **`src/i18n/<language>.json`:** everything translated from the main language's file. The menu leads to the same pages.
   - **`src/content/pages/<page>/<language>.md`:** every page, with its own `address` where the folder's name isn't a word of the language, and the links inside it with the language's prefix. Translate what is there, adding no fact.
   - **`docs/site.md` and `docs/writing-guide.md`:** the new language in their sections on languages. Change nothing else in them.
4. **Check:** `npm run check`, then this prints nothing, which means that no address was lost:

   ```
   list() { find dist -type f ! -path 'dist/_astro/*' | sort; }
   list | comm -23 "$(git rev-parse --git-dir)/addresses-before" -
   ```

   Commit with `git add -A` and `git commit -m "Add <language>"`. In `git show --stat`, only `site.config.json` and the two files in `docs/` existed before: everything else is new.
5. **The approval** (`existing.md`). Once the language is live, if they asked for posts too, remind them to call `/dashless:blog` for that. Show each new page, and that the language switch now appears. Offer the text for the person, or someone who speaks the language, to read before the OK.

**Test:** the check passes, no address was lost, and every page of the new language answers 200 with its title.
