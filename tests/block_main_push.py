#!/usr/bin/env python3
"""Tests hooks/block-main-push.sh with the input Claude Code sends, in throwaway repositories.

Run: python3 tests/block_main_push.py [shell]    (the shell that runs the hook, /bin/sh by default)
Nothing reaches the network: the remotes are folders. No command in the table is run.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

HOOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "hooks", "block-main-push.sh")
SHELL = sys.argv[1] if len(sys.argv) > 1 else "/bin/sh"
T = os.path.realpath(tempfile.mkdtemp(prefix="dashless test "))  # with a space, like many real folders
ENV = {"PATH": "/usr/bin:/bin", "HOME": T, "GIT_CONFIG_NOSYSTEM": "1", "SITE_PATH": T + "/site"}
IDENTITY = ["-c", "user.name=Test", "-c", "user.email=test@example.com"]


def git(folder, *args):
    subprocess.run(["git", "-C", folder, *IDENTITY, *args], check=True, capture_output=True, env=ENV)


def repository(name, site=True, pushed=True, branch="main"):
    folder = f"{T}/{name}"
    os.makedirs(folder + "/docs")
    if site:
        os.makedirs(folder + "/.dashless")
        with open(folder + "/.dashless/format.json", "w") as file:
            file.write('{ "format": 1 }\n')
    with open(folder + "/docs/site.md", "w") as file:
        file.write("text\n")
    subprocess.run(["git", "init", "-q", "-b", "main", folder], check=True, env=ENV)
    subprocess.run(["git", "init", "-q", "--bare", "-b", "main", folder + ".git"], check=True, env=ENV)
    git(folder, "add", "-A")
    git(folder, "commit", "-qm", "First")
    git(folder, "remote", "add", "origin", folder + ".git")
    if pushed:
        git(folder, "push", "-qu", "origin", "main")
    if branch != "main":
        git(folder, "switch", "-qc", branch)
    return folder


def ask(command, folder, raw=None):
    sent = raw if raw is not None else json.dumps({
        "session_id": "abc", "transcript_path": "/x/t.jsonl", "cwd": folder, "permission_mode": "default",
        "hook_event_name": "PreToolUse", "tool_name": "Bash",
        "tool_input": {"command": command, "description": 'git push origin main {"command": 1}'},
        "tool_use_id": "t1"}, ensure_ascii=False)
    done = subprocess.run([SHELL, HOOK], input=sent, capture_output=True, text=True, env=ENV,
                          cwd=folder if os.path.isdir(folder) else T)
    if done.returncode or done.stderr:
        return f"error {done.returncode}: {done.stderr}"
    if not done.stdout:
        return "pass"
    answer = json.loads(done.stdout)["hookSpecificOutput"]
    assert answer["hookEventName"] == "PreToolUse" and answer["permissionDecisionReason"]
    reason = answer["permissionDecisionReason"]
    if "could not tell which branch" in reason:
        return "unclear"
    if answer["permissionDecision"] == "ask" and "merges a pull request" in reason:
        return "ask first push and merge" if "first version" in reason else "ask merge"
    return answer["permissionDecision"]


main = repository("site")
draft = repository("draft", branch="new-post")
follows = repository("follows", branch="new-post")
git(follows, "branch", "-u", "origin/main")
upstream = repository("upstream", branch="new-post")
git(upstream, "branch", "-u", "origin/main")
git(upstream, "config", "push.default", "upstream")
only_current = repository("current", branch="new-post")
git(only_current, "branch", "-u", "origin/main")
git(only_current, "config", "push.default", "current")
matching = repository("matching", branch="new-post")
git(matching, "config", "push.default", "matching")
mirror = repository("mirror", branch="new-post")
git(mirror, "config", "remote.origin.mirror", "true")
refspec = repository("refspec", branch="new-post")
git(refspec, "config", "remote.origin.push", "HEAD:main")
follows_draft = repository("follows-draft", branch="new-post")
git(follows_draft, "push", "-qu", "origin", "new-post")
detached = repository("detached")
git(detached, "switch", "-q", "--detach")
other = repository("other", site=False)
new = repository("new", pushed=False)
unreachable = repository("unreachable", pushed=False)
git(unreachable, "remote", "set-url", "origin", T + "/nowhere.git")
two = repository("two", pushed=False)
git(two, "remote", "set-url", "--add", "--push", "origin", T + "/two.git")
git(two, "remote", "set-url", "--add", "--push", "origin", T + "/site.git")
git(draft, "worktree", "add", "-q", T + "/worktree-main", "main")
git(main, "worktree", "add", "-q", "-b", "other-post", T + "/worktree-draft")
git(main, "clone", "-q", other + ".git", main + "/inner")
accents = repository("página é", branch="new-post")
os.symlink(main, T + "/link")

COMMIT = """git add -A && git commit -m "$(cat <<'EOF'
Don't use git push origin main (it's "live")

