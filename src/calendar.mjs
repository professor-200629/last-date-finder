import {addDays} from './dates.mjs'

export function textLine(name, value) {
  const escaped = value.replace(/[\\,;]/g,'\\$&').replace(/\r\n?|\n/g,'\\n')
  const encoder = new TextEncoder()
  let line = '', bytes = 0
  for (const char of name+':'+escaped) {
    const size = encoder.encode(char).length
    if (bytes+size > 75) {
      line += '\r\n '
      bytes = 1
    }
    line += char
    bytes += size
  }
  return line
}

const compact = date => date.replace(/[-:]/g,'')
const stamp = ms => compact(new Date(ms).toISOString().slice(0,19))+'Z'

export function calendarFile({calendar,date}, now = Date.now()) {
  if (!calendar) return null
  const day = calendar === 'day'
  const timing = day ? [
    'DTSTART;VALUE=DATE:'+compact(date),
    'DTEND;VALUE=DATE:'+compact(addDays(date,1))
  ] : ['DTSTART:'+stamp(Date.parse(calendar))]
  // An all-day event floats with the calendar's local date. Its alarm is
  // relative to local midnight, never a guessed submission time.
  const trigger = day ? Date.parse(addDays(date,-1)+'T00:00') : Date.parse(calendar)-86400000
  const alarm = trigger >= now ? [
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-P1D',
    'DESCRIPTION:Project submission reminder','END:VALARM'
  ] : []
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Last Date Finder//EN',
    'BEGIN:VEVENT','UID:'+crypto.randomUUID(),'DTSTAMP:'+stamp(now),
    ...timing,textLine('SUMMARY',day ? 'Project submission reminder (all day)' : 'Project submission deadline'),
    ...alarm,'END:VEVENT','END:VCALENDAR',''
  ].join('\r\n')
}
