import {datesIn, relativeDate, clockIn, resolveZone, addDays} from './dates.mjs'

const action = /\b(?:submit|upload|submissions?|project entr(?:y|ies)|entries close|idea is due)\b|^final date for project uploads is\b/i
const task = /^(?:please )?(?:submit|upload|complete|fill|register|send|attach|start\b.* and (?:submit|upload))\b/i
const role = /\b(workshop|registration|register|judging|results|event)\b/i
const bareLabel = /^(?:deadline|last date|due date)\s*[:–-]/i
const projectTask = /^(?:please )?add (?:your )?(?:repo(?:sitory)?|demo video)\b.*\bon the project page (?:by|before)\b/i
const heading = /^(?:(?:build & )?(?:final |project )?submissions?(?: closes?| deadline)?|entries close):?$/i
const exclusive = /(?<!\bon or )\bbefore\b/i

function classify(text, relative) {
  if (/\bapplications?\b/i.test(text)) return 'application'
  // A personal anchor describes the calculation, not the action due.
  const subject = relative ? text.split(/\b(?:from|after|within)\b/i)[0] : text
  const other = subject.match(role)
  if (other) return other[0].toLowerCase()
  if (action.test(text) || projectTask.test(text)) return 'submission'
  return bareLabel.test(text) ? 'unspecified' : 'other'
}

function sentences(line) {
  const units = []
  let start = 0
  for (const mark of line.matchAll(/(?<![.!?])[.!?]+(?=\s|$)/g)) {
    const end = mark.index+mark[0].length
    const part = line.slice(start,end)
    if (/[ap]\.m\.$/i.test(part) && /^\s+(?:[A-Z]{2,5}\b|[+-]\d)/.test(line.slice(end))) continue
    if (/\b(?:jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun|e\.g|i\.e)\.$/i.test(part)) continue
    units.push(part.trim())
    start = end
  }
  if (line.slice(start).trim()) units.push(line.slice(start).trim())
  return units
}

function dateRow(row, year) {
  const text = row.replace(/\s+/g,' ')
  const dates = datesIn(text,year)
  if (!dates.length || !/^(?:(?:sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday)?\.?,? )?$/i.test(text.slice(0,dates[0].index))) return null
  const suffix = text.slice(dates.at(-1).end).replace(/([ap])\.m\./gi,'$1m')
  const plain = /^(?:,? (?:at )?(?:\d{1,2}(?:[:.]\d\d)?(?: ?(?:am|pm))?|midnight|12 noon)(?: (?:[A-Z]{2,5}|(?:UTC|GMT)?[+-]\d\d:\d\d))?)?[.!]?$/i.test(suffix)
  return {text,dates,plain}
}

