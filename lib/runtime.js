import { defineTool } from '@deepseek-ai/dsh-tools';
import { MAX_COMMITS } from "./domain.js";
import { loadGitGraph } from "./git.js";
import { GitGraphRemoteService } from "./remote-service.js";
export const GRAPH_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    properties: {
        path: { type: 'string', required: true },
        state: { type: 'string', required: true, enum: ['not-git', 'empty', 'ready'] },
        branch: { oneOf: [{ type: 'string' }, { type: 'null' }], required: true },
        head: { oneOf: [{ type: 'string' }, { type: 'null' }], required: true },
        remotes: { type: 'array', required: true, items: { type: 'string' } },
        // Every snapshot lists branch tips; the tool output accepts the same field
        // the Host sends instead of dropping the read as an invalid result.
        branches: {
            type: 'array',
            required: true,
            items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    name: { type: 'string', required: true },
                    hash: { type: 'string', required: true },
                    kind: { type: 'string', required: true, enum: ['local', 'remote'] },
                    isCurrent: { type: 'boolean', required: true },
                    aliases: { type: 'array', items: { type: 'string' } },
                },
            },
        },
        workingTree: {
            type: 'object',
            additionalProperties: false,
            required: true,
            properties: {
                changed: { type: 'boolean', required: true },
                summary: { type: 'string', required: true },
            },
        },
        commits: {
            type: 'array',
            required: true,
            items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    hash: { type: 'string', required: true },
                    parents: { type: 'array', required: true, items: { type: 'string' } },
                    author: { type: 'string', required: true },
                    email: { type: 'string', required: true },
                    date: { type: 'string', required: true },
                    committerDate: { type: 'string', required: true },
                    subject: { type: 'string', required: true },
                    body: { type: 'string' },
                    refs: {
                        type: 'array',
                        required: true,
                        items: {
                            type: 'object',
                            additionalProperties: false,
                            properties: {
                                kind: { type: 'string', required: true, enum: ['head', 'remote', 'tag', 'stash'] },
                                name: { type: 'string', required: true },
                            },
                        },
                    },
                    isHead: { type: 'boolean', required: true },
                },
            },
        },
        hasMore: { type: 'boolean', required: true },
        searchTruncated: { type: 'boolean', required: true },
    },
};
export function summaryText(value) {
    const branch = value.branch === null ? 'detached/unknown' : value.branch;
    const head = value.head === null ? 'no commits' : value.head.slice(0, 12);
    const shown = value.commits.slice(0, 8);
    const lines = [`Git graph: ${value.path}`, `state=${value.state}, branch=${branch}, head=${head}, ${value.workingTree.summary}`,
        `commits=${value.commits.length}, shown=${shown.length}, omitted=${value.commits.length - shown.length}, hasMore=${value.hasMore}, searchTruncated=${value.searchTruncated}`];
    if (value.searchTruncated)
        lines.push('Search stopped at the scan limit. This does not establish absence from the full history.');
    for (const commit of shown) {
        const refs = commit.refs.length === 0 ? '' : ` [${commit.refs.map(ref => ref.name).join(', ')}]`;
        const parents = commit.parents.slice(0, 8).map(parent => parent.slice(0, 12)).join(', ');
        lines.push(`${commit.hash.slice(0, 12)} ${commit.subject.slice(0, 400)}${refs.slice(0, 400)} (parents: ${parents || 'none'}${commit.parents.length > 8 ? ', …' : ''})`);
    }
    return lines.join('\n');
}
/** Register the single read-only Git graph tool. */
export function apply(ctx) {
    // The service resolves each request's Agent workspace. Sidebar reads use
    // Typert RPC directly, independently of the model-facing tool.
    new GitGraphRemoteService(ctx);
    ctx.systemPrompt.section({
        name: 'tool:git_graph',
        order: 116,
        text: `Use git_graph to inspect the repository commit topology, branch/tag/remote references, and working-tree state. Use path to select the repository, max_commits (1 to ${MAX_COMMITS}, default 100) to limit results, all to include all refs, and first_parent to follow the first parent only. Use glob to filter branches instead of all, search to match commit metadata, and sort to choose date, author-date, or topological order. This tool is read-only.`,
    });
    ctx.tools.register(defineTool({
        name: 'git_graph',
        description: 'Read a repository Git graph with commits, parents, branch/tag/remote references, HEAD, and working-tree state. This tool is read-only.',
        parameters: {
            path: { type: 'string', description: 'Repository directory. Defaults to the current session workspace.' },
            max_commits: { type: 'number', description: `Maximum commits to load, from 1 to ${MAX_COMMITS}. Defaults to 100.` },
            all: { type: 'boolean', description: 'Include all reachable refs. Defaults to true.' },
            first_parent: { type: 'boolean', description: 'Follow only first parents. Defaults to false.' },
            glob: { type: 'array', description: 'Branch-name glob filters (OR); overrides --all when provided.', items: { type: 'string' } },
            search: { type: 'string', description: 'Bounded free-text search (result indicates truncation) across hash, subject, author, email, ref name and date.' },
            sort: { type: 'string', description: 'Commit ordering: date, author-date, or topological. Defaults to date.', enum: ['date', 'author-date', 'topological'] },
        },
        output: {
            schema: GRAPH_OUTPUT_SCHEMA,
            render: (_args, value) => [{ type: 'text', text: summaryText(value) }],
            presentationMeta: (_args, value) => value,
        },
        timeoutMs: 30_000,
        execute: (args, exec) => loadGitGraph(ctx, {
            ...(args.path === undefined ? {} : { path: args.path }),
            ...(args.max_commits === undefined ? {} : { maxCommits: args.max_commits }),
            ...(args.all === undefined ? {} : { all: args.all }),
            ...(args.first_parent === undefined ? {} : { firstParent: args.first_parent }),
            ...(args.glob === undefined ? {} : { glob: args.glob }),
            ...(args.search === undefined ? {} : { search: args.search }),
            ...(args.sort === undefined ? {} : { sort: args.sort }),
        }, exec),
        presentCall: args => ({
            card: 'generic',
            title: 'Load Git graph',
            kind: 'read',
            ...args.path === undefined ? {} : { locations: [{ path: args.path, line: 1 }] },
        }),
    }));
    console.info('[git-graph] Host service registered; model git_graph tool is read-only');
}
