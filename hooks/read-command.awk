# Reads the hook's input (JSON) and lists, in order, what its shell command does that matters for a push or a merge.
# It only reads: nothing in the command is run. block-main-push.sh decides what to do with the list.
#
# One line per event, fields separated by \037:
#   switch  folder  git-folder  how  branch          how: new, or the subcommand used
#   rename  folder  git-folder  old  new             old is empty for the current branch
#   push    folder  git-folder  push.default  mode  delete  remote  refs (separated by \036)
#   merge   folder                               gh pr merge, which merges a pull request
#   end                                              the input was read to the end
#
# In a value, \002 stands for a part that can't be known before the command runs, and \003 for the current branch.

BEGIN { RS = "\001"; SEP = "\037"; ITEM = "\036"; UNKNOWN = "\002"; CURRENT = "\003"; LONGEST = 20000 }
{ input = input $0 }
END {
  if (!read_json(input)) exit 1
  N = command_length
  P = 1
  parse(COMMAND, "")
  print "end"
}

# --- The input: "cwd" and "tool_input.command" ---

function read_json(text,    c, depth, key, is_list, want_key) {
  JN = split(text, J, "")
  for (JP = 1; JP <= JN; JP++) {
    c = J[JP]
    if (c == "{") { depth++; is_list[depth] = 0; want_key = 1 }
    else if (c == "[") { depth++; is_list[depth] = 1; key[depth] = ""; want_key = 0 }
    else if (c == "}" || c == "]") { depth--; want_key = 0 }
    else if (c == ",") want_key = !is_list[depth]
    else if (c == ":") want_key = 0
    else if (c == "\"") {
      if (want_key) key[depth] = json_string("text")
      else if (depth == 1 && key[1] == "cwd") DIR = json_string("text")
      else if (depth == 2 && key[1] == "tool_input" && key[2] == "command") { json_string("command"); found = 1 }
      else json_string("skip")
    }
  }
  return found && DIR != "" && depth == 0
}

# Reads the string that starts at JP and leaves JP on its closing quote. A command goes to COMMAND, one character each.
function json_string(use,    c, s, i, code) {
  s = ""
  for (JP++; JP <= JN && (c = J[JP]) != "\""; JP++) {
    if (c == "\\") {
      c = J[++JP]
      if (c == "n") c = "\n"
      else if (c == "t") c = "\t"
      else if (c == "r") c = "\r"
      else if (c == "b" || c == "f") c = " "
      else if (c == "u") {
        code = 0
        for (i = 1; i <= 4; i++) code = code * 16 + index("0123456789abcdef", tolower(J[++JP])) - 1
        # Claude Code sends accented letters as they are, so only control characters arrive this way.
        c = code >= 32 && code < 127 ? sprintf("%c", code) : code == 10 ? "\n" : "?"
      }
    }
    if (use == "command") COMMAND[++command_length] = c
    else if (use == "text") s = s c
  }
  return s
}

# --- The shell command. T holds its characters, P is the position and N the length ---

function parse(T, closer,    c, W, count, word, H, tabs, waiting, dir, old) {
  count = waiting = 0
  while (P <= N) {
    c = T[P]
    if (c == " " || c == "\t" || c == "\r") P++
    else if (c == "\\" && T[P + 1] == "\n") P += 2
    else if (c == "#") { while (P <= N && T[P] != "\n") P++ }
    else if (c == "\n") {
      run(W, count); count = 0; P++
      if (waiting) { skip_heredocs(T, H, tabs, waiting); waiting = 0 }
    }
    else if (c == "&" && T[P + 1] == ">") skip_redirect(T)
    else if (c == ";" || c == "|" || c == "&") { run(W, count); count = 0; P++ }
    else if (c == "(") {
      run(W, count); count = 0; P++
      dir = DIR; old = OLD; parse(T, ")"); DIR = dir; OLD = old
    }
    else if (c == ")") {
      run(W, count); count = 0; P++
      if (closer == ")") return
    }
    else if ((c == "<" || c == ">") && T[P + 1] == "(") {
      P += 2
      dir = DIR; old = OLD; parse(T, ")"); DIR = dir; OLD = old
      W[++count] = UNKNOWN
    }
    else if (c == "<" && T[P + 1] == "<" && T[P + 2] != "<") {
      P += 2
      tabs[++waiting] = T[P] == "-"
      if (tabs[waiting]) P++
      while (T[P] == " " || T[P] == "\t") P++
      H[waiting] = read_word(T)
    }
    else if (c == "<" || c == ">") skip_redirect(T)
    else {
      word = read_word(T)
      # The 2 of 2>&1 isn't an argument.
      if (word ~ /^[0-9]+$/ && (T[P] == "<" || T[P] == ">")) continue
      W[++count] = word
    }
  }
  run(W, count)
}

