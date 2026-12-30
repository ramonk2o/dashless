# Putting the site live

Steps 8 to 12. The person gave the OK of step 7.

Start every command with the computer test's `Use:` line, when it gave one, except the push of step 11.

## The person's own steps

Accounts, passwords, sign-ins and the token are the person's. Each of these steps has a fixed tutorial:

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

**The repository.** Its name is `name` from `wrangler.json`. If the account already has one with that name, choose another with the person. Create it empty, without README, license or `.gitignore`, and without sending anything:

```
gh repo create <account>/<name> --private
git remote add origin https://github.com/<account>/<name>.git
```

**Test:** `gh repo view <account>/<name> --json isPrivate,isEmpty` says `true` for both, `git ls-remote origin` ends without an error and prints nothing, and `git config --local user.email` ends in `@users.noreply.github.com`.

## 9. Cloudflare and the address (`address`)

Open the tutorial `cloudflare.html` and `https://dash.cloudflare.com/?to=/:account/workers-and-pages`, or `https://dash.cloudflare.com/sign-up` if they have no account. The account is the person's own. They paste two things, neither of them secret: the subdomain and the Account ID, which has 32 letters and numbers.

The site's address is `https://<name>.<subdomain>`, with `name` from `wrangler.json`. Test it:

```
sh "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/address.sh" "https://<name>.<subdomain>"
```

- `free`: go on.
- `missing`: check the subdomain with the person. A new one can take a few minutes: try again.
- `taken`: the account already has something with this name, and publishing would replace it. Choose another `name` with the person, change it in `wrangler.json` and test again.
- `unknown`: solve the connection first.

The test doesn't see a Worker, Cloudflare's name for a site or program it hosts, that has no public address. So ask whether the **Workers & Pages** list is empty, and if not, whether it has this name.

Write the address in `url`, in `site.config.json`, and store the Account ID:

```
gh secret set CLOUDFLARE_ACCOUNT_ID --body "<Account ID>"
```

**Test:** the address test says `free`, `npm run check -- --live` passes, and `gh secret list` shows `CLOUDFLARE_ACCOUNT_ID`.

## 10. The token (`token`)

Open the tutorial `token.html` and, in the person's browser:
- `https://dash.cloudflare.com/?to=/:account/api-tokens`
- `https://github.com/<account>/<name>/settings/secrets/actions/new`

Explain first what the token is for, and that it goes from one page to the other without passing through the conversation.

**Test:** `gh secret list` shows `CLOUDFLARE_API_TOKEN`. It proves only that something is stored under that name. The publication proves that it works.

## 11. The first publication (`live`)

If `git ls-remote origin` already shows `main`, the version was sent before: go to "Follow it".

1. Run `npm run check -- --live` and open the site on the computer. Show the person the address it will have and its pages, and say that anyone will be able to see it. Wait for an explicit OK to publish this version. Change what they ask first, and show it again.
2. `git add -A`, then read `git status --short`: only the site's files, with nothing from `.dashless/` but `format.json`. Leave out anything that isn't the site's, and anything with a password or key. Then `git commit -m "First version of the site"`.
3. Tell the person that Claude Code will show a confirmation in English, saying that this sends the first version of the site to its online repository, and that they choose yes if they agree. Then run this as a command of its own:

   ```
   git push -u origin main
   ```

   If it fails, find the cause and run it again. If dashless blocks it, the repository isn't empty: see what is there with the person.

**Follow it.** `gh run list --branch main --limit 1` gives the run, which may take a minute to appear; `gh run watch <id> --exit-status` waits for it. If it fails, `gh run view <id> --log-failed` says where:
- **At "Publish to Cloudflare", because of the token, its permission or the account:** repeat step 10 or the Account ID of step 9, then `gh run rerun <id> --failed`.
- **At the check or anything else in the site:** nothing was published. Fix it on another branch, open a pull request, show the person what changes, and merge it with `gh pr merge --merge` after their OK. The merge starts a new run.

**Test:** the run ended well, and the home page, the blog and each page in every language answer 200 at the public address and show their titles. A new address can take a few minutes. Then open the public address for the person.

## 12. Protection of main (`protection`)

GitHub can refuse, for everyone, a change that goes straight to `main` or fails the check. In a private repository this depends on the account's plan. Try it:

```
gh api --method PUT "repos/<account>/<name>/branches/main/protection" --input - <<'END'
{
  "required_status_checks": { "strict": false, "contexts": ["Check and publish"] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null
}
END
```

**Test:** the same address, read with `gh api`, shows `enforce_admins` as `true` and the check's name. Or the answer to the command above was 403 with GitHub asking for a paid plan. Any other error isn't an answer: find its cause.

With the 403, say plainly what stays unprotected: dashless stops only what Claude does in Claude Code with the plugin on. Someone with access to the repository who changes `main` from a terminal, another program or GitHub's website puts that change live without this approval. A site that fails the check still isn't published. A paid GitHub plan would close this; making the repository public would too, but would show everyone its whole content. Don't recommend either.

Last, delete the tutorials: `rm -r .dashless/tutorials`.
