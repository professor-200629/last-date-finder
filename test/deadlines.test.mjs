import test from 'node:test'
import assert from 'node:assert/strict'

const now = Date.parse('2026-12-17T12:00Z')
const mail = 'Complete the workshop form. Submit your project using the project form. Project submission deadline: one month from your workshop date.'
const ist = 'Submit by 17 December, 11:59 PM IST.'
const year = {year: 2026}
const day = '2026-12-21'
const workshop = {personalDate:'2026-11-21'}
const bare = 'Deadline: one month from your workshop date.'
const application = 'Applications close on 20 December 2026 at 6 PM IST.'
const schedule = 'Build & Final Submission\n10 Dec 2026, 06:00 PM\n17 Dec 2026, 11:59 PM'
const explicit = 'Submit by 21 Dec 2026 at 5 PM UTC.'
const rows = [
  [mail, {}, null, 'Multiple forms', null, '3', '12', {need:'workshop date'}],
  [mail, {personalDate:'2026-11-21'}, day, 'Multiple forms,no time,no zone', 'day', '3', '12'],
  ['Submission deadline: one month after your workshop.', {personalDate:'2027-01-31'}, null, 'Nonexistent target day', null, '1', ''],
  ['Submit by 03/04/2027.', {}, null, 'Ambiguous order', null, '1', '1', {choices:['2027-04-03','2027-03-04']}],
  ['Upload your demo by 24/12/2026 at 18:00 +05:30.', {}, '2026-12-24', '', '2026-12-24T12:30Z', '1','1',{time:'18:00', zone:'+05:30'}],
  ['Submit before 20 Dec 2026.', {}, '2026-12-20', 'Exclusive boundary,no time,no zone', null,'1','1',{exclusive:true}],
  ['Submit by 20 Dec 2026.', {}, '2026-12-20', 'no time,no zone', 'day','1','1',{exclusive:false}],
  ['Submission deadline: 19 Dec 2026. Submission deadline extended to 23 Dec 2026 at 17:00 UTC.', {}, '2026-12-23', 'Multiple dates', '2026-12-23T17:00Z','2','',{replaces:['2026-12-19']}],
  ['Submissions open 18 Dec 2026 through 22 Dec 2026.', {}, '2026-12-22', 'Multiple dates,no time,no zone', 'day','1','',{opens:'2026-12-18'}],
  ['Submit your project by 20 December.', {}, null, 'Missing year', null,'1','1',{need:'Year'}],
  ['Submission deadline: 15 Dec 2026 at 09:00 UTC.', {}, '2026-12-15', 'Past deadline', null,'1','',{time:'09:00'}],
  ['Workshop: 18 Dec 2026. Submit the repository link by 2026-12-21 at 16:00.', {}, day, 'Multiple dates,no zone', 'day','2','2',{time:'16:00'}],
  ['Submission deadline: 20 Dec 2026. Submission deadline: 22 Dec 2026.', {}, null, 'Multiple dates,Conflicting deadlines', null,'12',''],
  ['Workshop: 21 Dec 2026. Complete the registration form.', {}, null, 'Event date only', null,'','2',{need:'Find a submission deadline'}],
  ['Submit your slides by 29 Feb 2027.', {}, null, 'Invalid date', null],
  ['Submit by Tuesday, 15th December 2026 at 11:59 PM GMT.', {}, '2026-12-15', 'Past deadline', null,'1','1',{time:'23:59',zone:'GMT'}],
  ['Submit by December 21, 2026 at 11.59 pm UTC.', {}, day, '', day+'T23:59Z'],
  ['Submit by Tuesday, Dec 21st, 2026 at 5 PM UTC.', {}, null, 'Weekday mismatch', null],
  ['Submit by 21 Dec 2026 at midnight UTC.', {}, null, 'Ambiguous midnight', null],
  [ist, {}, null, 'Missing year', null,'1','1',{need:'Year'}],
  [ist, year, '2026-12-17', 'Ambiguous IST', 'day','1','1',{choices:['India (+05:30)','Israel (+02:00)','Ireland (+01:00)'],instant:null}],
  [ist, {...year,ist:'India'}, '2026-12-17', '', '2026-12-17T18:29Z'],
  ['Submit by 30 days after your registration at 12 noon PT.', {personalDate:'2026-11-21'}, day, 'Unresolved zone PT', 'day','1','1',{time:'12:00'}],
  ['Submit 48 hours from your kick-off.', {personalDate:'2026-12-19'}, null, 'Missing start time', null,'1','1',{need:'Start time and zone'}],
  [bare, workshop, day, 'Purpose not stated,no time,no zone', 'day','1',''],
  ['Start your project and submit it within one month of your workshop date.', workshop, day, 'no time,no zone', 'day'],
  ['Your Round 1 idea is due Dec 15, 2026.', {}, '2026-12-15', 'no time,no zone,Past deadline', null,'1',''],
  [application, {}, null, '', null,'1','',{need:application+' No submission deadline was found.',
    mentions:[{date:'2026-12-20',role:'application',raw:'20 December 2026',proof:application}]}],
  [schedule, {}, null, 'Multiple dates', null,'123','',{need:'Confirm whether the later date is the last date for submission'}],
  ['Register, build and submit your project by 17 December, 11:59 PM IST.', {...year,ist:'India'}, '2026-12-17', '', '2026-12-17T18:29Z','1','1',
    {time:'23:59',zone:'+05:30',instant:'2026-12-17T18:29Z'}],
  ['Final date for project uploads is 20 December 2026, 5 PM UTC.', {}, '2026-12-20', '', '2026-12-20T17:00Z','1','',
    {time:'17:00',zone:'UTC',instant:'2026-12-20T17:00Z'}],
]

