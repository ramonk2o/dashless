# Putting the site live

Steps 8 to 12. The person gave the OK of step 7.

Start every command with the computer test's `Use:` line, when it gave one, except the push of step 11.

## A site from an earlier version of dashless

Only when `.github/workflows/publish.yml` is missing. Before step 8, bring what it lacks from `${CLAUDE_PLUGIN_ROOT}/shared/template/`. A change the person approved in the check or in `CLAUDE.md` has its reason in `docs/adr/`: keep it. If one of these files has something else that isn't the template's, ask before replacing it.
- copy `.github/`, the check (`check.mjs`) and `docs/adr/0002-github-and-cloudflare.md`;
- add to `.gitignore` and `wrangler.json` the lines the template has and the site doesn't;
- in `CLAUDE.md`, replace the section "How to work here" with the template's.

**Test:** `npm run check` passes.

## The person's own steps

Accounts, passwords, sign-ins and the token are the person's. Run the step's test first: they may have done it before setup stopped. If it doesn't pass, use the step's fixed tutorial:

1. Copy the tutorials: `mkdir -p .dashless/tutorials && cp "${CLAUDE_PLUGIN_ROOT}"/skills/setup/assets/tutorials/* .dashless/tutorials/`.
2. Open the step's tutorial in the session's own browser or, without one, with `open <file>`.
3. Open the pages it needs in the person's own browser, with `open "<address>"`. Never open them in the session's browser, look at them or take a picture of them: what is typed there must not reach the conversation.
4. The tutorials are in English. Give the same steps in the conversation, in the person's language, keeping the names of the buttons.

When the person says it's done, run the step's test. If a screen isn't as the tutorial says, help from what they describe.

**The token** never goes through you: not in the conversation, a command, a file or the clipboard. If it's pasted in the conversation, don't use it or repeat it. Ask the person to delete it on Cloudflare's **Account API tokens** page and create another.

## 8. GitHub and the online repository (`repository`)

**The account.** `gh auth status` shows who is signed in and with which permissions (scopes).
- **Nobody:** open the tutorial `github.html` and, if they have no account, `https://github.com/signup`. With the account ready, run in the background, because it waits for the person:

  ```
  gh auth login --hostname github.com --git-protocol https --web --scopes workflow
  ```

  Show the one-time code it prints, which lasts 15 minutes, and open `https://github.com/login/device`.
- **Signed in:** ask whether that account is the one the site will belong to. To use another, sign in as above. If `workflow` isn't among the scopes, do the same with `gh auth refresh --hostname github.com --scopes workflow`: without it, GitHub refuses the file that publishes the site.

**Git in this folder.** All of it stays in this folder; the computer's Git settings don't change:

```
git init -b main
git config --local user.name "$(gh api user --jq '.name // .login')"
git config --local user.email "$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
git config --local --replace-all credential.https://github.com.helper ''
git config --local --add credential.https://github.com.helper "!'$(command -v gh)' auth git-credential"
```

The email is the one GitHub gives each account to keep the real one private. If the folder already had commits or an `origin` that setup didn't create, ask the person what they are before going on.

**The repository.** `<repository>` is the `name` in `wrangler.json`. If the account already has one with that name, use it when it's private and empty, left by a setup that stopped. Otherwise choose another name with the person, for the repository only. From here on, read `<account>/<repository>` from `git remote get-url origin`, since the two names may differ. Create it empty, without README, license or `.gitignore`, and without sending anything:

```
gh repo create <account>/<repository> --private
git remote add origin https://github.com/<account>/<repository>.git
```

**Test:** `gh repo view <account>/<repository> --json isPrivate,isEmpty` says `true` for both, `git ls-remote origin` ends without an error and prints nothing, and `git config --local user.email` ends in `@users.noreply.github.com`.

## 9. Cloudflare and the address (`address`)

Open the tutorial `cloudflare.html` and `https://dash.cloudflare.com/?to=/:account/workers-and-pages`, or `https://dash.cloudflare.com/sign-up` if they have no account. The account is the person's own. They paste two things, neither of them secret: the subdomain and the Account ID, which has 32 letters and numbers.

The site's address is `https://<name>.<subdomain>`, with `name` from `wrangler.json`. Test it:

