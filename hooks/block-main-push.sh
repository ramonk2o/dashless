#!/bin/sh
# In a dashless site, stops Claude from pushing straight to main, and asks the person before a merge publishes.
# Runs before every shell command, in every project, so it leaves at once when there is no push or merge, and
# says nothing outside a site.
#
# It prevents accidents; it isn't a security barrier. README.md, "Protection of main", says what it can't catch.
# It uses only what every Mac has (sh and awk), because Node.js, Python and jq may be missing.
# When it can't run at all, Claude Code goes on with the command.

input=$(cat)
case $input in *git*push* | *gh*merge*) ;; *) exit 0 ;; esac

decide() { # deny or ask, and the reason, which can't hold quotes, backslashes or line breaks
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"%s","permissionDecisionReason":"%s"}}\n' "$1" "$2"
  exit 0
}

# Merging is the approved way to publish, so it asks instead of stopping, at every merge, whatever its branch.
merging='This publishes a change: it merges a pull request into main, and the site goes live with it within a few minutes. Say yes only if you have seen the change and approved it. If you say no, nothing is published and the site stays as it is.'

approved='The approved way: push the changes to another branch, which is a separate copy of the work, open a pull request, which is a request to bring them into main, show the person what will change, and merge it only after their explicit OK. Explain this to the person in their language and in plain words, and do not look for another way to push to main.'

