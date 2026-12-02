import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type { GitGraphRemoteAction, GitGraphRemoteConfig, GitGraphRemoteSettings } from '../domain.ts'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'

// The actions appear in the same order as the reference repository settings.
function glyph(path: string) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}
const icons = {
  download: glyph('M8 2v8m-3-3 3 3 3-3M2 11v3h12v-3'),
  branch: glyph('M4 4v8m8-8v2c0 2-2 3-4 3H4 M3 2h2v2H3z M3 12h2v2H3z M11 2h2v2h-2z'),
  pencil: glyph('m3 10 7-7 3 3-7 7-4 1z M9 4l3 3'),
  close: glyph('M3 3l10 10M13 3 3 13'),
  eyeOpen: glyph('M1 8q7-10 14 0-7 10-14 0z M10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0z'),
  eyeClosed: glyph('M1 8q7 8 14 0M4 10l-1 2m5-1v2m4-3 1 2'),
  plus: glyph('M8 2v12M2 8h12'),
}

export const fetchIcon = icons.download
export type RemoteReader = (input: GitGraphRemoteAction, signal: AbortSignal) => Promise<RemoteResult<GitGraphRemoteSettings>>

export function useRemoteSettings(reader: RemoteReader | undefined, open: boolean, revision: number, refresh: () => void) {
  const [settings, setSettings] = useState<GitGraphRemoteSettings>()
  const [error, setError] = useState<string>()
  const [dismissed, setDismissed] = useState(false)
  const [pending, setPending] = useState(false)
  const writer = useRef<AbortController>()
  useEffect(() => () => writer.current?.abort(), [])
  useEffect(() => {
    if (!reader || !open) return
    const controller = new AbortController()
    void reader({ action: 'list' }, controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (result.ok) setSettings(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(String(cause)) })
    return () => controller.abort()
  }, [reader, open, revision])
  const run = useCallback(async (action: GitGraphRemoteAction | 'fetchAll') => {
    if (!reader || writer.current) return
    const controller = new AbortController()
    writer.current = controller
    setDismissed(false)
    setPending(true)
    setError(undefined)
    try {
      if (action === 'fetchAll') {
        const config = await reader({ action: 'list' }, controller.signal)
        if (!config.ok) throw config.error
        action = { action: 'fetch', name: null, prune: config.value.fetchAndPrune, pruneTags: config.value.fetchAndPruneTags }
      }
      const result = await reader(action, controller.signal)
      if (!result.ok) throw result.error
      if (!controller.signal.aborted) setSettings(result.value)
    } catch (cause) {
      if (!controller.signal.aborted) { setDismissed(false); setError(cause instanceof Error ? cause.message : String(cause)) }
    } finally {
      if (!controller.signal.aborted) {
        // An add-and-fetch or a multi-step edit can partially succeed.
        setPending(false)
        refresh()
      }
      writer.current = undefined
    }
  }, [reader, refresh])
  return { settings, pending, error, run, dismissed, dismiss: () => { setDismissed(true); setError(undefined) } }
}

export function RemoteFeedback({ controls, t }: { controls: ReturnType<typeof useRemoteSettings>; t: GitGraphTranslate }) {
  const modal = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = modal.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={modal} className={css.dialog} aria-label={t('remote.configuration')}
    onCancel={event => { event.preventDefault(); controls.dismiss() }} onKeyDown={event => event.stopPropagation()}>
    <div className={css.dialogBody}>{controls.error
      ? <p role="alert" data-remote-error>{controls.error}</p> : <p role="status">{t('remote.working')}</p>}</div>
    <div className={css.dialogActions}><button className={css.secondaryButton} onClick={controls.dismiss}>{t('common.close')}</button></div>
  </dialog>
}

