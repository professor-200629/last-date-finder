import assert from 'node:assert/strict'
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {buildPack, redact} from '../tools/evidence-pack.mjs'

const time = second => `2026-12-17T04:00:${String(second).padStart(2, '0')}.000Z`
const outside = 'C:\\Users\\Fictional\\Other Folder\\private.txt'
const state = 'OrbitMock windowId 99 PaperMoonTitle tab group StarMock ' + outside
const row = (second, type, payload) => ({timestamp: time(second), type, payload})
const meta = (second, id, source = 'exec') =>
  row(second, 'session_meta', {id, timestamp: time(second), source, cli_version: '0.0.1'})
const event = (second, type, payload) => row(second, 'event_msg', {type, ...payload})
const item = (second, type, payload) => row(second, 'response_item', {type, ...payload})
const context = (second, turn_id, model, effort, sandbox = 'workspace-write') =>
  row(second, 'turn_context', {turn_id, model, effort, approval_policy: 'on-request', sandbox_policy: {type: sandbox}})
const message = (second, role, text, phase) =>
  item(second, 'message', {role, phase, content: [{type: 'input_text', text}]})
const usage = (second, turn_id, input_tokens, output_tokens) =>
  row(second, 'token_usage_record', {turn_id, turn_token_usage: {
    input_tokens, cached_input_tokens: 2, output_tokens, reasoning_output_tokens: 1,
    total_tokens: input_tokens + output_tokens
  }})

async function fixture(t) {
  const raw = await mkdtemp(join(tmpdir(), 'evidence-fixture-'))
  t.after(() => rm(raw, {recursive: true, force: true}))
  await mkdir(join(raw, 'sessions'))
  await mkdir(join(raw, 'exec'))
  const writeRows = (file, rows) => writeFile(join(raw, file), rows.map(JSON.stringify).join('\n') + '\n')
  const inherited = [
    event(1, 'task_started', {turn_id: 'one'}),
    context(2, 'one', 'fictional-first', 'low'),
    message(3, 'user', 'Write to casey+demo@example.test. <script>demo()</script>')
  ]
  await writeRows('sessions/z-main.jsonl', [
    meta(0, 'main-thread'), ...inherited,
    item(3, 'function_call', {name: 'browser', call_id: 'view', arguments: JSON.stringify({
      title: 'Check example', code: 'getState()'
    })}),
    item(3, 'function_call_output', {call_id: 'view', output: state + ' output-only'}),
    item(4, 'custom_tool_call', {name: 'exec', call_id: 'function', input: 'tools.exec_command({cmd: "do work"})'}),
    event(6, 'item_completed', {turn_id: 'one', started_at_ms: Date.parse(time(5)), item: {
      type: 'CommandExecution', command: ['do work'], status: 'failed', exit_code: 7, aggregated_output: 'omit-this-output'
    }}),
    item(7, 'custom_tool_call_output', {call_id: 'function', output: '[{"text":"Script completed"}]'}),
    usage(8, 'one', 10, 4),
    usage(9, 'one', 20, 5),
    message(10, 'assistant', 'Interim note', 'commentary'),
    message(11, 'assistant', 'Done in full.', 'final_answer'),
    event(12, 'task_complete', {turn_id: 'one'}),
    event(13, 'task_started', {turn_id: 'two'}),
    context(14, 'two', 'fictional-second', 'medium'),
    message(15, 'user', 'Try a different model.'),
    event(16, 'task_complete', {turn_id: 'two'})
  ])
  await writeRows('sessions/a-review.jsonl', [
    meta(5, 'review-thread', {subagent: {other: 'guardian'}}),
    context(6, 'auto-compact-0', 'fictional-review', 'low', 'read-only'),
    event(7, 'task_started', {turn_id: 'three'}),
    context(8, 'three', 'fictional-review', 'low', 'read-only'),
    item(9, 'message', {role: 'user', content: [
      {text: state + ' prompt-only\nReviewed Codex session id: main-thread\n'},
      {text: 'Planned action JSON:\n'},
      {text: JSON.stringify({tool: 'browser', arguments: {title: 'Inspect example', code: 'getApp()'}})}
    ]}),
    event(9, 'error', {message: 'review-only error'}),
    usage(10, 'three', 8, 2),
    event(11, 'task_complete', {turn_id: 'three', last_agent_message:
      JSON.stringify({outcome: 'allow', rationale: 'review-only explanation'})})
  ])
  await writeRows('sessions/b-child.jsonl', [
    meta(6, 'child-thread', {subagent: {thread_spawn: {
      parent_thread_id: 'main-thread', agent_path: '/root/review', agent_nickname: 'Taylor'
    }}}),
    meta(0, 'main-thread'),
    ...inherited.map(entry => ({...entry, timestamp: time(7)})),
    event(8, 'turn_aborted', {turn_id: 'one', reason: 'interrupted'}),
    event(9, 'task_started', {turn_id: 'four'}),
    context(10, 'four', 'fictional-first', 'high', 'read-only'),
    item(11, 'agent_message', {recipient: '/root/review',
      content: [{type: 'encrypted_content', encrypted_content: 'omit-this-ciphertext'}]}),
    usage(12, 'four', 15, 5),
    event(13, 'task_complete', {turn_id: 'four', last_agent_message: 'Review complete.'})
  ])
  await writeRows('exec/01.jsonl', [{type: 'thread.started', thread_id: 'main-thread'},
    {type: 'turn.started'}, {type: 'turn.completed', usage: {input_tokens: 20, output_tokens: 5}}])
  await writeRows('exec/02.jsonl', [{type: 'thread.started', thread_id: 'main-thread'},
    {type: 'turn.started'}, {type: 'turn.failed', error: {message: 'Model unavailable.'}}])
  await writeFile(join(raw, 'exec', '01-prompt.txt'), 'Write to casey+demo@example.test. <script>demo()</script>\n')
  return raw
}