# Finds the site a folder belongs to: the first folder going up that has .dashless/, unless another repository comes first.
find_site() {
  at=$1
  if [ -d "$at" ]; then at=$(CDPATH='' cd -- "$at" 2>/dev/null && pwd -P); fi
  while [ -n "$at" ]; do
    if [ -d "$at/.dashless" ]; then site=$at; return 0; fi
    if [ -e "$at/.git" ]; then return 1; fi
    at=${at%/*}
  done
  return 1
}

events=$(printf '%s' "$input" | LC_ALL=C awk -f "$(dirname "$0")/read-command.awk" 2>/dev/null)
case $events in
  *end) ;;
  *)
    find_site "$PWD" || exit 0
    decide deny "dashless could not read this command to check whether it pushes to main, the version of the site that is live, so it did not run. Run the push on its own, as a simple command such as: git push origin name-of-the-branch. $approved"
    ;;
esac

unit=$(printf '\037') item=$(printf '\036') unknown=$(printf '\002') current=$(printf '\003')
moved_in='' moved_to=''
hits=0 # pushes that reach main
merges=''
only_branch=yes unclear=''

in_repository() {
  if [ -n "$git_folder" ]; then set -- --git-dir="$git_folder" "$@"; fi
  git -C "$folder" "$@" </dev/null 2>/dev/null
}

# The branch the command will be on at this point, which an earlier part of it may have changed.
find_branch() {
  if [ "$moved_in" = "$site" ]; then branch=$moved_to; else branch=$(in_repository symbolic-ref --short -q HEAD); fi
}

hit() { hits=$((hits + 1)); if [ "$1" != branch ]; then only_branch=no; fi; }

judge_ref() {
  ref=${1#+}
  case $ref in
    '^'*) return ;;
    :) hit all; return ;;
    :*) to=${ref#:}; kind=delete ;;
    *:?*) to=${ref#*:}; kind=branch ;;
    *)
      to=${ref%:}; kind=branch
      case $to in HEAD | @) to=$current ;; esac
      # With push.default=upstream, a branch goes to the one it follows.
      if [ "$remove" = 0 ] && [ "$push_default" = upstream ] &&
        [ "$(in_repository config "branch.${to#refs/heads/}.merge")" = refs/heads/main ]; then to=main; fi
      ;;
  esac
  if [ "$remove" = 1 ]; then kind=delete; fi
  case $to in *"$current"*) to=${to%%"$current"*}$branch${to#*"$current"} ;; esac
  # Compared as a pattern: * comes from refs such as refs/heads/*, or stands for an unknown part.
  pattern=$to certain=yes
  while :; do
    case $pattern in *"$unknown"*) pattern=${pattern%%"$unknown"*}*${pattern#*"$unknown"} certain=no ;; *) break ;; esac
  done
  for name in main heads/main refs/heads/main; do
    # shellcheck disable=SC2254
    case $name in $pattern)
      hit $kind
      if [ $certain = no ]; then unclear=yes; fi
      return
      ;;
    esac
  done
}

judge_push() {
  find_branch
  if [ -z "$push_default" ]; then push_default=$(in_repository config push.default); fi
  if [ "$push_default" = tracking ]; then push_default=upstream; fi
  if [ -z "$remote" ]; then
    remote=$(in_repository config "branch.$branch.pushRemote" || in_repository config remote.pushDefault ||
      in_repository config "branch.$branch.remote" || echo origin)
  fi
  if [ -n "$mode" ]; then hit "$mode"; return; fi

  if [ -z "$refs" ]; then
    if [ "$(in_repository config --type=bool "remote.$remote.mirror")" = true ]; then hit mirror; return; fi
    refs=$(in_repository config --get-all "remote.$remote.push" | tr '\n' "$item")
  fi
  if [ -n "$refs" ]; then
    rest=$refs$item
    while [ -n "$rest" ]; do
      one=${rest%%"$item"*} rest=${rest#*"$item"}
      if [ -n "$one" ]; then judge_ref "$one"; fi
    done
    return
  fi

  case $push_default in
    nothing) return ;;
    matching) hit all; return ;;
  esac
  case $branch in
    main) hit branch ;;
    *"$unknown"*) hit branch; unclear=yes ;;
    *)
      # A branch that follows main: git sends it to main, or stops and suggests doing so.
      if [ "$push_default" != current ] && [ "$(in_repository config "branch.$branch.remote")" = "$remote" ] &&
        [ "$(in_repository config "branch.$branch.merge")" = refs/heads/main ]; then hit branch; fi
      ;;
  esac
}

# Whether the push goes to a repository with nothing in it, asked to the repository itself. No answer means no.
is_empty() {
  addresses=$(in_repository remote get-url --push --all "$1") || addresses=$1
  ssh=${GIT_SSH_COMMAND:-$(in_repository config core.sshCommand || echo ssh)}
  while IFS= read -r address; do
    if [ -z "$address" ]; then return 1; fi
    found=$(
      GIT_TERMINAL_PROMPT=0 GIT_ASKPASS=false SSH_ASKPASS=false GIT_SSH_COMMAND="$ssh -o BatchMode=yes"
      export GIT_TERMINAL_PROMPT GIT_ASKPASS SSH_ASKPASS GIT_SSH_COMMAND
      if [ -n "$git_folder" ]; then set -- --git-dir="$git_folder"; else set --; fi
      git -C "$folder" "$@" ls-remote -- "$address" </dev/null 2>/dev/null &
      asked=$!
      (sleep 10; kill $asked) </dev/null >/dev/null 2>&1 &
      wait $asked || echo failed
      kill $! 2>/dev/null
    )
    if [ -n "$found" ]; then return 1; fi
  done <<END
$addresses
END
}

while IFS=$unit read -r what folder git_folder a b c d e; do
  case $what in switch | rename | push | merge) ;; *) continue ;; esac
  case $git_folder in
    */.git | */.git/*) find_site "${git_folder%%/.git*}" || continue ;;
    *) find_site "$folder" || continue ;;
  esac
  # The folder may not exist yet, when an earlier part of the command creates it.
  if [ ! -d "$folder" ]; then folder=$site; fi
  case $what in
    switch)
      if [ "$b" = - ]; then b=$(in_repository rev-parse --abbrev-ref '@{-1}'); fi
      # git checkout also takes the name of a file, which changes no branch.
      if [ "$a" = checkout ] && [ -e "$folder/$b" ] && ! in_repository show-ref --verify -q "refs/heads/$b"; then continue; fi
      moved_in=$site moved_to=$b
      ;;
    rename)
      find_branch
      if [ -z "$a" ] || [ "$a" = "$branch" ]; then moved_in=$site moved_to=$b; fi
      ;;
    merge) merges=yes ;;
    push)
      push_default=$a mode=$b remove=$c remote=$d refs=$e
      before=$hits
      judge_push
      if [ $hits -gt "$before" ]; then hit_remote=$remote hit_folder=$folder hit_git_folder=$git_folder; fi
      ;;
  esac
done <<END
$events
END

if [ $hits = 0 ]; then
  if [ -n "$merges" ]; then decide ask "$merging"; fi
  exit 0
fi

if [ -n "$unclear" ]; then
  decide deny "dashless stopped this command: it could not tell which branch the push goes to, and it might be main, the version of the site that is live. Nothing was sent. Write the name of the branch in full, such as: git push origin name-of-the-branch. $approved"
fi

# main has to reach a new repository once. It can only happen while nothing is there, and the person confirms it.
folder=$hit_folder git_folder=$hit_git_folder
if [ $hits = 1 ] && [ $only_branch = yes ] && is_empty "$hit_remote"; then
  decide ask "This sends the first version of the site to its online repository, which is still empty. It goes to main, the version that is live or will be once the site is connected. Say yes only if you have approved this version. From then on, dashless stops any push straight to main.${merges:+ The same command also merges a pull request: $merging}"
fi

decide deny "dashless stopped this command: it would send changes straight to main, the version of the site that is live, skipping the step where the person sees them and approves. Nothing was sent. $approved"