```
sh "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/address.sh" "https://<name>.<subdomain>"
```

- `free`: go on.
- `missing`: check the subdomain with the person. A new one can take a few minutes: try again.
- `taken`: the account already has something with this name, and publishing would replace it. Choose another `name` with the person, change it in `wrangler.json` and test again.
- `unknown`: with a new subdomain, wait a few minutes and try again. Otherwise the problem is the connection.

The test doesn't see a Worker, Cloudflare's name for a site or program it hosts, that has no public address. So ask whether the **Workers & Pages** list is empty, and if not, whether it has this name.

Write the address in `url`, in `site.config.json`, and store the Account ID:

```
gh secret set CLOUDFLARE_ACCOUNT_ID --body "<Account ID>"
```

**Test:** the address test says `free`, `npm run check -- --live` passes, and `gh secret list` shows `CLOUDFLARE_ACCOUNT_ID`.

## 10. The token (`token`)

Open the tutorial `token.html` and, in the person's browser:
- `https://dash.cloudflare.com/?to=/:account/api-tokens`
- `https://github.com/<account>/<repository>/settings/secrets/actions/new`

Explain first what the token is for, and that it goes from one page to the other without passing through the conversation.

**Test:** `gh secret list` shows `CLOUDFLARE_API_TOKEN`. It proves only that something is stored under that name. The publication proves that it works.

**To replace a token** that was lost or doesn't work: `gh secret delete CLOUDFLARE_API_TOKEN`, if it's stored, then this step again. Ask the person to delete the old one on Cloudflare, on the same page where they create the new one, because it keeps working until then.

## 11. The first publication (`live`)

If `git ls-remote origin` already shows `main`, the version was sent before: go to "Follow it".

1. Run `npm run check -- --live` and open the site on the computer. Show the person the address it will have and its pages, and say that anyone will be able to see it. Wait for an explicit OK to publish this version. Change what they ask first, and show it again.
2. `git add -A`, then read `git status --short`: only the site's files, with nothing from `.dashless/` but `format.json`. Leave out anything that isn't the site's, and anything with a password or key. Then `git commit -m "First version of the site"`.
3. Tell the person that Claude Code will show a confirmation in English, saying that this sends the first version of the site to its online repository, and that they choose yes if they agree. Then run this as a command of its own:

   ```
   git push -u origin main
   ```

   If it fails, find the cause and run it again. If dashless blocks it, the repository isn't empty or didn't answer. Run `git ls-remote origin`: if it fails, fix the sign-in or the connection and push again; if it lists something, see what is there with the person.

**Follow it.** `gh run list --branch main --limit 1` gives the run, which may take a minute to appear; `gh run watch <id> --exit-status` waits for it. If it fails, `gh run view <id> --log-failed` says where:
- **At "Publish to Cloudflare", because of the token, its permission or the account:** replace the token (step 10) or store the Account ID again (step 9), then `gh run rerun <id> --failed`.
- **At the check or anything else in the site:** nothing was published. Fix it on another branch, open a pull request, show the person what changes, and merge it with `gh pr merge --merge` after their OK. The merge starts a new run.

**Test:** the run ended well, and the home page, the blog and each page in every language answer 200 at the public address and show their titles. A new address can take a few minutes. Then open the public address for the person.

## 12. Protection of main (`protection`)

GitHub can refuse, for everyone, a change that goes straight to `main` or fails the check. In a private repository this depends on the account's plan. Try it:

```
gh api --method PUT "repos/<account>/<repository>/branches/main/protection" --input - <<'END'
{
  "required_status_checks": { "strict": false, "contexts": ["Check and publish"] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null
}
END
```

**Test:** the same address, read with `gh api`, shows `enforce_admins` as `true` and the check's name. Or the answer to the command above was 403 with GitHub asking for a paid plan. Any other error isn't an answer: find its cause.

With the 403, say plainly what stays unprotected: dashless stops only what Claude does in Claude Code with the plugin on. Someone with access to the repository who changes `main` from a terminal, another program or GitHub's website puts that change live without this approval. The check still runs before publishing, unless that person changes the check itself. A paid GitHub plan would close this.

Last, delete the tutorials: `rm -r .dashless/tutorials`.