function skip_redirect(T) {
  while (P <= N && index("<>&|", T[P])) P++
  while (T[P] == " " || T[P] == "\t") P++
  read_word(T)
}

# The text of a heredoc is content, not commands.
function skip_heredocs(T, H, tabs, waiting,    i, line, size) {
  for (i = 1; i <= waiting; i++)
    while (P <= N) {
      line = ""; size = 0
      for (; P <= N && T[P] != "\n"; P++) {
        if (tabs[i] && size == 0 && T[P] == "\t") continue
        if (++size < 200) line = line T[P]
      }
      P++
      if (line == H[i]) break
    }
}

function parse_text(text,    T, position, end) {
  position = P; end = N
  N = split(text, T, ""); P = 1
  parse(T, "")
  P = position; N = end
}

function read_word(T,    s, size, c) {
  s = ""; size = 0
  while (P <= N) {
    c = T[P]
    if (index(" \t\r\n;|&()<>", c)) break
    if (c == "'") {
      for (P++; P <= N && T[P] != "'"; P++) if (++size < LONGEST) s = s T[P]
      P++
    } else if (c == "\"") {
      for (P++; P <= N && (c = T[P]) != "\"";) {
        if (c == "$") s = s expand(T)
        else if (c == "`") s = s backquote(T)
        else {
          if (c == "\\" && index("\"\\$`\n", T[P + 1])) c = T[++P]
          if (c != "\n" || T[P - 1] != "\\") if (++size < LONGEST) s = s c
          P++
        }
      }
      P++
    } else if (c == "\\") {
      if (T[P + 1] != "\n") s = s T[P + 1]
      P += 2
    } else if (c == "$" && T[P + 1] == "'") {
      for (P += 2; P <= N && T[P] != "'"; P++) { if (T[P] == "\\") P++; if (++size < LONGEST) s = s T[P] }
      P++
    } else if (c == "$" && T[P + 1] == "\"") P++
    else if (c == "$") s = s expand(T)
    else if (c == "`") s = s backquote(T)
    else if (c == "~" && s == "" && (P == N || index("/ \t\r\n;|&()<>", T[P + 1]))) { s = ENVIRON["HOME"]; P++ }
    else { if (++size < LONGEST) s = s c; P++ }
  }
  return s
}