async function find(text, options) {
  const {findDeadline} = await import('../src/extract.mjs')
  return findDeadline(text, {...options, now})
}

rows.forEach(([text, options, date, warnings, calendar, proof='1', tasks='1', extra={}], i) => {
  test('acceptance '+(i+1), async () => {
    const result = await find(text, options)
    const sentences = text.split(/(?<=\.) |\n/)
    const select = ids => [...ids].map(n => sentences[n-1])
    assert.equal(result.date, date)
    assert.deepEqual(result.proof, select(proof))
    assert.deepEqual(result.tasks, select(tasks))
    assert.deepEqual(result.warnings, warnings ? warnings.split(',') : [])
    assert.equal(result.calendar, calendar)
    for (const [key,value] of Object.entries(extra)) assert.deepEqual(result[key],value)
  })
})

for (const [text,opts,expected] of [
  [bare, {}, {date:null,need:'workshop date',proof:[bare],calendar:null}],
  [bare+' '+explicit, workshop, {date:day,proof:[explicit],calendar:day+'T17:00Z',warnings:[]}],
  [explicit+' '+bare, {}, {date:day,proof:[explicit]}],
  [bare+' Submit by 22 Dec 2026.', workshop, {date:null,calendar:null,warnings:['Conflicting deadlines'],proof:[bare,'Submit by 22 Dec 2026.']}],
  ['Deadline: 22 Dec 2026. '+explicit, {}, {date:null,calendar:null,warnings:['Multiple dates','Conflicting deadlines']}],
  [explicit+' Deadline: 21 Dec 2026 at 6 PM UTC.', {}, {date:null,calendar:null,warnings:['Conflicting deadlines']}],
  [application+' '+explicit, {}, {date:day,proof:[explicit],calendar:day+'T17:00Z'}],
  ['Registration deadline: one month from your workshop date.', workshop, {date:null,calendar:null}],
  ['Submit one month of your workshop recordings.', workshop, {date:null,calendar:null}],
  ['Workshop submission results due 21 Dec 2026.', {}, {date:null,calendar:null}],
  ['Judging of entries closes on 21 Dec 2026.', {}, {date:null,calendar:null}],
  ...['Last date:', 'Due date:'].map(label=>[label+' 21 Dec 2026.', {}, {date:day,warnings:['Purpose not stated','no time','no zone']}]),
  ...['Entries close', 'Submission closes on', 'Submission ends on', 'Submit no later than', 'Submit on or before', 'Submit till', 'Submit until']
    .map(prefix=>[prefix+' 21 Dec 2026.', {}, {date:day,exclusive:false,calendar:'day'}]),
  ['Submit on or before one month after your workshop.', workshop, {date:day,exclusive:false,calendar:'day'}],
  ...['Workshop ends on', 'Judging of entries ends on', 'Results due date:', 'Registration closes on', 'Last date: registration closes on', 'Submit your application by']
    .map(prefix=>[prefix+' 21 Dec 2026.', {}, {date:null,calendar:null}]),
  ['Submit by 29 Feb 2028.', {}, {date:'2028-02-29'}],
  ['Submit by 29 Feb 2100.', {}, {date:null}],
  ['Submit one month after your workshop.', {personalDate:'2026-12-21'}, {date:'2027-01-21'}],
  ['Submit 2 weeks from your acceptance.', {personalDate:'2026-12-07'}, {date:day}],
  ['Submit 48 hours after your registration.', {personalDate:'2026-12-19',startTime:'01:00',startZone:'+05:30'}, {calendar:'2026-12-20T19:30Z'}],
  ['Submit by 21 Dec 2026 at 12 AM UTC.', {}, {warnings:['Ambiguous midnight']}],
  ['Submit by 21 Dec 2026 at 5 PM GMT.', {}, {calendar:day+'T17:00Z'}],
  ['Submit by 21 Dec 2026. Submission deadline: 2026-12-21.', {}, {warnings:['no time','no zone']}],
  ['Register by 18 Dec 2026 and submit by 21 Dec 2026.', {}, {date:day}],
  ['Submit by 21 Dec 26.', {}, {date:null}],
  ['Submissions open 19 Dec 2026 - 21 Dec 2026.', {}, {date:null}],
  ['Submit by 17 Dec 2026.', {}, {calendar:'day'}],
  ['Submit by 15 Dec 2026.', {}, {calendar:null}],
  ['Submit the registration form by 20 Dec 2026.', {}, {date:null,calendar:null}],
  ['Submit by 21 Dec 2026. Registration closes 18 Dec 2026.', {}, {date:day}],
  ['Registration for project submission closes 20 Dec 2026.', {}, {date:null}],
  ['Submission results announced 21 Dec 2026.', {}, {date:null}],
  ['Demo submission deadline: 19 Dec 2026. Slides submission deadline extended to 21 Dec 2026.', {}, {date:null,calendar:null}],
  ['Workshop: 18 Dec 2026. Submit one month after your workshop.', {}, {date:null,need:'workshop date'}],
  ['Submit by 21 Dec 2026 at 11:59 PM IST.', {ist:'India'}, {calendar:day+'T18:29Z'}],
  ['Submit by 21 Dec 2026 at 11.59 pm GMT.', {}, {calendar:day+'T23:59Z'}],
  ['Submit by 21 December, 11.59 pm GMT.', {year:'2026'}, {calendar:day+'T23:59Z'}],
  ['Submit by 21 December, 11.59 pm GMT.', {}, {need:'Year',date:null}],
  ['Submit by 21 Dec 2026 at 5 PM -05:00.', {}, {calendar:day+'T22:00Z'}],
  ['Submit by 21 Dec 2026 at 5 PM UTC+15:00.', {}, {instant:null}],
  ['Submit by 21 Dec 2026 at 5 PM UTC. Submission deadline extended to 21 Dec 2026 at 4 PM UTC.', {}, {date:null,calendar:null}],
  ['Submit before 2 weeks after your acceptance.', {personalDate:'2026-12-07'}, {date:day,exclusive:true,calendar:null}],
  ['Submit by 21 Dec 2026 at 25:00 UTC.', {}, {date:null,calendar:null}],
  ['Submit by 21 Dec 2026 at 5 PM or 7 PM UTC.', {}, {calendar:null}],
  ['Submit by 21 Dec 2026 at 5 PM UTC+05:30.', {}, {calendar:day+'T11:30Z'}],
  ['Submit by December 21 at 5 PM IST.', {year:2026,ist:'Israel'}, {calendar:day+'T15:00Z'}],
  ['Submit by 21 Dec 2026 at 5 PM IST.', {ist:'Ireland'}, {calendar:day+'T16:00Z'}],
  ['Submit by 21 Dec 2026 at 5 PM IST.', {ist:'unknown'}, {instant:null}],
  ['Submit by 21 Dec 2026 at 12 PM GMT.', {}, {calendar:day+'T12:00Z'}],
  ['Submit by 21 Dec 2026 at 12:01 AM UTC.', {}, {calendar:day+'T00:01Z'}],
  ['Submit by 21 Dec 2026 at 00:00 UTC.', {}, {calendar:day+'T00:00Z'}],
  ['Submit by 21 Dec 2026 at 5 PM UTC or GMT.', {}, {calendar:null}],
  ['Submit 48 hours from your workshop.', {personalDate:day,startTime:'11:00'}, {date:null,need:'Start zone'}],
  ['Submit by 31 April 2027.', {}, {date:null,warnings:['Invalid date']}],
  ['Submit by 21 Dec 2026 at 5 PM UTC. Submit by 21 Dec 2026 at 6 PM UTC.', {}, {date:null,warnings:['Conflicting deadlines']}],
  ['Complete form https://example.invalid/a. Complete form https://example.invalid/a. Submit by 21 Dec 2026.', {}, {warnings:['no time','no zone']}],
  ['Complete form https://example.invalid/a. Complete form https://example.invalid/b. Submit by 21 Dec 2026.', {}, {warnings:['Multiple forms','no time','no zone']}],
  ...['PST','PT','EST','ET','CET','BST'].map(z=>['Submit by 21 Dec 2026 at 5 PM '+z+'.', {}, {warnings:['Unresolved zone '+z],instant:null}]),
]) test(text, async () => {
  const r = await find(text,opts)
  for (const [key,value] of Object.entries(expected)) assert.deepEqual(r[key],value)
})

