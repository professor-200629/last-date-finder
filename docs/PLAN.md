# Last Date Finder

**Stage**  Understand and Plan · 17 December 2026

**Challenge target**  Submit by the night of 20 December 2026. The exact time and zone are unconfirmed. Aim to have the entry ready on 19 December.

## The problem

I can register for a workshop and still miss the project submission. A contest email might give a date for the event, describe a deadline relative to my own workshop and link to two forms. I need to know which action is due, what the source actually says and what I still have to do.

Success means I can paste the fictional example below, enter 21 November 2026, see **21 December 2026**, verify the original wording and spot the separate project form. If the text cannot support one answer, the page should tell me what to check.

## Smallest useful version

One static page, in English, with a labeled text area, a fictional example, **Find deadline** and **Clear**. No account, server, database, keys, analytics, external assets or build step. All processing happens locally. Clear removes the text, personal date, results, checklist state and download link.

1. Find explicit project submission instructions. Show the result first, in words such as **21 Dec 2026**, with any stated time and zone. Separate a known day from a known instant.
2. Quote the exact supporting sentence or standalone line, including punctuation. For a relative deadline, ask for the named personal date and show the calculation separately. Never present the user's input as a quote.
3. Explain missing details, conflicts and other dates. If unresolved, show the competing evidence or say that no submission deadline was found. Give a specific next step.
4. Show unchecked boxes for explicit tasks in source order. Keep the source wording. Separate registration and submission forms. If no tasks are stated, say so. Never assume a form was completed.
5. Offer a local calendar download only when the rules below allow it. Editing either input must invalidate stale results and downloads.

## How to decide

Keep original text spans while matching on a normalized copy. Treat full sentences and standalone lines as evidence units. Preserve dots in numeric values and abbreviations when splitting. Use small, testable rules for English labels and phrases. Unsupported wording stays unresolved.

| Case | Decision |
| --- | --- |
| Event or submission | Prefer explicit project entry, upload or submission cutoffs. A workshop, judging, registration or results date alone cannot answer the question. Bind each date to its own action. Show other dates with their roles. |
| Date order and validity | Accept ISO `YYYY-MM-DD`, named months in either order with optional ordinals, comma and weekday (15th December 2026, December 21, 2026, Dec 21st, 2026) and slash dates with only one valid reading. If both day/month orders give different valid dates, show both and ask the user to verify. Validate leap years and month lengths. Reject impossible dates and two-digit years. Never rely on browser string parsing or rollover. |
| Missing year | Show a labeled Year input for a missing year. Calculate only after entry. Check any stated weekday against the complete date and require verification on mismatch. Do not fill in the current year or roll forward to next year. |
| Personal date | Support one month, 30 days, 2 weeks or 48 hours from or after your workshop, registration, acceptance or kick-off date. Ask for that personal date even if an event is listed. Add days and weeks as calendar days. Hours require a start time and exact zone for elapsed time. Add one calendar month, preserving the day and carrying December into January. Never substitute 30 days. |
| Month-end | If the target day does not exist, ask for the organizer's rule. For 31 Jan + 1 month, neither the last day of February nor a day in March is justified without more evidence. |
| By or before | “By” includes the stated boundary. A day alone supplies no clock time. “Before” excludes the boundary. Display **Before [boundary]** and retain the qualifier. Do not subtract a day or a minute to invent a last instant. |
| Extension or conflict | An explicit, unambiguous extension for the same submission replaces the earlier date. Show both dates and keep the extension proof. Otherwise show all competing sentences and ask which applies. Neither the latest date nor the last mention wins automatically. |
| Ranges | Use the end of an explicitly inclusive submission window (“through” or “inclusive”). Label the start. A bare date range or event schedule does not establish a submission cutoff. |
| Time and zone | Accept 24-hour times and 11:59 PM, 11.59 pm, 5 PM, 12 noon and 12 AM. For dated midnight (including 12 AM), ask whether it starts or ends the day. Preserve local values. UTC, GMT and signed numeric offsets are exact. Never assume the device zone. For IST offer unselected standard offsets in order India (+05:30), Israel (+02:00), Ireland (+01:00). Calculate the instant only after selection. For PST, PT, EST, ET, CET and BST request an explicit UTC offset. |
| Past dates | Compare a known instant with an injected clock. Without an instant, flag a past day only when it has ended in every supported zone. Never declare an uncertain same-day cutoff expired, hide a past date or advance the year. |

Warn separately for missing closing time and missing time zone on a resolved day. Flag two or more distinct source dates even if their roles are clear. Repeated mentions of the same date count once. Flag distinct forms by their names or clearly separate destinations. A repeated link alone does not prove two forms. For unresolved answers, prioritize the reason and form/date warnings. Recheck time and zone once a day is resolved.

### Calendar and accessibility

