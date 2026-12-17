import {calendarFile} from './calendar.mjs'
import {datesIn, resolveZone} from './dates.mjs'
import {findDeadline} from './extract.mjs'

const examples = {
  relative: 'Complete the workshop form. Submit your project using the project form. Project submission deadline: one month from your workshop date.',
  extended: 'Submission deadline: 19 December 2027. Submission deadline extended to 23 December 2027 at 17:00 UTC.',
  ist: 'Submit your project by 17 December, 11:59 PM IST.'
}

const warnings = {
  'Multiple forms': 'The notice mentions more than one form. Check which forms you need to complete.',
  'Multiple dates': 'The notice lists more than one date. Check what each date is for.',
  'Event date only': 'The dates shown are for other activities. Look for a separate submission deadline.',
  'Purpose not stated': 'The notice does not say what is due by this deadline. Check that it applies to your project.',
  'Conflicting deadlines': 'The notice gives conflicting deadlines. Ask the organizer which one applies to your submission.',
  'Conflicting times or zones': 'The time or time zone is unclear. Confirm one closing time and its UTC offset with the organizer.',
  'Verify submission dates': 'Ask the organizer which of the dates is the submission cutoff.',
  'Invalid range': 'The submission window appears to close before it opens. Ask the organizer for the correct dates.',
  'Date out of range': 'The calculation goes beyond year 9999. Check the year in the notice and your details.',
  'Missing year': 'The notice leaves out the year. Check it before entering it above.',
  'Two-digit year': 'The notice gives a two-digit year. Confirm the four-digit year and update the text above.',
  'Invalid date': 'The date is invalid. Check the day, month and four-digit year against the original notice.',
  'Ambiguous order': 'The date can be read two ways. Ask the organizer which day and month they mean.',
  'Weekday mismatch': 'The weekday and calendar date disagree. Ask the organizer which is correct.',
  'Nonexistent target day': 'That day does not exist in the following month. Ask the organizer how they handle month-end dates.',
  'Invalid time': 'The closing time is invalid. Ask the organizer for the correct time.',
  'Ambiguous midnight': 'Ask whether midnight means the start or the end of the stated day.',
  'Missing start time': 'The calculation needs the time your session started.',
  'Missing start zone': 'The calculation needs the time zone in effect when your session started.',
  'Exclusive boundary': 'You must submit before the stated cutoff.',
  'no time': 'The notice does not give a closing time.',
  'no zone': 'The notice does not give a time zone.',
  'Ambiguous IST': 'IST can mean more than one time zone. Confirm which one the organizer uses.',
  'Past deadline': 'This deadline has passed.'
}

const roles = {
  application: 'Applications',
  event: 'Event',
  judging: 'Judging',
  register: 'Registration',
  registration: 'Registration',
  results: 'Results',
  submission: 'Submission',
  unspecified: 'Purpose unclear',
  workshop: 'Workshop',
  other: 'Role unclear'
}

const personalDates = new Map([
  ['workshop date', 'Your workshop date'],
  ['registration date', 'Your registration date'],
  ['acceptance date', 'Your acceptance date'],
  ['kick-off date', 'Your kick-off date']
])

const dateFormat = new Intl.DateTimeFormat('en-GB', {dateStyle: 'long', timeZone: 'UTC'})
const $ = id => document.getElementById(id)
const source = $('source')
const title = $('answer-title')
const clarification = $('clarification')
const announcement = $('announcement')
let answers = {}
let checkedTasks = new Set()
let currentQuestion

function showText(element, text) {
  element.textContent = text
  element.hidden = !text
}

