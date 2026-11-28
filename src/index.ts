/**
 * DSH Loader entry. The browser half is discovered from package.json
 * `dsh.client` and `exports["./client"]`; it is intentionally not imported by
 * this Host module.
 */
// The Loader name must equal the package name: scripts/verify-package.mjs
// asserts host.name === manifest.name, and dsh-client-modules resolves each
// boot row by that same string.
export const name = '@whiteplusms/dsh-git-graph'
export const inject = ['subprocess', 'tools', 'systemPrompt']
export { apply } from './runtime.ts'
export { GitGraphRemoteService } from './remote-service.ts'
export type * from './domain.ts'