- A confirmed inclusive cutoff with time and zone gets a UTC `.ics` event. With a known day but missing time or zone, offer an explicitly labeled **all-day reminder** on the printed date. Keep any unzoned time in the visible warning. Never imply the reminder is the closing instant.
- Disable export for unresolved, exclusive or definitely past cutoffs. Use a generic event title, a unique UID and UTC creation timestamp. Use CRLF, proper escaping and line folding. All-day events use a date value and exclusive next-day end. Include no pasted text, form links or personal details.
- Use native inputs and buttons, visible focus, persistent labels, a polite result announcement and text warnings. Keep long quotes and links readable at 320 CSS pixels. No horizontal scrolling or color-only cues.

## Acceptance examples

Freeze the clock at **2026-12-17 12:00 UTC**. **Proof** and **Tasks** refer to exact sentences numbered from 1, including punctuation, or to lines for case 29. Tasks start unchecked. A dash means none. The warning column lists the complete expected set. **Day** means an all-day reminder on the result date. **Off** means no download.

**Mail A** (cases 1 and 2)

> Complete the workshop form. Submit your project using the project form. Project submission deadline: one month from your workshop date.

| # | Input | Result or next step | Proof | Tasks | Warnings | Calendar |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Mail A, no personal date | Ask for workshop date | 3 | 1, 2 | Multiple forms | Off |
| 2 | Mail A, workshop 21 Nov 2026 | 21 Dec 2026 | 3 | 1, 2 | Multiple forms, no time, no zone | Day |
| 3 | “Submission deadline: one month after your workshop.” with 31 Jan 2027 entered separately | No date, confirm month-end rule | 1 | — | Nonexistent target day | Off |
| 4 | Submit by 03/04/2027. | Verify 3 Apr 2027 or 4 Mar 2027 | 1 | 1 | Ambiguous order | Off |
| 5 | Upload your demo by 24/12/2026 at 18:00 +05:30. | 24 Dec 2026, 18:00 +05:30 | 1 | 1 | — | 2026-12-24 12:30 UTC |
| 6 | Submit before 20 Dec 2026. | Before 20 Dec 2026 | 1 | 1 | Exclusive boundary, no time, no zone | Off |
| 7 | Submit by 20 Dec 2026. | 20 Dec 2026, inclusive | 1 | 1 | No time, no zone | Day |
| 8 | Submission deadline: 19 Dec 2026. Submission deadline extended to 23 Dec 2026 at 17:00 UTC. | 23 Dec 2026, 17:00 UTC, replaces 19 Dec | 2 | — | Multiple dates | 2026-12-23 17:00 UTC |
| 9 | Submissions open 18 Dec 2026 through 22 Dec 2026. | 22 Dec 2026, opens 18 Dec | 1 | — | Multiple dates, no time, no zone | Day |
| 10 | Submit your project by 20 December. | No date, verify year | 1 | 1 | Missing year | Off |
| 11 | Submission deadline: 15 Dec 2026 at 09:00 UTC. | 15 Dec 2026, 09:00 UTC, passed | 1 | — | Past deadline | Off |
| 12 | Workshop: 18 Dec 2026. Submit the repository link by 2026-12-21 at 16:00. | 21 Dec 2026, 16:00, zone unknown | 2 | 2 | Multiple dates, no zone | Day |
| 13 | Submission deadline: 20 Dec 2026. Submission deadline: 22 Dec 2026. | No single date, verify 20 or 22 Dec 2026 | 1, 2 | — | Multiple dates, conflicting deadlines | Off |
| 14 | Workshop: 21 Dec 2026. Complete the registration form. | No submission deadline found | — | 2 | Event date only | Off |
| 15 | Submit your slides by 29 Feb 2027. | No date, verify original notice | 1 | 1 | Invalid date | Off |
| 16 | Submit by Tuesday, 15th December 2026 at 11:59 PM GMT. | 15 Dec 2026, 23:59 GMT, passed | 1 | 1 | Past deadline | Off |
| 17 | Submit by December 21, 2026 at 11.59 pm UTC. | 21 Dec 2026, 23:59 UTC | 1 | 1 | — | 2026-12-21 23:59 UTC |
| 18 | Submit by Tuesday, Dec 21st, 2026 at 5 PM UTC. | Verify weekday, 21 Dec is Monday | 1 | 1 | Weekday mismatch | Off |
| 19 | Submit by 21 Dec 2026 at midnight UTC. | Verify start or end of 21 Dec | 1 | 1 | Ambiguous midnight | Off |
| 20 | Submit by 17 December, 11:59 PM IST. | Ask for Year, then IST choice | 1 | 1 | Missing year | Off |
| 21 | Same as 20, Year 2026 | 17 Dec 2026, 23:59, choose IST offset | 1 | 1 | Ambiguous IST | Day |
| 22 | Same as 20, Year 2026 and India selected | 17 Dec 2026, 23:59 +05:30 | 1 | 1 | — | 2026-12-17 18:29 UTC |
| 23 | Submit by 30 days after your registration at 12 noon PT. Registration date entered separately as 21 Nov 2026 | 21 Dec 2026, 12:00, verify PT offset | 1 | 1 | Unresolved zone PT | Day |
| 24 | Submit 48 hours from your kick-off. Kick-off date entered separately as 19 Dec 2026 | Ask for start time and zone | 1 | 1 | Missing start time | Off |
| 25 | Deadline: one month from your workshop date. | 21 Dec 2026 | 1 | — | Purpose not stated, no time, no zone | Day |
| 26 | Start your project and submit it within one month of your workshop date. | 21 Dec 2026 | 1 | 1 | No time, no zone | Day |
| 27 | Your Round 1 idea is due Dec 15, 2026. | 15 Dec 2026, passed | 1 | — | No time, no zone, past deadline | Off |
| 28 | Applications close on 20 December 2026 at 6 PM IST. | Explain when applications close and that no submission deadline was found. Label the mention application. | 1 | — | — | Off |
| 29 | Schedule below | Ask whether the later date is the last date | 1, 2, 3 | — | Multiple dates | Off |
| 30 | Register, build and submit your project by 17 December, 11:59 PM IST. | With Year 2026 and India selected, 17 Dec 2026, 23:59 +05:30 | 1 | 1 | — | 2026-12-17 18:29 UTC |
| 31 | Final date for project uploads is 20 December 2026, 5 PM UTC. | 20 Dec 2026, 17:00 UTC | 1 | — | — | 2026-12-20 17:00 UTC |

