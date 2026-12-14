// Git Graph's provider templates, restricted to the selected repository.
export function webRepo(raw: string) {
  try {
    const url = new URL(raw.replace(/^(?:[^@/:]+@)?([\w.-]+):(?=[^/])/, 'ssh://$1/'))
    if (!['ssh:', 'git:', 'https:', 'http:'].includes(url.protocol) || !url.hostname) return
    const path = url.pathname.replace(/\/$/, '').replace(/\.git$/, '')
    if (path.split('/').length < 3) return
    return 'https://' + (url.protocol === 'https:' ? url.host : url.hostname) + path
  } catch {
    return
  }
}
export function pullLink(repo: string, provider: string, source: string, target: string, template: string) {
  if (!source || !target || source === target || !repo) return
  const a = encodeURIComponent(source),
    b = encodeURIComponent(target)
  switch (provider) {
    case 'GitHub':
      return repo + '/compare/' + b + '...' + a + '?expand=1'
    case 'GitLab':
      return (
        repo + '/-/merge_requests/new?merge_request[source_branch]=' + a + '&merge_request[target_branch]=' + b
      )
    case 'Bitbucket':
      return repo + '/pull-requests/new?source=' + a + '&dest=' + b
    case 'Gitee':
      return repo + '/pulls/new?head=' + a + '&base=' + b
    case 'Gitea':
      return repo + '/compare/' + b + '...' + a
    default:
      if (template.startsWith('/') && template.includes('{source}') && template.includes('{target}'))
        return repo + template.replaceAll('{source}', a).replaceAll('{target}', b)
  }
}
