/** DSH 0.4 exposes this optional service. Older Hosts only have the session cwd. */
interface Registry {
  resolveBySession(id: string): { readonly defaultEnvironmentId: string } | undefined
  environments?: {
    get(id: string): { readonly resources: readonly { kind: string; path: string }[] } | undefined
  }
}

export function additionalDirectories(ctx: object, session: { id: string; header: { cwd?: string } }): string[] {
  if (!session.id || !session.header.cwd || !('get' in ctx) || typeof ctx.get !== 'function') return []
  const registry: Registry | undefined = ctx.get('workspaceRegistry')
  if (!registry?.environments) return []
  const workspace = registry.resolveBySession(session.id)
  if (!workspace) return []
  const resources = registry.environments.get(workspace.defaultEnvironmentId)?.resources ?? []
  return [...new Set(resources.filter(item => item.kind === 'dir' && item.path !== session.header.cwd).map(item => item.path))]
}
