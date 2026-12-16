import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type { GitGraphStashTarget, GitGraphReplayTarget, GitGraphActiveReplay, GitGraphActiveMerge, GitGraphMergeTarget, GitGraphPullTarget, GitGraphFetchBranchTarget, GitGraphRemoteAction, GitGraphRemoteConfig, GitGraphRemoteSettings } from '../domain.ts'
import { localBranchRefFromName } from '../domain.ts'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'

const icons = {
  download: 'M8 1v9m-4-4 4 4 4-4M2 10v4h12v-4',
  eyeOpen: 'M1 8Q8 -2 15 8Q8 18 1 8ZM10 8a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  eyeClosed: 'M1 6Q8 15 15 6M4 9l-2 2m6 0v3m4-5 2 2',
  plus: 'M8 2v12M2 8h12',
  info: 'M15 8a7 7 0 1 1-14 0a7 7 0 1 1 14 0M8 7v4M8 4.5v.2',
  loading: 'M14 8a6 6 0 1 1-6-6',
  alert: 'M8 1 15 14H1ZM8 6v3m0 2v.2',
}
function glyph(path: string) {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}
export function FetchIcon() { return glyph(icons.download) }

// DSH embeds the graph in a resizable pane. Center native top-layer dialogs on that pane.
export function useGraphDialog() {
  const modal = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = modal.current
    const graph = dialog?.closest('[data-git-graph]')
    if (!dialog || !graph) return
    const position = () => {
      const rect = graph.getBoundingClientRect()
      dialog.style.left = (rect.left + rect.width / 2) + 'px'
      dialog.style.top = (rect.top + rect.height / 2) + 'px'
      dialog.style.maxWidth = Math.max(1, rect.width - 20) + 'px'
      dialog.style.maxHeight = Math.max(1, rect.height - 20) + 'px'
    }
    position()
    dialog.showModal()
    const observer = new ResizeObserver(position)
    observer.observe(graph)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      dialog.close()
    }
  }, [])
  return modal
}
export type RemoteReader = (input: GitGraphRemoteAction, signal: AbortSignal) => Promise<RemoteResult<GitGraphRemoteSettings>>

