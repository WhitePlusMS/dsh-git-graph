import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type { GitGraphStashTarget, GitGraphReplayTarget, GitGraphActiveReplay, GitGraphActiveMerge, GitGraphMergeTarget, GitGraphPullTarget, GitGraphFetchBranchTarget, GitGraphRemoteAction, GitGraphRemoteConfig, GitGraphRemoteSettings } from '../domain.ts'
import { localBranchRefFromName } from '../domain.ts'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'

// Reference icon geometry and Octicons attribution are recorded in LICENSE.
const icons = {
  download: { viewBox: '0 -0.5 16 16.5', path: 'M9 12h2l-3 3-3-3h2V7h2v5zm3-8c0-.44-.91-3-4.5-3C5.08 1 3 2.92 3 5 1.02 5 0 6.52 0 8c0 1.53 1 3 3 3h3V9.7H3C1.38 9.7 1.3 8.28 1.3 8c0-.17.05-1.7 1.7-1.7h1.3V5c0-1.39 1.56-2.7 3.2-2.7 2.55 0 3.13 1.55 3.2 1.8v1.2H12c.81 0 2.7.22 2.7 2.2 0 2.09-2.25 2.2-2.7 2.2h-2V11h2c2.08 0 4-1.16 4-3.5C16 5.06 14.08 4 12 4z' },
  branch: { viewBox: '0 0 10 16', path: 'M10 5c0-1.11-.89-2-2-2a1.993 1.993 0 0 0-1 3.72v.3c-.02.52-.23.98-.63 1.38-.4.4-.86.61-1.38.63-.83.02-1.48.16-2 .45V4.72a1.993 1.993 0 0 0-1-3.72C.88 1 0 1.89 0 3a2 2 0 0 0 1 1.72v6.56c-.59.35-1 .99-1 1.72 0 1.11.89 2 2 2 1.11 0 2-.89 2-2 0-.53-.2-1-.53-1.36.09-.06.48-.41.59-.47.25-.11.56-.17.94-.17 1.05-.05 1.95-.45 2.75-1.25S8.95 7.77 9 6.73h-.02C9.59 6.37 10 5.73 10 5zM2 1.8c.66 0 1.2.55 1.2 1.2 0 .65-.55 1.2-1.2 1.2C1.35 4.2.8 3.65.8 3c0-.65.55-1.2 1.2-1.2zm0 12.41c-.66 0-1.2-.55-1.2-1.2 0-.65.55-1.2 1.2-1.2.65 0 1.2.55 1.2 1.2 0 .65-.55 1.2-1.2 1.2zm6-8c-.66 0-1.2-.55-1.2-1.2 0-.65.55-1.2 1.2-1.2.65 0 1.2.55 1.2 1.2 0 .65-.55 1.2-1.2 1.2z' },
  pencil: { viewBox: '0 0 14 16', path: 'M0 12v3h3l8-8-3-3-8 8zm3 2H1v-2h1v1h1v1zm10.3-9.3L12 6 9 3l1.3-1.3a.996.996 0 0 1 1.41 0l1.59 1.59c.39.39.39 1.02 0 1.41z' },
  close: { viewBox: '0 0 14 14', path: 'M3.8,2.4L2.4,3.8L5.7,7L2.4,10.2L3.8,11.6L7,8.3L10.2,11.6L11.6,10.2L8.3,7L11.6,3.8L10.2,2.4L7,5.7L3.8,2.4z' },
  eyeOpen: { viewBox: '0 0 16 16', path: 'M8.06 2C3 2 0 8 0 8s3 6 8.06 6C13 14 16 8 16 8s-3-6-7.94-6zM8 12c-2.2 0-4-1.78-4-4 0-2.2 1.8-4 4-4 2.22 0 4 1.8 4 4 0 2.22-1.78 4-4 4zm2-4c0 1.11-.89 2-2 2-1.11 0-2-.89-2-2 0-1.11.89-2 2-2 1.11 0 2 .89 2 2z' },
  eyeClosed: { viewBox: '0 -1 16 16', path: 'M14.822.854a.5.5 0 1 0-.707-.708l-2.11 2.11C10.89 1.483 9.565.926 8.06.926c-5.06 0-8.06 6-8.06 6s1.162 2.323 3.258 4.078l-2.064 2.065a.5.5 0 1 0 .707.707L14.822.854zM4.86 9.403L6.292 7.97A1.999 1.999 0 0 1 6 6.925c0-1.11.89-2 2-2 .384 0 .741.106 1.045.292l1.433-1.433A3.98 3.98 0 0 0 8 2.925c-2.2 0-4 1.8-4 4 0 .938.321 1.798.859 2.478zm7.005-3.514l1.993-1.992A14.873 14.873 0 0 1 16 6.925s-3 6-7.94 6a6.609 6.609 0 0 1-2.661-.57l1.565-1.566c.33.089.678.136 1.036.136 2.22 0 4-1.78 4-4 0-.358-.047-.705-.136-1.036zM9.338 8.415l.152-.151a1.996 1.996 0 0 1-.152.151z' },
  plus: { viewBox: '0 0 14 14', path: 'M6,2V6H2v2h4v4H8V8h4V6H8V2Z' },
  info: { viewBox: '0 0 14 16', path: 'M6.3 5.69a.942.942 0 0 1-.28-.7c0-.28.09-.52.28-.7.19-.18.42-.28.7-.28.28 0 .52.09.7.28.18.19.28.42.28.7 0 .28-.09.52-.28.7a1 1 0 0 1-.7.3c-.28 0-.52-.11-.7-.3zM8 7.99c-.02-.25-.11-.48-.31-.69-.2-.19-.42-.3-.69-.31H6c-.27.02-.48.13-.69.31-.2.2-.3.44-.31.69h1v3c.02.27.11.5.31.69.2.2.42.31.69.31h1c.27 0 .48-.11.69-.31.2-.19.3-.42.31-.69H8V7.98v.01zM7 2.3c-3.14 0-5.7 2.54-5.7 5.68 0 3.14 2.56 5.7 5.7 5.7s5.7-2.55 5.7-5.7c0-3.15-2.56-5.69-5.7-5.69v.01zM7 .98c3.86 0 7 3.14 7 7s-3.14 7-7 7-7-3.12-7-7 3.14-7 7-7z' },
  loading: { viewBox: '0 0 12 16', path: 'M10.24 7.4a4.15 4.15 0 0 1-1.2 3.6 4.346 4.346 0 0 1-5.41.54L4.8 10.4.5 9.8l.6 4.2 1.31-1.26c2.36 1.74 5.7 1.57 7.84-.54a5.876 5.876 0 0 0 1.74-4.46l-1.75-.34zM2.96 5a4.346 4.346 0 0 1 5.41-.54L7.2 5.6l4.3.6-.6-4.2-1.31 1.26c-2.36-1.74-5.7-1.57-7.85.54C.5 5.03-.06 6.65.01 8.26l1.75.35A4.17 4.17 0 0 1 2.96 5z' },
  alert: { viewBox: '0 0 16 16', path: 'M8.893 1.5c-.183-.31-.52-.5-.887-.5s-.703.19-.886.5L.138 13.499a.98.98 0 0 0 0 1.001c.193.31.53.501.886.501h13.964c.367 0 .704-.19.877-.5a1.03 1.03 0 0 0 .01-1.002L8.893 1.5zm.133 11.497H6.987v-2.003h2.039v2.003zm0-3.004H6.987V5.987h2.039v4.006z' },
}
function glyph(icon: typeof icons[keyof typeof icons]) {
  return <svg viewBox={icon.viewBox} width="16" height="16" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d={icon.path} /></svg>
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
    <div className={css.dialogActions}><button type="button" onClick={controls.dismiss}>{t('remote.dismiss')}</button></div>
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
      <div className={css.dialogActions}><button type="submit" disabled={form.action === 'branchFromStash' && !validBranchName}
        title={form.action === 'branchFromStash' && name && !validBranchName ? t('stash.invalidName') : undefined}>{form.action === 'recoverReplay' ? t(`remote.step.${form.step}`) : t(`remote.submit.${form.action}`)}</button>
        <button type="button" onClick={close}>{t('tag.pushCancel')}</button></div>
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
    <table><thead><tr>{(['remote', 'url', 'type', 'action'] as const).map(key => <th key={key}>{t(`remote.col.${key}`)}</th>)}</tr></thead>
      <tbody>{settings.remotes.map(remote => <Fragment key={remote.name}>
        <tr data-remote-name={remote.name}><td rowSpan={2}><button type="button" className={css.iconButton} aria-pressed={!hidden.includes(remote.name)}
          title={t(hidden.includes(remote.name) ? 'remote.show' : 'remote.hide')} onClick={() => onToggle(remote.name)}>
          {glyph(hidden.includes(remote.name) ? icons.eyeClosed : icons.eyeOpen)}</button><span className="remote-name" title={remote.name}>{remote.name}</span></td>
          <td title={'Fetch URL: ' + (remote.url || t('remote.unset'))}>{remote.url || t('remote.unset')}</td><td>Fetch</td>
          <td rowSpan={2}><div className="dsh-git-graph-remote-actions">{(['fetch', 'prune', 'edit', 'remove'] as const).map((action, i) =>
            <button key={action} type="button" disabled={pending} className={css.iconButton} data-remote-action={action}
              title={t(`remote.${action}`)} aria-label={t(`remote.${action}`)} onClick={() => setForm({ action, remote })}>
              {glyph(icons[(['download', 'branch', 'pencil', 'close'] as const)[i]!])}</button>)}</div></td></tr>
        <tr><td title={'Push URL: ' + (remote.pushUrl || remote.url || t('remote.unset'))}>{remote.pushUrl || remote.url || t('remote.unset')}</td><td>Push</td></tr>
      </Fragment>)}
        {settings.remotes.length === 0 && <tr><td colSpan={4}>{t('remote.empty')}</td></tr>}
      </tbody></table>
    <button className={css.secondaryButton} disabled={pending} type="button" data-remote-add onClick={() => setForm({ action: 'add' })}>{glyph(icons.plus)} {t('remote.add')}</button>
    {form && <RemoteDialog form={form} settings={settings} t={t} close={() => setForm(undefined)} submit={controls.run} />}
  </section>
}
