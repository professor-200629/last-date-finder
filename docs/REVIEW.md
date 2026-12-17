# Review · 17 December 2026

Three read-only Codex sub-agents reviewed all 11 tracked files in parallel. The parent session reproduced the reports, wrote the tests and fixes, and checked the page in headless Chrome under the local `/last-date-finder/` subpath. All examples were fictional. The Node checks used 17 December 2026 at 12:00 UTC.

All 17 findings below were confirmed and fixed. None were rejected. Two verification gaps remain.

## Claude Code reports

| # | Found by | Confirmation before the fix | Outcome |
| --- | --- | --- | --- |
| 1 | Claude Code | Chrome showed 15 December 2026 at 09:00 UTC with the passed message only under What to check. | Fixed. The date and time now have **This deadline has passed** directly below them. The live status contains it once. Export stays off. |
| 2 | Claude Code | Generated a timed file and an all-day file. Neither contained a `VALARM`. | Fixed. Both get one display alarm with `TRIGGER:-P1D` unless that trigger has passed. The timed check uses the UTC instant. For a floating all-day date, the check uses local midnight on the previous day at download time. This does not assign a closing time. |
| 3 | Claude Code | The two lines “Submissions close” and “Wed, Dec 23, 11:59 PM IST” returned no proof and an event-only warning. | Fixed. Keep both lines, ask for the year and then the IST offset. Two rows stay unresolved with all three lines shown. A follow-up by the parent session caught a second row ending in “(final)” or an unusual clock being ignored. Fixed and retested in `984b9fd`. |
| 4 | Claude Code | “Add your repo, demo video and feedback form on the project page before Wednesday, December 23, 11:59 PM IST.” returned no submission or task. | Fixed. The project-page instruction is both proof and an unchecked task. It keeps **Before**, asks for missing details and never enables export. |
| 5 | Claude Code | Both a hyphen and an en dash after “Deadline” failed for 20th Dec 2026, 11:59PM IST. | Fixed. Both give 20 December at 23:59, warn that the purpose is unspecified and leave IST unselected. |
| 6 | Claude Code | “Submit by 20/12/26” gave the generic invalid-date warning. | Fixed. The message identifies the two-digit year and asks for a confirmed four-digit year. Slash and named-month cases stay unresolved. |

## Additional findings

| # | Found by | Confirmation before the fix | Outcome |
| --- | --- | --- | --- |
| 7 | Correctness sub-agent | “Submit after 21 Dec 2026” and “Submissions begin on 21 Dec 2026” exported a day. “Do not submit before” reversed the instruction. | Fixed. These do not establish a cutoff. The parent session also caught and fixed a regression with “21 Dec 2026 submissions open.” |
| 8 | Correctness sub-agent | “Submit by 20 Dec 2026 or 23 Dec 2026 inclusive” chose the 23rd. | Fixed. Alternatives stay unresolved. Explicit inclusive ranges still give an opening and closing day. |
| 9 | Correctness sub-agent | At 5 PM, `UTC+5:30`, `UTC+0530`, `UTC +05:30`, `GMT-7`, `UTC / IST` and other malformed or competing offsets silently used the first recognized zone. | Fixed. Eight regression cases block export and request clarification instead of accepting a partial offset. |
| 10 | Correctness sub-agent | An “extension” from 21 Dec at 17:00 UTC to 22 Dec at 01:00 +14:00 moved the instant six hours earlier. | Fixed. When both instants are known, compare them in UTC. This case remains a conflict. |
| 11 | Correctness sub-agent | A 31 Dec 9999 all-day end, a negative offset crossing year-end and 48 hours from that date produced malformed dates or a serialization error. | Fixed. Out-of-range calculations warn and disable export. |
| 12 | Correctness sub-agent | “11:59 p.m. UTC.” lost the zone from the quote and gave a morning time. The a.m. version also lost its zone. | Fixed. Preserve the complete proof and parse 23:59 or 11:59 respectively. |
| 13 | Safety and privacy sub-agent | A run of 199,999 periods followed by a letter exceeded the four-second subprocess limit. The sentence matcher retried each suffix. | Fixed. Only start matching at the beginning of a punctuation run. A direct rerun took about 3 ms. |
| 14 | Safety and privacy sub-agent | A 200,000-character input made from repeated “Mon 21 Dec ” exceeded the same limit. Each weekday check scanned the whole preceding text. | Fixed. Scan only the gap since the previous date. A direct rerun took about 22 ms. Both timings are local observations. |
| 15 | Accessibility and clarity sub-agent | In Chrome the first Down Arrow applied India, removed the IST selector and moved focus. Date and time inputs also applied on their first valid edit. | Fixed. Apply each answer explicitly. The second IST option was reachable by keyboard and produced +02:00. Editing the field hides the previous download. |
| 16 | Accessibility and clarity sub-agent | For acceptance example 28 the parser recognized an application cutoff, but the page showed generic advice. | Fixed. The page identifies the application cutoff and explicitly says no submission deadline was found. |
| 17 | Both the safety reviewer and the accessibility reviewer | After calculating from 21 November 2027 and pressing Clear, the hidden calculation still contained the personal date. Confirmed in a simulated DOM and Chrome. | Fixed. Reset empties the calculation and countdown. Chrome confirmed the date disappeared from the DOM and focus returned to the notice. |

## Verification

- The baseline passed 109 tests. The first regression run failed 8 of 118. The additional review suite initially failed 20 of 21, including both bounded long-input tests. The two follow-up cases failed before their repair. The final `node --test` run passed 141 of 141.
- The safety review found no HTML insertion, storage, logging or outbound data path. The CSP denies connections, form actions and base changes, restricts scripts and styles to the same origin and permits data images. Chrome displayed fictional image markup literally in proof and tasks without creating an image. No post-load network request was observed during entry or analysis. The icon used a data URL.
- Chrome at 320 CSS pixels showed no horizontal overflow with a long link in the proof and checklist in either color scheme. The accessibility reviewer calculated light and dark text contrast of 15.00 and 14.85 to 1, muted text of 7.42 and 9.44 to 1, and focus contrast of 7.55 and 10.65 to 1. All tested pairs passed.
- Keyboard checks covered finding the deadline, focus on the result, year entry, choosing and applying IST, toggling a task and activating downloads. Chrome's accessibility tree exposed the labeled text area, date heading and polite atomic status. The passed message appeared once in the status text.
- Inspected two Chrome downloads for 21 December 2027. The timed event started at 17:00 UTC. The all-day event ended exclusively on 22 December. Both had CRLF lines, generic text and one display alarm. Fixed-clock tests also checked that a past alarm is omitted without suppressing a future event.

**Open verification gaps.** Spoken output with a screen reader was not verified. The downloaded files were inspected without importing them into a calendar or observing a reminder fire.
