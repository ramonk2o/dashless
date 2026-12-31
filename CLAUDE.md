# dashless

A plugin that lets someone who isn't an engineer create and maintain a small website with a blog entirely through Claude.

## Maintenance with sensei

This repository is maintained with the sensei plugin. If sensei is installed:
- creating or changing a skill, or auditing consistency: the `train` skill, which sends a request that needs clarification to `meditate`;
- planning a plugin, or a change that needs clarification (not settled, or more than one pull request): the `meditate` skill;
- the backlog (noting, what's next) and CHANGELOG.md: the `log` skill (`train` writes its own changelog entries);
- releasing a version: `/sensei:graduate`.

Other skills or plugins that write skills or manage these files don't apply in this repository. Without sensei, follow `docs/principles.md` and keep CHANGELOG.md in the Keep a Changelog format.

**The skills are the object of the work here, not tools.** When the conversation is about the plugin's subject (websites, blog posts, publishing and search), it's about improving the skills. Don't run a skill's flow unless explicitly asked to use it.

## Project facts

- **Documents:** English.
- **Principles:** `docs/principles.md`. Every change is checked against them.
- **Skills stand alone:** no: content several skills use lives in the plugin's `shared/` folder, and each release ships one zip of the whole plugin.
- **Site format:** a change to `shared/template/` that existing sites need raises the format number and ships its update, as `skills/setup/updates/README.md` says. `python3 tests/format_updates.py` checks it.
- **Validate:** sensei's check script on every change (it runs `claude plugin validate` on the last commit); `--release` at release, which adds `--profile directory`. A change in the template's `scripts/check-look.mjs` or `theme.css` also runs `python3 tests/check_look.py`. A change in `hooks/` also runs `python3 tests/block_main_push.py`.
- **Commits:** author `Ramon K. <contato@ramonk.com>`; no trailers.
- **Integration:** pull requests: push the branch, open the pull request and merge it with a merge commit, each on the maintainer's OK.
- **Backlog:** GitHub issues
- **Tags:** `vX.Y.Z`