export function useRemoteSettings(reader: RemoteReader | undefined, ready: boolean, revision: number, refresh: () => Promise<boolean>, settingsOpen: boolean, setPullRefreshFailed: (failed: boolean) => void) {
  const [settings, setSettings] = useState<GitGraphRemoteSettings>()
  const [mergeResult, setMergeResult] = useState<GitGraphRemoteSettings['mergeResult']>()
  const [pullResult, setPullResult] = useState<GitGraphRemoteSettings['pullResult']>()
  const [error, setError] = useState<{ message: string; branchAction?: 'applyStash' | 'dropStash' | 'popStash' | 'branchFromStash' | 'pushStash' | 'cherryPick' | 'revert' | 'recoverReplay' | 'merge' | 'continueMerge' | 'abortMerge' | 'pullBranch' | 'fetchBranch' | 'pushBranch' | undefined }>()
  const [dismissed, setDismissed] = useState(false)
  const [operation, setOperation] = useState<GitGraphRemoteAction['action'] | 'fetchAll'>()
  const writer = useRef<AbortController>()
  useEffect(() => () => writer.current?.abort(), [])
  useEffect(() => {
    if (!reader || !ready) return
    const controller = new AbortController()
    void reader({ action: 'list' }, controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (result.ok) setSettings(result.value)
      else setError({ message: result.error.message })
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError({ message: String(cause) }) })
    return () => controller.abort()
  }, [reader, ready, revision, settingsOpen])
  const run = useCallback(async (action: GitGraphRemoteAction | 'fetchAll') => {
    if (!reader || writer.current) return
    const controller = new AbortController()
    writer.current = controller
    setDismissed(false)
    setPullResult(undefined)
    setMergeResult(undefined)
    setOperation(typeof action === 'string' ? action : action.action)
    setError(undefined)
    const branchAction = typeof action !== 'string' && (action.action === 'branchFromStash' || action.action === 'popStash' || action.action === 'dropStash' || action.action === 'applyStash' || action.action === 'pushStash' || action.action === 'cherryPick' || action.action === 'revert' || action.action === 'recoverReplay' || action.action === 'merge' || action.action === 'continueMerge' || action.action === 'abortMerge' || action.action === 'fetchBranch' || action.action === 'pushBranch' || action.action === 'pullBranch') ? action.action : undefined
    let completed: GitGraphRemoteSettings | undefined
    let failure: string | undefined
    try {
      if (action === 'fetchAll') {
        const config = await reader({ action: 'list' }, controller.signal)
        if (!config.ok) throw new Error(config.error.message)
        action = { action: 'fetch', name: null, prune: config.value.fetchAndPrune, pruneTags: config.value.fetchAndPrune && config.value.fetchAndPruneTags }
      }
      const result = await reader(action, controller.signal)
      if (!result.ok) throw new Error(result.error.message)
      completed = result.value
    } catch (cause) {
      failure = cause instanceof Error ? cause.message : String(cause)
    } finally {
      if (!controller.signal.aborted) {
        // Pull moves visible branch labels. Publish its outcome only once those labels are current.
        const refreshed = refresh()
        if (branchAction && branchAction !== 'fetchBranch' && branchAction !== 'pushBranch') {
          const applied = await refreshed
          if (completed && branchAction === 'pullBranch' && !controller.signal.aborted) setPullRefreshFailed(!applied)
        }
        if (!controller.signal.aborted) {
          if (completed) { setSettings(completed); setPullResult(completed.pullResult); setMergeResult(completed.mergeResult) }
          if (failure !== undefined) { setDismissed(false); setError({ message: failure, branchAction }) }
          setOperation(undefined)
        }
      }
      writer.current = undefined
    }
    return completed !== undefined && !controller.signal.aborted
  }, [reader, refresh, setPullRefreshFailed])
  return { settings, mergeResult, clearMergeResult: () => setMergeResult(undefined), pullResult, clearPullResult: () => setPullResult(undefined), pending: operation !== undefined, operation, error, run, dismissed, dismiss: () => { setDismissed(true); setError(undefined) } }
}

export function RemoteFeedback({ controls, t }: { controls: ReturnType<typeof useRemoteSettings>; t: GitGraphTranslate }) {
  const modal = useGraphDialog()
  const status = controls.operation && controls.operation !== 'list' ? t(`remote.running.${controls.operation}`) : ''
  return <dialog ref={modal} className={css.dialog} data-remote-feedback aria-label={t('remote.configuration')}
    onCancel={event => { event.preventDefault(); controls.dismiss() }} onKeyDown={event => {
      event.stopPropagation()
      if (event.key === 'Enter') event.preventDefault()
    }}>
    {controls.error
      ? <div role="alert" data-remote-error><strong>{glyph(icons.alert)} {t(controls.error.branchAction ? `remote.${controls.error.branchAction}Error` : 'remote.error')}</strong><p>{controls.error.message}</p></div>
      : <div role="status">{glyph(icons.loading)} {status}</div>}
    <div className={css.dialogActions}><button className={css.secondaryButton} type="button" onClick={controls.dismiss}>{t('remote.dismiss')}</button></div>
  </dialog>
}

export type MergeForm = { action: 'merge'; target: GitGraphMergeTarget } | { action: 'continueMerge' | 'abortMerge'; active: GitGraphActiveMerge }
export type ReplayForm = { action: 'cherryPick' | 'revert'; target: GitGraphReplayTarget; parents: readonly string[] }
  | { action: 'recoverReplay'; active: GitGraphActiveReplay; step: 'continue' | 'skip' | 'abort' }
