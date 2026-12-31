# A site that already exists

Check it, update its format or add a language. The site is the person's: what is live changes only on their OK, and what they wrote or chose is never replaced without being shown to them first.

## 1. The format's number

Before anything else, compare the number in the site's `.dashless/format.json` with the plugin's, in `${CLAUDE_PLUGIN_ROOT}/shared/template/.dashless/format.json`.

- **The site's is higher:** stop, changing and installing nothing. This site was updated by a newer dashless, and an older one could undo part of it. Ask the person to update the plugin, with `/plugin` in Claude Code or `claude plugin update dashless@dashless` in a terminal, restart Claude Code and run `/dashless:setup` again.
- **The file is missing or has no number:** don't guess one. Look for it in the site's history (`git log -- .dashless/format.json`) and, on the person's OK, bring it back. Without one there, say that you can't tell which format the site follows, and stop.
- **Otherwise:** go on.

Then step 3 of SKILL.md, for the programs, once in each run.

## 2. Where the site is

`git rev-parse --show-toplevel` must be this folder. If it fails or is another folder, the site has no history of its own and was never published: go to 3. Otherwise, `git ls-remote origin main`:

- **It shows a version:** the site is online. Run `git fetch origin`. The number that counts from here on is the live version's: `git show origin/main:.dashless/format.json`. If it's higher than the plugin's, stop as in 1. If it's higher than the folder's, the folder is only behind: say so and, on the person's OK and with nothing uncommitted, bring the live version in, with `git pull --ff-only` on `main` or `git merge origin/main` on another branch.
- **It prints nothing, or there is no `origin`:** the site was never published. The number that counts is `main`'s, when it has a commit: `git show main:.dashless/format.json`.
- **It fails:** nobody can tell. Look at the connection and at who is signed in (`live.md`, step 8, "The account" and "Git in this folder", without `git init`). If it still fails, make the report, say what you couldn't see, and change nothing.

## 3. What to do

- **An update or a new language that stopped halfway:** a branch `update-format` or `add-<language>` that isn't in `main` yet, or that is open now with changes not saved. Say what it holds: a change half made, or one that is ready and wasn't approved. An unfinished update goes on in `update.md`. For one that is ready, or a language other than the one asked for, the person chooses: go on with it, leave it for later or delete it.
- **The number is lower than the plugin's:** read `update.md`. A language comes after it, once the update is approved, and waits if it isn't.
- **The person asked for a language:** read `language.md`.
- **Otherwise:** the report or, when setup hasn't finished, the steps left in SKILL.md, which is also where the changes above lead then.

## The report

It only reports: fix nothing, even something small, and leave `git status` as it was.

1. `npm ci`, if `node_modules/` is missing or older than `package-lock.json`. Then `npm run check`.
2. `node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/format.mjs" compare` lists the structure files that aren't the template's. For each one, see what differs. With its reason in `docs/adr/`, it's an approved exception: it isn't out of place. Without one, it is.
3. `git status --short` and, for a site online, `git log --oneline origin/main..HEAD` and `HEAD..origin/main`: work not saved, not published, or not in this folder yet.
4. For a site online: whether the last publication ended well (`gh run list --branch main --limit 1`) and the public address answers 200.

Tell the person, in plain words, what is out of place, what it causes and how it would be fixed; or, in a sentence, that nothing is. Say which version you checked when it isn't the live one. Then what they can ask for: a fix, which goes the way below, on a branch named after it, or a new language. A publication that failed at "Publish to Cloudflare" needs no branch: with their OK, fix it as in `live.md`, step 11, "Follow it".

If the site was never published, offer to put it live. On a yes, write `.dashless/setup.json` with `{ "answers": {}, "done": ["files", "texts"] }` and continue as SKILL.md says (Progress).

## On a branch

Every change is made on a branch, a separate copy of the work, so the way back is always there.

**Online:** follow the site's `docs/publishing.md`, step 1. If the site lacks that file, use the one in `${CLAUDE_PLUGIN_ROOT}/shared/template/docs/` and offer to bring it back.

**Never published:**

1. **Work not saved** (`git status --short`).
   - **On `main`:** it's part of the site as they have it, so it's saved on `main`. Without a history of its own, `git init -b main` first. Then `git add -A`, read `git status --short` for anything that isn't the site's or holds a password or key, and:

     ```
     git -c user.name=dashless -c user.email=dashless@localhost commit -m "The site before the change"
     ```

     Tell the person that it stays on this computer.
   - **On another branch:** what an interrupted step left on this change's own branch is part of it: go on from it. For anything else, show the person what it is. They choose: save it on a branch of its own, with a commit, or stop here. Never discard it, set it aside with `git stash` or let it into this change.
2. **Who signs the commits:** when `git config --local user.email` is empty, every commit and merge takes the same two `-c`, because the computer's own setting may hold the person's private email.
3. **The branch,** remembering which one the person was on: `git switch -c <branch> main`.

**A branch that already exists,** in both: continue on it and, once the interrupted step is saved, merge `origin/main`, or `main` for a site never published, into it. Only when nothing on it is unsaved and `git merge-base --is-ancestor <branch> <origin/main or main>` succeeds is there nothing to continue: switch to `main`, delete it with `git branch -d` and create it again.

## The approval

**Online:** the site's `docs/publishing.md`, steps 3 to 7. If the publication fails at "Publish to Cloudflare", fix it as in `live.md`, step 11, "Follow it".

**Never published:**

1. With `npm run check` passing and everything committed, open the site on the computer (`npm run dev`) and show the person what changed, from `git diff main...HEAD`: in plain words, and in full for anything in their texts and look.
2. Ask whether to approve. Wait for an explicit OK given after seeing the changes.
3. **On the OK:** `git switch main`, `git merge --no-ff <branch>` and `git branch -d <branch>`. Say that the site is still only on this computer. To go back later, `git revert -m 1 <merge commit>`, on a branch, by this same way.

**On a no,** in both: `main` stays as it was and the branch is kept, so running setup again continues from it. Delete it only if the person asks.

**Last,** in both and whatever the answer: "When you finish" in the site's `docs/publishing.md`.