function resetAnswer(detail) {
  answers = {}
  checkedTasks = new Set()
  currentQuestion = undefined
  title.classList.remove('deadline')
  title.textContent = 'Find your submission deadline'
  showText($('answer-detail'), detail)
  showText($('calculation'), '')
  showText($('countdown'), '')
  clarification.replaceChildren()
  for (const id of ['clarification', 'reset-details', 'evidence', 'warnings', 'checklist', 'calendar', 'calendar-help', 'other-dates']) {
    $(id).hidden = true
  }
  for (const id of ['quotes', 'warning-list', 'task-list', 'other-list']) $(id).replaceChildren()
}

function renderQuestion(result) {
  const needs = result.need
  clarification.replaceChildren()
  clarification.hidden = false
  const label = document.createElement('label')
  const hint = document.createElement('p')
  hint.id = 'detail-hint'
  hint.className = 'muted'
  const field = document.createElement(needs === 'Choose IST offset' ? 'select' : 'input')
  field.id = 'detail-input'
  field.required = true
  label.htmlFor = field.id

  if (personalDates.has(needs)) {
    label.textContent = personalDates.get(needs)
    field.type = 'date'
    field.min = '1000-01-01'
    field.max = '9999-12-31'
    currentQuestion = 'personalDate'
  } else if (needs === 'Year') {
    label.textContent = 'Year'
    field.inputMode = 'numeric'
    field.pattern = '[1-9][0-9]{3}'
    field.maxLength = 4
    hint.textContent = 'Enter the four-digit year from the notice or organizer.'
    currentQuestion = 'year'
  } else if (needs === 'Start time and zone') {
    label.textContent = 'Start time'
    field.type = 'time'
    hint.textContent = 'Enter the local start time. The time zone comes next.'
    currentQuestion = 'startTime'
  } else if (needs === 'Start zone') {
    label.textContent = 'Start time zone'
    hint.textContent = 'Enter UTC, GMT, IST or a UTC offset such as +05:30.'
    currentQuestion = 'startZone'
  } else if (needs === 'Choose IST offset') {
    label.textContent = 'What does IST mean in this notice?'
    const blank = document.createElement('option')
    blank.textContent = 'Choose a time zone'
    blank.value = ''
    blank.disabled = true
    blank.selected = true
    field.add(blank)
    for (const choice of result.choices) {
      const option = document.createElement('option')
      option.textContent = choice
      option.value = choice.split(' (')[0]
      field.add(option)
    }
    currentQuestion = 'ist'
  } else {
    clarification.hidden = true
    currentQuestion = undefined
    return
  }

  clarification.append(label, field)
  if (hint.textContent) {
    field.setAttribute('aria-describedby', hint.id)
    clarification.append(hint)
  }
  const apply = document.createElement('button')
  apply.type = 'submit'
  apply.textContent = 'Apply '+label.textContent.toLowerCase()
  if (currentQuestion === 'ist' || currentQuestion === 'startZone') apply.textContent = 'Apply time zone'
  clarification.append(apply)
  field.addEventListener('input', () => {
    field.setCustomValidity('')
    $('calendar').hidden = true
    $('calendar-help').hidden = true
  })
}

function applyAnswer(field) {
  const value = field.value.trim()
  if (currentQuestion === 'startZone' && value !== 'IST' && !resolveZone(value, answers.ist).offset) {
    field.setCustomValidity('Enter UTC, GMT, IST or a UTC offset such as +05:30.')
    field.reportValidity()
    return
  }
  const moveFocus = clarification.contains(document.activeElement) || document.activeElement === document.body
  answers[currentQuestion] = value
  renderResult()
  if (moveFocus) ($('detail-input') ?? title).focus()
}

function focusAnswer() {
  const target = $('detail-input') ?? title
  target.focus()
}

