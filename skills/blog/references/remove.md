# Taking a post off the site, or discarding a draft

Run the script in SKILL.md, Drafts, which also fetches the live version. Then look for what they named among the drafts and among the published posts:

```
git grep -n '^title:' origin/main -- 'src/content/posts/*/*.md'
```

When it matches both a draft and a published post, a draft of that same post included, name both, say what each one is, and ask which one goes. Nothing is deleted before the answer.

## A draft

A draft is a branch `post/<post>/<language>`. Say, before anything:
- its title, language and last change;
- that it's a draft, and that deleting it removes it from this computer and from GitHub, so the text may not be recoverable;
- when the post is published in that language, that the live version stays as it is and only what wasn't published goes;
- when its branch is open with work not saved (`git status --short`), that this work goes too.

Delete it only after their confirmation of this message:
1. If it has a pull request open, `gh pr close <branch>`.
2. If its branch is open, commit what isn't saved on it, so the switch carries nothing to another branch, then `git switch main`.
3. `git branch -D <branch>`, and `git push origin --delete <branch>` if it's on GitHub.
4. If `git config --local --get-regexp '^dashless-doc\.'` lists a document for it, `git config --local --remove-section "dashless-doc.<post>/<language>"`, and tell them that the document stays in their account and that nothing they write there reaches the site.

**Test:** `git branch --list <branch>` and `git ls-remote origin 'refs/heads/<branch>'` print nothing.

## A published post

### 1. What goes

Show, without changing anything:
- each language of the post on `origin/main`, unless they named only some: its title, its public address (`url` in `site.config.json`, then the address as `site-format.md` says, Languages and addresses) and the files of its folder, the text and its images;
- the texts that link to it, found with `git grep -n -E 'blog/<address>([/#")]|$)' origin/main -- src/content` for each language's address, each with the passage and what it would become: leading to the post that replaces it, when there is one, or otherwise without the link, its words kept;
- the drafts of this post, in any language: ask whether they go too, as drafts (above), which may not be recoverable.

Say that each address will then show the site's "not found" page, which tells search engines the post is gone, and that if another post replaces it they can name it, so the old address leads there. Say also that a published post can be brought back later (`docs/publishing.md`, "To undo a published change"). Wait for their answer: whether a post replaces it, and their choice for each link.

### 2. The change

`docs/publishing.md`, steps 1 and 2, on the branch `remove/<post>`, which takes every language at once:
- `git rm -r src/content/posts/<post>`. When they named only some languages: those texts, and the images no other language uses.
- The links in other texts, as they chose.
- With a post that replaces it: one line per language in `public/_redirects`, `<old address> <new address> 301`, the new one in the same language, or in the main language where that post doesn't exist. A line that already led to this post leads to the new one, or leaves when there is none.

**Test:** `git diff --name-only origin/main...HEAD` lists only the post's files, the texts whose links changed and `public/_redirects`.

### 3. Publish

`docs/publishing.md`, steps 3 to 7. In step 3, each old address on the computer shows the "not found" page, and each changed passage is shown in full; the lead to a replacing post works only once it's live. The OK of step 5 is for taking this post off the site in the languages listed.

**Test:** besides step 7, each old public address answers 404 (`curl -s -o /dev/null -w '%{http_code}' <address>`) or, with a replacing post, 301 with that post in `location` (`curl -sI <address>`).

Then, for each language, set aside an open document as a draft's step 4 says, and discard the drafts they chose (above). Finish as `docs/publishing.md` says, "When you finish".