# The value of what starts with $ at P.
function expand(T,    c, name, start, body, dir, old, level) {
  c = T[P + 1]
  if (c == "(" && T[P + 2] == "(") {
    level = 0
    for (P++; P <= N; P++) {
      if (T[P] == "(") level++
      else if (T[P] == ")" && --level == 0) { P++; break }
    }
    return UNKNOWN
  }
  if (c == "(") {
    P += 2; start = P
    dir = DIR; old = OLD; parse(T, ")"); DIR = dir; OLD = old
    for (body = ""; start < P - 1 && length(body) < 200; start++) body = body T[start]
    return output_of(body)
  }
  if (c == "{") {
    P += 2; name = ""
    for (level = 1; P <= N; P++) {
      if (T[P] == "{") level++
      else if (T[P] == "}" && --level == 0) { P++; break }
      name = name T[P]
    }
    return name ~ /^[A-Za-z_][A-Za-z0-9_]*$/ ? value_of(name) : UNKNOWN
  }
  if (c ~ /[A-Za-z_]/) {
    name = ""
    for (P++; P <= N && T[P] ~ /[A-Za-z0-9_]/; P++) name = name T[P]
    return value_of(name)
  }
  if (c ~ /[0-9@*#?!$-]/) { P += 2; return UNKNOWN }
  P++
  return "$"
}

function backquote(T,    body, dir, old) {
  body = ""
  for (P++; P <= N && T[P] != "`"; P++) {
    if (T[P] == "\\") P++
    if (length(body) < LONGEST) body = body T[P]
  }
  P++
  dir = DIR; old = OLD; parse_text(body); DIR = dir; OLD = old
  return output_of(body)
}

function value_of(name) {
  if (name == "PWD") return DIR
  if (name in VALUE) return VALUE[name]
  if (name in ENVIRON) return ENVIRON[name]
  return UNKNOWN
}

# What a $(...) gives, for the few whose result is known without running them.
function output_of(body) {
  gsub(/[ \t\n]+/, " ", body)
  sub(/^ /, "", body); sub(/ $/, "", body); sub(/ 2> ?\/dev\/null$/, "", body)
  if (body ~ /^git (branch --show-current|rev-parse --abbrev-ref HEAD|symbolic-ref (-q )?--short (-q )?HEAD)$/) return CURRENT
  if (body == "pwd" || body == "git rev-parse --show-toplevel") return DIR
  return UNKNOWN
}

# --- One simple command, already split into words ---

function run(W, count,    i, j, word, name, git_folder, text, dir, old) {
  git_folder = ""
  for (i = 1; i <= count; i++) {
    if (W[i] ~ /^(if|then|else|elif|fi|do|done|while|until|esac|time|!|\{|\})$/) continue
    if (W[i] !~ /^[A-Za-z_][A-Za-z0-9_]*=/) break
    if (W[i] ~ /^GIT_DIR=/) git_folder = path(DIR, substr(W[i], 9))
  }
  if (i > count) { assign(W, 1, count); return }

  # Programs that run the command that follows them.
  while (i <= count && base(W[i]) ~ /^(env|command|builtin|exec|nohup|sudo|nice|caffeinate|timeout|gtimeout)$/) {
    word = base(W[i++])
    while (i <= count && (W[i] ~ /^-/ || W[i] ~ /^[A-Za-z_][A-Za-z0-9_]*=/)) {
      if (W[i] ~ /^GIT_DIR=/) git_folder = path(DIR, substr(W[i], 9))
      if (word ~ /^(env|sudo|nice|timeout|gtimeout)$/ && W[i] ~ /^-[unks]$/) i++
      i++
    }
    if (word ~ /timeout$/) i++
  }
  if (i > count) return
  name = base(W[i++])

  if (name == "git") git(W, i, count, git_folder)
  else if (name ~ /^(export|local|declare|typeset|readonly)$/) assign(W, i, count)
  else if (name == "for" || name == "read") { for (; i <= count && W[i] != "in"; i++) VALUE[W[i]] = UNKNOWN }
  else if (name == "cd" || name == "pushd") {
    while (i <= count && W[i] ~ /^-[A-Za-z]+$/) i++
    if (W[i] == "--") i++
    word = i > count ? ENVIRON["HOME"] : W[i] == "-" ? OLD : W[i]
    # A folder that can't be known leaves the command where it was.
    if (word != "" && !index(word, UNKNOWN)) { OLD = DIR; DIR = path(DIR, word) }
  }
  else if (name == "popd") { word = OLD; OLD = DIR; if (word != "") DIR = word }
  else if (name == "eval") {
    for (text = ""; i <= count; i++) text = text " " W[i]
    parse_text(text)
  }
  else if (name ~ /^(sh|bash|zsh|dash)$/) {
    for (; i <= count && W[i] ~ /^-/; i++)
      if (W[i] ~ /^-[A-Za-z]*c[A-Za-z]*$/) {
        for (j = i + 1; j < count && W[j] ~ /^-/; j++);
        dir = DIR; old = OLD; parse_text(W[j]); DIR = dir; OLD = old
        return
      }
  }
  else if (name == "gh") gh(W, i, count)
}

function gh(W, i, count) {
  i = gh_options(W, i, count)
  if (W[i++] != "pr") return
  i = gh_options(W, i, count)
  # The branch of a pull request, which is never main.
  if (W[i] == "checkout") event("switch", DIR, "", "new", "pull-request")
  else if (W[i] == "merge") merge(W, i + 1, count)
}

# gh takes options, such as -R or --repo and its repository, before pr and before what follows it.
function gh_options(W, i, count) {
  for (; i <= count && W[i] ~ /^-/; i++) if (W[i] == "-R" || W[i] == "--repo") i++
  return i
}

# Every form merges, or turns on a merge that happens later, except help and turning that off. The value of
# an option, such as the text after --body, is skipped: gh merges whatever it says.
function merge(W, i, count,    word) {
  for (; i <= count && W[i] != "--"; i++) {
    word = W[i]
    if (word ~ /^(-h|--help|--disable-auto)$/) return
    if (word ~ /^--(body|body-file|subject|author-email|match-head-commit|repo)$/) i++
    # In letters joined after one -, such as -dt, the last one may take the next word.
    else if (word ~ /^-[^-]/ && match(word, /[bFtAR]/) && RSTART == length(word)) i++
  }
  event("merge", DIR, "")
}

function assign(W, i, count,    at) {
  for (; i <= count; i++)
    if (W[i] ~ /^[A-Za-z_][A-Za-z0-9_]*=/) {
      at = index(W[i], "=")
      VALUE[substr(W[i], 1, at - 1)] = substr(W[i], at + 1)
    }
}

function base(word) { sub(/^.*\//, "", word); return word }

# A path from a folder, without "." and "..".
function path(from, to,    part, n, i, kept, k, s) {
  if (index(to, UNKNOWN)) return from
  n = split(to ~ /^\// ? to : from "/" to, part, "/")
  k = 0
  for (i = 1; i <= n; i++) {
    if (part[i] == "" || part[i] == ".") continue
    if (part[i] == "..") { if (k) k-- } else kept[++k] = part[i]
  }
  s = ""
  for (i = 1; i <= k; i++) s = s "/" kept[i]
  return s == "" ? "/" : s
}

function git(W, i, count, git_folder,    dir, word, default_push, name) {
  dir = DIR; default_push = ""
  for (; i <= count && W[i] ~ /^-/; i++) {
    word = W[i]
    if (word == "-C") dir = path(dir, W[++i])
    else if (word == "-c") {
      word = W[++i]
      if (tolower(word) ~ /^push\.default=/) default_push = substr(word, 14)
    }
    else if (word ~ /^--git-dir=/) git_folder = path(dir, substr(word, 11))
    else if (word == "--git-dir") git_folder = path(dir, W[++i])
    else if (word ~ /^--(work-tree|namespace|config-env|super-prefix|attr-source)$/) i++
  }
  name = W[i++]
  if (name == "push") push(W, i, count, dir, git_folder, default_push)
  else if (name == "switch" || name == "checkout") switch_branch(W, i, count, dir, git_folder, name)
  else if (name == "branch") rename_branch(W, i, count, dir, git_folder)
}

function switch_branch(W, i, count, dir, git_folder, name,    created, target, places, track) {
  created = target = ""; places = track = 0
  for (; i <= count; i++) {
    if (W[i] == "--") { if (i < count) return; break }
    if (W[i] ~ /^(-[cCbB]|--create|--force-create|--orphan)$/) created = W[++i]
    else if (W[i] ~ /^--(create|force-create|orphan)=/) { created = W[i]; sub(/^[^=]*=/, "", created) }
    else if (W[i] ~ /^(-t|--track)/) track = 1
    else if (W[i] == "-" || W[i] !~ /^-/) { places++; target = W[i] }
  }
  if (created != "") event("switch", dir, git_folder, "new", created)
  else if (places == 1) {
    if (track) sub(/^[^\/]*\//, "", target)
    event("switch", dir, git_folder, track ? "new" : name, target)
  }
}

function rename_branch(W, i, count, dir, git_folder,    move, names, first, second) {
  move = names = 0
  for (; i <= count; i++) {
    if (W[i] ~ /^(-[A-Za-z]*[mM]|--move)$/) move = 1
    else if (W[i] !~ /^-/) { names++; first = second; second = W[i] }
  }
  if (move && names) event("rename", dir, git_folder, names > 1 ? first : "", second)
}

function push(W, i, count, dir, git_folder, default_push,    word, long, options, mode, remove, tags, remote, places, refs, n, j, letter) {
  options = 1; mode = remote = refs = ""; remove = tags = places = n = 0
  for (; i <= count; i++) {
    word = W[i]
    if (options && word == "--") options = 0
    else if (options && word ~ /^--/) {
      # Git accepts a long option cut short, such as --del.
      long = word; sub(/=.*/, "", long)
      if (long ~ /^--(dr|h)/) return
      if (long ~ /^--(al|b)/) mode = "all"
      else if (long ~ /^--m/) mode = "mirror"
      else if (long ~ /^--de/) remove = 1
      else if (long ~ /^--ta/) tags = 1
      else if (long ~ /^--rep/) { if (long == word) remote = W[++i]; else { remote = word; sub(/^[^=]*=/, "", remote) } }
      else if (long == word && long ~ /^--(pus|rece|recu|e)/) i++
    }
    else if (options && word ~ /^-./) {
      for (j = 2; j <= length(word); j++) {
        letter = substr(word, j, 1)
        if (letter == "n" || letter == "h") return
        if (letter == "d") remove = 1
        if (letter == "o") { if (j == length(word)) i++; break }
      }
    }
    else if (++places == 1) remote = word
    else if (word == "tag") { i++; n++ }
    else { n++; refs = refs (refs == "" ? "" : ITEM) word }
  }
  # With tags alone, no branch is sent.
  if (mode == "" && refs == "" && (tags || n)) return
  event("push", dir, git_folder, default_push, mode, remove, remote, refs)
}

function event(a, b, c, d, e, f, g, h,    line) {
  line = a SEP b SEP c SEP d SEP e SEP f SEP g SEP h
  gsub(/\n/, " ", line)
  print line
}