function renderProof(result) {
  const quotes = $('quotes')
  quotes.replaceChildren()
  $('evidence').hidden = !result.proof.length
  for (const sentence of result.proof) {
    const quote = document.createElement('blockquote')
    const dates = datesIn(sentence, answers.year)
    const matched = dates.filter(match => !result.date || match.date === result.date)
    const relative = sentence.match(/\b(?:one month|30 days|2 weeks|48 hours)\s+(?:from|after|of)\s+(?:your\s+)?(?:workshop|registration|acceptance|kick-off)(?:\s+date)?\b/i)
    if (!dates.length && relative) matched.push({index: relative.index, end: relative.index + relative[0].length, raw: relative[0]})
    let start = 0
    for (const match of matched) {
      const prefix = document.createElement('span')
      prefix.textContent = sentence.slice(start, match.index)
      const mark = document.createElement('mark')
      mark.textContent = match.raw
      quote.append(prefix, mark)
      start = match.end
    }
    const tail = document.createElement('span')
    tail.textContent = sentence.slice(start)
    quote.append(tail)
    quotes.append(quote)
  }
}

function renderWarnings(result) {
  const list = $('warning-list')
  list.replaceChildren()
  for (const warning of result.warnings) {
    if (warning === 'Past deadline') continue
    const item = document.createElement('li')
    if (warning.startsWith('Unresolved zone ')) {
      item.textContent = `Ask the organizer for the UTC offset for ${result.zone || warning.slice('Unresolved zone '.length)} on that date.`
    } else if (warning === 'no zone' && result.time) {
      item.textContent = `The notice gives ${result.time} without a time zone. Ask the organizer which zone applies.`
    } else {
      item.textContent = warnings[warning] ?? 'Ask the organizer to confirm the submission date, time and time zone.'
    }
    list.append(item)
  }
  $('warnings').hidden = !list.childElementCount
}

function renderTasks(tasks) {
  const list = $('task-list')
  list.replaceChildren()
  $('checklist').hidden = false
  $('no-tasks').hidden = Boolean(tasks.length)
  for (const [index, task] of tasks.entries()) {
    const item = document.createElement('li')
    const label = document.createElement('label')
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = checkedTasks.has(index)
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) checkedTasks.add(index)
      else checkedTasks.delete(index)
    })
    const wording = document.createElement('span')
    wording.textContent = task
    label.append(checkbox, wording)
    item.append(label)
    list.append(item)
  }
}

function renderOtherDates(result) {
  const list = $('other-list')
  list.replaceChildren()
  const shown = new Set()
  for (const mention of result.mentions) {
    const isSubmission = ['submission', 'unspecified'].includes(mention.role)
    if (isSubmission && mention.date === result.date && result.date && result.proof.includes(mention.proof)) continue
    let role = roles[mention.role] ?? roles.other
    if (isSubmission && result.date) {
      if (result.opens === mention.date) role = 'Submissions open'
      else if (result.replaces?.includes(mention.date)) role = 'Previous submission deadline'
    }
    const key = JSON.stringify([role, mention.date ?? mention.raw.toLowerCase()])
    if (shown.has(key)) continue
    shown.add(key)
    const item = document.createElement('li')
    const name = document.createElement('strong')
    name.textContent = role
    const date = document.createElement('span')
    date.textContent = ` · ${mention.raw}`
    item.append(name, date)
    list.append(item)
  }
  $('other-dates').hidden = !list.childElementCount
}

function renderCalendar(result) {
  $('calendar').hidden = !result.calendar
  const allDay = result.calendar === 'day'
  $('download').textContent = allDay ? 'Download all-day reminder (.ics)' : 'Download calendar event (.ics)'
  showText($('calendar-help'), allDay ? 'The reminder is for the printed date. The exact closing time is unconfirmed.' : '')
}

