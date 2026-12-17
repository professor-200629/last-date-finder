import {datesIn, relativeDate, clockIn, resolveZone, addDays} from './dates.mjs'

const action = /\b(?:submit|upload|submissions?|project entr(?:y|ies))\b/i
const task = /^(?:please )?(?:submit|upload|complete|fill|register|send|attach)\b/i
const role = /\b(workshop|registration|register|judging|results|event)\b/i
const otherAction = /\b(?:registration form|workshop form|registration for|submission results|judging of submissions)\b/i

function sentences(source) {
  const units = []
  for (const line of source.split(/\r\n?|\n/)) {
    let start = 0
    for (const mark of line.matchAll(/[.!?]+(?=\s|$)/g)) {
      const end = mark.index+mark[0].length
      const part = line.slice(start,end)
      if (/\b(?:jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun|e\.g|i\.e)\.$/i.test(part)) continue
      units.push(part.trim())
      start = end
    }
    if (line.slice(start).trim()) units.push(line.slice(start).trim())
  }
  return units
}

function candidate(text, dates, options) {
  const relative = relativeDate(text,options)
  if (relative) {
    if (dates.length) return {error:'Conflicting deadlines'}
    const clock = relative.date && !relative.time ? clockIn(text) : {}
    return {...relative,...clock,exclusive:/\bbefore\b/i.test(text)}
  }
  if (!dates.length) return null
  const window = dates.length===2 && /\b(?:through|inclusive)\b/i.test(text)
  if (dates.length>1 && !window) return {error:'Verify submission dates'}
  if (window && dates[0].error) return dates[0]
  const last = dates.at(-1)
  if (last.error) return last
  if (window && dates[0].date > last.date) return {error:'Invalid range'}
  if (!window && /\b(?:open|opens|start|starts)\b/i.test(text)) return null
  const before = text.slice(0,last.index)
  const after = text.slice(last.end)
  const clock = clockIn(after)
  return {
    date:last.date, opens:window ? dates[0].date : undefined,
    exclusive:/\bbefore\b/i.test(before), extended:/\bextended to\b/i.test(before),
    ...(!window && !clock.time && !clock.error && /\b(?:at|by)\s+\d/i.test(before)
      ? clockIn(before) : clock)
  }
}

function collect(source, options) {
  const tasks = [], candidates = [], mentions = []
  const forms = new Set(), links = new Set()
  for (const proof of sentences(source)) {
    const line = proof.replace(/\s+/g,' ')
    if (task.test(line)) tasks.push(proof)
    for (const m of line.matchAll(/\b(workshop|registration|project|submission|entry) form\b/gi))
      forms.add(/workshop|registration/i.test(m[1]) ? 'registration' : 'submission')
    if (/\bform\b/i.test(line))
      for (const link of line.matchAll(/https?:\/\/\S+/g)) links.add(link[0].replace(/[.,!]$/,''))
    const clauses = line.split(/;\s*|(?:, | and )(?=(?:submit|upload|submission|register|registration|workshop|judging|results)\b)/i)
    for (const text of clauses) {
      const dates = datesIn(text,options.year)
      const submission = action.test(text) && !otherAction.test(text)
      const label = submission ? 'submission' : text.match(role)?.[0].toLowerCase() || 'other'
      for (const {date,raw} of dates) mentions.push({role:label,date,raw,proof})
      if (!submission) continue
      const value = candidate(text,dates,options)
      const subject = text.match(/\b(?:demo|slides|repository|video|report|project)\b/i)?.[0].toLowerCase()
      if (value) candidates.push({...value,proof,subject})
    }
  }
  const warnings = []
  if (forms.size>1 || links.size>1) warnings.push('Multiple forms')
  if (new Set(mentions.map(m=>m.date || m.raw.toLowerCase())).size>1) warnings.push('Multiple dates')
  return {tasks,candidates,mentions,warnings}
}

function extendsDeadline(previous, extension) {
  if (previous === extension) return true
  if (!previous.date || previous.error || extension.error || previous.subject !== extension.subject) return false
  if (previous.date !== extension.date) return previous.date < extension.date
  return previous.zone === extension.zone && previous.time && previous.time < extension.time
}

/**
 * Page entry point. Options: now (epoch ms), year, ist (country name),
 * personalDate (YYYY-MM-DD), startTime (HH:mm) and startZone.
 * Returns date/time/zone (local strings or null), instant (UTC minute or null),
 * exclusive, calendar (null, "day" or UTC minute), plain-text proof and tasks
 * (initialize unchecked), mentions with roles, warnings, need and choices.
 * Optional opens, replaces and calculation explain the selected boundary.
 * Render all source-derived strings as text only.
 */
export function findDeadline(source, options = {}) {
  const {tasks,candidates,mentions,warnings} = collect(source,options)
  const result = {tasks,mentions,warnings,proof:[],date:null,time:null,zone:null,
    instant:null,calendar:null,exclusive:false,need:null,choices:[]}
  if (!candidates.length) {
    if (mentions.length && mentions.every(m=>m.role!=='submission')) warnings.push('Event date only')
    return {...result,need:'Find a submission deadline'}
  }
  const extensions = candidates.filter(c=>c.extended)
  let selected = candidates
  if (extensions.length===1 && candidates.every(c=>extendsDeadline(c,extensions[0]))) {
    selected = extensions
    result.replaces = candidates.filter(c=>!c.extended).map(c=>c.date)
  }
  result.proof = [...new Set(selected.map(c=>c.proof))]
  const first = selected[0]
  const keys = ['date','time','zone','exclusive','error','need']
  if (selected.some(c=>keys.some(k=>c[k]!==first[k]))) {
    warnings.push('Conflicting deadlines')
    return {...result,need:'Verify which submission deadline applies'}
  }
  if (first.error || !first.date) {
    if (first.error) warnings.push(first.error)
    return {...result,need:first.need || 'Verify with the organizer',choices:first.choices || []}
  }
  const {date,time,zone,exclusive=false,opens,calculation} = first
  const resolved = resolveZone(zone,options.ist)
  Object.assign(result,{date,time,zone:resolved.zone || zone,exclusive,opens,calculation})
  if (exclusive) warnings.push('Exclusive boundary')
  if (!time) warnings.push('no time')
  if (resolved.warning) {
    warnings.push(resolved.warning)
    result.need = resolved.need || 'Verify time zone'
    result.choices = resolved.choices || []
    if (calculation?.unit==='48 hours') return {...result,date:null}
  }
  const now = options.now ?? Date.now()
  if (time && resolved.offset) {
    const ms = Date.parse(date+'T'+time+resolved.offset)
    result.instant = new Date(ms).toISOString().slice(0,16)+'Z'
    if (now>ms || (exclusive && now===ms)) warnings.push('Past deadline')
  } else if (now >= Date.parse(addDays(date,1)+'T12:00Z')) warnings.push('Past deadline')
  if (!exclusive && !warnings.includes('Past deadline')) result.calendar = result.instant || 'day'
  return result
}
