import {readdir, readFile, writeFile} from 'node:fs/promises'
import {join, resolve, relative, isAbsolute, sep} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const tokenFields = ['input_tokens', 'cached_input_tokens', 'output_tokens',
  'reasoning_output_tokens', 'total_tokens']
const tokenLabels = ['Input', 'Cached input', 'Output', 'Reasoning', 'Total']
const unknown = 'Unknown'
const hidden = '[redacted]'
const project = fileURLToPath(new URL('../', import.meta.url))

function maskPath(value) {
  const path = value.replaceAll('\\\\', '\\')
  if (isAbsolute(path)) {
    const rel = relative(project, path)
    if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep)) return value
  }
  return '[local path]'
}

export function redact(value) {
  return value
    .replace(/(?:file:\/+|[a-z]:\\|(?<![\w:/<])(?:[a-z]:\/|~[\\/]|\.{2}[\\/]|[\\/](?=\S)))[^\r\n"'<>|,;`)\]}]*/gi, maskPath)
    .replace(/(?:\\?["'])?[\w-]*creator_(?:user|account)_id(?:\\?["'])?\s*[:=]\s*(?:\\?"[^"\r\n]*"|\\?'[^'\r\n]*'|[^\s,;}\]]+)/gi, hidden)
    .replace(/creator_\w*/gi, hidden)
    .replace(/(?:"[^"\r\n]+"|[\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+)@(?:\[[\da-f:.]+\]|[\p{L}\p{N}](?:[\p{L}\p{N}.-]*[\p{L}\p{N}])?)/giu, hidden)
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, hidden)
    .replace(/(\b(?:Bearer|Basic)\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1' + hidden)
    .replace(/\b((?:(?:[a-z0-9]+[_-])*(?:api[_-]?key|access[_-]?key(?:[_-]?id)?|token|secret|password)|authorization|credentials)["']?\s*[:=]\s*)(?:"[a-z0-9_+.~/%=-]{6,}"|'[a-z0-9_+.~/%=-]{6,}'|[a-z0-9_+.~/%=-]{8,})/gi, '$1' + hidden)
    .replace(/\b(?:(?:sk-|rk-|gh[pousr]_|github_pat_|xox[baprs]-|AIza|AKIA|ASIA|npm_|pypi-|gAAAAA)[\w-]{12,}|eyJ[\w-]+\.[\w-]+\.[\w-]+)={0,2}/g, hidden)
    .replace(/(?<![\w-])[A-Za-z0-9_+/=-]{32,}(?![\w-])/g, candidate => {
      // Keep session IDs, documented hashes, and ordinary identifiers.
      if (/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(candidate) ||
          /^[a-f0-9]{40}$/i.test(candidate)) return candidate
      return /[a-z]/.test(candidate) && /[A-Z]/.test(candidate) && /\d/.test(candidate) ||
        /^[a-f0-9]{32,}$/i.test(candidate) ? hidden : candidate
    })
}

function escape(value) {
  return redact(String(value ?? unknown))
    .replace(/\r\n?/g, '\n')
    .replace(/[&<>"@]/g, char =>
      ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '@': '&#64;'})[char])
    .replace(/[ \t]+(?=\n|$)/g, spaces => spaces.replace(/ /g, '&#32;').replace(/\t/g, '&#9;'))
}

async function files(dir) {
  return (await readdir(dir, {withFileTypes: true})).filter(entry => entry.isFile())
    .map(entry => entry.name).sort()
}

async function jsonl(path) {
  return (await readFile(path, 'utf8')).split(/\r?\n/).flatMap((line, index) => {
    if (!line.trim()) return []
    try {
      return [JSON.parse(line)]
    } catch {
      throw new Error(`Invalid JSON in ${path}, line ${index + 1}`)
    }
  })
}

function addUsage(a, b) {
  return Object.fromEntries(tokenFields.map(field => [field,
    a?.[field] == null && b?.[field] == null ? undefined : (a?.[field] ?? 0) + (b?.[field] ?? 0)]))
}

function content(parts) {
  return parts?.map(part => part.text ?? `[Recorded ${part.type} attachment]`).join('') ?? ''
}

function parseJson(value) {
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return null }
}

function result(call, output) {
  if (!call) return
  const parsed = parseJson(output)
  const header = Array.isArray(parsed) ? parsed[0]?.text : output
  const exit = parsed?.exit_code ?? /^Process exited with code (-?\d+)/m.exec(header ?? '')?.[1]
  if (exit != null) call.exit = Number(exit)
  if ((call.exit != null && call.exit !== 0) || parsed?.isError ||
      /^(?:Script failed|Script error:|Error:|failed to parse)/.test(header ?? '')) call.status = 'Error'
}

function actionLabel(action) {
  const name = action?.tool_name ?? action?.tool
  if (name !== 'Shell command' && !/^[\w.-]{1,80}$/.test(name ?? '')) return unknown
  const title = action.arguments?.title ?? action.title
  if (typeof title === 'string') return name + ' · ' + title.split(/\r?\n/)[0].slice(0, 100)
  // Never copy shell scripts, patches or arbitrary arguments into the report.
  const command = Array.isArray(action.command) ? action.command.at(-1) : action.command
  const git = /^\s*git\s+(add|commit|status|diff|log|show|init)\b/i.exec(command)
  return git ? name + ' · git ' + git[1] : name
}

function reviewHtml(turn, index) {
  const outcome = parseJson(turn.responses.at(-1))?.outcome
  const decision = ['allow', 'deny', 'ask'].includes(outcome) ? outcome : unknown
  return `<details><summary>Turn ${index + 1} · ${escape(turn.model)} · ${escape(turn.effort)}</summary>
<p>Action: ${escape(turn.action)}<br>Decision: ${decision}</p>
${times(turn)}
${table(['Usage', ...tokenLabels], [['Turn', ...usageCells(turn.usage)]], 'Recorded tokens')}</details>`
}

function readSession(rows) {
  const meta = rows.find(row => row.type === 'session_meta')?.payload
  if (!meta) throw new Error('Session file is missing session_meta')
  const spawn = meta.source?.subagent?.thread_spawn
  const guardian = meta.source?.subagent?.other === 'guardian' ||
    rows.some(row => row.type === 'turn_context' && row.payload.model === 'codex-auto-review')
  const session = {
    id: meta.id, cli: meta.cli_version, start: meta.timestamp, end: rows.at(-1)?.timestamp,
    kind: guardian ? 'Approval reviewer' : spawn ? 'Sub-agent' : 'Main',
    name: spawn?.agent_nickname, path: spawn?.agent_path, parent: spawn?.parent_thread_id,
    turns: []
  }
  const turns = new Map()
  const calls = new Map()
  let current
  let settings
  const getTurn = id => {
    if (!turns.has(id)) turns.set(id, {id, prompts: [], responses: [], tools: [], errors: []})
    return turns.get(id)
  }
  for (const [order, row] of rows.entries()) {
    const p = row.payload
    if (row.type === 'turn_context' && p.turn_id?.startsWith('auto-compact-')) continue
    if (row.type === 'turn_context' || row.type === 'event_msg' && p.type === 'task_started') {
      current = getTurn(p.turn_id)
      current.start ??= row.timestamp
      if (row.type === 'turn_context') {
        current.model = p.model
        current.effort = p.effort
        current.sandbox = p.sandbox_policy
        current.approval = p.approval_policy
        if (settings?.approval_policy === current.approval) current.reviewer = settings?.approvals_reviewer
      }
    }
    if (row.type === 'event_msg' && p.type === 'thread_settings_applied') {
      settings = p.thread_settings
      if (current && !current.status && settings.approval_policy === current.approval) {
        current.reviewer = settings.approvals_reviewer
      }
    }
    if (row.type === 'token_usage_record') getTurn(p.turn_id).usage = p.turn_token_usage
    if (!current) continue
    current.last = row.timestamp
    if (row.type === 'response_item' && p.type === 'message') {
      const message = content(p.content)
      if (guardian && p.role === 'user') {
        const marker = p.content.findLastIndex(part => part.text?.trim() === 'Planned action JSON:')
        if (marker >= 0) current.action = actionLabel(parseJson(p.content[marker + 1]?.text))
      } else if (p.role === 'user') current.prompts.push(message)
      if (p.role === 'assistant' && p.phase === 'final_answer') current.responses.push(message)
    }
    if (row.type === 'response_item' && p.type === 'agent_message' && spawn &&
        p.recipient === spawn.agent_path) {
      current.prompts.push(p.content.some(part => part.type === 'encrypted_content')
        ? '[Task message is encrypted in the source record]' : content(p.content))
    }
    if (row.type === 'response_item' && ['function_call', 'custom_tool_call'].includes(p.type)) {
      const args = parseJson(p.arguments)
      const call = {name: actionLabel({tool: p.name, title: args?.title, command: args?.cmd ?? args?.command}), time: row.timestamp, order}
      if (p.name === 'exec') {
        const names = [...new Set(Array.from((p.input ?? '').matchAll(/\btools\.([\w_]+)/g), match => match[1]))]
        if (names.length) call.name += ` (${names.join(', ')})`
      }
      current.tools.push(call)
      calls.set(p.call_id, call)
    }
    if (row.type === 'response_item' && ['function_call_output', 'custom_tool_call_output'].includes(p.type)) {
      result(calls.get(p.call_id), p.output)
    }
    if (row.type === 'event_msg' && p.type === 'item_completed' && p.item.type === 'CommandExecution') {
      const item = p.item
      getTurn(p.turn_id).tools.push({name: actionLabel({tool: 'Shell command', command: item.command}), exit: Number.isInteger(item.exit_code) ? item.exit_code : undefined,
        status: item.status === 'failed' ? 'Error' : undefined, time: p.started_at_ms ?? row.timestamp, order})
    }
    if (row.type === 'event_msg' && p.type === 'token_count' && p.info?.last_token_usage) {
      // Legacy event totals can be thread-wide. Add the deltas within each turn.
      current.eventUsage = addUsage(current.eventUsage, p.info.last_token_usage)
    }
    if (row.type === 'event_msg' && ['task_complete', 'turn_aborted', 'error'].includes(p.type)) {
      const turn = p.turn_id ? getTurn(p.turn_id) : current
      if (p.type === 'error') {
        turn.errors.push(p.message)
      } else {
        turn.end = row.timestamp
        turn.duration = p.duration_ms
        turn.status = p.type === 'turn_aborted' ? 'Aborted' : 'Completed'
        if (p.reason) turn.errors.push(p.reason)
        if (!turn.responses.length && p.last_agent_message) turn.responses.push(p.last_agent_message)
      }
    }
  }
  for (const turn of turns.values()) {
    turn.usage ??= turn.eventUsage
    turn.end ??= turn.last
    turn.status ??= 'Incomplete record'
    turn.tools.sort((a, b) => new Date(a.time) - new Date(b.time) || a.order - b.order)
    session.turns.push(turn)
  }
  return session
}

function addExec(turn, rows, prompt) {
  if (prompt && !turn.prompts.some(message => message.trim() === prompt.trim())) {
    turn.prompts.push(prompt)
  }
  for (const row of rows) {
    if (row.type === 'turn.failed') {
      turn.status = 'Failed'
      turn.errors.push(row.error?.message)
    }
    if (row.type === 'error') turn.errors.push(row.message)
    if (row.type === 'item.completed' && row.item.type === 'error') turn.errors.push(row.item.message)
    if (row.type === 'turn.completed' && !turn.usage && row.usage) {
      const {input_tokens, output_tokens} = row.usage
      turn.usage = {...row.usage, total_tokens: input_tokens + output_tokens}
    }
  }
  if (!turn.responses.length && turn.status !== 'Failed') {
    const last = rows.findLast(row => row.type === 'item.completed' && row.item.type === 'agent_message')
    if (last) turn.responses.push(last.item.text)
  }
  turn.errors = [...new Set(turn.errors.filter(Boolean))]
}

function time(value) {
  if (!value) return unknown
  const utc = new Date(value)
  const ist = new Date(utc.getTime() + 330 * 60_000)
  return `${ist.toISOString().slice(0, -1).replace('T', ' ')} IST (+05:30) / ${utc.toISOString().replace('T', ' ').replace('Z', ' UTC')}`
}

function duration(entry) {
  if (!entry.start || !entry.end) return unknown
  return `${((entry.duration ?? new Date(entry.end) - new Date(entry.start)) / 1000).toFixed(3)} s`
}

function table(headers, rows, caption) {
  return `<div class="table" tabindex="0" role="region" aria-label="${escape(caption)}"><table><caption>${escape(caption)}</caption><thead><tr>${headers.map(label => `<th scope="col">${escape(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(([heading, ...cells]) => `<tr><th scope="row">${escape(heading)}</th>${cells.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}

function usageCells(usage) {
  return tokenFields.map(field => usage?.[field]?.toLocaleString('en-US'))
}

function total(turns) {
  return turns.reduce((sum, turn) => addUsage(sum, turn.usage), undefined)
}

function times(entry) {
  return `<p>Start ${escape(time(entry.start))}<br>End ${escape(time(entry.end))}<br>Duration ${escape(duration(entry))}</p>`
}

function turnHtml(turn, index) {
  const transcript = (title, entries) => `<details><summary>${title}</summary>${entries.length
    ? entries.map(entry => `<pre>${escape(entry)}</pre>`).join('') : '<p>Unavailable in the source record.</p>'}</details>`
  return `<details><summary>Turn ${index + 1} · ${escape(turn.model)} · ${escape(turn.effort)} · ${escape(turn.status)}</summary>
${times(turn)}
<p>Turn ID ${escape(turn.id)}<br>Sandbox ${escape(turn.sandbox?.type)}<br>Approval policy ${escape(turn.approval)}<br>Approval reviewer ${escape(turn.reviewer)}</p>
${table(['Usage', ...tokenLabels], [['Turn', ...usageCells(turn.usage)]], 'Recorded tokens')}
${turn.errors.length ? `<p><strong>Recorded errors or warnings</strong></p>${turn.errors.map(error => `<pre>${escape(error)}</pre>`).join('')}` : ''}
${transcript('User prompt', turn.prompts)}
${transcript('Final response', turn.responses)}
<details><summary>Tools · ${turn.tools.length} calls</summary>${turn.tools.length
    ? `<ol>${turn.tools.map(tool => `<li><strong>${escape(tool.name)}</strong> · Exit ${escape(tool.exit ?? 'unavailable')}${tool.status ? ` · ${escape(tool.status)}` : ''}</li>`).join('')}</ol>`
    : '<p>No calls recorded.</p>'}</details></details>`
}

function html(sessions, models) {
  const label = session => [session.kind, session.name, session.path?.replace(/^\//, '')].filter(Boolean).join(' · ')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Last Date Finder — Codex Evidence Pack</title>
<style>
body{font:1rem/1.55 system-ui,sans-serif;max-width:76rem;margin:0 auto;padding:1rem;color:#142334;background:#f7f9fb}
h1,h2{line-height:1.2} .table{overflow:auto;margin:1rem 0} table{border-collapse:collapse;width:100%}
caption{text-align:left;font-weight:700} th,td{border:1px solid #abb9c5;padding:.4rem;text-align:left;vertical-align:top}
details{margin:.6rem 0;padding:.45rem .7rem;border:1px solid #abb9c5;border-radius:.3rem;background:#fff}
summary{cursor:pointer;font-weight:650;overflow-wrap:anywhere} :focus-visible{outline:3px solid #145d9c;outline-offset:2px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:.65rem;background:#ecf1f6}
</style></head><body><main>
<h1>Last Date Finder — Codex Evidence Pack</h1>
<p>Claude Code chose the models and effort, wrote the prompts and ran the Codex command line. Codex wrote the code, tests and docs. Balu asked for the project and decides what is published.</p>
<p>${sessions.length} sessions and ${sessions.reduce((count, session) => count + session.turns.length, 0)} turns in the supplied snapshot. Each review agent’s inherited parent turn is counted with its original session. Approval reviews show actions and decisions only, alongside timing, model, effort and token counts. Tool output is omitted.</p>
<p>Totals use recorded turn usage. Cached input is included in input and reasoning is included in output. Unknown usage is excluded from sums.</p>
<h2>Sessions</h2>
${table(['Session', 'Kind', 'Start', 'End', 'Duration', 'Turns', 'Models and effort', 'Status', ...tokenLabels], sessions.map(session => [
    session.id, label(session), time(session.start), time(session.end), duration(session), session.turns.length,
    [...new Set(session.turns.map(turn => `${turn.model ?? unknown} (${turn.effort ?? unknown})`))].join(', '),
    [...new Set(session.turns.map(turn => turn.status))].join(', '), ...usageCells(total(session.turns))
  ]), 'Session summary')}
<h2>Model totals</h2>
${table(['Model', 'Turns', 'Turns with usage', ...tokenLabels], Object.entries(models).map(([model, turns]) => [
    model, turns.length, turns.filter(turn => turn.usage).length, ...usageCells(total(turns))
  ]), 'Recorded tokens by model')}
<h2>Session transcripts</h2>
${sessions.map(session => session.kind === 'Approval reviewer'
    ? `<details><summary>Approval reviewer · ${escape(session.id)}</summary>${session.turns.map(reviewHtml).join('\n')}</details>`
    : `<details><summary>${escape(label(session))} · ${escape(session.id)}</summary>
${times(session)}
<p>Codex CLI ${escape(session.cli)}${session.kind === 'Main' ? '' : `<br>Parent session ${escape(session.parent)}`}</p>
${session.turns.map(turnHtml).join('\n')}</details>`).join('\n')}
</main></body></html>
`
}

export async function buildPack(raw, destination) {
  const sessionDir = join(raw, 'sessions')
  const execDir = join(raw, 'exec')
  const sessions = await Promise.all((await files(sessionDir)).filter(file => file.endsWith('.jsonl'))
    .map(async file => readSession(await jsonl(join(sessionDir, file)))))
  sessions.sort((a, b) => a.start.localeCompare(b.start))
  for (const session of sessions.filter(item => item.kind === 'Sub-agent')) {
    // Child rollouts replay parent turns with new record timestamps.
    const parent = sessions.find(item => item.id === session.parent)
    const inherited = new Set(parent?.turns.map(turn => turn.id))
    session.turns = session.turns.filter(turn => !inherited.has(turn.id))
  }
  const execFiles = await files(execDir)
  const offsets = new Map()
  for (const file of execFiles.filter(name => name.endsWith('.jsonl'))) {
    const rows = await jsonl(join(execDir, file))
    const id = rows.find(row => row.type === 'thread.started')?.thread_id
    const session = sessions.find(item => item.id === id)
    if (!session) throw new Error(`No session record matched ${file}`)
    const offset = offsets.get(id) ?? 0
    const turn = session.turns[offset]
    if (!turn) throw new Error(`No turn matched ${file}`)
    offsets.set(id, offset + 1)
    const prefix = file.slice(0, -6)
    const promptFile = execFiles.find(name => name.startsWith(prefix + '-') &&
      name.endsWith('.txt') && !name.endsWith('-last.txt'))
    const prompt = promptFile ? await readFile(join(execDir, promptFile), 'utf8') : undefined
    addExec(turn, rows, prompt)
  }
  const turns = sessions.flatMap(session => session.turns)
  const models = Object.groupBy(turns, turn => turn.model ?? unknown)
  const report = html(sessions, models)
  const bytes = Buffer.byteLength(report)
  if (bytes >= 10_000_000) throw new Error(`Evidence pack is ${bytes} bytes, over the 10 MB limit`)
  await writeFile(destination, report, 'utf8')
  return {bytes, sessions: sessions.length, turns: turns.length,
    tokensByModel: Object.fromEntries(Object.entries(models).map(([model, entries]) => [model, total(entries)]))}
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , raw, destination] = process.argv
  if (!raw || !destination) {
    console.error('Usage: node tools/evidence-pack.mjs RAW_FOLDER OUTPUT.html')
    process.exitCode = 1
  } else {
    console.log(JSON.stringify(await buildPack(raw, destination), null, 2))
  }
}
