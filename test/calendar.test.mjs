import test from 'node:test'
import assert from 'node:assert/strict'

async function event(source) {
  const {findDeadline} = await import('../src/extract.mjs')
  const {calendarFile} = await import('../src/calendar.mjs')
  const now = Date.parse('2026-12-17T12:00Z')
  return calendarFile(findDeadline(source,{now}), now)
}

test('UTC day crossing, CRLF, unique UID, timestamp and privacy', async () => {
  const source = 'Submit secret by 21 Dec 2026 at 01:00 +05:30.'
  const file = await event(source)
  assert.match(file,/DTSTART:20261220T193000Z\r\n/)
  assert.match(file,/DTSTAMP:20261217T120000Z\r\n/)
  assert.doesNotMatch(file,/secret|(?<!\r)\n/)
  assert.notEqual(file.match(/UID:.+/)[0],(await event(source)).match(/UID:.+/)[0])
})
test('all-day exclusive end and blocked export', async () => {
  assert.match(await event('Submit by 31 Dec 2026.'),/DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/)
  assert.equal(await event('Submit before 21 Dec 2026.'),null)
})
test('escape text and fold by UTF-8 octets', async () => {
  const {textLine} = await import('../src/calendar.mjs')
  const value = '🍀'.repeat(45)
  const line = textLine('SUMMARY',value+'a,b;c\\d\r\ne')
  for (const part of line.split('\r\n')) assert.ok(Buffer.byteLength(part)<=75)
  assert.equal(line.replaceAll('\r\n ',''),'SUMMARY:'+value+'a\\,b\\;c\\\\d\\ne')
})

for (const [kind,future,soon] of [
  ['timed','21 Dec 2026 at 12:00 UTC','18 Dec 2026 at 11:59 UTC'],
  ['all-day','21 Dec 2026','18 Dec 2026']
]) test(kind+' event includes one display alarm only if its trigger has not passed', async () => {
  const file = await event('Submit by '+future+'.')
  assert.equal(file.match(/BEGIN:VALARM/g)?.length,1)
  assert.match(file,/BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-P1D\r\nDESCRIPTION:[^\r\n]+\r\nEND:VALARM\r\nEND:VEVENT/)
  assert.doesNotMatch(await event('Submit by '+soon+'.'),/VALARM|TRIGGER/)
})
