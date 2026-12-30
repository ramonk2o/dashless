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

Tell the person, in plain words, what is out of place, what it causes and how it would be fixed; or, in a sentence, that nothing is. Say which version you checked when it isn't the live one. Then what they can ask for: a fix, which goes the way below, on a branch named after it, or a new language.

If the site was never published, offer to put it live. On a yes, write `.dashless/setup.json` with `{ "answers": {}, "done": ["files", "texts"] }` and continue as SKILL.md says (Progress).

## On a branch

Every change is made on a branch, a separate copy of the work, so the way back is always there. First:

1. **Work not saved** (`git status --short`), except what an interrupted step left on this same branch.
   - **Online, or never published with a branch other than `main` open:** show the person what it is. They choose: save it on a branch of its own, with a commit, which keeps it out of this change, or stop here. Never discard it, set it aside with `git stash` or let it into this change. Commits that exist only on this computer's `main` (`git log origin/main..main`) get the same choice: `git branch <name> main` keeps them and, once that branch exists, `git switch main` and `git reset --keep origin/main` bring `main` back to the live version.
   - **Never published, on `main`:** it's part of the site as they have it, so it's saved on `main`. Without a history of its own, `git init -b main` first. Then `git add -A`, read `git status --short` for anything that isn't the site's or holds a password or key, and:

     ```
     git -c user.name=dashless -c user.email=dashless@localhost commit -m "The site before the change"
     ```

     Tell the person that it stays on this computer.
2. **Who signs the commits,** when `git config --local user.email` is empty, because the computer's own setting may hold the person's private email: for a site online, set it as in `live.md`, step 8, "Git in this folder", without `git init`; for one never published, every commit and merge takes the same two `-c`.
3. **The branch,** remembering which one the person was on: `git switch --no-track -c <branch> origin/main`, or from `main` when the site was never published. If it already exists, continue on it, and once the interrupted step is saved, merge `origin/main`, or `main`, into it. Only when nothing on it is unsaved and `git merge-base --is-ancestor <branch> <origin/main or main>` succeeds is there nothing to continue: switch to `main`, delete it with `git branch -d` and create it again.

## The approval

1. With `npm run check` passing and everything committed, open the site on the computer (`npm run dev`) and show the person what changed, from `git diff main...HEAD` (`origin/main...HEAD` for a site online): in plain words, and in full for anything in their texts and look.
2. **Online:** push the branch, open the pull request, a request to bring it into `main`, and wait for its check:

   ```
   git push -u origin <branch>
   gh pr create --base main --head <branch> --title "<what changes>" --body "<the same, in a few sentences>"
   gh pr checks <branch> --watch
   ```

   The check may take a minute to appear. If it fails, fix it on the branch.
3. Ask whether to approve, saying that it goes live at once when the site is online. Wait for an explicit OK given after seeing the changes.
4. **On the OK, online:** `gh pr merge <branch> --merge --delete-branch`, then `git switch main` and `git pull --ff-only`. Follow the publication and run its test as in `live.md`, step 11, "Follow it".
   **On the OK, never published:** `git switch main`, `git merge --no-ff <branch>` and `git branch -d <branch>`. Say that the site is still only on this computer.
   **To go back later,** in both: `git revert -m 1 <merge commit>`, on a branch, by this same way.
5. **On a no:** `main` stays as it was. Close the pull request (`gh pr close <branch>`) and keep the branch: running setup again continues from it. Delete it only if the person asks.

Last, `npx astro dev stop` and go back to the branch the person was on, with `npm ci` if `package-lock.json` differs there. If that branch has work waiting, tell them it still lacks this change, and offer to bring `main` into it.
