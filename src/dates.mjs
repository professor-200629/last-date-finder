const months = 'january february march april may june july august september october november december'.split(' ')
const weekdays = 'sun mon tue wed thu fri sat'.split(' ')
const month = '(' + months.map(m => m.slice(0,3)+'(?:'+m.slice(3)+')?').join('|') + ')\\.?'
const day = '(\\d{1,2})(?:st|nd|rd|th)?'
const year = '(?:,?\\s+(\\d{2,4})(?!\\d|[:.]\\d|\\s*(?:am|pm)\\b))?'
const named = '(?:'+day+'\\s+'+month+'|'+month+'\\s+'+day+')'+year
const pattern = new RegExp('\\b(?:(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})/(\\d{1,2})/(\\d{2,4})|'+named+')\\b','gi')
const pad = n => String(n).padStart(2,'0')
const iso = ms => new Date(ms).toISOString().slice(0,10)

function valid(y,m,d) {
  if (!/^[1-9]\d{3}$/.test(y)) return null
  const date = y+'-'+pad(m)+'-'+pad(d)
  return iso(Date.UTC(+y,m-1,+d)) === date ? date : null
}

export function addDays(date, days) {
  const result = iso(Date.parse(date+'T00:00Z') + days * 86400000)
  return result.startsWith('+') ? null : result
}

function parseDate(match, suppliedYear) {
  const [,y,m,d,a,b,slashYear,first,name,other,last,printedYear] = match
  if ((slashYear || printedYear)?.length === 2) return {error:'Two-digit year'}
  if (a) {
    const choices = [...new Set([valid(slashYear,b,a),valid(slashYear,a,b)].filter(Boolean))]
    if (choices.length > 1) return {error:'Ambiguous order',choices}
    return {date:choices[0]}
  }
  if (y) return {date:valid(y,m,d)}
  if (!printedYear && !suppliedYear) return {error:'Missing year',need:'Year'}
  const number = months.findIndex(s => s.startsWith((name || other).toLowerCase()))+1
  return {date:valid(printedYear || suppliedYear,number,first || last)}
}

export function datesIn(text, suppliedYear) {
  let previousEnd = 0
  return Array.from(text.matchAll(pattern), match => {
    const parsed = parseDate(match,suppliedYear)
    // A weekday cannot apply across another date. Scan each gap only once.
    const prefix = text.slice(previousEnd,match.index)
    previousEnd = match.index+match[0].length
    const weekday = prefix.match(/\b(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday)?\.?,?\s*$/i)
    if (!parsed.date && !parsed.error) parsed.error = 'Invalid date'
    if (parsed.date && weekday && weekdays[new Date(parsed.date).getUTCDay()] !== weekday[1].toLowerCase())
      parsed.error = 'Weekday mismatch'
    return {...parsed,raw:match[0],index:match.index,end:match.index+match[0].length}
  })
}

export function relativeDate(text, {personalDate, startTime, startZone}) {
  const match = text.match(/\b(one month|30 days|2 weeks|48 hours) (from|after|of) (?:your )?(workshop|registration|acceptance|kick-off)\b/i)
  if (!match) return null
  const [,unit,relation,anchor] = match.map(s=>s.toLowerCase())
  if (relation==='of' && !/\bwithin $/i.test(text.slice(0,match.index))) return null
  if (!personalDate) return {need:anchor+' date'}
  if (!/^\d{4}-\d\d-\d\d$/.test(personalDate) || !valid(...personalDate.split('-')))
    return {error:'Invalid date'}
  const calculation = {personalDate,unit,anchor}
  if (unit === 'one month') {
    const [y,m,d] = personalDate.split('-').map(Number)
    const date = valid(y + Number(m===12),m%12+1,d)
    return date ? {date,calculation} : {error:'Nonexistent target day'}
  }
  if (unit === '48 hours') {
    if (!startTime) return {error:'Missing start time',need:'Start time and zone'}
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime)) return {error:'Invalid time'}
    if (!startZone) return {error:'Missing start zone',need:'Start zone'}
    const date = addDays(personalDate,2)
    return date ? {date,time:startTime,zone:startZone,calculation} : {error:'Date out of range'}
  }
  const date = addDays(personalDate,unit==='2 weeks' ? 14 : 30)
  return date ? {date,calculation} : {error:'Date out of range'}
}

const offsets = new Map([['India','+05:30'],['Israel','+02:00'],['Ireland','+01:00']])

export function clockIn(text) {
  text = text.replace(/([ap])\.m\./gi,'$1m')
  if (/\bmidnight\b/i.test(text)) return {error:'Ambiguous midnight'}
  const clock = /(?<![+-])\b(?:(12 noon)|(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)\b|(\d{1,2}):(\d\d)\b)/i
  const match = text.match(clock)
  let time = null
  if (match) {
    const [,noon,h,min,period,h24,min24] = match
    const minutes = +(min || min24 || 0)
    if (minutes>59 || (period ? +h<1 || +h>12 : +h24>23)) return {error:'Invalid time'}
    const hours = noon ? 12 : period ? h%12 + (/pm/i.test(period)?12:0) : +h24
    if (period && !hours && !minutes) return {error:'Ambiguous midnight'}
    time = pad(hours)+':'+pad(minutes)
    text = text.slice(match.index+match[0].length)
    if (clock.test(text) || /\bor\s+[A-Z]{2,5}\b/.test(text)) return {error:'Conflicting times or zones'}
  }
  const zone = text.match(/^\s*(?:((?:UTC|GMT)?[+-]\d\d:\d\d)|([A-Z]{2,5})\b)/)?.[0].trim()
  if (zone) {
    const tail = text.trimStart().slice(zone.length)
    if (/^\s*(?:(?:or\b|\/)\s*(?:[A-Z]{2,5}\b|[+-])|[+-]\s*\d|\d|:\d)/.test(tail))
      return {error:'Conflicting times or zones'}
  }
  return {time,zone:zone || null}
}

export function resolveZone(zone, ist) {
  if (!zone) return {warning:'no zone'}
  if (zone === 'IST') {
    if (!offsets.has(ist)) return {warning:'Ambiguous IST',need:'Choose IST offset',
      choices:Array.from(offsets,([country,value])=>country+' ('+value+')')}
    zone = offsets.get(ist)
  }
  if (/^(UTC|GMT)$/.test(zone)) return {zone,offset:'Z'}
  const offset = zone.replace(/^(UTC|GMT)/,'')
  if (/^[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/.test(offset)) return {zone,offset}
  return {warning:'Unresolved zone '+zone,need:'Verify UTC offset'}
}
