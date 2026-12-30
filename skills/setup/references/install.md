# Installing what is missing

One program at a time, only what the computer test marked `old` or `missing`. After each one, run the computer test again: the next starts only when this one says `ok`. Download from the addresses below only.

Tell the person, before each window opens, what it is and what to click. Installing Node.js, and sometimes Git, needs the password of an administrator of the Mac, typed in the macOS window. A person who isn't one asks whoever is: setup continues later from here.

## Git

`xcode-select --install` opens a window from Apple. The person clicks Install and accepts the license; it can take several minutes. If macOS says the program isn't available, look for Command Line Tools in System Settings, General, Software Update.

If Git is `old` or broken after a macOS update, the same command, or Software Update, renews it.

## Node.js

Update it where it is: the location the computer test prints shows who installed it.

- **By a version manager** (the location has `.nvm`, `fnm`, `.volta`, `asdf` or `mise`): install version 26 with that manager.
- **With Homebrew** (the test's `brew` line gives a location, and Node.js is missing or in that same folder): `brew install node@26` when missing, `brew upgrade node` when old. If the test still says `old`, Homebrew's newest version isn't one the site accepts: run `brew install node@26`, then `brew unlink node && brew link --force --overwrite node@26`, so later sessions find it too.
- **Otherwise,** the official installer:

```
(
cd "$(mktemp -d)"
base=https://nodejs.org/dist/latest-v26.x
curl -fsSLO "$base/SHASUMS256.txt"
file=$(awk '$2 ~ /\.pkg$/ {print $2}' SHASUMS256.txt)
curl -fLO "$base/$file"
grep " $file\$" SHASUMS256.txt | shasum -a 256 -c - && open "$file"
)
```

The last command opens the installer only if the file arrived intact.

If the test still says `old` after an install that worked, this session's path reaches the old version first. Run the test with the new version's folder first in the path, and start every later command the same way. With a version manager, also make 26 its default, so the next session finds it.

## GitHub CLI

- **With Homebrew:** `brew install gh`.
- **Otherwise,** the official program, in the person's own folder, without a password:

```
(
cd "$(mktemp -d)"
case "$(uname -m)" in arm64) arch=arm64 ;; *) arch=amd64 ;; esac
version=$(curl -fsSLI -o /dev/null -w '%{url_effective}' https://github.com/cli/cli/releases/latest | sed 's|.*/v||')
base="https://github.com/cli/cli/releases/download/v$version"
file="gh_${version}_macOS_${arch}.zip"
curl -fsSLO "$base/gh_${version}_checksums.txt"
curl -fLO "$base/$file"
grep " $file\$" "gh_${version}_checksums.txt" | shasum -a 256 -c - && mkdir -p "$HOME/.local/bin" && unzip -ojq "$file" '*/bin/gh' -d "$HOME/.local/bin"
)
```

Don't use GitHub CLI's `.pkg` installer: it isn't signed, so macOS blocks it.