function renderResult(result, now = Date.now()) {
  result ??= findDeadline(source.value, {...answers, now})
  const hasDate = Boolean(result.date)
  title.classList.toggle('deadline', hasDate)
  renderQuestion(result)
  $('reset-details').hidden = !Object.keys(answers).length
  title.textContent = hasDate
    ? `${result.exclusive ? 'Before ' : ''}${dateFormat.format(new Date(result.date))}`
    : currentQuestion ? 'One more detail' : 'Submission deadline unconfirmed'

  let detail = ''
  if (hasDate) {
    const zone = result.zone && resolveZone(result.zone, answers.ist).offset ? result.zone : ''
    detail = [result.time, zone].filter(Boolean).join(' ')
  } else if (result.choices.length && result.warnings.includes('Ambiguous order')) {
    detail = `Check whether the notice means ${result.choices.map(date => dateFormat.format(new Date(date))).join(' or ')}.`
  } else if (result.need === 'Confirm whether the later date is the last date for submission') {
    detail = 'Ask the organizer whether the later date is the submission cutoff.'
  } else if (result.need?.endsWith(' No submission deadline was found.')) {
    detail = 'This is an application cutoff. No submission deadline was found. Check for a separate project deadline.'
  } else if (!currentQuestion && (!result.warnings.length || result.need?.endsWith('deadline'))) {
    detail = 'Look for a date tied to submitting or uploading your project, or ask the organizer for the cutoff.'
  }
  showText($('answer-detail'), detail)

  const remaining = Date.parse(result.instant) - now
  const days = Math.floor(remaining / 86_400_000)
  const countdown = days === 0 ? 'Less than 1 day left' : `${days} full ${days === 1 ? 'day' : 'days'} left`
  showText($('countdown'), result.warnings.includes('Past deadline') ? warnings['Past deadline'] : remaining > 0 ? countdown : '')
  const calculation = hasDate && result.calculation
  showText($('calculation'), calculation
    ? `Calculated ${calculation.unit} from your ${calculation.anchor} on ${dateFormat.format(new Date(calculation.personalDate))}.`
    : '')
  renderProof(result)
  renderWarnings(result)
  renderTasks(result.tasks)
  renderCalendar(result)
  renderOtherDates(result)
  announcement.textContent = [
    `${title.textContent}.`, detail, $('countdown').textContent,
    clarification.querySelector('label')?.textContent,
    ...Array.from($('warning-list').children, item => item.textContent)
  ].filter(Boolean).join(' ')
}

clarification.addEventListener('submit', event => {
  event.preventDefault()
  if (currentQuestion) applyAnswer($('detail-input'))
})

$('source-form').addEventListener('submit', event => {
  event.preventDefault()
  if (source.value.trim()) {
    renderResult()
    title.focus()
  } else {
    const message = 'Paste an email or notice before finding the last date.'
    resetAnswer(message)
    announcement.textContent = message
    source.focus()
  }
})

source.addEventListener('input', () => {
  const hadResult = !$('checklist').hidden
  resetAnswer(source.value.trim() ? 'Select Find the last date to check this text.' : 'Paste an email or notice above, or try an example.')
  if (hadResult) announcement.textContent = 'Previous result cleared.'
})

$('clear').addEventListener('click', () => {
  source.value = ''
  resetAnswer('Paste an email or notice above, or try an example.')
  $('examples').hidden = true
  $('example-toggle').setAttribute('aria-expanded', 'false')
  announcement.textContent = 'Text and result cleared.'
  source.focus()
})

$('reset-details').addEventListener('click', () => {
  answers = {}
  renderResult()
  focusAnswer()
})

$('example-toggle').addEventListener('click', () => {
  const panel = $('examples')
  panel.hidden = !panel.hidden
  $('example-toggle').setAttribute('aria-expanded', String(!panel.hidden))
})

$('examples').addEventListener('click', event => {
  const example = examples[event.target.dataset.example]
  if (!example) return
  source.value = example
  resetAnswer('')
  renderResult()
  focusAnswer()
})

$('download').addEventListener('click', () => {
  const now = Date.now()
  const result = findDeadline(source.value, {...answers, now})
  const file = calendarFile(result, now)
  if (!file) {
    renderResult(result, now)
    title.focus()
    return
  }
  const url = URL.createObjectURL(new Blob([file], {type: 'text/calendar;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'project-submission.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})
