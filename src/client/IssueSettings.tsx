import { useState } from 'react'
import { useGraphDialog } from './RemoteSettings.tsx'
import { detectIssueRegex, validateIssueRule, type useIssueRules } from './issue-linking.ts'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'

interface Props {
  readonly rules: ReturnType<typeof useIssueRules>
  readonly commits: readonly { subject: string }[]
  readonly t: GitGraphTranslate
}

function IssueDialog({ rules, commits, t, remove, close }: Props & { remove: boolean; close: () => void }) {
  const modal = useGraphDialog()
  const rule = rules.local ?? rules.global
  const [detected] = useState(() => rule || remove ? '' : detectIssueRegex(commits))
  const [showDetection, setShowDetection] = useState(!!detected)
  const [issue, setIssue] = useState(rule?.issue ?? detected)
  const [url, setUrl] = useState(rule?.url ?? '')
  const [global, setGlobal] = useState(!rules.local && !!rules.global)
  const [error, setError] = useState<{ title: string; message: string }>()
  const title = error?.title ?? t(remove ? (rules.local ? (rules.global ? 'issue.removeOverride' : 'issue.removeLocal') : 'issue.removeGlobal')
    : rule ? 'issue.editTitle' : 'issue.addTitle')

  function submit() {
    if (error) { setError(undefined); setShowDetection(false); return }
    const next = { issue: issue.trim(), url: url.trim() }
    if (!remove) {
      setIssue(next.issue)
      setUrl(next.url)
      const invalid = validateIssueRule(next)
      if (invalid) {
        setError({ title: t(invalid.kind === 'url' ? 'issue.invalidUrl' : 'issue.invalidRegex'),
          message: invalid.kind === 'syntax' ? invalid.message : t(invalid.kind === 'group' ? 'issue.groupRequired' : 'issue.placeholderRequired') })
        return
      }
    }
    try {
      rules.save(remove ? null : next, global)
      close()
    } catch (reason) { setError({ title: t('issue.saveFailed'), message: String(reason) }) }
  }

  return <dialog ref={modal} className={css.dialog} data-issue-dialog aria-label={title}
    onKeyDown={event => {
      if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.target instanceof Element && !event.target.closest('button')) {
        event.preventDefault()
        event.currentTarget.querySelector('form')?.requestSubmit()
      }
    }} onCancel={event => { event.preventDefault(); close() }}>
    <form className={css.dialogForm} onSubmit={event => { event.preventDefault(); submit() }}>
      <strong className={css.dialogTitle}>{title}</strong>
      <div className={css.dialogBody}>
        {error ? <span role="alert">{error.message}</span> : !remove && <>
          <span>{t('issue.example')}</span>
          <code>{'#(\\d+) → https://github.com/mhutchie/repo/issues/$1'}</code>
          {showDetection && <i>{t('issue.detected')}</i>}
          <label className={css.dialogField}>{t('issue.regex')}<input autoFocus title={t('issue.regexHelp')} type="text" value={issue} onChange={e => setIssue(e.target.value)} /></label>
          <label className={css.dialogField}>{t('issue.url')}<input title={t('issue.urlHelp')} type="text" value={url} onChange={e => setUrl(e.target.value)} /></label>
          <label className={css.dialogCheck} title={t('issue.globalHelp')}><input type="checkbox" checked={global} onChange={e => setGlobal(e.target.checked)} />{t('issue.global')}</label>
        </>}
      </div>
      <div className={css.dialogActions}><button type="submit">{t(error ? 'issue.back' : remove ? 'issue.yesRemove' : 'issue.save')}</button>
        <button type="button" onClick={close}>{t(error ? 'remote.dismiss' : 'filter.cancel')}</button></div>
    </form>
  </dialog>
}

export function IssueSettings(props: Props) {
  const { rules, t } = props
  const rule = rules.local ?? rules.global
  const [dialog, setDialog] = useState<'edit' | 'remove'>()
  return <section className="dsh-git-graph-remote-settings" data-issue-settings>
    <h3>{t('issue.title')}</h3>
    {rule ? <table><tbody>{(['issue', 'url'] as const).map(key => <tr key={key}><td>{t(key === 'issue' ? 'issue.regex' : 'issue.url')}</td>
      <td title={rule[key]}>{rule[key]}</td></tr>)}</tbody></table> : <p>{t('issue.description')}</p>}
    <button className={css.secondaryButton} onClick={() => setDialog('edit')}>{t(rule ? 'issue.edit' : 'issue.add')}</button>
    {rule && <button className={css.secondaryButton} onClick={() => setDialog('remove')}>{t('issue.remove')}</button>}
    {dialog && <IssueDialog {...props} remove={dialog === 'remove'} close={() => setDialog(undefined)} />}
  </section>
}