export type StashForm = { action: 'pushStash' } | { action: 'branchFromStash' | 'popStash' | 'dropStash' | 'applyStash'; stash: GitGraphStashTarget }
type Form = StashForm | MergeForm | ReplayForm | { action: 'pullBranch'; target: GitGraphPullTarget } | { action: 'pushBranch'; branch: string; hash: string } | { action: 'fetchBranch'; target: GitGraphFetchBranchTarget } | { action: 'add' } | { action: 'edit' | 'fetch' | 'prune' | 'remove'; remote: GitGraphRemoteConfig }
type Text = GitGraphTranslate
export function RemoteDialog({ form, settings, t, close, submit }: { form: Form; settings: GitGraphRemoteSettings; t: Text;
  close: () => void; submit: (input: GitGraphRemoteAction) => void }) {
  const remote = 'remote' in form ? form.remote : undefined
  const target = form.action === 'fetchBranch' || form.action === 'pullBranch' ? form.target : undefined
  const [selectedRemotes, setSelectedRemotes] = useState<string[]>(() => {
    if (form.action !== 'pushBranch') return []
    const name = settings.pushDefaults.find(item => item.branch === form.branch)?.remote
      ?? settings.pushDefaults.find(item => item.branch === null)?.remote ?? settings.remotes[0]?.name
    return name ? [name] : []
  })
  const [setUpstream, changeUpstream] = useState(true)
  const [name, setName] = useState(remote?.name ?? '')
  const [url, setUrl] = useState(remote?.url ?? '')
  const [pushUrl, setPushUrl] = useState(remote?.pushUrl ?? '')
  const [fetch, setFetch] = useState(true)
  const [createNewCommit, setCreateNewCommit] = useState(form.action === 'merge' ? settings.merge.noFastForward : settings.pullNoFastForward)
  const [squash, setSquash] = useState(form.action === 'merge' ? settings.merge.squash : settings.pullSquash)
  const [noCommit, setNoCommit] = useState(settings.merge.noCommit)
  const [force, setForce] = useState(settings.forceFetch)
  const [prune, setPrune] = useState(settings.prune)
  const [tags, setTags] = useState(settings.pruneTags)
  const [reinstateIndex, setReinstateIndex] = useState(form.action === 'popStash' ? settings.stash.popIndex : settings.stash.applyIndex)
  const [includeUntracked, setIncludeUntracked] = useState(settings.stash.includeUntracked)
  const [recordOrigin, setRecordOrigin] = useState(settings.replay.recordOrigin)
  const [pickNoCommit, setPickNoCommit] = useState(settings.replay.noCommit)
  const [parentIndex, setParentIndex] = useState('parents' in form && form.parents.length > 1 ? 1 : 0)
  const modal = useGraphDialog()
  // Match the reference dialog's extra punctuation restrictions as well as Git's branch rules.
  const validBranchName = localBranchRefFromName(name) !== null && !/["<>]|\.$/u.test(name)
  const save = () => {
    const config = { name, url: url || null, pushUrl: pushUrl || null }
    switch (form.action) {
      case 'dropStash': submit({ action: form.action, ...form.stash }); break
      case 'branchFromStash':
        if (!validBranchName) return
        submit({ action: form.action, ...form.stash, branch: name }); break
      case 'popStash':
      case 'applyStash': submit({ action: form.action, ...form.stash, reinstateIndex }); break
      case 'pushStash': submit({ action: form.action, message: name, includeUntracked }); break
      case 'add': submit({ action: 'add', remote: config, fetch }); break
      case 'edit': submit({ action: 'edit', previous: form.remote, remote: config }); break
      case 'cherryPick': submit({ action: form.action, ...form.target, parentIndex, recordOrigin, noCommit: pickNoCommit }); break
      case 'revert': submit({ action: form.action, ...form.target, parentIndex }); break
      case 'recoverReplay': {
        const { currentBranch, expectedHead, commitHash, kind } = form.active
        submit({ action: form.action, step: form.step, currentBranch, expectedHead, commitHash, kind }); break
      }
      case 'merge': submit({ action: 'merge', ...form.target, createNewCommit, squash, noCommit }); break
      case 'continueMerge':
      case 'abortMerge': {
        const { currentBranch, expectedHead, mergeHead } = form.active
        submit({ action: form.action, currentBranch, expectedHead, mergeHead }); break
      }
      case 'pullBranch': submit({ action: 'pullBranch', ...form.target, createNewCommit, squash }); break
      case 'pushBranch': submit({ action: 'pushBranch', branch: form.branch, expectedLocalHash: form.hash,
        remotes: settings.remotes.map(item => item.name).filter(name => selectedRemotes.includes(name)), setUpstream }); break
      case 'fetchBranch': submit({ action: 'fetchBranch', ...form.target, force }); break
      case 'fetch': submit({ action: 'fetch', name: form.remote.name, prune, pruneTags: prune && tags }); break
      default: submit({ action: form.action, name: form.remote.name })
    }
    close()
  }
  const editing = form.action === 'edit' || form.action === 'add'
  const singlePush = form.action === 'pushBranch' && settings.remotes.length === 1
  const source = form.action === 'merge' ? form.target.source : ''
  const kind = source.startsWith('refs/heads/') ? 'local' : source.startsWith('refs/remotes/') ? 'remote' : 'commit'
  const names = { kind: t(`remote.mergeKind.${kind}`), name: 'stash' in form ? form.stash.selector.slice(5) : 'parents' in form ? form.target.commitHash.slice(0, 8) : form.action === 'recoverReplay' ? form.active.commitHash.slice(0, 8) : form.action === 'merge' ? (kind === 'commit' ? source.slice(0, 8) : source.replace(/^refs\/(heads|remotes)\//u, '')) : target ? target.name + '/' + target.branch : singlePush ? settings.remotes[0]!.name : remote?.name ?? '',
    branch: 'active' in form ? form.active.currentBranch ?? 'HEAD' : form.action === 'pushBranch' ? form.branch : form.action === 'merge' || form.action === 'pullBranch' ? form.target.currentBranch ?? 'HEAD' : target?.branch ?? '' }
  const prompt = form.action === 'recoverReplay' ? `remote.confirm.${form.step}` as const : form.action === 'revert' && parentIndex > 0 ? 'remote.prompt.revertMerge' : singlePush ? 'remote.prompt.pushBranchSingle' : `remote.prompt.${form.action}` as const
  const title = t(prompt, names)
  const template = t(prompt, { kind: names.kind, name: '{name}', branch: '{branch}' })
  return <dialog ref={modal} className={css.dialog} aria-label={title} data-remote-dialog={form.action}
    onCancel={event => { event.preventDefault(); close() }} onKeyDown={event => {
      event.stopPropagation()
      if (event.key === 'Escape' && !event.nativeEvent.isComposing) { event.preventDefault(); close(); return }
      if (event.target instanceof Element && event.target.closest('[data-push-remotes], select')) return
      if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) {
        event.preventDefault()
        event.currentTarget.querySelector('form')?.requestSubmit()
      }
    }}>
    <form className={css.dialogForm} onSubmit={event => { event.preventDefault(); save() }}>
      <div className={css.dialogTitle}>{template.split(/(\{name\}|\{branch\})/u).map((part, index) =>
        part === '{name}' || part === '{branch}' ? <b key={index}><i>{part === '{name}' ? names.name : names.branch}</i></b> : part)}</div>
      <div className={css.dialogBody}>
        {form.action === 'branchFromStash' && <input type="text" aria-label={t('stash.branchName')} autoFocus
          value={name} onChange={e => setName(settings.stash.spaceSubstitution === null ? e.target.value
            : e.target.value.replace(/\s/gu, settings.stash.spaceSubstitution))} />}
        {(form.action === 'applyStash' || form.action === 'popStash') && <label className={css.dialogCheck}>
          <input type="checkbox" checked={reinstateIndex} onChange={e => setReinstateIndex(e.target.checked)} />{t('stash.reinstateIndex')}
          <span className="remote-info" title={t('stash.indexInfo')}>{glyph(icons.info)}</span></label>}
        {form.action === 'pushStash' && <>
          <label className={css.dialogField}>{t('stash.message')}<input type="text" autoFocus value={name} placeholder={t('stash.optional')} onChange={e => setName(e.target.value)} /></label>
          <label className={css.dialogCheck}><input type="checkbox" checked={includeUntracked} onChange={e => setIncludeUntracked(e.target.checked)} />{t('stash.includeUntracked')}
            <span className="remote-info" title={t('stash.includeInfo')}>{glyph(icons.info)}</span></label>
        </>}
        {'parents' in form && form.parents.length > 1 && <label className={css.dialogField}>{t('remote.parentHash')}
          <select value={parentIndex} onChange={e => setParentIndex(Number(e.target.value))}>
            {form.parents.map((label, index) => <option key={index} value={index + 1}>{label}</option>)}
          </select>{form.action === 'cherryPick' && <span className="remote-info" title={t('remote.parentInfo')}>{glyph(icons.info)}</span>}</label>}
        {form.action === 'cherryPick' && <>
          <label className={css.dialogCheck}><input type="checkbox" checked={recordOrigin} onChange={e => setRecordOrigin(e.target.checked)} />{t('remote.recordOrigin')}
            <span className="remote-info" title={t('remote.recordOriginInfo')}>{glyph(icons.info)}</span></label>
          <label className={css.dialogCheck}><input type="checkbox" checked={pickNoCommit} onChange={e => setPickNoCommit(e.target.checked)} />{t('remote.noCommit')}
            <span className="remote-info" title={t('remote.pickNoCommitInfo')}>{glyph(icons.info)}</span></label>
        </>}
        {editing && <>
          <label className={css.dialogField}>{t('remote.name')}<input type="text" autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
          <label className={css.dialogField}>Fetch URL<input type="text" value={url} onChange={e => setUrl(e.target.value)} /></label>
          <label className={css.dialogField}>Push URL<input type="text" value={pushUrl} placeholder={t('remote.fallback')} onChange={e => setPushUrl(e.target.value)} /></label>
        </>}
        {form.action === 'add' && <label className={css.dialogField}>{t('remote.immediate')}<input type="checkbox" checked={fetch} onChange={e => setFetch(e.target.checked)} /></label>}
        {form.action === 'pushBranch' && <>
          {!singlePush && <div className={css.dialogField}><span>{t('remote.pushTo')}</span>
            <details data-push-remotes><summary>{selectedRemotes.join(', ') || t('remote.chooseRemotes')}</summary>
              {settings.remotes.map(({ name }) => <label className={css.dialogCheck} key={name}>
                <input type="checkbox" checked={selectedRemotes.includes(name)} onChange={e => { const checked = e.target.checked; setSelectedRemotes(prev => checked ? [...prev, name] : prev.filter(item => item !== name)) }} />{name}
              </label>)}
            </details></div>}
          <label className={css.dialogField}>{t('remote.setUpstream')}<input type="checkbox" checked={setUpstream} onChange={e => changeUpstream(e.target.checked)} /></label>
          <div className={css.dialogField}><span>{t('remote.pushMode')}</span><span>{t('remote.normal')}</span></div>
        </>}
        {(form.action === 'pullBranch' || form.action === 'merge') && <>
          <label className={css.dialogCheck}><input type="checkbox" checked={createNewCommit} onChange={e => setCreateNewCommit(e.target.checked)} />{t('remote.pullNoFastForward')}</label>
          <label className={css.dialogCheck}><input type="checkbox" checked={squash} onChange={e => setSquash(e.target.checked)} />{t('remote.pullSquash')}
            <span className="remote-info" aria-hidden="true" title={form.action === 'merge' ? t('remote.mergeSquashInfo', { kind: names.kind }) : t('remote.pullSquashInfo')}>{glyph(icons.info)}</span>
          </label>
        </>}
        {form.action === 'merge' && <label className={css.dialogCheck}><input type="checkbox" checked={noCommit} onChange={e => setNoCommit(e.target.checked)} />{t('remote.noCommit')}
          <span className="remote-info" aria-hidden="true" title={t('remote.noCommitInfo')}>{glyph(icons.info)}</span>
        </label>}
        {form.action === 'fetchBranch' && <label className={css.dialogCheck}>
          <input type="checkbox" checked={force} onChange={e => setForce(e.target.checked)} />{t('remote.forceFetch')}
          <span className="remote-info" aria-hidden="true" title={t('remote.forceFetchInfo')}>{glyph(icons.info)}</span>
        </label>}
        {form.action === 'fetch' && <>
          <label className={css.dialogCheck}><input type="checkbox" checked={prune} onChange={e => setPrune(e.target.checked)} />Prune<span className="remote-info" aria-hidden="true" title={t('remote.pruneInfo')}>{glyph(icons.info)}</span></label>
          <label className={css.dialogCheck}><input type="checkbox" disabled={!prune} checked={prune && tags} onChange={e => setTags(e.target.checked)} />Prune Tags<span className="remote-info" aria-hidden="true" title={t('remote.tagsInfo')}>{glyph(icons.info)}</span></label>
        </>}
      </div>
      <div className={css.dialogActions}><button className={css.primaryButton} type="submit" disabled={form.action === 'branchFromStash' && !validBranchName}
        title={form.action === 'branchFromStash' && name && !validBranchName ? t('stash.invalidName') : undefined}>{form.action === 'recoverReplay' ? t(`remote.step.${form.step}`) : t(`remote.submit.${form.action}`)}</button>
        <button className={css.secondaryButton} type="button" onClick={close}>{t('tag.pushCancel')}</button></div>
    </form>
  </dialog>
}

export function RemoteSettings({ controls, hidden, onToggle, t }: { controls: ReturnType<typeof useRemoteSettings>;
  hidden: readonly string[]; onToggle: (name: string) => void; t: Text }) {
  const [form, setForm] = useState<Form>()
  const { settings, pending } = controls
  if (!settings) return null
  return <section className="dsh-git-graph-remote-settings" data-remote-settings>
    <h3>{t('remote.configuration')}</h3>
    {settings.remotes.map(remote => {
      const shown = !hidden.includes(remote.name)
      const fetchUrl = remote.url || t('remote.unset')
      const push = remote.pushUrl || fetchUrl
      return <div data-remote-name={remote.name} key={remote.name}>
        <button type="button" aria-pressed={shown} aria-label={t(shown ? 'remote.hide' : 'remote.show')}
          title={t(shown ? 'remote.hide' : 'remote.show')} onClick={() => onToggle(remote.name)}>
          {glyph(shown ? icons.eyeOpen : icons.eyeClosed)}
          <span className="remote-name" title={remote.name}>{remote.name}</span>
        </button>
        <table><tbody>
          <tr><td>Fetch</td><td title={'Fetch URL: ' + fetchUrl}>{fetchUrl}</td></tr>
          <tr><td>Push</td><td title={'Push URL: ' + push}>{push}</td></tr>
        </tbody></table>
        <div className="dsh-git-graph-remote-actions">{(['fetch', 'prune', 'edit', 'remove'] as const).map(action =>
          <button key={action} type="button" disabled={pending} data-remote-action={action}
            onClick={() => setForm({ action, remote })}>{t(`remote.${action}`)}</button>)}</div>
      </div>
    })}
    {settings.remotes.length === 0 && <p>{t('remote.empty')}</p>}
    <button className={css.secondaryButton} disabled={pending} type="button" data-remote-add onClick={() => setForm({ action: 'add' })}>{glyph(icons.plus)} {t('remote.add')}</button>
    {form && <RemoteDialog form={form} settings={settings} t={t} close={() => setForm(undefined)} submit={controls.run} />}
  </section>
}
