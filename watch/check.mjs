import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {findDeadline} from '../src/extract.mjs'

const userAgent = 'LastDateFinder/1.0 (daily public contest deadline watcher)'
const timeoutMs = 10_000
const pageLimit = 2 * 1024 * 1024
const normalize = line => line.replace(/\s+/g, ' ').trim()
const blocks = /^(?:address|article|aside|blockquote|br|dd|details|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|tr|td|th|ul)$/i
const entities = new Map([
  ['amp', '&'], ['apos', "'"], ['gt', '>'], ['lt', '<'], ['nbsp', ' '], ['quot', '"'],
  ['ensp', ' '], ['emsp', ' '], ['thinsp', ' '], ['ndash', '–'], ['mdash', '—'],
])

function decodeEntities(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (!code.startsWith('#')) return entities.get(code) ?? entity
    const point = /^#x/i.test(code) ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1))
    if (point <= 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return '\ufffd'
    return String.fromCodePoint(point)
  })
}

export function textLines(html) {
  // Keep inline text together and ignore raw text, inactive templates and page metadata.
  const tokens = /<!--[\s\S]*?(?:-->|$)|<(head|script|style|template|noscript)(?=[\s/>])(?:"[^"<]*"|'[^'<]*'|[^'"<>])*>[\s\S]*?(?:<\/\1\s*>|$)|<![^<>]*>|<\/?([a-z][\w:-]*)(?=[\s/>])(?:"[^"<]*"|'[^'<]*'|[^'"<>])*>/gi
  const parts = []
  const text = value => decodeEntities(value).replace(/\s+/g, ' ')
  let start = 0
  for (const token of html.matchAll(tokens)) {
    parts.push(text(html.slice(start, token.index)))
    if (blocks.test(token[2] ?? '')) parts.push('\n')
    start = token.index + token[0].length
  }
  parts.push(text(html.slice(start)))
  return parts.join('').split('\n').map(normalize).filter(Boolean)
}

function analyze(lines, now, nextLine) {
  const result = findDeadline([...lines, nextLine].join('\n'), {now})
  const proofMatches = JSON.stringify(result.proof) === JSON.stringify(lines)
  // A reviewed deadline can require year or personal date input that a watcher cannot supply.
  const missingContext = result.warnings.includes('Missing year') ||
    /^(?:workshop|registration|acceptance|kick-off) date$|^Start (?:time and zone|zone)$/.test(result.need ?? '')
  if (!proofMatches || (!result.date && !missingContext)) throw new Error('Deadline evidence could not be verified')
  if (!result.date) return `Unresolved (${result.need})`

  const boundary = [result.date, result.time, result.zone].filter(Boolean).join(' ')
  const qualifiers = [result.need, ...result.warnings.filter(warning => ['no time', 'no zone'].includes(warning))]
    .filter(Boolean).join('; ')
  return `${result.exclusive ? 'Before ' : ''}${boundary}${qualifiers ? ` (${qualifiers})` : ''}`
}

export function comparePage(page, html, now) {
  const lines = textLines(html)
  const anchor = new RegExp(page.anchor, 'i')
  const matches = lines.flatMap((line, index) => anchor.test(line) ? [index] : [])
  if (matches.length !== 1) throw new Error('Expected one deadline anchor')

  const count = page.followingLine ? 2 : 1
  const end = matches[0] + count
  const newLines = lines.slice(matches[0], end)
  const oldLines = page.baseline.map(normalize)
  if (newLines.length !== count || newLines.some(line => line.length > 500)) {
    throw new Error('Deadline lines missing or too long')
  }

  const oldDate = analyze(oldLines, now)
  // Let the shared schedule rule detect a competing row immediately after the cutoff.
  const newDate = analyze(newLines, now, page.followingLine ? lines[end] : undefined)
  if (oldLines.every((line, index) => line === newLines[index])) return null
  const key = createHash('sha256').update(JSON.stringify([page.url, oldLines, newLines])).digest('hex')
  return {key, oldLines, newLines, oldDate, newDate}
}

