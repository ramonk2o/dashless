# Publishing a change

The way from a request to the live site, for whoever makes the change: a skill, or Claude without one. It's for a site that is online; `CLAUDE.md` says how to tell. Each request gets one branch and one pull request, and each language of a post its own, except when a post is taken off the site (step 1).

If `gh`, `node` or `npm` isn't found, it may be installed where this session doesn't look. Start each command with this and, if it still isn't found, the owner runs `/dashless:setup`, which installs what is missing:

```
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:/opt/homebrew/opt/node@26/bin:/usr/local/opt/node@26/bin:$HOME/.local/bin"
```

## 1. Start from the live version

1. If `git config --local user.email` is empty, set who signs the commits. The computer's own setting may hold the owner's private email; this one is the address GitHub gives the account to keep it private:

   ```
   git config --local user.name "$(gh api user --jq '.name // .login')"
   git config --local user.email "$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
   ```
2. `git fetch origin`. Then `git status --short` shows work that isn't saved, and `git log origin/main..main` shows commits that exist only on this computer's `main`. Work left unsaved on this request's own branch, by a change that stopped halfway, is part of the change: go on from it. If there is anything else, show the owner what it is. They choose: save it on a branch of its own, which keeps it out of this change, or stop here. Never discard it, set it aside with `git stash` or let it into this change.
   - **Work that isn't saved:** on `main`, `git switch -c <name>` and a commit; on another branch, a commit right there.
   - **Commits on `main`:** `git branch <name> main` keeps them. Once that branch exists, `git switch main` and `git reset --keep origin/main` bring `main` back to the live version.
3. Remember which branch is open, then `git switch --no-track -c <branch> origin/main`. A branch is a separate copy of the work: the live site stays as it is. For a post, `<branch>` is `post/<post>/<language>`, with that language alone: a post in two languages is two changes, one after the other, each with its own pull request and OK. Taking a post off the site is one change for all its languages, on `remove/<post>`. If this request already has a branch, go on with it and, once its work is committed, merge `origin/main` into it.

## 2. Change and check

Make the change, run `npm run check` until it passes, and commit.

## 3. Show it

Open the site on the computer with `npm run dev` and give the owner the address of what changed. Say in plain words what is different, from `git diff origin/main...HEAD`, and show in full anything that changed in their texts and look. Change what they ask, and show it again.

## 4. Open the pull request

A pull request is a request to bring the branch into `main`. Opening it publishes nothing.

```
git push -u origin <branch>
gh pr create --base main --head <branch> --title "<what changes>" --body "<the same, in a few sentences>"
gh pr checks <branch> --watch
```

If the branch already has a pull request open, the push updates it: don't create another. The check may take a minute to appear. If it fails, fix it on the branch and show what the fix changed.

## 5. Ask for the OK

Ask the owner whether to publish, saying that it goes live at once. Only an explicit yes given after seeing the change counts: the request itself isn't one.

On a no, `main` stays as it was. Close the pull request with `gh pr close <branch>` and keep the branch, unless the owner asks to delete it.

## 6. Publish

Tell the owner that Claude Code will now ask them to confirm, in English, saying that this publishes the change, and that they choose yes to publish it. Then run `gh pr merge <branch> --merge --delete-branch` as a command of its own. Once it's merged, `git switch main` and `git pull --ff-only`.

If the merge is refused there, nothing was published. Say so, don't merge another way, and ask whether they still want to publish: on a yes, run it again; otherwise, it's the no in step 5.

## 7. Confirm that it's live

1. `gh run list --branch main --commit "$(git rev-parse HEAD)"` gives this publication, which may take a minute to appear. `gh run watch <id> --exit-status` waits for it.
2. Open the public address, `url` in `site.config.json`, on the page that changed, and look for the change itself. It can take a few minutes to appear. Only then say that it's live.

If the publication failed, the version from before is still live: say so. `gh run view <id> --log-failed` says where it stopped. At "Publish to Cloudflare", because of the key or the account, the owner runs `/dashless:setup`, which fixes it. Anything else is fixed as a new change, from step 1.

## When you finish

Published or not, `npx astro dev stop` closes the site on the computer. Go back to the branch that was open before, or to `main` if that was this request's own, with `npm ci` if `package-lock.json` differs there. If that branch has work waiting, tell the owner that it doesn't have this change yet, and offer to bring `main` into it.

## To undo a published change

Undoing is a change too, and it also waits for the owner's OK. On a new branch (step 1), `git revert -m 1 <merge commit>`, with the merge found in `git log --merges origin/main`. Then steps 2 to 7.
