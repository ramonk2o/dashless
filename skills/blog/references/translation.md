# Translating a post

A post of the site is translated only once it's published, from its text on `origin/main`. Each language is a draft of its own, with its own OK, so with more than one, take them one at a time, in the order they choose.

1. **Save the draft** as in SKILL.md, step 2, on `post/<post>/<language>`, started from the live version. `<post>` is the folder the post already has.
   - Translate the text, `title`, `description` and `imageAlt`, in the voice of `docs/writing-guide.md`. Add no fact and correct none: a mistake found in the original is told to them.
   - `address` is the title in that language, in a few lowercase words with hyphens, when the folder's name isn't in that language.
   - `date` is the day the translation is published, not the original's, and `updated` is left out.
   - Images are the ones already there: `image` stays the same.
   - A link to a page or post of the site leads to its version in that language. Where there is none, it keeps leading to the original's; say which ones.
2. **Show it** as in step 3, beside the original. Offer it for someone who speaks the language to read before the OK.
3. **Publish it** as in step 4, if they approve it. Without an OK, it stays a draft.

**Test:** on the live post, the language switch leads to the translation, and back.

## Updating a translation

When the post changed and its translation fell behind:

1. On `post/<post>/<language>`, started from the live version or, for a translation that is still a draft, the branch it already has, change only the passages that correspond to what changed in the post. The rest of the translation stays, with what was adapted in it.
2. In a published translation, `date` stays and `updated` follows the rule in `edit.md`, step 4. A new image that is already in the folder is used as it is, with its description translated.
3. Show it and publish it as above, each language with its own OK. A draft stays a draft until they ask to publish it.
