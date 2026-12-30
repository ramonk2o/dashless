#!/usr/bin/env python3
"""Tests the format updates: the plugin's own, and skills/setup/scripts/format.mjs with sample formats.

Run: python3 tests/format_updates.py                   checks the plugin's updates and the script
     python3 tests/format_updates.py --sample <folder>  leaves there a copy of the plugin with the sample formats, to
                                                       walk setup with `claude --plugin-dir <folder>`

The sample formats, the next two numbers, exist only in the copy. The site made from them is a real template, so
`npm ci` and `npm run check` work in it. Nothing reaches the network.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
NUMBER = ".dashless/format.json"
OWN = re.compile(r"^(\.dashless/format\.json|site\.config\.json|wrangler\.json|src/i18n/.*\.json|src/content/.*)$")
problems = []


def check(condition, text):
    if not condition:
        problems.append(text)


def files(folder):
    found = {}
    for at, folders, names in os.walk(folder):
        folders[:] = [name for name in folders if name not in ("node_modules", "dist", ".astro", ".git")]
        for name in names:
            if name != ".DS_Store":
                path = os.path.join(at, name)
                with open(path, "rb") as file:
                    found[os.path.relpath(path, folder)] = file.read()
    return found


def write(folder, contents):
    for path, content in contents.items():
        path = os.path.join(folder, path)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as file:
            file.write(content if isinstance(content, bytes) else content.encode())


def moved(path, moves):
    for old, new in moves.items():
        if path == old or path.startswith(old + "/"):
            return new + path[len(old):]
    return path


def check_updates(plugin):
    """What updates/README.md asks for. Returns the problems."""
    found = []
    template = files(f"{plugin}/shared/template")
    number = json.loads(template[NUMBER])["format"]
    with open(f"{plugin}/shared/site-format.md") as file:
        said = re.search(r"\*\*Format number: (\d+)\*\*", file.read())
    if not said or int(said[1]) != number:
        found.append(f"shared/site-format.md doesn't say format number {number}, the template's")
    updates = f"{plugin}/skills/setup/updates"
    folders = {int(name) for name in os.listdir(updates) if name.isdigit()}
    for extra in sorted(folders - set(range(2, number + 1))):
        found.append(f"updates/{extra}: no such format")
    last = {}  # path -> its content after the updates so far, None when removed
    for n in range(2, number + 1):
        folder = f"{updates}/{n}"
        if n not in folders or not os.path.exists(f"{folder}/steps.md"):
            found.append(f"updates/{n}/steps.md: is missing")
            continue
        with open(f"{folder}/steps.md") as file:
            steps = file.read()
        for heading in ("## What changes", "## By hand"):
            if heading not in steps:
                found.append(f"updates/{n}/steps.md: has no '{heading}'")
        moves = {}
        if os.path.exists(f"{folder}/moves.json"):
            with open(f"{folder}/moves.json") as file:
                moves = json.load(file)
        last = {moved(path, moves): content for path, content in last.items()}
        before, after = files(f"{folder}/before"), files(f"{folder}/after")
        for path in sorted(set(before) | set(after)):
            if OWN.match(path):
                found.append(f"updates/{n}: {path} is each site's own, so it goes in 'By hand'")
            if path in last and before.get(path) != last[path]:
                found.append(f"updates/{n}/before/{path}: isn't as the previous update left it")
            last[path] = after.get(path)
    for path, content in last.items():
        if template.get(path) != content:
            found.append(f"{path}: the last update doesn't leave it as in the template")
    return found


# ---------------------------------------------------------------- the sample formats

def sample(plugin):
    """Copies the plugin and gives the copy two more formats, made as updates/README.md says."""
    shutil.copytree(ROOT, plugin, ignore=shutil.ignore_patterns(".git", "node_modules", "dist", ".astro"), dirs_exist_ok=True)
    template = f"{plugin}/shared/template"
    first = json.loads(files(template)[NUMBER])["format"]

    def edit(path, *pairs):
        with open(f"{template}/{path}") as file:
            text = file.read()
        for old, new in pairs:
            assert old in text, f"The sample no longer fits the template: {path} has no {old!r}"
            text = text.replace(old, new)
        write(template, {path: text})

    def release(number, earlier, steps, moves=None):
        moves = moves or {}
        write(template, {NUMBER: json.dumps({"format": number}, indent=2) + "\n"})
        earlier = {moved(path, moves): content for path, content in earlier.items()}
        now = files(template)
        changed = [path for path in set(earlier) | set(now) if earlier.get(path) != now.get(path) and not OWN.match(path)]
        folder = f"{plugin}/skills/setup/updates/{number}"
        write(f"{folder}/before", {path: earlier[path] for path in changed if path in earlier})
        write(f"{folder}/after", {path: now[path] for path in changed if path in now})
        write(folder, {"steps.md": steps})
        if moves:
            write(folder, {"moves.json": json.dumps(moves)})

    # First: the look moves to a folder of its own.
    earlier = files(template)
    os.makedirs(f"{template}/src/styles")
    os.rename(f"{template}/src/layouts/theme.css", f"{template}/src/styles/theme.css")
    edit("src/layouts/Base.astro", ("'./theme.css'", "'../styles/theme.css'"))
    edit("scripts/check.mjs", ("'layouts', 'pages']", "'layouts', 'pages', 'styles']"), ("'src/pages']", "'src/pages', 'src/styles/theme.css']"))
    for path in ("CLAUDE.md", "CODING_STANDARDS.md"):
        edit(path, ("src/layouts/theme.css", "src/styles/theme.css"))
    release(first + 1, earlier, "# Format %d\n\n## What changes\n\nThe file with the colors, fonts and spacing gets a folder of its own, `src/styles/`, so it's easier to find. The site looks the same.\n\n## By hand\n\nNothing.\n" % (first + 1),
            {"src/layouts/theme.css": "src/styles/theme.css"})

    # Second: the footer gets a link to the top, with a new text in every language.
    earlier = files(template)
    edit("src/components/Footer.astro", ("{text.rss}</a>\n", "{text.rss}</a>\n    <a href=\"#top\">{text.backToTop}</a>\n"))
    edit("src/content.config.ts", ("      backToHome: line,\n", "      backToHome: line,\n      backToTop: line,\n"))
    edit("src/i18n/en.json", ('"backToHome": "Go to the home page"', '"backToHome": "Go to the home page",\n    "backToTop": "Back to the top"'))
    edit("src/styles/theme.css", ("  --radius-image: 0.5rem;\n", "  --radius-image: 0.5rem;\n  --radius-button: 0.25rem;\n"))
    os.remove(f"{template}/docs/README.md")
    write(template, {"public/humans.txt": "Made with dashless.\n"})
    release(first + 2, earlier, "# Format %d\n\n## What changes\n\nEvery page gets a link at the end that goes back to its top. The look gets a value for the corners of buttons, not used yet. `docs/README.md` leaves, because `CLAUDE.md` already says the same.\n\n## By hand\n\nIn every `src/i18n/<language>.json`, add `backToTop` at the end of `text`: what the link says, such as \"Back to the top\".\n" % (first + 2))

    path = f"{plugin}/shared/site-format.md"
    with open(path) as file:
        text = file.read()
    with open(path, "w") as file:
        file.write(text.replace(f"**Format number: {first}**", f"**Format number: {first + 2}**"))
    return first


def run(plugin, site, *args):
    done = subprocess.run(["node", f"{plugin}/skills/setup/scripts/format.mjs", *args], cwd=site, capture_output=True, text=True)
    return done.returncode, done.stdout + done.stderr


def raise_number(site, number):
    write(site, {NUMBER: json.dumps({"format": number}, indent=2) + "\n"})


def test(folder):
    plugin = f"{folder}/plugin"
    first = sample(plugin)
    middle, last = first + 1, first + 2
    new = files(f"{plugin}/shared/template")

    def site(name, changes=None):
        path = f"{folder}/{name}"
        shutil.copytree(f"{ROOT}/shared/template", path, ignore=shutil.ignore_patterns("node_modules", "dist", ".astro"))
        write(path, changes or {})
        return path

    check(check_updates(plugin) == [], f"the sample's own updates: {check_updates(plugin)}")

    # Untouched: ends as the new template, but for what is done by hand.
    clean = site("clean")
    start = files(clean)
    code, text = run(plugin, clean, "show")
    check(code == 0 and "CHANGED BY" not in text and files(clean) == start, f"show, clean: {text}")
    check(run(plugin, clean, "apply", str(last))[0] == 2 and files(clean) == start, "apply skips a number")
    for number in (middle, last):
        code, text = run(plugin, clean, "apply", str(number))
        check(code == 0, f"apply {number}, clean: {text}")
        once = files(clean)
        run(plugin, clean, "apply", str(number))
        check(files(clean) == once, f"apply {number} twice changes something")
        raise_number(clean, number)
    differ = {path for path in set(new) | set(files(clean)) if new.get(path) != files(clean).get(path)}
    check(differ == {"src/i18n/en.json"}, f"clean, at the end, differs in {differ}")
    check(run(plugin, clean, "apply", str(last + 1))[0] == 2, "apply goes past the plugin's number")
    code, text = run(plugin, clean, "compare")
    check(code == 0 and "Every structure file" in text, f"compare, clean: {text}")
    write(clean, {".nvmrc": "24\n"})
    os.remove(f"{clean}/tsconfig.json")
    before = files(clean)
    text = run(plugin, clean, "compare")[1]
    check("different .nvmrc" in text and "missing   tsconfig.json" in text and files(clean) == before, f"compare, changed: {text}")

    # Changed by the person: nothing of theirs is lost, and what clashes is left alone and named.
    template = {path: content.decode() for path, content in files(f"{ROOT}/shared/template").items() if not path.endswith(".svg")}
    theirs = {
        "src/layouts/theme.css": template["src/layouts/theme.css"].replace("--color-accent: #1d4ed8", "--color-accent: #b91c1c"),
        "CLAUDE.md": template["CLAUDE.md"].replace("# Site name", "# Blue Door"),
        "docs/README.md": "My own notes\n",
        "public/humans.txt": "My humans\n",
        "src/components/Footer.astro": template["src/components/Footer.astro"].replace("{text.rss}</a>\n", "{text.rss}</a>\n    <p>Since 2019</p>\n"),
        "scripts/check.mjs": template["scripts/check.mjs"].replace("'node_modules', 'public'", "'node_modules', 'photos', 'public'"),
    }
    changed = site("changed", theirs)
    start = files(changed)
    code, shown = run(plugin, changed, "show")
    check(code == 0 and files(changed) == start, "show changes a file")
    for number in (middle, last):
        run(plugin, changed, "apply", str(number))
        raise_number(changed, number)
    now = {path: content.decode(errors="replace") for path, content in files(changed).items()}
    check("src/layouts/theme.css" not in now, "the moved look is still in the old place")
    look = now.get("src/styles/theme.css", "")
    check("#b91c1c" in look and "--radius-button" in look, "the person's color or the new value was lost in the move")
    check("# Blue Door" in now["CLAUDE.md"] and "src/styles/theme.css" in now["CLAUDE.md"], "CLAUDE.md wasn't merged")
    for path in ("scripts/check.mjs", "docs/README.md", "public/humans.txt", "src/components/Footer.astro"):
        check(now.get(path) == theirs[path], f"{path}: the person's file was changed")
    for line in ("conflict scripts/check.mjs", "keep     docs/README.md", "conflict public/humans.txt", "conflict src/components/Footer.astro", "merge    CLAUDE.md", "merge    src/styles/theme.css"):
        check(line in shown, f"show doesn't say: {line}\n{shown}")

    newer = site("newer")
    raise_number(newer, last + 1)
    check(run(plugin, newer, "show")[0] == 2, "show accepts a newer site")

    # The plugin's check notices what a format change forgot.
    os.remove(f"{plugin}/skills/setup/updates/{middle}/steps.md")
    write(plugin, {"shared/template/.nvmrc": "28\n", f"skills/setup/updates/{last}/after/src/styles/theme.css": "old"})
    found = " ".join(check_updates(plugin))
    check(f"updates/{middle}/steps.md: is missing" in found and "src/styles/theme.css: the last update" in found, f"a forgotten step passes: {found}")


if sys.argv[1:2] == ["--sample"] and len(sys.argv) == 3:
    target = os.path.abspath(sys.argv[2])
    if os.path.exists(target) and os.listdir(target):
        sys.exit(f"{target} isn't empty")
    print(f"The sample plugin, with formats up to {sample(target) + 2}, is in {target}")
    sys.exit()

problems += check_updates(ROOT)
folder = os.path.realpath(tempfile.mkdtemp(prefix="dashless test "))
try:
    test(folder)
finally:
    shutil.rmtree(folder)
for text in problems:
    print(f"- {text}")
print("FAILED" if problems else "ok: the plugin's updates and the script")
sys.exit(bool(problems))
