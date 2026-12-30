# Updating the format

The site's number is lower than the plugin's. The update goes one number at a time, in order, all on the branch `update-format`, and reaches the person as one change to approve. `<n>` is each number after the site's, up to the plugin's.

**The files:** `U="${CLAUDE_PLUGIN_ROOT}/skills/setup/updates"` holds one folder per number, and `F="${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/format.mjs"` applies them.

1. **The branch.** Prepare it (`existing.md`, On a branch).
2. **How the site is now.** `npm ci`, then `npm run check`. Tell the person about a problem that is already there, so it isn't taken for the update's. It's fixed on this branch, with their OK, before the first step. When going on with an interrupted update, skip this: the check fails until the step is finished.
3. **Show the changes.** Read every `$U/<n>/steps.md` and run `node "$F" show`, which changes nothing. Tell the person, in plain words, what each number changes and why, and which of their files it touches. For each file of theirs that is merged or left to settle, and each text or look that "By hand" changes, show what is there now and what it would become. Wait for their OK to those; a no is a no to the update (`existing.md`, The approval). When nothing of theirs is touched, go on without asking: it's all on the branch.
4. **Apply each number,** finishing one before starting the next:
   1. `node "$F" apply <n>`. If this step was interrupted, run it again.
   2. Settle by hand each file it left alone. Compare it with `$U/<n>/before/` and `$U/<n>/after/`, keep what the site changed and add what the format needs. When both don't fit, show the person the two and let them choose. For `package-lock.json`, run `npm install` once `package.json` is settled.
   3. Do what `steps.md` says in "By hand". A new text goes in every language of the site, in the voice of `docs/writing-guide.md`.
   4. Look at every exception recorded in `docs/adr/`: it's still in place, in `check.mjs` too. If the new format doesn't allow one, the person decides.
   5. Set the number in `.dashless/format.json` to `<n>`, then `npm ci` and `npm run check`.
   6. When the check passes: `git add -A` and `git commit -m "Update the site to format <n>"`.
5. **The approval** (`existing.md`). Besides what changed, say what was kept of theirs. On a no, say that the site keeps working as it is, and that dashless will offer the update again. A setup that hasn't finished stops there, because the steps left are for the plugin's format: say that going live waits for the update.

**Test:** `.dashless/format.json` has the plugin's number, the check passes, and `node "$F" compare` lists only the approved exceptions.