Cases 25 and 26 use a separate workshop date of 21 Nov 2026. Ask for it if missing. A bare Deadline, Last date or Due date is a fallback. Prefer explicit submission evidence when the fallback agrees or lacks a personal date. A known disagreement is a conflict and disables export. “On or before” includes the boundary.

Case 29 preserves these three lines in order.

```text
Build & Final Submission
10 Dec 2026, 06:00 PM
17 Dec 2026, 11:59 PM
```

For case 23 and 24 only the first sentence is pasted. Two weeks after acceptance on 7 Dec 2026 gives 21 Dec 2026. Treat 12 AM like case 19.

## Planned files

| Path | Responsibility |
| --- | --- |
| `AGENTS.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | Working rules, decisions and evidence of actual work. Only these files belong to this step. |
| `index.html`, `styles.css`, `src/app.mjs` | Accessible page, example, local state and download. Use relative paths for GitHub Pages. |
| `src/extract.mjs`, `src/dates.mjs`, `src/calendar.mjs` | Source spans, tasks and candidate roles, strict date decisions, calendar serialization. Keep these independent of the DOM. |
| `test/deadlines.test.mjs`, `test/calendar.test.mjs` | Table-driven examples, exact quotes, warnings, tasks and calendar checks using Node's built-in test runner. |
| `README.md`, `LICENSE`, `docs/LIFECYCLE.md` | Local use, privacy, limits, license and stage history. |
| `.github/workflows/test.yml`, `.github/workflows/pages.yml`, `.github/workflows/watch.yml` | Push and pull request tests, Pages packaging/deployment after successful main tests, and scheduled public-page checks. |
| `watch/pages.json`, `watch/check.mjs`, `test/watch.test.mjs` | Future reviewed public URLs and baselines, comparison logic and offline fixtures. |

## Main risks and checks

| Risk | Check or mitigation |
| --- | --- |
| A confident wrong answer | Test all 31 examples, reordered sentences, repeated dates, leap years and year rollover. Refuse unsupported interpretations. |
| A wrong calendar day | Check offset crossings, month and year boundaries, all-day end dates and actual import into a calendar. |
| Private text leaks or runs as markup | Use plain text rendering, no storage or telemetry, and no network calls from the page after loading. Test pasted markup and inspect network activity using fictional text. |
| A warning or second form is missed | Review with a keyboard and screen reader at phone width. Check that edits clear old answers and unchecked tasks remain distinct. |
| Public page markup changes | Compare normalized deadlines only. Treat network failures, missing evidence and ambiguous results as check failures, never date changes. |

## Remaining stages

1. **Build** the date rules and evidence extraction first, then the page and export.
2. **Test** with `node --test` and the manual checks above. **Review** the results against the source text, including false positives and accessibility gaps.
3. **Document** limitations and reproducible steps. **Ship** by checking the static files under a project subpath and preparing a submission checklist. Verify the official cutoff and required forms separately. Publishing requires later authorization.
4. **Automate** after the local version works. Plan `node --test` on every push. Separately, run a daily GitHub Action on a small, reviewed list of public contest pages. Use a bounded fetch and page-specific text selection, reuse the date rules and compare with a reviewed baseline. Open one issue per page and changed date, with the old and new values and source link. Deduplicate on repeat runs. Require review before updating the baseline. Use read-only contents access and issue write access only for the watcher, with the built-in GitHub token and no AI key. No browser inputs enter this workflow. Test offline before any live run.

## Out of scope

No URL fetching in the app, inbox access, OCR, PDFs, automatic form completion, general natural-language understanding, saved history, accounts, backend, notifications or calendar sync. No unsupported date guesses. The watcher is separate from the app. The initial planning step created no app, tests or workflows; later stages added them. See the [lifecycle record](LIFECYCLE.md) for the verified deployment.