test('byte-exact proof including inert markup, spacing and punctuation', async () => {
  const line = 'Submit  <b>café</b>\tby Dec. 21st, 2026 at 11.59 pm UTC!'
  const r = await find('Workshop.\r\n'+line+'\r\n<script>throw Error()</script>')
  assert.deepEqual(Buffer.from(r.proof[0]),Buffer.from(line))
  assert.equal(r.date, day)
})

const heading = 'Submissions close'
const dateLine = 'Wed, Dec 23, 11:59 PM IST'
const projectPage = 'Add your repo, demo video and feedback form on the project page before Wednesday, December 23, 11:59 PM IST.'

test('a closing heading and one date line keep both lines and require year and IST', async () => {
  const source = heading+'\r\n'+dateLine
  const pending = await find(source)
  assert.equal(pending.need,'Year')
  assert.deepEqual(pending.proof,[heading,dateLine])
  const result = await find(source,year)
  assert.equal(result.need,'Choose IST offset')
  assert.equal(result.mentions[0].role,'submission')
  assert.equal(result.time,'23:59')
  assert.equal((await find(source,{...year,ist:'India'})).calendar,'2026-12-23T18:29Z')
})

test('a submission heading alone can label a single date, never two competing rows', async () => {
  const source = 'Build & Final Submission\n'+dateLine
  assert.equal((await find(source,year)).date,'2026-12-23')
  const two = heading+'\n'+dateLine+'\nThu, Dec 24, 11:59 PM IST'
  const result = await find(two,year)
  assert.equal(result.date,null)
  assert.equal(result.calendar,null)
  assert.deepEqual(result.proof,two.split('\n'))
})

