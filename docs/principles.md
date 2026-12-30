# dashless principles

dashless lets someone who isn't an engineer create and maintain a small website with a blog entirely through Claude: its skills set up the project, write posts, change the site and publish what the person approves. It leaves out sites that need a CMS, a database or a back-end.

## Principles

1. **Ask before installing, touching an account or publishing.** Each of these waits for the person's OK, because they're hard to undo or visible to others. Drafts need no OK, since they're easy to discard.
2. **Nothing goes live without explicit approval.** What reaches `main` is published, so only the person decides it.
3. **A step is done when a test confirms it.** The person saying it was done, or a command finishing, isn't proof.
4. **Every site follows the same format.** It's copied from the template, never generated. An exception needs the person's OK and is recorded with its reason, and the matching check changes with it, so the architecture holds over time.
5. **A change to the site structure raises the format number.** It ships with the steps from the previous number, so existing sites can be updated.
6. **What several skills use lives in `shared/`.** Each fact has one place, and no skill reads another skill's folder.
7. **The plugin is generic.** No company's, person's or client's name appears in its texts or examples, because anyone may use it.
8. **Internal content is in English; answers are in the person's language.**
9. **Plain words.** Each technical term is explained the first time it comes up, because the person isn't an engineer.
10. **No secrets in the project, the saved progress or the conversation.** Keys and tokens go straight to where they're used.

## Limits

<!-- sensei:limits
skill_tokens: 4000
description_chars: 300
-->

A SKILL.md has up to 4,000 tokens and a description up to 300 characters.

## Judging a proposal

- Which case does it come from, and was it shown (a conversation or an excerpt) or told? If it needs no case, what is its reason?
- Does it conflict with a principle?
- Does it change the site structure? If so, does it raise the format number and bring the update steps?
- Does it fit an existing skill, or does it need a new one?
