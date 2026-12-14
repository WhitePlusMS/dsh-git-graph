import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { chmod, lstat, readFile, unlink, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { assertRepoRelativePath, checkoutGit, runGit, readGitBytes, worktreeBranchOccupant, readIntegrationState, } from "./git.js";
import { localBranchNameFromRef, WORKTREE_HASH } from "./domain.js";
const digest = (value) => createHash('sha256').update(value).digest('hex');
const limit = 6 * 1024 * 1024;
function verify(actual, expected) {
    if (actual !== expected)
        throw Error('仓库或文件已改变，请刷新后重新确认');
}
function validate(root, path) {
    assertRepoRelativePath(path, root);
    if (path.split('/').some((p) => !p || p === '.' || /^\.git$/i.test(p) || /[\\:]/.test(p) || /[. ]$/.test(p)))
        throw Error('不支持此路径');
}
async function disk(root, path) {
    let target = root;
    const parts = path.split('/');
    for (const [i, item] of parts.entries()) {
        target = join(target, item);
        const info = await lstat(target).catch((e) => {
            if (e.code !== 'ENOENT')
                throw e;
        });
        if (!info)
            return null;
        if (i < parts.length - 1) {
            if (!info.isDirectory())
                throw Error('不能通过链接访问文件');
            if (await lstat(join(target, '.git')).catch((e) => {
                if (e.code !== 'ENOENT')
                    throw e;
            }))
                throw Error('请切换到对应仓库');
        }
        else {
            if (!info.isFile() || info.nlink > 1 || info.size > limit)
                throw Error('只支持 6 MB 以内的普通文件');
            const data = await readFile(target);
            return { data, mode: info.mode, key: digest(data) + '/' + info.mode };
        }
    }
    return null;
}
const backups = new Map();
function image(data) {
    const magic = data.subarray(0, 12).toString('hex');
    const mime = magic.startsWith('89504e470d0a1a0a')
        ? 'png'
        : magic.startsWith('ffd8ff')
            ? 'jpeg'
            : /^47494638(37|39)61/.test(magic)
                ? 'gif'
                : /^52494646.{8}57454250/.test(magic)
                    ? 'webp'
                    : magic.startsWith('424d')
                        ? 'bmp'
                        : null;
    if (!mime)
        throw Error('图片格式不支持');
    return { action: 'image', url: 'data:image/' + mime + ';base64,' + data.toString('base64'), bytes: data.length };
}
export function parseStatus(raw) {
    const items = raw.split('\0');
    const changes = [];
    for (let i = 0; i < items.length; i++) {
        const entry = items[i];
        if (!entry)
            continue;
        const xy = entry.slice(0, 2), path = entry.slice(3);
        const oldPath = /[RC]/.test(xy) ? items[++i] : path;
        const conflict = ['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'].includes(xy);
        changes.push({ path, oldPath, index: xy === '??' ? ' ' : xy[0], work: xy[1], conflict });
    }
    return changes;
}
function blame(raw) {
    const lines = [];
    let hash = '', author = '', date = 0, summary = '', line = 0;
    for (const row of raw.split('\n')) {
        if (/^[0-9a-f]{40,64} /.test(row)) {
            hash = row.split(' ')[0];
            line = Number(row.split(' ')[2]);
        }
        else if (row.startsWith('author '))
            author = row.slice(7);
        else if (row.startsWith('author-time '))
            date = Number(row.slice(12));
        else if (row.startsWith('summary '))
            summary = row.slice(8);
        else if (row.startsWith('\t'))
            lines.push({ hash, author, date, summary, line, text: row.slice(1) });
    }
    return { action: 'blame', lines };
}
export async function runWorkspace(ctx, root, q, signal) {
    const git = async (args, codes = [0]) => (await checkoutGit(ctx, root, args, signal, codes)).stdout;
    if ('path' in q)
        validate(root, q.path);
    if (q.action === 'sync') {
        const raw = await git(['status', '--porcelain=v2', '--branch', '--ahead-behind', '-uno']);
        const ab = /^# branch.ab \+(\d+) -(\d+)/m.exec(raw);
        return {
            action: 'sync',
            upstream: /^# branch.upstream (.+)$/m.exec(raw)?.[1] ?? '',
            ahead: Number(ab?.[1] ?? 0),
            behind: Number(ab?.[2] ?? 0),
            known: !!ab,
        };
    }
    if (q.action === 'blame') {
        if (!q.start || q.start > 2147483647)
            throw Error('无效行号');
        return blame(await git(['blame', '--root', '--line-porcelain', '-L', q.start + ',+201', q.hash, '--', q.path]));
    }
    const session = { ctx, root, signal, git };
    if (q.action === 'inspect' || q.action === 'delete')
        return localBranch(session, q);
    if (q.action === 'undo' || q.action === 'preview' || q.action === 'restore' || q.action === 'image')
        return fileVersion(session, q);
    return indexAction(session, q);
}
const done = { action: 'done' };
async function localBranch({ ctx, root, signal, git }, q) {
    const ref = 'refs/heads/' + q.branch;
    if (!localBranchNameFromRef(ref))
        throw Error('无效分支');
    const current = await git(['symbolic-ref', '-q', 'HEAD'], [0, 1]);
    if (current.trim() === ref || (await worktreeBranchOccupant(ctx, root, ref, signal)))
        throw Error('分支正在工作区使用');
    verify((await git(['show-ref', '--verify', '--hash', ref])).trim(), q.hash);
    const head = (await git(['rev-parse', '--verify', 'HEAD'])).trim();
    const token = digest(current + head + ref + q.hash);
    const count = Number(await git(['rev-list', '--count', head + '..' + q.hash]));
    if (q.action === 'inspect')
        return { action: 'inspect', token, count };
    verify(q.token, token);
    if (count && !q.force)
        throw Error('存在未合并的提交');
    verify((await git(['show-ref', '--verify', '--hash', ref])).trim(), q.hash);
    await git(['branch', count && q.force ? '-D' : '-d', '--', q.branch]);
    return done;
}
async function fileVersion({ ctx, root, signal, git }, q) {
    const { path } = q, target = join(root, path);
    if (q.action === 'image' && q.hash === WORKTREE_HASH)
        return image((await disk(root, path))?.data ?? Buffer.alloc(0));
    if (q.action !== 'image' && (await git(['ls-files', '-u', '--', path])))
        throw Error('请先解决文件冲突');
    if (q.action === 'undo') {
        const backup = backups.get(q.token);
        if (!backup || backup.root !== root || backup.path !== path)
            throw Error('备份已过期');
        verify((await disk(root, path))?.key ?? '', backup.after);
        if (backup.file) {
            await writeFile(target, backup.file.data);
            await chmod(target, backup.file.mode);
        }
        else
            await unlink(target);
        backups.delete(q.token);
        return done;
    }
    const tree = await git(['ls-tree', '-z', q.hash, '--', path]);
    const oid = /^100(?:644|755) blob ([a-f0-9]+)\t/.exec(tree)?.[1];
    if (!oid || tree.slice(tree.indexOf('\t') + 1) !== path + '\0')
        throw Error('目标版本没有该普通文件');
    if (Number(await git(['cat-file', '-s', oid])) > limit)
        throw Error('文件超过 6 MB');
    const data = (await runGit(ctx, root, ['cat-file', 'blob', oid], signal, [0], (handle) => readGitBytes(handle, limit))).stdout;
    if (q.action === 'image')
        return image(data);
    const file = await disk(root, path);
    const token = digest(JSON.stringify([root, path, q.hash, file?.key, await git(['ls-files', '--stage', '--', path])]));
    if (q.action === 'preview') {
        const dir = await mkdtemp(join(tmpdir(), 'dsh-restore-'));
        try {
            await writeFile(join(dir, 'before'), file?.data ?? '');
            await writeFile(join(dir, 'after'), data);
            const patch = (await runGit(ctx, dir, ['diff', '--no-index', '--no-ext-diff', '--no-textconv', '--', 'before', 'after'], signal, [0, 1])).stdout;
            return { action: 'preview', patch, exists: !!file, token };
        }
        finally {
            await rm(dir, { recursive: true, force: true });
        }
    }
    verify(q.token, token);
    verify((await disk(root, path))?.key ?? '', file?.key ?? '');
    await git(['restore', '--source=' + q.hash, '--worktree', '--', path]);
    const after = await disk(root, path);
    if (!after)
        throw Error('无法确认恢复结果');
    const id = randomBytes(32).toString('hex');
    if (backups.size >= 10)
        backups.delete(backups.keys().next().value);
    backups.set(id, { root, path, file, after: after.key });
    return { action: 'restored', token: id };
}
async function indexAction({ ctx, root, signal, git }, q) {
    const raw = await git(['status', '--porcelain=v1', '-z', '--untracked-files=all']);
    const changes = parseStatus(raw);
    if (q.action === 'patch') {
        const row = changes.find((c) => c.path === q.path && (q.staged ? c.index : c.work) !== ' ');
        if (!row)
            throw Error('文件状态已改变');
        if (row.work === '?' && !q.staged)
            await disk(root, q.path);
        const patch = !q.staged && row.work === '?'
            ? await git(['diff', '--no-index', '--no-ext-diff', '--no-textconv', '--', '/dev/null', q.path], [0, 1])
            : await git([
                'diff',
                '--no-ext-diff',
                '--no-textconv',
                ...(q.staged ? ['--cached'] : []),
                '--',
                q.path,
                ...(q.staged && row.index === 'R' ? [row.oldPath] : []),
            ]);
        return { action: 'patch', patch };
    }
    const head = (await git(['rev-parse', '-q', '--verify', 'HEAD'], [0, 1])).trim();
    const branch = (await git(['symbolic-ref', '--short', '-q', 'HEAD'], [0, 1])).trim();
    const index = (await runGit(ctx, root, ['ls-files', '--stage', '-z'], signal, [0], async (handle) => {
        const stream = createHash('sha256');
        for await (const chunk of handle.stdout)
            stream.update(chunk);
        return stream.digest('hex');
    })).stdout;
    const token = digest(JSON.stringify([head, branch, raw, index]));
    if (q.action === 'status')
        return {
            action: 'status',
            undos: [...backups]
                .filter(([, b]) => b.root === root)
                .reverse()
                .map(([token, b]) => ({ token, path: b.path })),
            changes,
            head,
            branch,
            token,
            message: head ? (await git(['log', '-1', '--format=%B'])).trim() : '',
        };
    verify(q.token, token);
    if (q.action === 'stage') {
        if (!q.paths.length || q.paths.length > changes.length || new Set(q.paths).size !== q.paths.length)
            throw Error('请选择文件');
        const files = new Map(changes.filter((c) => (q.staged ? c.work : c.index) !== ' ').map((c) => [c.path, c]));
        const paths = q.paths.flatMap((path) => {
            validate(root, path);
            const row = files.get(path);
            if (!row || row.conflict || (q.staged ? row.work : row.index) === ' ')
                throw Error('文件状态已改变或存在冲突');
            return !q.staged && row.index === 'R' ? [row.oldPath, path] : [path];
        });
        await git([...(q.staged ? ['add', '-A'] : ['reset', '-q']), '--', ...paths]);
        return done;
    }
    if (!q.message.trim() || q.message.length > 8192)
        throw Error('提交说明须为 1–8192 个字符');
    if (changes.some((c) => c.conflict) || (head && (await readIntegrationState(ctx, root, signal)).operation))
        throw Error('请先完成进行中的 Git 操作');
    if (q.amend ? !head : !changes.some((c) => c.index !== ' '))
        throw Error('没有可提交的内容');
    await checkoutGit(ctx, root, ['commit', ...(q.amend ? ['--amend'] : []), '-m', q.message], signal, [0], {
        allowSigning: true,
    });
    return done;
}
