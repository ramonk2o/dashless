---
name: blog
description: Takes a blog post from a text or an idea to the live site, keeps, lists, publishes and discards drafts, and edits, translates and removes posts. Runs only when the user calls it by name, e.g. '/dashless:blog quero publicar o post a seguir'; a request for a post that doesn't name it isn't a call.
---

# Blog

Takes a post, from a text or an idea, to the live site. It keeps drafts on GitHub, shows each one on the computer, publishes it on the person's OK and then offers its translations. It also opens a post or a draft in Claude Docs, for the person to edit, and brings it back. And it takes a post off the site, or discards a draft, after showing what goes. The texts of pages and the look of the site aren't posts: they change as the site's `CLAUDE.md` says.

The post is the person's. Say what you would adjust and let them choose: nothing in their text changes on your own judgment. A doubt about a fact or a number is always a question, never a correction.

The person may not be an engineer. Answer in their language, in plain words, and explain each technical term the first time it comes up. A step is done when its test passes.

## Where to start

1. **The site.** Without `.dashless/` in the open folder, this isn't a dashless site: say so, say that `/dashless:setup` creates one in a new, empty folder, and stop.
2. **Is it online?** `git ls-remote origin main`:
   - **It shows a version:** yes. Go on.
   - **It prints nothing, or there is no `origin`:** not yet. Say so, and that `/dashless:setup`, in this folder, puts it online. Write no file and push nothing. The report of step 1 and a corrected version can still be given, in the conversation only.
   - **It fails for another reason:** nobody can tell. Say that GitHub couldn't be reached. As above, write no file and push nothing, and give only the report and a corrected version. `/dashless:setup` checks the connection and the account.
3. **The rules.** Read the site's `docs/publishing.md`, `docs/writing-guide.md` and `docs/site.md`, and `${CLAUDE_PLUGIN_ROOT}/shared/site-format.md`, from Settings to Fields.

| They bring | Do |
|---|---|
| A text | Step 1 |
| An idea | Ask for the facts it can't do without. Write the text by the writing guide, with only what they gave, and show it with a title, a description and the questions still open. Once they accept it, step 2 |
| A question about their drafts | Drafts, below |
| A draft to continue or publish | Find it in Drafts. With the unsaved work settled by `docs/publishing.md`, step 1, switch to its branch, bring GitHub's version of it (`git pull --ff-only`), merge `origin/main` into it and push. If the pull fails because this computer and GitHub hold different versions, show both and let the person choose the text. Then `git merge` the two, keeping the chosen text, so neither is lost; never force the push or reset the branch. If the post is live in another language, the draft is a translation: read `references/translation.md` too. Make the change they ask for, if any, by step 2, and go on to step 3 |
| A published post to translate | Read `references/translation.md` |
| A post to edit, a draft they want to edit themselves, or a document they finished editing | Read `references/edit.md` |
| A post to take off the site, or a draft to discard | Read `references/remove.md` |

## 1. Report, changing nothing

Answer with what you would adjust, each item with the passage, what it would become and why:
- **Spelling and grammar.**
- **Formatting:** section titles, lists, links, tables, images without a description.
- **Meaning:** a passage that is ambiguous, contradicts another or doesn't say what it seems to want to.
- **Facts and numbers:** the questions only they can answer.
- **Search basics:** the title, the description, section titles that don't say what comes next, and links to posts of the site (on `origin/main`) on the same subject. These are advice, except for a missing title or description, which stops the publication: propose one.

Leave out a group with nothing to say. If the text is in a language the site doesn't have, say it first: `/dashless:setup` can add the language, or you translate the version they choose into the site's language they choose, adding no fact, and show it; once they accept it, it's the post, in step 2.

End with the address the post would have and the choice, and wait for it:
- **the corrected version:** every item above, or the ones they pick. An unanswered question changes nothing in the text;
- **the corrected version, to edit in Claude Docs,** when the session has it and the site is online: every correction already made, and each open question as a comment there. Step 2 saves it as a draft, then `references/edit.md`, from step 2 on;
- **the text as they sent it:** not a word or punctuation mark changes. Only the Markdown it needs to look as they sent it is added.

In all of them, a title or description you proposed waits for their OK.

## 2. Save the draft

A draft needs no OK: it's on GitHub, where only they see it, and nothing of it is live.

1. **The branch,** by `docs/publishing.md`, step 1: `post/<post>/<language>`. `<post>` is the title in a few lowercase words with hyphens. A text that is another language's version of a post or draft takes that one's folder, with `address` as in `references/translation.md`; of two sent together, the first published names it. If a post or a draft with that name exists, ask whether it's the same one, and otherwise choose another name.
2. **The file,** `src/content/posts/<post>/<language>.md`, with today's `date`. A title at the top of the text goes to `title` and leaves the text, because the page already shows it.
3. `npm run check` until it passes. If what it names is in their words, such as a link that leads nowhere, ask before changing it.
4. Commit only the post's folder, and `git push -u origin <branch>`.

**Test:** read the file again beside the version they chose: apart from the title, nothing else differs. `git status -sb` shows nothing unsaved or unsent.

## 3. Show it

`docs/publishing.md`, step 3, with the post's address on the computer, which answers 200 and shows its title. Say that it's saved as a draft and that only they see it, repeat any question still open, and ask what they want: change something (step 2 again), leave it as a draft, or publish it. When it stays a draft, finish as `docs/publishing.md` says, "When you finish".

## 4. Publish

1. A post that was never published takes the day's date: change `date` if it isn't today, commit and push. An edited one keeps `date`; if `references/edit.md`, step 4, gave it a new `updated`, that is what takes the day's date. If the OK comes on another day, do it again before merging, and wait for the check again.
2. `git diff --name-only origin/main...HEAD` lists only this language's text and its images. Anything else, such as another draft or language, comes out of this branch first.
3. `docs/publishing.md`, steps 4 to 7: the pull request, the OK, the merge and the test that it's live. A yes given in step 3, after seeing the post, is that OK when only that date changed since. It's for this post in this language.

**Test:** besides step 7, `git ls-remote origin 'refs/heads/post/<post>/<language>'` prints nothing.

If the site has other languages in which this post doesn't exist, offer to translate it: on a yes, read `references/translation.md`. After an edit, offer to update the languages that fell behind (`references/edit.md`, step 5). Otherwise, finish as `docs/publishing.md` says, "When you finish".

## Drafts

```
node "${CLAUDE_PLUGIN_ROOT}/skills/blog/scripts/drafts.mjs"
```

It reads only the `post/` branches and changes no file. Show what it prints as a table, in their language: title, language, last change and state. Then ask which one to continue, if any.