test('evidence pack joins the CLI failure to the resumed turn and counts actual turns once', async t => {
  const raw = await fixture(t)
  const output = join(raw, 'pack.html')
  const report = await buildPack(raw, output)
  assert.equal(report.sessions, 3)
  assert.equal(report.turns, 4)
  assert.equal(report.tokensByModel['fictional-first'].total_tokens, 45)
  assert.equal(report.tokensByModel['fictional-review'].total_tokens, 10)
  assert.equal(report.tokensByModel['fictional-second'].total_tokens, undefined)
  const page = await readFile(output, 'utf8')
  assert.equal(report.bytes, Buffer.byteLength(page))
  assert.match(page, /Main · main-thread[\s\S]*Approval reviewer · review-thread[\s\S]*Sub-agent · Taylor · root\/review · child-thread/)
  assert.match(page, /09:30:00\.000 IST \(\+05:30\) \/ 2026-12-17 04:00:00\.000 UTC/)
  assert.match(page, /Turn 2 · fictional-second · medium · Failed[\s\S]*Model unavailable\./)
  assert.match(page, /Sandbox read-only[\s\S]*Approval policy on-request/)
  assert.match(page, /exec \(exec_command\)[\s\S]*Shell command<\/strong> · Exit 7 · Error/)
  assert.match(page, /Done in full\.[\s\S]*Decision: allow[\s\S]*Review complete\./)
  assert.match(page, /Write to \[redacted\]\. &lt;script&gt;demo\(\)&lt;\/script&gt;/)
  assert.equal((page.match(/Write to \[redacted\]/g) ?? []).length, 1)
  assert.match(page, /Task message is encrypted in the source record/)
  assert.doesNotMatch(page, /@|<script>|Interim note|omit-this-|auto-compact|interrupted/)
})

test('review summaries and tool calls exclude transcripts, arguments and output', async t => {
  const raw = await fixture(t)
  const output = join(raw, 'pack.html')
  await buildPack(raw, output)
  const page = await readFile(output, 'utf8')
  assert.doesNotMatch(page, /OrbitMock|PaperMoonTitle|StarMock|windowId|tab group|Fictional|private\.txt|prompt-only|output-only|review-only|getApp|getState/)
  assert.match(page, /browser.*Check example/)
  assert.match(page, /Action: browser.*Inspect example/)
})

test('local paths outside the project are masked, including escaped and traversing paths', () => {
  for (const path of [outside, outside.replaceAll('\\', '\\\\'), 'D:/Other/file.txt',
    '/home/fictional/private.txt', '~/notes.txt', '\\\\server\\share\\notes.txt',
    join(process.cwd() + '-copy', 'notes.txt'), process.cwd() + '\\..\\notes.txt']) {
    assert.equal(redact(path), '[local path]')
  }
  assert.equal(redact(join(process.cwd(), 'docs', 'PLAN.md')), join(process.cwd(), 'docs', 'PLAN.md'))
})

test('redaction removes emails, creator IDs, recognizable credentials and private keys', () => {
  const secrets = [
    'creator_', 'casey+demo@example.test', '"last, first"@example.test',
    '"creator_user_id": "fictional-user-42"', "creator_account_id='fictional account'",
    'sk-exampleFakeSecret123456', 'github_pat_exampleFakeSecret123456',
    'Bearer AnExampleToken.1234', 'API_KEY="short-fake-key"',
    'eyJabc123.def456.ghi789', 'A0madeUpOpaqueValue123456789XXxyz23',
    '-----BEGIN PRIVATE KEY-----\npretend\n-----END PRIVATE KEY-----'
  ]
  const redacted = redact(secrets.join('\n'))
  for (const secret of secrets) assert.ok(!redacted.includes(secret))
  assert.doesNotMatch(redacted, /@|creator_|fictional-user|fictional account|AnExampleToken|short-fake-key|pretend/)
  assert.equal(redact('gpt-6.2-sol, @{Mode="test"}, 01a2825c-9050-74e1-a0c2-ee8c6b27b070'),
    'gpt-6.2-sol, @{Mode="test"}, 01a2825c-9050-74e1-a0c2-ee8c6b27b070')
})
