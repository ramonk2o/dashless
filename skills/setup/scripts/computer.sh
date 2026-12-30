#!/bin/sh
# Tests what a site needs on this Mac: Git, Node.js with npm, and GitHub CLI. Changes nothing.
# One line per program: ok, old or missing, its version and its location. Exits with 0 when all are ok.

if [ "$(uname -s)" != Darwin ]; then
  echo "This isn't a Mac."
  exit 2
fi

# The lowest Node.js the template accepts, from its package.json.
template="$(dirname "$0")/../../../shared/template"
minimum=$(sed -n 's/.*"node": *">=\([0-9.]*\)".*/\1/p' "$template/package.json")
if [ -z "$minimum" ]; then
  echo "The plugin is incomplete: $template/package.json doesn't say which Node.js it needs. Install the plugin again."
  exit 2
fi

# A program installed during this session may be outside the path the session started with.
original=$PATH
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
ready=yes
extra=

line() { printf '%-11s %-8s %s\n' "$1" "$2" "$3"; }
bad() { ready=no; line "$@"; }
good() {
  line "$1" ok "$2 $3"
  folder=$(dirname "$3")
  case ":$original:$extra:" in *":$folder:"*) ;; *) extra="${extra:+$extra:}$folder" ;; esac
}

# macOS has a /usr/bin/git that only opens an install window while the Command Line Tools are missing.
git=$(command -v git)
if [ "$git" = /usr/bin/git ] && ! xcode-select -p >/dev/null 2>&1; then git=; fi
if [ -z "$git" ]; then
  bad Git missing
elif version=$("$git" --version 2>/dev/null); then
  good Git "$(echo "$version" | awk '{print $3}')" "$git"
else
  bad Git old "doesn't run: $git"
fi

# The first Node.js that fits: the session's own, the official installer's, or version 26 kept by Homebrew
# beside a newer one. 26 is what references/install.md installs, so it changes there and here together.
problem=
for node in "$(command -v node)" /usr/local/bin/node /opt/homebrew/opt/node@26/bin/node /usr/local/opt/node@26/bin/node; do
  [ -x "$node" ] || continue
  version=$("$node" --version 2>/dev/null | sed 's/^v//')
  if [ -z "$version" ]; then
    found="doesn't run: $node"
  elif [ $((${version%%.*} % 2)) -eq 1 ] || [ "$(printf '%s\n%s\n' "$minimum" "$version" | sort -V | head -1)" != "$minimum" ]; then
    found="$version $node (needs an even-numbered version, $minimum or later)"
  elif ! PATH="$(dirname "$node"):$PATH" npm --version >/dev/null 2>&1; then
    found="$version $node (npm, which comes with it, doesn't run)"
  else
    problem=
    good Node.js "$version" "$node"
    break
  fi
  problem=${problem:-$found}
done
if [ -n "$problem" ]; then
  bad Node.js old "$problem"
elif [ ! -x "$node" ]; then
  bad Node.js missing
fi

gh=$(command -v gh)
if [ -z "$gh" ]; then
  bad 'GitHub CLI' missing
elif version=$("$gh" --version 2>/dev/null); then
  good 'GitHub CLI' "$(echo "$version" | awk 'NR == 1 {print $3}')" "$gh"
else
  bad 'GitHub CLI' old "doesn't run: $gh"
fi

line brew "$(command -v brew || echo none)" "(used only to install)"

[ -n "$extra" ] && printf '\nUse: export PATH="%s:$PATH"\n' "$extra"
if [ $ready = yes ]; then printf '\nEverything is ready\n'; else exit 1; fi
