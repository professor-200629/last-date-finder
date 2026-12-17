import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {comparePage, deadlineIssue, fetchPage, githubIssues, runWatch, textLines} from '../watch/check.mjs'

const now = Date.parse('2026-12-17T12:00Z')
const [relative, schedule] = JSON.parse(await readFile(new URL('../watch/pages.json', import.meta.url)))
const oneLine = line => `<main><p>${line}</p></main>`
const twoLines = date => `<section><h2>Submissions close</h2><p>${date}</p></section>`
const changed = twoLines('24 Dec 2026, 5 PM UTC')
const htmlResponse = (body, options = {}) =>
  new Response(body, {...options, headers: {'Content-Type': 'text/html; charset=utf-8', ...options.headers}})

test('extracts block lines and inline text without executing or including scripts and comments', () => {
  const html = `<!doctype html><html><head><title>Noise</title></head><main>
    <!-- <p>Deadline: comment</p> --><script>const fake = '<p>Deadline: script</p>';</script>
    <style>p {color: red}</style><template><p>Deadline: template</p></template>
    <div title="a > b">Submissions <strong>clo</strong>se<br>Wed,&nbsp;Dec
       23, 11:59&nbsp;PM &#x49;ST</div><p>&lt;b&gt; &amp; &#64; &#160; &#65;</p></main></html>`
  assert.deepEqual(textLines(html), ['Submissions close', 'Wed, Dec 23, 11:59 PM IST', '<b> & @ A'])
})

test('ignores unrelated edits and normalizes space for both reviewed baselines', () => {
  assert.equal(comparePage(relative, '<h1>New banner</h1>' + oneLine('Deadline:   one month from your workshop&nbsp;date.'), now), null)
  assert.equal(comparePage(schedule, twoLines('Wed, Dec 23, &nbsp;11:59 PM IST'), now), null)
})