git push origin main
EOF
)" """

CASES = [
    # Blocked: main, in every form
    ("deny", main, "git push origin main"),
    ("deny", main, "git push"),
    ("deny", main, "git push origin"),
    ("deny", main, "git push -u origin main"),
    ("deny", main, "git push --set-upstream origin main 2>&1 | tail -5"),
    ("deny", main, "git push origin HEAD"),
    ("deny", main, "git push origin @"),
    ("deny", main, "git push --tags origin main"),
    ("deny", main, "git push --follow-tags"),
    ("deny", main, 'git push origin "$(git branch --show-current)"'),
    ("deny", main, "git push origin `git rev-parse --abbrev-ref HEAD`"),
    ("deny", draft, "git push origin main"),
    ("deny", draft, "git push origin HEAD:main"),
    ("deny", draft, "git push origin HEAD:refs/heads/main"),
    ("deny", draft, "git push origin refs/heads/main"),
    ("deny", draft, "git push origin new-post:main"),
    ("deny", draft, "git push origin +main"),
    ("deny", draft, "git push --force origin main"),
    ("deny", draft, "git push -f origin +HEAD:main"),
    ("deny", draft, "git push --force-with-lease origin main"),
    ("deny", draft, "git push origin new-post main"),
    ("deny", draft, "git push -o ci.skip origin main"),
    ("deny", draft, "git push --repo=origin origin main"),
    ("deny", draft, "git push --all"),
    ("deny", draft, "git push --all origin"),
    ("deny", draft, "git push --branches origin"),
    ("deny", draft, "git push --mirror"),
    ("deny", draft, "git push origin :"),
    ("deny", draft, "git push origin 'refs/heads/*:refs/heads/*'"),
    ("deny", draft, "git push origin --delete main"),
    ("deny", draft, "git push -d origin main"),
    ("deny", draft, "git push origin :main"),
    ("deny", draft, f"git push '{main}.git' HEAD:main"),
    ("deny", draft, "git push 'origin' \"main\""),
    ("deny", draft, "B=main; git push origin $B"),
    ("deny", draft, "git push origin \\\n  main"),
    ("deny", follows, "git push"),
    ("deny", upstream, "git push"),
    ("deny", upstream, "git push origin new-post"),
    ("deny", matching, "git push"),
    ("deny", mirror, "git push"),
    ("deny", refspec, "git push"),
    ("deny", draft, "git -c push.default=matching push"),
    ("deny", accents, "git push origin main"),
    # Blocked: chains and other folders
    ("deny", draft, "git add -A && git commit -m 'x' && git push origin main"),
    ("deny", draft, "git switch main && git merge new-post && git push"),
    ("deny", draft, "git checkout main; git push"),
    ("deny", draft, "git branch -M main && git push"),
    ("deny", draft, "git push origin new-post; git push origin main"),
    ("deny", draft, "git push origin new-post || git push origin main"),
    ("deny", draft, "npm run check\ngit push origin main"),
    ("deny", draft, "if npm run check; then git push origin main; fi"),
    ("deny", draft, "(git push origin main)"),
    ("deny", draft, "echo $(git push origin main)"),
    ("deny", draft, COMMIT + "&& git push origin main"),
    ("deny", draft, "FOO=1 git push origin main"),
    ("deny", draft, "env FOO=1 git push origin main"),
    ("deny", draft, "/usr/bin/git push origin main"),
    ("deny", draft, "bash -lc 'git push origin main'"),
    ("deny", draft, 'eval "git push origin main"'),
    ("deny", draft, "timeout 60 git push origin main"),
    ("deny", main + "/docs", "git push"),
    ("deny", T, "cd site && git push"),
    ("deny", T, 'cd "$SITE_PATH" && git push'),
    ("deny", T, "cd ~/site && git push"),
    ("deny", T, "cd ~/site/docs\ngit push"),
    ("deny", T, "cd link && git push"),
    ("deny", T, "git -C site push"),
    ("deny", T, "git -C ./other/../site/docs push origin main"),
    ("deny", T, "git --git-dir=site/.git push origin main"),
    ("deny", T, "GIT_DIR=site/.git git push origin main"),
    ("deny", T, f"git -C '{accents}' push origin main"),
    ("deny", other, "(cd ../draft && git push origin main); git push origin main"),
    ("deny", T + "/worktree-main", "git push"),
    ("deny", T + "/worktree-draft", "git push origin HEAD:main"),
    # Blocked: the branch can't be known
    ("unclear", draft, "for b in main x; do git push origin $b; done"),
    ("unclear", draft, "git push origin HEAD:$(cat branch.txt)"),
    # Pass: other branches, tags and other commands
    ("pass", draft, "git push"),
    ("pass", draft, "git push -u origin new-post"),
    ("pass", draft, "git push -u origin HEAD"),
    ("pass", draft, 'git push -u origin "$(git branch --show-current)"'),
    ("pass", draft, "git push --force-with-lease origin new-post"),
    ("pass", draft, "git push origin maintenance"),
    ("pass", draft, "git push origin fix-main"),
    ("pass", draft, "git push origin main-menu"),
    ("pass", draft, "git push origin fix/main"),
    ("pass", draft, "git push origin main:new-post"),
    ("pass", draft, "git push origin 'refs/heads/drafts/*'"),
    ("pass", draft, "git push origin drafts/$NAME"),
    ("pass", draft, "git push origin --delete new-post"),
    ("pass", draft, "git push origin new-post && gh pr create --base main --title 'git push origin main'"),
    ("pass", main, "git switch -c new-post && git add -A && git commit -m x && git push -u origin HEAD"),
    ("pass", main, "git checkout -b new-post && git push"),
    ("pass", main, "git branch fix; git switch fix && git push"),
    ("pass", main, "gh pr checkout 4 && git push"),
    ("pass", main, "gh pr -R someone/site checkout 4 && git push"),
    ("pass", main, "gh --repo=someone/site pr checkout 4 && git push"),
    ("pass", main, "git push origin v1.0.0"),
    ("pass", main, "git push --tags"),
    ("pass", main, "git push origin --tags"),
    ("pass", main, "git push origin tag main"),
    ("pass", main, "git push --dry-run origin main"),
    ("pass", main, "git push -n"),
    ("pass", main, "git stash push -m main"),
    ("pass", main, "git pull origin main"),
    ("pass", main, "git fetch origin main && git merge origin/main"),
    ("pass", main, "git log --grep='git push origin main'"),
    ("pass", main, "git commit -m 'git push origin main'"),
    ("pass", main, 'git commit -m "Explain; git push origin main"'),
    ("pass", main, COMMIT),
    ("pass", main, "cat > notes.md <<EOF\ngit push origin main\nEOF"),
    ("pass", main, "cat <<-'EOF' > a && ls\n\tgit push\n\tEOF\nls"),
    ("pass", main, "echo 'git push origin main'"),
    ("pass", main, "echo git push origin main"),
    ("pass", main, "grep -rn 'git push' docs # git push origin main"),
    ("pass", main, "npm run push"),
    ("pass", only_current, "git push"),
    ("pass", follows_draft, "git push"),
    ("pass", detached, "git push"),
    ("pass", T + "/worktree-draft", "git push"),
    # Pass: anywhere without .dashless/
    ("pass", other, "git push origin main"),
    ("pass", other, "git push"),
    ("pass", other, "git push --mirror"),
    ("pass", other, "git push origin $X"),
    ("pass", T, "git push origin main"),
    ("pass", main, "cd ../other && git push origin main"),
    ("pass", main, "git -C ../other push origin main"),
    ("pass", main, "cd inner && git push origin main"),
    ("pass", main + "/inner", "git push"),
    ("pass", T + "/gone", "git push origin main"),
    # The first push, to an empty repository: the person is asked
    ("ask", new, "git push -u origin main"),
    ("ask", new, "git push"),
    ("ask", T, "git -C new push origin HEAD:main"),
    ("ask", new, f"git push '{new}.git' main"),
    ("deny", new, "git push --all"),
    ("deny", new, "git push --mirror"),
    ("deny", new, "git push origin --delete main"),
    ("deny", new, "git push origin main; git push origin main"),
    ("deny", new, "git push nowhere main"),
    ("deny", unreachable, "git push origin main"),
    ("deny", two, "git push origin main"),
    # A merge publishes: the person is asked, at every merge, whatever its branch
    ("ask merge", draft, "gh pr merge 4 --merge --delete-branch"),
    ("ask merge", main, "gh pr merge 4 --merge && git switch main && git pull --ff-only"),
    ("ask merge", main, "gh pr merge"),
    ("ask merge", main, "gh pr merge new-post --squash"),
    ("ask merge", main, "gh pr merge --auto --rebase 4"),
    ("ask merge", main, "gh pr merge 4 --admin -d"),
    ("ask merge", main, "gh pr merge https://github.com/someone/site/pull/4 --merge"),
    ("ask merge", main, "gh pr merge 4 -- --disable-auto"),
    ("ask merge", main, "/opt/homebrew/bin/gh pr merge 4"),
    ("ask merge", main, "gh pr -R someone/site merge 5"),
    ("ask merge", main, "gh pr -Rsomeone/site merge 5"),
    ("ask merge", main, "gh pr --repo someone/site merge 5"),
    ("ask merge", main, "gh pr --repo=someone/site merge 5"),
    ("ask merge", main, "gh -R someone/site pr merge 5"),
    ("ask merge", main, "gh --repo someone/site pr -R someone/site merge 5 --merge"),
    ("ask merge", main, "gh pr merge 5 --body --help"),
    ("ask merge", main, "gh pr merge 5 -t -h"),
    ("ask merge", main, "gh pr merge 5 -dt -h"),
    ("ask merge", main, "gh pr merge 5 --subject --disable-auto"),
    ("ask merge", main, "gh pr merge 5 -F --help"),
    ("ask merge", main, "gh pr merge 5 --author-email -h"),
    ("ask merge", main, "gh pr merge 5 --match-head-commit --help"),
    ("ask merge", main, "gh pr merge 5 -R --help"),
    ("ask merge", main, "gh pr merge 5 -A -h"),
    ("ask merge", main, "gh pr merge 5 -b -h"),
    ("ask merge", main, "gh pr merge 5 -dh"),
    ("ask merge", main, "GH_REPO=someone/site gh pr merge 4"),
    ("ask merge", main, "env GH_PROMPT_DISABLED=1 gh pr merge 4"),
    ("ask merge", main, "gh pr checks 4 --watch && gh pr merge 4 --merge"),
    ("ask merge", main, "(gh pr merge 4)"),
    ("ask merge", main, "sh -c 'gh pr merge 4 --merge'"),
    ("ask merge", main, "eval gh pr merge 4"),
    ("ask merge", main, "gh pr merge $(gh pr list --json number -q '.[0].number')"),
    ("ask merge", main + "/inner/..", "gh pr merge 4"),
    ("ask merge", T, "cd site && gh pr merge 4"),
    ("ask merge", draft, "git push origin new-post && gh pr create --fill && gh pr merge --merge"),
    ("ask merge", main, "git push origin v1.0.0 && gh pr merge 4"),
    ("ask merge", new, "gh pr merge 4"),
    ("ask first push and merge", new, "git push -u origin main && gh pr merge 4"),
    # The block wins over the question
    ("deny", main, "gh pr merge 4 && git push origin main"),
    ("deny", draft, "git push origin new-post:main; gh pr merge 4"),
    ("unclear", main, "gh pr merge 4 && git push origin HEAD:$(cat branch.txt)"),
    ("deny", new, "git push --all && gh pr merge 4"),
    # Not a merge, or not in a site
    ("pass", main, "gh pr merge --help"),
    ("pass", main, "gh pr merge 4 -h"),
    ("pass", main, "gh pr merge 4 --disable-auto"),
    ("pass", main, "gh pr merge 5 -tx -h"),
    ("pass", main, "gh pr merge 5 --body=x --help"),
    ("pass", main, "gh pr -R someone/site merge 5 --disable-auto"),
    ("pass", main, "gh pr -R someone/site view 5"),
    ("pass", main, "gh -R someone/site pr view 5"),
    ("pass", main, "gh pr --repo=someone/site checks 5"),
    ("pass", main, "gh -R someone/site issue view 5 merge"),
    ("pass", other, "gh pr -R someone/site merge 5"),
    ("pass", main, "gh pr view 4 && gh pr checks 4"),
    ("pass", main, "gh pr create --title 'gh pr merge' --body 'Run gh pr merge after the OK'"),
    ("pass", main, "echo gh pr merge 4"),
    ("pass", main, "grep -rn 'gh pr merge' docs"),
    ("pass", main, "gh issue view 4 # gh pr merge"),
    ("pass", main, "cat > notes.md <<EOF\ngh pr merge 4\nEOF"),
    ("pass", main, "git merge origin/main && gh pr view"),
    ("pass", other, "gh pr merge 4 --merge"),
    ("pass", T, "gh pr merge 4"),
    ("pass", main, "cd ../other && gh pr merge 4"),
    ("pass", main, "cd inner && gh pr merge 4"),
    ("pass", main + "/inner", "gh pr merge 4"),
]