test('opening headings, unrelated actions and prose do not label a date line', async () => {
  for (const label of ['Submissions open','Registration closes','Do not miss the submission','Submission results']) {
    assert.equal((await find(label+'\n21 Dec 2026')).date,null)
  }
  assert.equal((await find(heading+'\n21 Dec 2026 workshop')).date,null)
})

test('adding project deliverables before a date is an exclusive task', async () => {
  assert.equal((await find(projectPage)).need,'Year')
  const result = await find(projectPage,{...year,ist:'India'})
  assert.equal(result.date,'2026-12-23')
  assert.equal(result.time,'23:59')
  assert.equal(result.exclusive,true)
  assert.equal(result.calendar,null)
  assert.deepEqual(result.proof,[projectPage])
  assert.deepEqual(result.tasks,[projectPage])
  assert.equal((await find('Add a photo on the project page before 21 Dec 2026.')).date,null)
})

for (const dash of ['-','–']) test('deadline label with '+dash+' keeps purpose and zone uncertain', async () => {
  const source = 'Deadline '+dash+' 20th Dec 2026, 11:59PM IST'
  const result = await find(source)
  assert.equal(result.date,'2026-12-20')
  assert.equal(result.time,'23:59')
  assert.deepEqual(result.warnings,['Purpose not stated','Ambiguous IST'])
  assert.deepEqual(result.proof,[source])
})

test('a two-digit year needs confirmation, even if a year was supplied', async () => {
  for (const source of ['Submit by 20/12/26','Submit by 20 Dec 26.']) {
    const result = await find(source,year)
    assert.deepEqual(result.warnings,['Two-digit year'])
    assert.equal(result.calendar,null)
  }
})