test('describes resolved dates and retains missing year and personal date as open questions', () => {
  const exact = comparePage(schedule, changed, now)
  assert.deepEqual(exact.oldLines, schedule.baseline)
  assert.deepEqual(exact.newLines, ['Submissions close', '24 Dec 2026, 5 PM UTC'])
  assert.equal(exact.oldDate, 'Unresolved (Year)')
  assert.equal(exact.newDate, '2026-12-24 17:00 UTC')
  const personal = comparePage(relative, oneLine('Deadline: 30 days from your workshop date.'), now)
  assert.equal(personal.oldDate, 'Unresolved (workshop date)')
  assert.equal(personal.newDate, 'Unresolved (workshop date)')
  const zone = comparePage(schedule, twoLines('24 Dec 2026, 5 PM IST'), now)
  assert.match(zone.newDate, /^2026-12-24 17:00 IST \(.*IST/)
})

test('fails checks for absent, duplicated, unrelated, conflicting and invalid deadline evidence', () => {
  for (const html of [oneLine('Workshop 24 Dec 2026'), twoLines(''), twoLines('Judging on 24 Dec 2026'),
    twoLines('31 February 2027'), twoLines('24 Dec 2026') + '<p>25 Dec 2026</p>', changed + changed]) {
    assert.throws(() => comparePage(schedule, html, now), /deadline/i)
  }
  assert.throws(() => comparePage(relative, oneLine('Deadline: judging on 24 December 2026.'), now), /deadline/i)
})

test('deduplication key depends on the page and normalized old and new lines', () => {
  const first = comparePage(schedule, changed, now)
  assert.equal(first.key, comparePage(schedule, twoLines('24  Dec 2026, 5 PM UTC'), now).key)
  assert.notEqual(first.key, comparePage(relative, oneLine('Deadline: 24 Dec 2026, 5 PM UTC.'), now).key)
  assert.notEqual(first.key, comparePage(schedule, twoLines('25 Dec 2026, 5 PM UTC'), now).key)
  const revised = {...schedule, baseline: ['Submissions close', '25 Dec 2026, 5 PM UTC']}
  assert.notEqual(first.key, comparePage(revised, changed, now).key)
})

test('issue includes source and evidence with mentions broken and markup in literal blocks', () => {
  const hostile = '@everyone @owner/team <img src=x> [open](https://example.invalid) ```'
  const issue = deadlineIssue(schedule, {
    key: 'a'.repeat(64), oldDate: 'Unresolved (Year)', newDate: '2026-12-24 17:00 UTC',
    oldLines: schedule.baseline, newLines: [hostile],
  })
  assert.equal(issue.body.split('\n')[0], issue.marker)
  assert.ok(issue.body.includes(schedule.url))
  assert.ok(issue.body.includes('    Wed, Dec 23, 11:59 PM IST'))
  assert.ok(issue.body.includes('\n    ' + hostile.replaceAll('@', '@\u200b')))
  assert.doesNotMatch(issue.body, /@(?:everyone|owner)/)
  assert.doesNotMatch(issue.title, /@|<img/)
})

test('fetch uses one bounded request with a bot user agent and no redirect following', async () => {
  let calls = 0
  const result = await fetchPage(schedule.url, async (url, options) => {
    calls++
    assert.equal(url, schedule.url)
    assert.match(options.headers['User-Agent'], /LastDateFinder.*daily/)
    assert.equal(options.headers.Authorization, undefined)
    assert.equal(options.redirect, 'error')
    assert.ok(options.signal instanceof AbortSignal)
    return htmlResponse(changed)
  })
  assert.equal(result, changed)
  assert.equal(calls, 1)
})

test('fetch fails on HTTP errors, non-HTML, advertised size and streamed bytes over the limit', async () => {
  const size = {limit: 4}
  await assert.rejects(fetchPage(schedule.url, async () => htmlResponse('', {status: 503}), size), /HTTP 503/)
  await assert.rejects(fetchPage(schedule.url, async () => new Response('oops'), size), /not HTML/)
  await assert.rejects(fetchPage(schedule.url, async () => htmlResponse('a', {headers: {'Content-Length': '100'}}), size), /size limit/)
  const stream = new ReadableStream({start(controller) {
    controller.enqueue(Uint8Array.of(65, 66, 67))
    controller.enqueue(Uint8Array.of(68, 69))
    controller.close()
  }})
  await assert.rejects(fetchPage(schedule.url, async () => htmlResponse(stream), size), /size limit/)
  await assert.rejects(fetchPage(schedule.url, async () => htmlResponse('ééé'), size), /size limit/)
})

test('fetch aborts a stalled body without retrying', async () => {
  const keepAlive = setTimeout(() => {}, 500)
  let calls = 0
  try {
    await assert.rejects(fetchPage(schedule.url, async (_url, {signal}) => {
      calls++
      return htmlResponse(new ReadableStream({start(controller) {
        signal.addEventListener('abort', () => controller.error(signal.reason), {once: true})
      }}))
    }, {timeout: 10}), {name: 'TimeoutError'})
  } finally {
    clearTimeout(keepAlive)
  }
  assert.equal(calls, 1)
})

test('each run fetches each page once and reports each distinct change once across reruns', async () => {
  const calls = []
  const posted = new Set()
  let next = changed
  const options = {
    now,
    async readPage(url) {
      calls.push(url)
      return url === relative.url ? oneLine(relative.baseline[0]) : next
    },
    issues: {
      exists: async marker => posted.has(marker),
      create: async issue => posted.add(issue.marker),
    },
  }
  const pages = [relative, schedule]
  for (const expected of ['issue opened', 'already reported', 'issue opened']) {
    assert.deepEqual(await runWatch(pages, options), [
      {id: relative.id, status: 'unchanged'}, {id: schedule.id, status: expected},
    ])
    if (expected === 'already reported') next = twoLines('25 Dec 2026, 5 PM UTC')
  }
  assert.equal(posted.size, 2)
  assert.deepEqual(calls, [...pages, ...pages, ...pages].map(page => page.url))
})

test('failed fetch and missing evidence are reported while other pages are still checked', async () => {
  const fail = () => assert.fail('A failed check must never use the issues API')
  const checks = await runWatch([relative, schedule], {
    now,
    async readPage(url) {
      if (url === relative.url) throw new Error('fake timeout')
      return '<p>No deadline here</p>'
    },
    issues: {exists: fail, create: fail},
  })
  assert.deepEqual(checks, [
    {id: relative.id, status: 'failed check', reason: 'fake timeout'},
    {id: schedule.id, status: 'failed check', reason: 'Expected one deadline anchor'},
  ])
})

test('GitHub lookup paginates across open and closed issues and posts only title and body', async () => {
  const issue = deadlineIssue(schedule, comparePage(schedule, changed, now))
  const bot = {login: 'github-actions[bot]'}
  const calls = []
  const api = githubIssues({api: 'https://api.example.invalid', repository: 'fictional/test', token: 'fake'},
    async (url, options) => {
      calls.push([new URL(url), options])
      assert.equal(options.headers.Authorization, 'Bearer fake')
      assert.equal(options.redirect, 'error')
      if (options.method === 'POST') return Response.json({number: 42}, {status: 201})
      if (url.endsWith('page=1')) {
        const ignored = {body: issue.body, user: bot, pull_request: {}}
        return Response.json(Array(100).fill(ignored))
      }
      return Response.json([{body: issue.body, user: bot, state: 'closed'}])
    })
  assert.equal(await api.exists(issue.marker), true)
  assert.deepEqual(await api.create(issue), {number: 42})
  assert.equal(calls.length, 3)
  assert.deepEqual(calls.slice(0, 2).map(([url]) => [url.searchParams.get('state'), url.searchParams.get('page')]),
    [['all', '1'], ['all', '2']])
  assert.equal(calls[2][0].pathname, '/repos/fictional/test/issues')
  assert.deepEqual(JSON.parse(calls[2][1].body), {title: issue.title, body: issue.body})
})