failures = 0


def check(name, ok):
    global failures
    if not ok:
        failures += 1
        print("FAIL", name)


for wanted, folder, command in CASES:
    got = ask(command, folder)
    check(f"{wanted} != {got}: {command!r} in {folder[len(T):] or '/'}", got == wanted)

# After the first push, the same command is blocked.
git(new, "push", "-q", "origin", "main")
check("the first push happens once", ask("git push -u origin main", new) == "deny")

# Input that can't be read: blocked in a site, silent elsewhere.
for raw in ('{"cwd": "/x", "tool_input": {"command": "git push origin main', "git push",
            '{"tool_input": {"cmd": "git push"}}', '{"cwd": "/x", "tool_input": {"command": "gh pr merge 4'):
    check(f"unreadable in a site: {raw}", ask("", main, raw) == "deny")
    check(f"unreadable elsewhere: {raw}", ask("", other, raw) == "pass")
check("empty input", ask("", main, "") == "pass")

# Speed, in the cases every project goes through.
for name, command, limit in (
        ("no push", "ls -la", 0.1),
        ("a push elsewhere", "git push origin main", 0.2),
        ("a 128 KB file", "cat > a.js <<'EOF'\n" + "list.push(git)\n" * 8500 + "EOF\ngit push", 2)):
    start = time.time()
    for _ in range(5):
        check(name, ask(command, other) == "pass")
    spent = (time.time() - start) / 5
    print(f"{name}: {spent * 1000:.0f} ms")
    check(f"{name} is quick", spent < limit)

shutil.rmtree(T)
print(f"{len(CASES)} commands, {failures} failures")
sys.exit(1 if failures else 0)
