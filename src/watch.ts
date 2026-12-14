import { watch, type FSWatcher } from 'node:fs'
import { join } from 'node:path'

export function relevantChange(path: string): boolean {
  const name = path.replaceAll('\\', '/')
  if (name.startsWith('.git/')) return /^\.git\/(HEAD|index|config|packed-refs|refs\/.+|worktrees\/[^/]+\/(HEAD|index))$/u.test(name) && !name.endsWith('.lock')
  return !/(^|\/)(node_modules|\.scratch|\.git)(\/|$)/u.test(name)
}

/** Keep event collection alive across RPC requests and slow graph reloads. */
export class RepositoryWatches {
  private readonly entries = new Map<string, { read: () => number; close: () => void }>()
  private sequence = 0

  async revision(key: string, resolve: () => Promise<{ root: string; common: string }>): Promise<number> {
    const current = this.entries.get(key)
    if (current) return current.read()
    const { root, common } = await resolve()
    const concurrent = this.entries.get(key)
    if (concurrent) return concurrent.read()
    const watchers: FSWatcher[] = []
    let revision = ++this.sequence
    let quiet: ReturnType<typeof setTimeout> | undefined
    let expiry: ReturnType<typeof setTimeout>
    const close = () => {
      clearTimeout(expiry)
      clearTimeout(quiet)
      for (const watcher of watchers) watcher.close()
      this.entries.delete(key)
    }
    const observe = (directory: string, prefix: string) => {
      const watcher = watch(directory, { recursive: true, persistent: false }, (_, name) => {
        if (name && !relevantChange(prefix + name)) return
        clearTimeout(quiet)
        quiet = setTimeout(() => { revision = ++this.sequence }, 750)
      })
      watchers.push(watcher)
      watcher.on('error', close)
    }
    try {
      observe(root, '')
      if (common !== join(root, '.git')) observe(common, '.git/')
    } catch (error) { close(); throw error }
    const read = () => {
      clearTimeout(expiry)
      expiry = setTimeout(close, 45000)
      expiry.unref()
      return revision
    }
    this.entries.set(key, { read, close })
    return read()
  }

  dispose() {
    for (const entry of this.entries.values()) entry.close()
  }
}
