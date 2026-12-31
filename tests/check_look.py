#!/usr/bin/env python3
"""Checks what the site's check finds of the look: python3 tests/check_look.py

Plants colors and fonts in a copy of the template and compares the lines that check-look.mjs names with the
ones marked here. A line that must be named has the mark @@; a line without it must pass. Needs Node.js and
no network: the site isn't built.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE = os.path.join(ROOT, "shared/template")
MARK = "@@"

CASES = {
    "src/components/Values.astro": """---
// A comment may say #ff0000, red or bg-red-500.
const hex = '#ff0000';@@
const upper = "#ABC";@@
const call = 'rgb(255 0 0 / 50%)';@@
const look = open ? 'p-card bg-red-500' : 'p-card';@@
const style = { color: 'tomato', width: '2rem' };@@
const border = `1px solid #dbe2ea`;@@
const pattern = /["'#]fff/;
const after = 'hsl(0, 100%, 50%)';@@
const anchor = { href: '#add', id: 'fade', label: 'Red' };
const count = total / 2; const half = "#content";
const kind = 'red';
---
<p style="color: red">a</p>@@
<p style="color: var(--color-accent); background: transparent">a</p>
<p style={{ color: 'red' }}>a</p>@@
<p style={`width: ${half}; background: oklch(0.6 0.2 20)`}>a</p>@@
<p style={{ color: 'currentColor', background: 'inherit' }}>a</p>
<svg fill="#f00"><path stroke="currentColor" fill="none" /></svg>@@
<svg><path fill="white" /></svg>@@
<svg viewBox="0 0 1 1"><path fill="url(#fade)" stroke="currentColor" /></svg>
<a href="#add">Red, white and #fff in a text, rgb(1, 2, 3) too</a>
<a href={'#decade'} id="cafe" title="#fff">It's the "red" one</a>
<!-- <p style="color: red"> -->
<Fragment set:html={`<b style="color:red">Red</b>`} />@@
<meta name="theme-color" content="#1d4ed8" />@@
{items.map((item) => (
  <li class="bg-red-500">It's {item > 2 ? 'red' : 'blue'}</li>@@
))}
{open && <b class={`text-${size} text-white`}>a</b>}@@
<div
  class="p-card
    hover:bg-red-500"@@
>a</div>
""",
    "src/components/Classes.astro": """<p class="bg-red-500">a</p>@@
<p class="hover:bg-red-500 p-card">a</p>@@
<p class="dark:md:hover:text-slate-900">a</p>@@
<p class="bg-red-500/50">a</p>@@
<p class="border-t-black/[.06]">a</p>@@
<p class="from-white to-background">a</p>@@
<p class="!bg-zinc-50">a</p>@@
<p class="bg-zinc-50!">a</p>@@
<p class="group-data-[state=open]:ring-offset-mauve-200">a</p>@@
<p class="[&_a:hover]:text-red-500">a</p>@@
<p class="bg-[#f00]">a</p>@@
<p class="hover:bg-[#ff0000]/50">a</p>@@
<p class="bg-[rgb(255,0,0)]">a</p>@@
<p class="text-[color:red]">a</p>@@
<p class="border-[red]">a</p>@@
<p class="[color:red]">a</p>@@
<p class="[--tone:#f00]">a</p>@@
<p class="shadow-[0_1px_2px_#0003]">a</p>@@
<p class="bg-(--color-red-500)">a</p>@@
<p class:list={['p-card', { 'bg-red-500': open }]}>a</p>@@
<p class:list={['p-card', open && 'fill-white']}>a</p>@@
<p class={open ? 'text-text' : 'text-black'}>a</p>@@
<p class="bg-accent hover:bg-accent-hover text-on-accent border-border/50 text-muted">a</p>
<p class="text-current bg-transparent fill-current border-inherit">a</p>
<p class="font-black whitespace-pre grid-cols-12 z-50 mt-[3px] text-[0.9em] w-[calc(100%-1rem)]">a</p>
<p class="mask-[linear-gradient(#000,transparent)] bg-[url(#fade)] before:content-['#fff']">a</p>
<p class="bg-[color-mix(in_oklab,var(--color-accent)_20%,transparent)]">a</p>
""",
    "src/components/Style.astro": """<div class="red" id="fed"></div>
<style>
  /* color: red; #fff */
  .red, #fed, a:hover { color: var(--color-text); }
  .b { color: red; }@@
  .c { border: 1px solid #ccc }@@
  .d { background: linear-gradient(to right, var(--color-accent), hsl(0 0% 50%)); }@@
  .e { color: rgb(from var(--color-accent) r g b / 50%); fill: currentColor; }
  .f { @apply p-card bg-red-500; }@@
  .g { color: var(--color-red-500); }@@
  .h { --tone: gold; }@@
  .i { content: '#fff red'; background: url('red.png'); font-family: Tan; grid-area: linen; }
  .j { mask-image: linear-gradient(black, transparent); }
  .k { &:hover { text-decoration: underline crimson; } }@@
  @media (min-width: 40rem) { .l { outline-color: color(display-p3 1 0 0); } }@@
  .m { color: light-dark(var(--color-text), oklab(0.4 0 0)); }@@
</style>
<script>
  const line = document.querySelector('#fed');
  line.style.color = 'red';@@
  line.style.background = '#eee';@@
  if (location.hash === '#add') line.textContent = 'red';
  // line.style.color = 'red';
  line.style.cssText = 'color: teal';@@
</script>
""",
    "src/components/extra.css": """.a { color: #ff0000; }@@
.b {
  background:
    #123456;@@
}
#cafe:target { color: inherit; }
@theme { --color-brand: oklch(0.5 0.1 200); }@@
""",
    "src/i18n/look.ts": """export const line = '#ff0000';@@
export const card = 'rounded-card bg-emerald-600/20';@@
export const page = { href: '/blog/#add', slug: 'red', url: 'https://example.com/#fff' };
export const issue = 'See #123 for the red one';
const less = 4 < 5 && page.slug > 'a'; // '#fff'
export const chart = { fill: 'red', backgroundColor: 'rgba(0,0,0,.5)' };@@
export const text = `Color ${less ? 'red' : 'blue'}`;
""",
    "src/content/posts/colors/en.md": """---
title: "Red, white and #fff"
description: "How to use bg-red-500 and color: red"
date: 2026-01-01
---

The color red is #ff0000, or rgb(255, 0, 0). See [the end](#add) and `<p style="color: red">`.

```html
<p style="color: red" class="bg-red-500">sample</p>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
```

    <p style="color: red">sample</p>

<p style="color: red">real</p>@@

<span class="bg-[#f00]">real</span>@@
""",
    "public/extra.css": "a { color: #f00 }@@\n",
    "public/page.html": """<p style="color: red">a</p>@@
<p>red</p>
""",
    "src/components/Fonts.astro": """---
const sheet = 'https://fonts.googleapis.com/css2?family=Inter';@@
---
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" />@@
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />@@
<link href="//fonts.bunny.net" rel="dns-prefetch" />@@
<link rel="preload" as="font" href="https://example.com/a.woff2" />@@
<link rel="stylesheet" href={`https://use.typekit.net/${id}.css`} />@@
<link@@
  rel="stylesheet"
  href="https://example.org/look.css" />
<script is:inline src="https://use.typekit.net/abc.js"></script>@@
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter');@@
  @import "https://example.org/a.css";@@
  @font-face {
    font-family: Inter;
    src: url('/fonts/inter.woff2') format('woff2'),
      url(https://fonts.gstatic.com/s/inter.woff2);@@
  }
</style>
<script>
  new FontFace('Inter', 'url(https://example.org/inter.woff2)');@@
</script>
<link rel="canonical" href="https://example.com/" />
<link rel="preconnect" href="https://www.googletagmanager.com" />
<link rel="stylesheet" href="/look.css" />
<link rel="icon" href="/favicon.svg" />
<a href="https://fonts.google.com/specimen/Inter">Inter</a>
""",
    "src/layouts/theme.css": """@import 'tailwindcss';
@import url('https://fonts.googleapis.com/css2?family=Inter');@@
@theme { --color-*: initial; --color-accent: #1d4ed8; --color-white: #fff; }
a { color: red; }
""",
}


RUN = """
import { readFileSync } from 'node:fs';
const { checkLook } = await import('./scripts/check-look.mjs');
const found = [];
checkLook(JSON.parse(process.argv[1]), { theme: 'src/layouts/theme.css', free: JSON.parse(process.argv[2]), problem: (text) => found.push(text) });
console.log(JSON.stringify(found));
"""


def find(folder, files, free=()):
    done = subprocess.run(["node", "--input-type=module", "-e", RUN, json.dumps(files), json.dumps(list(free))], cwd=folder, capture_output=True, text=True)
    if done.returncode:
        sys.exit(done.stderr)
    return json.loads(done.stdout)


def write(folder, path, text):
    path = os.path.join(folder, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as file:
        file.write(text)


def compare(folder, cases, wrong):
    for path, text in cases.items():
        write(folder, path, text.replace(MARK, ""))
    found = {}
    for text in find(folder, list(cases)):
        path, line, _ = re.match(r"([^:]+):(\d+): (.*)", text).groups()
        found.setdefault((path, int(line)), []).append(text)
    for path, text in cases.items():
        for number, line in enumerate(text.split("\n"), 1):
            named = (path, number) in found
            if named and MARK not in line:
                wrong.append(f"{path}:{number}: named, but it should pass: {line.strip()}\n    {found[(path, number)]}")
            if MARK in line and not named:
                wrong.append(f"{path}:{number}: not named: {line.strip()}")
    return sum(text.count(MARK) for text in cases.values())


with tempfile.TemporaryDirectory() as folder:
    shutil.copytree(TEMPLATE, folder, ignore=shutil.ignore_patterns("node_modules", "dist", ".astro"), dirs_exist_ok=True)
    wrong = []
    template = [os.path.relpath(os.path.join(at, name), folder) for at, _, names in os.walk(f"{folder}/src") for name in names if re.search(r"\.(astro|css|md|ts)$", name)]
    wrong += [f"The template itself: {text}" for text in find(folder, [*template, "astro.config.mjs"])]

    theme = CASES.pop("src/layouts/theme.css")
    planted = compare(folder, CASES, wrong)
    planted += compare(folder, {"src/layouts/theme.css": theme, "src/components/Own.astro": "<p class=\"text-white from-white\">a</p>\n<p class=\"text-black\">a</p>@@\n"}, wrong)
    if find(folder, ["public/extra.css"], ["public/extra.css"]):
        wrong.append("public/extra.css: named, though it's listed as having colors of its own")

    for text in wrong:
        print(f"- {text}")
    print("FAILED" if wrong else f"ok: {planted} planted colors and fonts found, and nothing else")
    sys.exit(bool(wrong))
