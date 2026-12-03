import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, createReadStream } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
process.env.GIT_AUTHOR_DATE = '2026-11-28T00:00:00Z'
process.env.GIT_COMMITTER_DATE = process.env.GIT_AUTHOR_DATE
const scratch = resolve(process.argv[3])
const main = join(scratch, 'control-main')
const source = join(scratch, 'control-sub-source')
const sub = join(main, 'modules', 'child')
const git = (cwd, ...args) => execFileSync('git', ['--no-optional-locks', '-C', cwd, ...args], { encoding: 'utf8' }).trimEnd()
const file = (cwd, path, value) => writeFileSync(join(cwd, path), value)
const commit = (cwd, message) => { git(cwd, 'add', '.'); git(cwd, 'commit', '-m', message) }
const init = cwd => {
  mkdirSync(cwd, { recursive: true })
  git(cwd, 'init', '-b', 'main')
  git(cwd, 'config', 'user.name', 'Fixture')
  git(cwd, 'config', 'user.email', 'fixture@example.invalid')
  git(cwd, 'config', 'core.autocrlf', 'false')
}
if (process.argv[2] === 'init') {
  if (process.argv[4] === 'dual') {
    // Use a distinct workspace root even when the evidence directory itself is inside a checkout.
    const workspace = join(scratch, 'dual-workspace')
    for (const path of ['.', 'frontend/shared', 'backend/shared']) {
      const root = join(workspace, path)
      init(root)
      file(root, 'shared.txt', path + ' base\n')
      commit(root, path + ' base')
    }
  }
  init(source)
  file(source, 'shared.txt', 'sub base\n')
  commit(source, 'Child base')
  git(source, 'switch', '-c', 'feature')
  file(source, 'shared.txt', 'sub feature\n')
  commit(source, 'Child feature')
  git(source, 'switch', 'main')
  init(main)
  file(main, 'shared.txt', 'main base\n')
  commit(main, 'Main base')
  git(main, 'switch', '-c', 'feature')
  file(main, 'shared.txt', 'main feature\n')
  commit(main, 'Main feature')
  git(main, 'remote', 'add', 'origin', '../unreachable-control.git')
  git(main, 'remote', 'add', 'mirror', '../unreachable-mirror.git')
  git(main, 'update-ref', 'refs/remotes/origin/feature', 'feature')
  git(main, 'update-ref', 'refs/remotes/mirror/feature', 'feature')
  git(main, 'tag', 'control-tag')
  git(main, 'switch', '-c', 'remote-tip', 'main')
  file(main, 'shared.txt', 'remote feature\n')
  commit(main, 'Remote feature only')
  git(main, 'update-ref', 'refs/remotes/other/feature', 'remote-tip')
  git(main, 'update-ref', 'refs/remotes/other/HEAD', 'remote-tip')
  git(main, 'update-ref', 'refs/remotes/other/topic/HEAD', 'remote-tip')
  git(main, 'switch', 'main')
  git(main, 'branch', '-D', 'remote-tip')
  git(main, 'merge', '--no-ff', 'feature', '-m', 'Merge main feature')
  git(main, 'update-ref', 'refs/remotes/origin/main', 'main')
  git(main, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
  git(main, '-c', 'protocol.file.allow=always', 'submodule', 'add', '../control-sub-source', 'modules/child')
  commit(main, 'Add direct submodule')
  git(sub, 'update-ref', 'refs/remotes/origin/feature', git(source, 'rev-parse', 'feature'))
  for (const cwd of [main, sub]) {
    file(cwd, 'staged.txt', 'staged fixture\n')
    git(cwd, 'add', 'staged.txt')
    file(cwd, 'staged.txt', 'staged plus worktree fixture\n')
    file(cwd, 'untracked.txt', 'untracked fixture\n')
  }
}
const bytes = args => createHash('sha256').update(args).digest('hex')
const inventory = (cwd, path = '') => Object.fromEntries(readdirSync(join(cwd, path), { withFileTypes: true }).flatMap(entry => {
  if (entry.name === '.git') return []
  const relative = join(path, entry.name)
  return entry.isDirectory() ? Object.entries(inventory(cwd, relative)) : [[relative, bytes(readFileSync(join(cwd, relative)))]]
}))
const snapshot = cwd => ({
  branch: git(cwd, 'branch', '--show-current'),
  head: git(cwd, 'rev-parse', 'HEAD'),
  index: bytes(readFileSync(resolve(cwd, git(cwd, 'rev-parse', '--git-path', 'index')))),
  entries: git(cwd, 'ls-files', '--stage'),
  status: git(cwd, 'status', '--porcelain=v2', '--untracked-files=all'),
  files: inventory(cwd),
})
console.log(JSON.stringify({ main: snapshot(main), sub: snapshot(sub) }, null, 2))