type Form = { action: 'add' } | { action: 'edit' | 'fetch' | 'prune' | 'remove'; remote: GitGraphRemoteConfig }
type Text = GitGraphTranslate
function RemoteDialog({ form, settings, t, close, submit }: { form: Form; settings: GitGraphRemoteSettings; t: Text;
  close: () => void; submit: (input: GitGraphRemoteAction) => void }) {
  const remote = form.action === 'add' ? undefined : form.remote
  const [name, setName] = useState(remote?.name ?? '')
  const [url, setUrl] = useState(remote?.url ?? '')
  const [pushUrl, setPushUrl] = useState(remote?.pushUrl ?? '')
  const [fetch, setFetch] = useState(true)
  const [prune, setPrune] = useState(settings.prune)
  const [tags, setTags] = useState(settings.pruneTags)
  const modal = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const element = modal.current
    element?.showModal()
    return () => element?.close()
  }, [])
  const save = () => {
    const config = { name, url: url || null, pushUrl: pushUrl || null }
    switch (form.action) {
      case 'add': submit({ action: 'add', remote: config, fetch }); break
      case 'edit': submit({ action: 'edit', previous: form.remote, remote: config }); break
      case 'fetch': submit({ action: 'fetch', name: form.remote.name, prune, pruneTags: tags }); break
      default: submit({ action: form.action, name: form.remote.name })
    }
    close()
  }
  const editing = form.action === 'edit' || form.action === 'add'
  const title = t(`remote.prompt.${form.action}`, { name: remote?.name ?? '' })
  return <dialog ref={modal} className={css.dialog} aria-label={title} data-remote-dialog={form.action}
    onCancel={event => { event.preventDefault(); close() }} onKeyDown={event => event.stopPropagation()}>
    <form className={css.dialogForm} onSubmit={event => { event.preventDefault(); save() }}>
      <div className={css.dialogTitle}>{title}</div>
      <div className={css.dialogBody}>
        {editing && <>
          <label className={css.dialogField}>{t('remote.name')}<input autoFocus required value={name} onChange={e => setName(e.target.value)} /></label>
          <label className={css.dialogField}>Fetch URL<input required={form.action === 'add'} value={url} onChange={e => setUrl(e.target.value)} /></label>
          <label className={css.dialogField}>Push URL<input value={pushUrl} placeholder={t('remote.fallback')} onChange={e => setPushUrl(e.target.value)} /></label>
        </>}
        {form.action === 'add' && <label className={css.dialogCheck}><input type="checkbox" checked={fetch} onChange={e => setFetch(e.target.checked)} />{t('remote.immediate')}</label>}
        {form.action === 'fetch' && <>
          <label className={css.dialogCheck} title={t('remote.pruneInfo')}><input type="checkbox" checked={prune} onChange={e => setPrune(e.target.checked)} />Prune</label>
          <label className={css.dialogCheck} title={t('remote.tagsInfo')}><input type="checkbox" checked={tags} onChange={e => setTags(e.target.checked)} />Prune Tags</label>
        </>}
      </div>
      <div className={css.dialogActions}><button type="button" className={css.secondaryButton} onClick={close}>{t('tag.pushCancel')}</button>
        <button type="submit" className={css.primaryButton}>{t(`remote.submit.${form.action}`)}</button></div>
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
          {hidden.includes(remote.name) ? icons.eyeClosed : icons.eyeOpen}</button>{remote.name}</td>
          <td title={remote.url ?? ''}>{remote.url || t('remote.unset')}</td><td>Fetch</td>
          <td rowSpan={2}><div className="dsh-git-graph-remote-actions">{(['fetch', 'prune', 'edit', 'remove'] as const).map((action, i) =>
            <button key={action} type="button" disabled={pending} className={css.iconButton} data-remote-action={action}
              title={t(`remote.${action}`)} aria-label={t(`remote.${action}`)} onClick={() => setForm({ action, remote })}>
              {icons[(['download', 'branch', 'pencil', 'close'] as const)[i]!]}</button>)}</div></td></tr>
        <tr><td title={remote.pushUrl || remote.url || ''}>{remote.pushUrl || remote.url || t('remote.unset')}</td><td>Push</td></tr>
      </Fragment>)}
        {settings.remotes.length === 0 && <tr><td colSpan={4}>{t('remote.empty')}</td></tr>}
      </tbody></table>
    <button className={css.secondaryButton} disabled={pending} type="button" data-remote-add onClick={() => setForm({ action: 'add' })}>{icons.plus} {t('remote.add')}</button>
    {form && <RemoteDialog form={form} settings={settings} t={t} close={() => setForm(undefined)} submit={controls.run} />}
  </section>
}
