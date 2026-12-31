// Lists the drafts of posts in the open site, the newest first. A draft is a branch post/<post>/<language>,
// on GitHub or only on this computer. It reads those branches and the live version, and changes no file.
import { execFileSync } from 'node:child_process';

function run(program, ...args) {
  try {
    return execFileSync(program, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return undefined;
  }
}
const git = (...args) => run('git', ...args);
const isIn = (commit, other) => git('merge-base', '--is-ancestor', commit, other) !== undefined;

const fetched = git('fetch', '--quiet', '--prune', 'origin', '+refs/heads/main:refs/remotes/origin/main', '+refs/heads/post/*:refs/remotes/origin/post/*');
if (fetched === undefined) console.log("GitHub couldn't be reached: this is the list as this computer last saw it.\n");

const requests = JSON.parse(run('gh', 'pr', 'list', '--state', 'open', '--limit', '200', '--json', 'headRefName') ?? 'null');
if (fetched !== undefined && !requests) console.log("The open pull requests couldn't be read, so a draft waiting for the OK isn't marked.\n");

function branches(prefix) {
  const found = git('for-each-ref', '--format=%(refname)', prefix + 'post/') || '';
  return found.split('\n').filter(Boolean).map((ref) => ref.slice(prefix.length));
}
const HERE = 'refs/heads/';
const ONLINE = 'refs/remotes/origin/';
const here = new Set(branches(HERE));
const online = new Set(branches(ONLINE));
const open = git('symbolic-ref', '--short', '-q', 'HEAD');

function titleOf(text) {
  const fields = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const value = /^title:[ \t]*(.*?)[ \t]*$/m.exec(fields)?.[1] ?? '';
  if (/^".*"$/.test(value)) return value.slice(1, -1).replace(/\\(["\\])/g, '$1');
  if (/^'.*'$/.test(value)) return value.slice(1, -1).replaceAll("''", "'");
  return value;
}

const drafts = [];
for (const branch of new Set([...here, ...online])) {
  const [, post, language] = /^post\/([^/]+)\/([^/]+)$/.exec(branch) ?? [];
  if (!post) continue;

  const state = [];
  let ref = (online.has(branch) ? ONLINE : HERE) + branch;
  if (!online.has(branch)) state.push('only on this computer');
  else if (here.has(branch) && !isIn(HERE + branch, ref)) {
    state.push(isIn(ref, HERE + branch) ? 'has changes not on GitHub yet' : 'differs between this computer and GitHub');
    ref = HERE + branch;
  } else if (here.has(branch) && !isIn(ref, HERE + branch)) state.push('this computer has an older version: bring it with git pull --ff-only');
  if (branch === open && git('status', '--short')) state.push('has changes not saved');

  const path = `src/content/posts/${post}/${language}.md`;
  const live = git('show', `refs/remotes/origin/main:${path}`);
  const text = git('show', `${ref}:${path}`);
  if (isIn(ref, 'refs/remotes/origin/main')) state.unshift('nothing that is not live already');
  else if (requests?.some((request) => request.headRefName === branch)) state.unshift('waiting for the OK to publish');
  else state.unshift('draft');
  if (live !== undefined) state.push(text === undefined ? 'takes a published post off the site' : 'the post is already published');

  const [seconds, day] = git('log', '-1', '--format=%ct %cs', ref).split(' ');
  drafts.push({ seconds: Number(seconds), line: [titleOf(text ?? live ?? '') || '(no title)', branch, language, day, state.join('; ')].join(' | ') });
}

if (drafts.length === 0) console.log('No drafts.');
else {
  console.log('title | branch | language | last change | state');
  for (const { line } of drafts.sort((a, b) => b.seconds - a.seconds)) console.log(line);
}
