import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from 'react'
import type { GitGraphSnapshot, GitGraphRemoteSettings } from '../domain.ts'
import { spaces, type SpaceMode, type WorkspaceRequest, type WorkspaceResult } from '../workspace-contract.ts'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'
import { webRepo, pullLink } from './pull-request.ts'

type Output<K extends WorkspaceResult['action']> = Extract<WorkspaceResult, { action: K }>
export type Panel =
  | { action: 'preview'; hash: string; path: string }
  | { action: 'blame'; hash: string; path: string }
  | { action: 'inspect'; branch: string; hash: string }
  | { action: 'status' }
  | { action: 'pr'; branch: string }
  | { action: 'undo'; path: string; token: string }
type Run = (q: WorkspaceRequest, signal?: AbortSignal) => Promise<WorkspaceResult>
type Options = {
  t: GitGraphTranslate
  run: Run
  open: (p: Panel) => void
  snapshot: GitGraphSnapshot
  settings: GitGraphRemoteSettings | undefined
  refresh: () => void
  jump: (hash: string) => void
  busy: boolean
}
export const Actions = createContext<Options | undefined>(undefined)
function useRead<K extends WorkspaceResult['action']>(action: K, q: WorkspaceRequest | undefined, revision = 0) {
  const ws = useContext(Actions)
  const [value, set] = useState<{ key: string; data?: Output<K>; error?: string }>()
  const key = JSON.stringify([ws?.snapshot.path, q, revision])
  const latest = useRef({ ws, q })
  latest.current = { ws, q }
  useEffect(() => {
    const { ws, q } = latest.current
    if (!ws || !q) return
    const controller = new AbortController()
    void ws
      .run(q, controller.signal)
      .then((data) => {
        if (data.action !== action) throw Error('Invalid response')
        if (!controller.signal.aborted) set({ key, data: data as Output<K> })
      })
      .catch((e) => {
        if (!controller.signal.aborted) set({ key, error: String(e) })
      })
    return () => controller.abort()
  }, [key, action])
  return value?.key === key ? value : { data: undefined, error: undefined }
}
export function Sync({ revision }: { revision: number }) {
  const ws = useContext(Actions)
  const { data, error } = useRead('sync', { action: 'sync' }, revision)
  if (!ws) return null
  if (!data) return error ? <span title={error}>?</span> : null
  const title = data.upstream ? ws.t('ws.upstream') + ' · ' + data.upstream : ws.t('ws.none')
  return (
    <span
      style={{ whiteSpace: 'nowrap', fontSize: 12 }}
      title={data.known ? title : data.upstream ? title + ' · ' + ws.t('ws.unknown') : title}
      data-sync
    >
      {data.known ? '↑' + data.ahead + ' ↓' + data.behind : data.upstream ? '↑? ↓?' : '↑–'}
    </span>
  )
}
export function Manage() {
  const ws = useContext(Actions)
  return ws ? (
    <button
      className={css.secondaryButton}
      data-manage
      disabled={ws.busy}
      onClick={() => ws.open({ action: 'status' })}
    >
      {ws.t('ws.commit')}
    </button>
  ) : null
}
export function SpaceSelect({
  value,
  set,
}: {
  value: SpaceMode | undefined
  set: (v: SpaceMode | undefined) => void
}) {
  const ws = useContext(Actions)
  return ws ? (
    <select
      className={css.select}
      value={value ?? ''}
      aria-label={ws.t('ws.normal')}
      onChange={(e) => set(spaces.find((v) => v === e.target.value))}
    >
      <option value="">{ws.t('ws.normal')}</option>
      {spaces.map((s) => (
        <option key={s} value={s}>
          {ws.t(('ws.' + s) as 'ws.amount' | 'ws.all' | 'ws.eol' | 'ws.cr')}
        </option>
      ))}
    </select>
  ) : null
}
export function BlameButton({ hash, path }: { hash: string; path: string }) {
  const ws = useContext(Actions)
  return ws ? (
    <button className={css.secondaryButton} onClick={() => ws.open({ action: 'blame', hash, path })}>
      {ws.t('ws.blame')}
    </button>
  ) : null
}
function Picture({ hash, path, title }: { hash: string; path: string; title: string }) {
  const { data, error } = useRead('image', { action: 'image', hash, path })
  const [zoom, set] = useState(false)
  return (
    <div style={{ flex: '1 1 0', overflow: 'auto', textAlign: 'center' }}>
      {title}{' '}
      {error ??
        (data ? (
          <>
            {(data.bytes / 1024).toFixed(1)} KB
            <img
              alt={path}
              src={data.url}
              style={{
                display: 'block',
                margin: '8px auto',
                maxWidth: zoom ? 'none' : '100%',
                cursor: zoom ? 'zoom-out' : 'zoom-in',
              }}
              onClick={() => set(!zoom)}
            />
          </>
        ) : (
          '…'
        ))}
    </div>
  )
}
export function Pictures({
  base,
  hash,
  path,
  oldPath,
  fallback,
}: {
  base: string | undefined
  hash: string | undefined
  path: string
  oldPath: string
  fallback: ReactNode
}) {
  const ws = useContext(Actions)
  if (!ws || !/\.(png|jpe?g|gif|webp|bmp)$/i.test(path)) return fallback
  return (
    <div style={{ display: 'flex', overflow: 'auto', gap: 12, padding: 10 }}>
      {base && <Picture hash={base} path={oldPath} title={ws.t('ws.old')} />}
      {hash && <Picture hash={hash} path={path} title={ws.t('ws.new')} />}
    </div>
  )
}
function Trace({ panel }: { panel: Extract<Panel, { path: string; hash: string }> }) {
  const { t, jump } = useContext(Actions)!
  const [start, set] = useState(1)
  const { data, error } = useRead('blame', { ...panel, action: 'blame', start })
  if (!data) return error ?? '…'
  return (
    <>
      <div className="ws-line">
        <button disabled={start === 1} onClick={() => set(start - 200)}>
          {t('ws.prev')}
        </button>
        <button disabled={data.lines.length <= 200} onClick={() => set(start + 200)}>
          {t('ws.next')}
        </button>
      </div>
      <div className="ws-code">
        {data.lines.slice(0, 200).map((l, i) => (
          <div key={l.line}>
            <button
              title={l.hash + ' · ' + new Date(l.date * 1000).toLocaleString() + '\n' + l.summary}
              onClick={() => jump(l.hash)}
            >
              {data.lines[i - 1]?.hash === l.hash ? '│' : l.hash.slice(0, 7) + ' ' + l.author}
            </button>
            <small>{l.line}</small> {l.text}
          </div>
        ))}
      </div>
    </>
  )
}
function Pull({ branch }: { branch: string }) {
  const { settings, snapshot, t } = useContext(Actions)!
  const remotes = settings?.remotes ?? []
  const [name, choose] = useState(
    remotes.find((r) => branch.startsWith(r.name + '/'))?.name ?? remotes[0]?.name ?? '',
  )
  const repo = webRepo(remotes.find((r) => r.name === name)?.url ?? '') ?? ''
  const names = snapshot.branches
    .filter((b) => b.kind === 'remote' && b.name.startsWith(name + '/'))
    .map((b) => b.name.slice(name.length + 1))
  const [source, setSource] = useState(branch.startsWith(name + '/') ? branch.slice(name.length + 1) : branch)
  const [target, setTarget] = useState('')
  const dest =
    target ||
    ['main', 'master', snapshot.branch, ...names].find((n) => n && names.includes(n) && n !== source) ||
    ''
  const providers = ['GitHub', 'GitLab', 'Bitbucket', 'Gitee', 'Gitea']
  const [provider, setProvider] = useState('')
  const kind =
    provider ||
    providers.find((p) => repo.toLowerCase().startsWith('https://' + p.toLowerCase() + '.')) ||
    'custom'
  const [template, setTemplate] = useState('/compare/{target}...{source}')
  const url = pullLink(repo, kind, source, dest, template)
  const select = (label: string, value: string, values: string[], set: (s: string) => void) => (
    <label className={css.dialogField}>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {values.map((v) => (
          <option key={v} value={v}>
            {v === 'custom' ? t('ws.custom') : v}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <>
      {select(
        t('ws.remote'),
        name,
        remotes.map((r) => r.name),
        (v) => {
          choose(v)
          setProvider('')
          setTarget('')
        },
      )}
      {select(t('ws.provider'), kind, [...providers, 'custom'], setProvider)}
      {kind === 'custom' && <input value={template} onChange={(e) => setTemplate(e.target.value)} />}
      {select(t('ws.source'), source, [...new Set([source, ...names])], setSource)}
      {select(t('ws.target'), dest, names, setTarget)}
      {!names.includes(source) ? (
        t('ws.push')
      ) : url && names.includes(dest) ? (
        <>
          <code style={{ overflowWrap: 'anywhere' }}>{url}</code>
          <a href={url} rel="noopener noreferrer" target="_blank">
            {t('ws.open')}
          </a>
        </>
      ) : (
        repo || t('ws.unknown')
      )}
    </>
  )
}

function Patch({ text }: { text: string }) {
  return (
    <pre className="ws-patch">
      {text.split('\n').map((line, i) => (
        <div
          key={i}
          style={{
            background: line.startsWith('+') ? '#18b66920' : line.startsWith('-') ? '#ef444421' : undefined,
          }}
        >
          {line || ' '}
        </div>
      ))}
    </pre>
  )
}
type Write = (q: WorkspaceRequest) => void
function Stage({ status, write }: { status: Output<'status'>; write: Write }) {
  const { t, open } = useContext(Actions)!
  const [message, setMessage] = useState('')
  const [amend, setAmend] = useState(false)
  const [draft, setDraft] = useState('')
  const [selected, setSelected] = useState<Extract<WorkspaceRequest, { action: 'patch' }>>()
  const { data, error } = useRead('patch', selected)
  const { changes, head, branch, token } = status
  const conflicts = changes.filter((c) => c.conflict)
  const group = (staged: boolean) => {
    const rows = changes.filter((c) => !c.conflict && (staged ? c.index : c.work) !== ' ')
    const apply = (paths: string[]) => {
      setSelected(undefined)
      write({ action: 'stage', paths, staged: !staged, token })
    }
    return (
      <section>
        <div className="ws-line">
          <strong>
            {t(staged ? 'ws.index' : 'ws.work')} ({rows.length})
          </strong>
          <button disabled={!rows.length} onClick={() => apply(rows.map((c) => c.path))}>
            {t(staged ? 'ws.allUnstage' : 'ws.allStage')}
          </button>
        </div>
        {rows.map((c) => (
          <div className="ws-line" key={c.path}>
            <button
              className="ws-path"
              aria-pressed={selected?.path === c.path && selected.staged === staged}
              title={c.path}
              onClick={() => setSelected({ action: 'patch', path: c.path, staged })}
            >
              {staged ? c.index : c.work}　{c.path}
            </button>
            <button onClick={() => apply([c.path])}>{t(staged ? 'ws.unstage' : 'ws.stage')}</button>
          </div>
        ))}
      </section>
    )
  }
  return (
    <>
      <div>
        {branch || 'HEAD'} · {head.slice(0, 8)}
      </div>
      {conflicts.length > 0 && (
        <div role="alert">
          {t('ws.conflict')} · {conflicts.map((c) => c.path).join(', ')}
        </div>
      )}
      <div className="ws-files">
        {group(false)}
        {group(true)}
      </div>
      {selected && (data ? <Patch text={data.patch} /> : (error ?? '…'))}
      {!!status.undos.length && (
        <details>
          <summary>
            {t('ws.undo')} ({status.undos.length})
          </summary>
          {status.undos.map((item) => (
            <div className="ws-line" key={item.token}>
              {item.path}
              <button onClick={() => open({ action: 'undo', ...item })}>{t('ws.undo')}…</button>
            </div>
          ))}
        </details>
      )}
      <textarea
        rows={3}
        maxLength={8192}
        value={message}
        placeholder={t('ws.message')}
        onChange={(e) => setMessage(e.target.value)}
      />
      <div className="ws-line">
        <label>
          <input
            type="checkbox"
            disabled={!head}
            checked={amend}
            onChange={(e) => {
              if (e.target.checked) {
                setDraft(message)
                setMessage(message || status.message)
              } else if (message === status.message) setMessage(draft)
              setAmend(e.target.checked)
            }}
          />
          {t('ws.amend')}
        </label>
        <button
          className="ws-primary"
          disabled={!!conflicts.length || !message.trim() || (!amend && !changes.some((c) => c.index !== ' '))}
          onClick={() => write({ action: 'commit', message, amend, token })}
        >
          {amend ? 'Amend' : t('ws.commit')}
        </button>
      </div>
    </>
  )
}
export function WorkspaceDialog({ panel, close }: { panel: Panel; close: () => void }) {
  const { t, run, refresh, open, busy } = useContext(Actions)!
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const [revision, reload] = useState(0)
  const [pending, set] = useState(false)
  const [failure, fail] = useState('')
  const [force, setForce] = useState(false)
  const query =
    panel.action === 'status' || panel.action === 'inspect' || panel.action === 'preview' ? panel : undefined
  const { data, error } = useRead(query?.action ?? 'done', query, revision)
  const [last, setLast] = useState<Output<'status'>>()
  useEffect(() => {
    if (data?.action === 'status') setLast(data)
  }, [data])
  const status = data?.action === 'status' ? data : last
  const write: Write = (q) => {
    set(true)
    fail('')
    void run(q)
      .then((result) => {
        refresh()
        if (result.action === 'restored' && q.action === 'restore')
          open({ action: 'undo', path: q.path, token: result.token })
        else if (q.action === 'stage') reload((v) => v + 1)
        else close()
      })
      .catch((e) => {
        fail(String(e))
      })
      .finally(() => set(false))
  }
  const title = t(
    (
      {
        pr: 'ws.pr',
        blame: 'ws.blame',
        preview: 'ws.restore',
        undo: 'ws.restored',
        inspect: 'ws.delete',
        status: 'ws.commit',
      } as const
    )[panel.action],
  )
  return (
    <dialog
      data-workspace={panel.action}
      className={css.dialog}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!pending) close()
      }}
    >
      <div className={css.dialogTitle + ' ws-line'}>
        <strong>
          {title} {'path' in panel ? panel.path : 'branch' in panel ? panel.branch : ''}{' '}
          {'hash' in panel ? ' · ' + panel.hash.slice(0, 8) : ''}
        </strong>
        <button disabled={pending} onClick={close}>
          {t('common.close')}
        </button>
      </div>
      <fieldset className={css.dialogBody} disabled={pending || busy || (!!query && !data)}>
        {panel.action === 'blame' && <Trace panel={panel} />}
        {panel.action === 'pr' && <Pull branch={panel.branch} />}
        {panel.action === 'status' && status && (
          <Stage key={status.head + status.branch} status={status} write={write} />
        )}
        {panel.action === 'undo' && <button onClick={() => write(panel)}>{t('ws.undo')}</button>}
        {data?.action === 'preview' && panel.action === 'preview' && (
          <>
            {t(data.exists ? 'ws.exists' : 'ws.missing')}
            {data.patch ? <Patch text={data.patch} /> : t('ws.same')}
            <button
              className="ws-primary"
              onClick={() => write({ ...panel, action: 'restore', token: data.token })}
            >
              {t('ws.apply')}
            </button>
          </>
        )}
        {data?.action === 'inspect' && panel.action === 'inspect' && (
          <>
            {data.count ? (
              <label>
                <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
                {data.count} {t('ws.force')}
              </label>
            ) : (
              t('ws.merged')
            )}
            <button
              style={{ color: '#d54545' }}
              disabled={!!data.count && !force}
              onClick={() => write({ ...panel, action: 'delete', token: data.token, force })}
            >
              {t('ws.delete')}
            </button>
          </>
        )}
        {pending || (query && !data && !error) ? '…' : null}
      </fieldset>
      {(error || failure) && (
        <div className={css.error} role="alert">
          {error || failure}
          {query && (
            <button
              onClick={() => {
                fail('')
                setForce(false)
                reload((v) => v + 1)
              }}
            >
              {t('common.retry')}
            </button>
          )}
        </div>
      )}
    </dialog>
  )
}
