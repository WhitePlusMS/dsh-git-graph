export function additionalDirectories(ctx, session) {
    if (!session.id || !session.header.cwd || !('get' in ctx) || typeof ctx.get !== 'function')
        return [];
    const registry = ctx.get('workspaceRegistry');
    if (!registry?.environments)
        return [];
    const workspace = registry.resolveBySession(session.id);
    if (!workspace)
        return [];
    const resources = registry.environments.get(workspace.defaultEnvironmentId)?.resources ?? [];
    return [...new Set(resources.filter(item => item.kind === 'dir' && item.path !== session.header.cwd).map(item => item.path))];
}
