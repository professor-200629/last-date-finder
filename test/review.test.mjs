import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {findDeadline} from '../src/extract.mjs'

const now = Date.parse('2026-12-17T12:00Z')
const find = (text,options) => findDeadline(text,{now,...options})

for (const text of [
  'Submit after 21 Dec 2026.',
  'Submissions begin on 21 Dec 2026.',
  '21 Dec 2026 submissions open.',
  'Do not submit before 21 Dec 2026.',
  'Submit by 20 Dec 2026 or 23 Dec 2026 inclusive.',
  'Submit by 21 Dec 2026 at 5 PM UTC. Submission deadline extended to 22 Dec 2026 at 01:00 +14:00.'
]) test('do not infer a cutoff from '+text, () => {
  const result = find(text)
  assert.equal(result.date,null)
  assert.equal(result.calendar,null)
})

test('an inclusive range still has an end', () => {
  const result = find('Submissions open 20 Dec 2026 to 23 Dec 2026 inclusive.')
  assert.equal(result.opens,'2026-12-20')
  assert.equal(result.date,'2026-12-23')
})

test('a second date row with an annotation or unusual clock cannot be ignored', () => {
  for (const tail of [' (final)',', 7 p.m. UTC',', 7 PM UTC+5:30']) {
    const text = 'Submissions close\n21 Dec 2026, 17:00 UTC\n22 Dec 2026'+tail
    const result = find(text)
    assert.equal(result.calendar,null)
    assert.equal(result.date,null)
    assert.deepEqual(result.proof,text.split('\n'))
  }
})

for (const suffix of ['UTC+5:30','UTC+0530','UTC +05:30','GMT-7','UTC / IST','UTC or +05:30',
  '+05:30 or -05:00','UTC+05:300']) test('do not silently truncate '+suffix, () => {
  const result = find('Submit by 21 Dec 2026 at 5 PM '+suffix+'.')
  assert.equal(result.instant,null)
  assert.equal(result.calendar,null)
  assert.ok(result.warnings.length)
})

for (const [period,hour] of [['p.m.','23'],['a.m.','11']]) test('preserve '+period+' with the zone in proof', () => {
  const text = 'Submit by 20 Dec 2026 at 11:59 '+period+' UTC.'
  const result = find(text)
  assert.deepEqual(result.proof,[text])
  assert.equal(result.calendar,'2026-12-20T'+hour+':59Z')
})

for (const source of ['Submit by 31 Dec 9999.', 'Submit by 31 Dec 9999 at 23:00 -05:00.',
  'Submit 48 hours after your registration.']) test('no malformed year beyond 9999 for '+source, () => {
  const result = find(source,{personalDate:'9999-12-31',startTime:'23:00',startZone:'UTC'})
  assert.equal(result.calendar,null)
  assert.ok(result.warnings.length)
})

// A process timeout bounds a regression even while a synchronous regex is stuck.
for (const fragment of ['.', 'Mon 21 Dec ']) test('handle 200,000 characters of '+fragment, () => {
  execFileSync(process.execPath,['--input-type=module','-e',`
    import {findDeadline} from './src/extract.mjs'
    const source = process.argv[1].repeat(200000).slice(0,199999)+'x'
    const result = findDeadline(source,{now:${now}})
    if (result.calendar) process.exitCode = 1
  `,fragment],{timeout:4000,windowsHide:true})
})
