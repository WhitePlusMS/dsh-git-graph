import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import { satisfies } from 'semver'

const root = resolve(process.argv[2] ?? '.')
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
assert.equal(manifest.license, 'MIT')
for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
  const source = readFileSync(resolve(import.meta.dirname, '..', file))
  assert(source.length && source.equals(readFileSync(resolve(root, file))), file + ' differs from the repository')
}
// Older DSH checks SDK peers. Newer DSH reads engines.dsh with prereleases enabled.
const releases = [
  ['0.2.0-rc', 1, 2], ['0.2.1-alpha', 1, 5], ['0.2.1-rc', 1, 5],
  ['0.2.2-alpha', 2, 3], ['0.2.2-rc', 1, 5], ['0.2.3-alpha', 1, 4],
  ['0.3.0-alpha', 1, 1], ['0.3.0-rc', 1, 5], ['0.4.0-rc', 1, 1],
]
const sdkPeers = Object.entries(manifest.peerDependencies).filter(([name]) => name.startsWith('@deepseek-ai/dsh-'))
assert(sdkPeers.length > 0, 'Missing DSH peer dependencies')
for (const [series, first, last] of releases) {
  for (let n = first; n <= last; n++) {
    const version = series + '.' + n
    assert(satisfies(version, manifest.engines.dsh, { includePrerelease: true }), 'Unsupported DSH ' + version)
    for (const [name, range] of sdkPeers) assert(satisfies(version, range), name + '@' + version)
  }
}
for (const version of ['4.0.4', '4.0.5-alpha.1', '4.0.6-alpha.1', '4.1.0', '4.2.0-alpha.1', '4.2.0', '4.2.1', '4.3.0']) {
  assert(satisfies(version, manifest.peerDependencies['@deepseek-ai/cordis']), 'Cordis ' + version)
}
for (const version of ['24.9.0', '24.24.0', '26.13.1']) assert(satisfies(version, manifest.engines.node), 'Node ' + version)
for (const version of ['0.1.7-rc.2', '0.4.0-alpha.1', '0.5.0-rc.1']) {
  assert(!satisfies(version, manifest.engines.dsh, { includePrerelease: true }), 'Unverified DSH ' + version)
}
for (const entry of ['.', './client', './typert', './remote']) {
  for (const target of Object.values(manifest.exports[entry])) assert(statSync(resolve(root, target)).isFile(), `${entry} → ${target}`)
}

const host = await import(pathToFileURL(resolve(root, manifest.exports['.'].default)))
const typert = await import(pathToFileURL(resolve(root, manifest.exports['./typert'].default)))
const remote = await import(pathToFileURL(resolve(root, manifest.exports['./remote'].default)))
assert.equal(host.name, manifest.name)
assert.equal(typeof host.apply, 'function')
assert(typert.TYPERT.invocations.length > 0)
assert.equal(remote.TYPERT_REMOTE.package, manifest.name)

let registration
const browser = { __ModuleLoader__: { load: value => { registration = value } } }
runInNewContext(readFileSync(resolve(root, manifest.exports['./client'].default), 'utf8'), { window: browser })
assert.equal(registration.id, manifest.name)
const client = registration.factory(module => {
  // The DSH loader provides these at runtime; React context is created eagerly.
  if (module === 'react') return { createContext: () => ({}) }
  if (module === 'react/jsx-runtime') return {}
  throw new Error(`Unexpected browser dependency ${module}`)
})
assert.equal(typeof client.apply, 'function')
assert(client.inject.includes('remote'))
console.log(`[verify-package] ${manifest.name}@${manifest.version} Host, Typert and Client entries load`)
