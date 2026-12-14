import { watch } from 'node:fs';
import { join } from 'node:path';
export function relevantChange(path) {
    const name = path.replaceAll('\\', '/');
    if (name.startsWith('.git/'))
        return /^\.git\/(HEAD|index|config|packed-refs|refs\/.+|worktrees\/[^/]+\/(HEAD|index))$/u.test(name) && !name.endsWith('.lock');
    return !/(^|\/)(node_modules|\.scratch|\.git)(\/|$)/u.test(name);
}
/** Keep event collection alive across RPC requests and slow graph reloads. */
export class RepositoryWatches {
    entries = new Map();
    sequence = 0;
    async revision(key, resolve) {
        const current = this.entries.get(key);
        if (current)
            return current.read();
        const { root, common } = await resolve();
        const concurrent = this.entries.get(key);
        if (concurrent)
            return concurrent.read();
        const watchers = [];
        let revision = ++this.sequence;
        let quiet;
        let expiry;
        const close = () => {
            clearTimeout(expiry);
            clearTimeout(quiet);
            for (const watcher of watchers)
                watcher.close();
            this.entries.delete(key);
        };
        const observe = (directory, prefix) => {
            const watcher = watch(directory, { recursive: true, persistent: false }, (_, name) => {
                if (name && !relevantChange(prefix + name))
                    return;
                clearTimeout(quiet);
                quiet = setTimeout(() => { revision = ++this.sequence; }, 750);
            });
            watchers.push(watcher);
            watcher.on('error', close);
        };
        try {
            observe(root, '');
            if (common !== join(root, '.git'))
                observe(common, '.git/');
        }
        catch (error) {
            close();
            throw error;
        }
        const read = () => {
            clearTimeout(expiry);
            expiry = setTimeout(close, 45000);
            expiry.unref();
            return revision;
        };
        this.entries.set(key, { read, close });
        return read();
    }
    dispose() {
        for (const entry of this.entries.values())
            entry.close();
    }
}
