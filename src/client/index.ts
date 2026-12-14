/** Browser half: a session-bound Git Graph page in the native right sidebar. */
import type { Context } from '@deepseek-ai/cordis'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-api-gateway/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import { TYPERT_REMOTE } from '../typert.remote-client.ts'
import { GitGraphView, type GitGraphViewInjected } from './GitGraphView.tsx'
import { installGitGraphStyles } from './styles.ts'
import { en, NS, zh } from './locales.ts'

export const inject = ['remote', 'remote.session', 'slots', 'locale', 'sidebarRightTabs']

/** Narrow structural view of the already-installed Session Remote. */
interface SessionPathRemote {
  readonly canOpenWorkspacePath: () => Promise<RemoteResult<boolean>>
  readonly openWorkspacePath: (request: { readonly path: string }, signal?: AbortSignal) => Promise<RemoteResult<unknown>>
}

export function apply(ctx: Context): void {
  ctx.effect(installGitGraphStyles)
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'git-graph dictionaries')
  const t = ctx.locale.bind(NS)
  const remoteReady = ctx.remote.$mount(TYPERT_REMOTE)
  ctx.effect(() => remoteReady, 'git-graph remote')
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: 'dsh-git-graph',
    kind: 'git-graph',
    title: () => t('view.title'),
    guide: [{ id: 'git-graph', order: 20, title: () => t('view.title'), description: () => t('guide.description') }],
  }), 'git-graph tab type')
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: 'dsh-git-graph',
    locale: NS,
    inject: (sessionId): GitGraphViewInjected => {
      const remote = async (signal: AbortSignal) => {
        signal.throwIfAborted()
        await remoteReady
        signal.throwIfAborted()
        return ctx.get('remote.gitGraph') as typeof ctx.remote.gitGraph
      }
      const sessionRemote = () => ctx.get('remote.session') as SessionPathRemote
      return {
        repositories: async (request, signal) => (await remote(signal)).repositories(sessionId, request, signal),
        addRepository: async (request, signal) => (await remote(signal)).addRepository(sessionId, request, signal),
        canOpenWorkspacePath: async signal => {
          signal.throwIfAborted()
          const result = await sessionRemote().canOpenWorkspacePath()
          signal.throwIfAborted()
          return result
        },
        openWorkspacePath: async (path, signal) => {
          signal.throwIfAborted()
          return sessionRemote().openWorkspacePath({ path }, signal)
        },
        forRepository: repository => ({
          avatars: async (input, signal) => (await remote(signal)).avatars(sessionId, { repository, input }, signal),
          read: async (input, signal) => (await remote(signal)).read(sessionId, { repository, input }, signal),
          readCommit: async (input, signal) => (await remote(signal)).readCommit(sessionId, { repository, input }, signal),
          readFile: async (input, signal) => (await remote(signal)).readFile(sessionId, { repository, input }, signal),
          readFileDiff: async (input, signal) => (await remote(signal)).readFileDiff(sessionId, { repository, input }, signal),
          watchRepository: async signal => (await remote(signal)).watchRepository(sessionId, { repository }, signal),
          readWorkingTree: async signal => (await remote(signal)).readWorkingTree(sessionId, { repository }, signal),
          readWorkingTreeFile: async (input, signal) => (await remote(signal)).readWorkingTreeFile(sessionId, { repository, input }, signal),
          compare: async (input, signal) => (await remote(signal)).compare(sessionId, { repository, input }, signal),
          metadata: async signal => (await remote(signal)).metadata(sessionId, { repository }, signal),
          checkout: async (input, signal) => (await remote(signal)).checkout(sessionId, { repository, input }, signal),
          checkoutCommit: async (input, signal) => (await remote(signal)).checkoutCommit(sessionId, { repository, input }, signal),
          remoteOperation: async (input, signal) => (await remote(signal)).remoteOperation(sessionId, { repository, input }, signal),
          workspace: async (input, signal) => (await remote(signal)).workspace(sessionId, { repository, input }, signal),
          trackingCheckout: async (input, signal) => (await remote(signal)).trackingCheckout(sessionId, { repository, input }, signal),
          createBranch: async (input, signal) => (await remote(signal)).createBranch(sessionId, { repository, input }, signal),
          addTag: async (input, signal) => (await remote(signal)).addTag(sessionId, { repository, input }, signal),
          deleteTag: async (input, signal) => (await remote(signal)).deleteTag(sessionId, { repository, input }, signal),
          archiveTag: async (input, signal) => (await remote(signal)).archiveTag(sessionId, { repository, input }, signal),
          pushTag: async (input, signal) => (await remote(signal)).pushTag(sessionId, { repository, input }, signal),
          renameBranch: async (input, signal) => (await remote(signal)).renameBranch(sessionId, { repository, input }, signal),
        }),
      }
    },
  }, GitGraphView)), 'git-graph tab body')
  console.info('[git-graph] Native sidebar registered')
}