export async function fetchPage(url, fetchImpl = fetch, {limit = pageLimit, timeout = timeoutMs} = {}) {
  const response = await fetchImpl(url, {
    headers: {'User-Agent': userAgent, Accept: 'text/html, application/xhtml+xml'},
    redirect: 'error',
    signal: AbortSignal.timeout(timeout),
  })
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error(response.ok ? 'Page exceeds the size limit or has no body' : `Page returned HTTP ${response.status}`)
  }
  if (!/^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) {
    await response.body.cancel()
    throw new Error('Page response is not HTML')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', {fatal: true})
  let size = 0
  let html = ''
  try {
    for (;;) {
      const {done, value} = await reader.read()
      if (done) return html + decoder.decode()
      size += value.byteLength
      if (size > limit) throw new Error('Page exceeds the size limit')
      html += decoder.decode(value, {stream: true})
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

function literal(lines) {
  // Indented Markdown code keeps markup literal. Break mentions before sending them.
  return lines.map(line => '    ' + line.replaceAll('@', '@\u200b')).join('\n')
}

export function deadlineIssue(page, change) {
  const marker = `<!-- deadline-watch:${change.key} -->`
  return {
    marker,
    title: `Deadline wording changed for ${page.id} (${change.key.slice(0, 12)})`,
    body: [marker, `Source: ${page.url}`, `Baseline reviewed ${page.reviewed}.`,
      '### Reviewed deadline', literal([change.oldDate, ...change.oldLines]),
      '### Current deadline', literal([change.newDate, ...change.newLines])].join('\n\n'),
  }
}

export function githubIssues({api, repository, token}, fetchImpl = fetch) {
  if (!api || !repository || !token) throw new Error('Missing GitHub Actions context or token')
  const endpoint = `${api}/repos/${repository}/issues`
  async function request(suffix, issue) {
    const response = await fetchImpl(endpoint + suffix, {
      method: issue ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': userAgent,
      },
      body: issue ? JSON.stringify({title: issue.title, body: issue.body}) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) {
      await response.body?.cancel()
      throw new Error(`GitHub issues API returned HTTP ${response.status}`)
    }
    return response.json()
  }

  async function exists(marker) {
    for (let page = 1; ; page++) {
      const issues = await request(`?state=all&per_page=100&page=${page}`)
      if (!Array.isArray(issues)) throw new Error('Unexpected GitHub issues response')
      if (issues.some(issue => !issue.pull_request && issue.user?.login === 'github-actions[bot]' &&
        issue.body?.split('\n', 1)[0].trimEnd() === marker)) return true
      if (issues.length < 100) return false
    }
  }

  return {exists, create: issue => request('', issue)}
}

export async function runWatch(pages, {readPage, issues, now}) {
  const checks = []
  for (const page of pages) {
    try {
      const change = comparePage(page, await readPage(page.url), now)
      if (!change) {
        checks.push({id: page.id, status: 'unchanged'})
        continue
      }
      const issue = deadlineIssue(page, change)
      const exists = await issues.exists(issue.marker)
      if (!exists) await issues.create(issue)
      checks.push({id: page.id, status: exists ? 'already reported' : 'issue opened'})
    } catch (error) {
      checks.push({id: page.id, status: 'failed check', reason: error.message})
    }
  }
  return checks
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pages = JSON.parse(await readFile(new URL('./pages.json', import.meta.url), 'utf8'))
  const {GITHUB_API_URL: api, GITHUB_REPOSITORY: repository, GH_TOKEN: token} = process.env
  const checks = await runWatch(pages, {readPage: fetchPage, issues: githubIssues({api, repository, token}), now: Date.now()})
  for (const {id, status, reason} of checks) {
    console.log(`${id}: ${status}${reason ? ` (${reason})` : ''}`)
  }
  if (checks.some(check => check.status === 'failed check')) process.exitCode = 1
}