function candidate(text, dates, relative) {
  if (/\b(?:do not|don't|never)\s+(?:submit|upload)\b/i.test(text)) return null
  if (relative) {
    if (dates.length) return {error:'Conflicting deadlines'}
    const clock = relative.date && !relative.time ? clockIn(text) : {}
    return {...relative,...clock,exclusive:exclusive.test(text)}
  }
  if (!dates.length) return null
  const between = dates.length===2 ? text.slice(dates[0].end,dates[1].index) : ''
  const window = /\bthrough\b/i.test(between) ||
    (/\bto\b|[-–]/i.test(between) && /\binclusive\b/i.test(text) && !/\bor\b/i.test(between))
  if (dates.length>1 && !window) return {error:'Verify submission dates'}
  if (window && dates[0].error) return dates[0]
  const last = dates.at(-1)
  if (last.error) return last
  if (window && dates[0].date > last.date) return {error:'Invalid range'}
  const before = text.slice(0,last.index)
  if (!window && (/\b(?:opens?|starts?|begins?)\b/i.test(text) || /\b(?:after|not before)\b/i.test(before))) return null
  const after = text.slice(last.end)
  const clock = clockIn(after)
  return {
    date:last.date, opens:window ? dates[0].date : undefined,
    exclusive:exclusive.test(before), extended:/\bextended to\b/i.test(before),
    ...(!window && !clock.time && !clock.error && /\b(?:at|by)\s+\d/i.test(before)
      ? clockIn(before) : clock)
  }
}

function collect(source, options) {
  const tasks = [], candidates = [], mentions = []
  const forms = new Set(), links = new Set()
  const lines = source.split(/\r\n?|\n/).map(line=>line.trim()).filter(Boolean)
  for (let i=0; i<lines.length; i++) {
    if (heading.test(lines[i])) {
      const rows = []
      for (let j=i+1; j<lines.length; j++) {
        const row = dateRow(lines[j],options.year)
        if (!row) break
        rows.push(row)
      }
      // Extra wording can disqualify a lone row, never hide a competing date.
      if (rows.length>1 || rows[0]?.plain) {
        const proof = lines.slice(i,i+rows.length+1)
        for (const row of rows) {
          i++
          for (const {date,raw} of row.dates) mentions.push({role:'submission',date,raw,proof:lines[i]})
        }
        const value = rows.length===1 ? candidate(rows[0].text,rows[0].dates)
          : {need:'Confirm whether the later date is the last date for submission'}
        candidates.push({...value,proof})
        continue
      }
    }
    for (const proof of sentences(lines[i])) readSentence(proof)
  }

  function readSentence(proof) {
    const line = proof.replace(/\s+/g,' ')
    if (task.test(line) || projectTask.test(line)) tasks.push(proof)
    for (const m of line.matchAll(/\b(workshop|registration|project|submission|entry) form\b/gi))
      forms.add(/workshop|registration/i.test(m[1]) ? 'registration' : 'submission')
    if (/\bform\b/i.test(line))
      for (const link of line.matchAll(/https?:\/\/\S+/g)) links.add(link[0].replace(/[.,!]$/,''))
    const clauses = line.split(/;\s*|(?:, | and )(?=(?:submit|upload|submissions?|entries|applications?|register|registration|workshop|judging|results)\b)/i)
    for (const text of clauses) {
      const dates = datesIn(text,options.year)
      const relative = relativeDate(text,options)
      const label = classify(text,relative)
      for (const {date,raw} of dates) mentions.push({role:label,date,raw,proof})
      const bare = label==='unspecified'
      if (!bare && label!=='submission') continue
      const value = candidate(text,dates,relative)
      const subject = text.match(/\b(?:demo|slides|repository|video|report|project)\b/i)?.[0].toLowerCase()
      if (value) candidates.push({...value,proof,subject,bare})
    }
  }
  const warnings = []
  if (forms.size>1 || links.size>1) warnings.push('Multiple forms')
  if (new Set(mentions.map(m=>m.date || m.raw.toLowerCase())).size>1) warnings.push('Multiple dates')
  return {tasks,candidates,mentions,warnings}
}

function extendsDeadline(previous, extension, ist) {
  if (previous === extension) return true
  if (!previous.date || previous.error || extension.error || previous.subject !== extension.subject) return false
  const oldOffset = resolveZone(previous.zone,ist).offset
  const newOffset = resolveZone(extension.zone,ist).offset
  if (previous.time && extension.time && oldOffset && newOffset)
    return Date.parse(previous.date+'T'+previous.time+oldOffset) < Date.parse(extension.date+'T'+extension.time+newOffset)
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
  const {tasks,candidates:all,mentions,warnings} = collect(source,options)
  const result = {tasks,mentions,warnings,proof:[],date:null,time:null,zone:null,
    instant:null,calendar:null,exclusive:false,need:null,choices:[]}
  if (!all.length) {
    const application = mentions.find(m=>m.role==='application' && /\bapplications? closes?\b/i.test(m.proof))
    if (application) return {...result,proof:[application.proof],need:application.proof+' No submission deadline was found.'}
    if (mentions.length && mentions.every(m=>m.role!=='submission')) warnings.push('Event date only')
    return {...result,need:'Find a submission deadline'}
  }
  const explicit = all.filter(c=>!c.bare)
  const candidates = explicit.length ? explicit : all
  if (!explicit.length) warnings.push('Purpose not stated')
  const extensions = candidates.filter(c=>c.extended && !c.bare)
  let selected = candidates
  if (extensions.length===1 && candidates.every(c=>extendsDeadline(c,extensions[0],options.ist))) {
    selected = extensions
    result.replaces = candidates.filter(c=>!c.extended).map(c=>c.date)
  }
  const first = selected[0]
  // Compare only details stated by both sources. A date alone cannot override a clock.
  if (explicit.length && explicit.length<all.length && first.date) {
    const chosen = new Set(selected)
    const disagrees = c => c.bare && c.date && ['date','time','zone','exclusive']
      .some(k=>c[k]!=null && first[k]!=null && c[k]!==first[k])
    selected = all.filter(c=>chosen.has(c) || disagrees(c))
  }
  result.proof = [...new Set(selected.flatMap(c=>c.proof))]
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
    const utc = new Date(ms).toISOString()
    if (utc.startsWith('+')) {
      warnings.push('Date out of range')
      return result
    }
    result.instant = utc.slice(0,16)+'Z'
    if (now>ms || (exclusive && now===ms)) warnings.push('Past deadline')
  } else {
    const next = addDays(date,1)
    if (!next) {
      warnings.push('Date out of range')
      return result
    }
    if (now >= Date.parse(next+'T12:00Z')) warnings.push('Past deadline')
  }
  if (!exclusive && !warnings.includes('Past deadline')) result.calendar = result.instant || 'day'
  return result
}
