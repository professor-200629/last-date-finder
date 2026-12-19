# Codex work log

Claude Code chose the models and effort, wrote the prompts and ran the Codex command line. Codex wrote the code, tests and docs. Balu asked for the project and decides what is published.

## 17 December 2026

Claude Code supplied the command, model and effort settings for this session, acting for Balu. Both stages were part of one request.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Understand | `codex exec` with local shell inspection | `gpt-6.3-astra` | High | The hardest decisions involve what a date actually refers to. A workshop form and a project entry can have separate requirements. | Checked the empty folder, initialized Git on `main` and identified the need to distinguish registration, submission and personal dates. |
| Plan | `codex exec` with local file edits | `gpt-6.3-astra` | High | Work through ambiguous dates and calendar consequences before writing the parser. | Wrote `AGENTS.md` and `docs/PLAN.md` with date rules, 15 fictional acceptance examples, risks, file layout and later automation scope. Started this log. |

The examples describe expected behavior. No app code, automated tests or workflows were written or run in these stages.

**Plan verification and commit attempt.** In the same run, Codex used the local shell to check the example table and save the planning baseline. All 15 rows were numbered in order and had seven columns. Git denied permission to create `.git/index.lock` during staging. The files were still uncommitted at the end of that attempt.

### Planning history and review

Claude Code reported that the first planning attempt failed before any work. Codex CLI 0.142.3 reported missing model metadata, and the request failed because `gpt-6.3-astra` was unavailable on the ChatGPT account. Planning was rerun with 0.167.0-alpha.3.2. In a human-requested plan check, Claude Code identified the two gaps in 12-hour times and IST handling.

### Approved plan revision and logic build

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Plan revision | `codex exec` with local edits and Git | `gpt-6.3-astra` | Medium | The owner had decided the rules. The remaining risk was careful parsing. | Saved the original planning files first, then expanded the plan to 24 examples with clock, zone, year, weekday and relative-date decisions. |
| Build and test | `codex exec` with local shell and Node's built-in runner | `gpt-6.3-astra` | Medium | Check the parser against exact evidence and fixed-clock expectations. | All 47 initial tests failed before implementation. Added three DOM-free modules and further regression cases for action boundaries, clocks, forms and extensions. All 76 tests passed, including the 24 examples. No page or manual UI checks in this stage. |

Balu authorized Git writes. Windows still denied creation of `.git/index.lock` twice. Codex used a separate Git directory, `.local-history`, as a workaround. Claude Code, acting for Balu, restored all seven commits to `.git` on `main` with their original hashes and removed both backup copies after the hashes matched. The commits kept their original hashes until the email change described in [Publishing, 17 December 2026](#publishing-17-december-2026). This run verified the seven commits on `main` and committed directly to `.git`. No remote was created and nothing was pushed.

### Contest wording check and repair

Claude Code tried real contest wording in a check and caught a miss in the sentence that motivated the project. All 76 earlier tests passed again here. We had written them from our own wording, including “Project submission deadline: one month from your workshop date.” The parser required a submission cue, so “Deadline: one month from your workshop date.” never reached the calculation.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Test | `codex exec` with local edits and Node's built-in runner | `gpt-6.3-astra` | Medium | Reproduce the reported wording with a fixed clock before changing the rules. | Added examples 25–30 and nearby phrases in `d945574`. Of 103 tests, 89 passed and 14 failed. Cases 25–29 failed. Case 30 already passed. |
| Build and verify | `codex exec` with local shell, Node and Git | `gpt-6.3-astra` | Medium | Check the focused parsing changes against competing actions, conflicting dates and calendar eligibility. | In `d809985`, added six more regressions and fixed classification, relative wording, inclusive boundaries and schedule evidence. All 109 tests passed. Both Git whitespace checks passed. No UI changes or manual browser checks. |

### Static page and calendar download

Claude Code supplied the `codex exec` model and effort settings for this run, acting for Balu.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Build and test | `codex exec` with local shell, Node, Chrome and Git | `gpt-6.2-sol` | Medium | The hard date rules are built and tested. Standard front-end work does not need the strongest model. | Built the static page, fictional examples, one-field prompts, exact evidence, warnings, checklist and local calendar export. The date engine is unchanged. All 109 tests passed, along with JavaScript syntax and both Git whitespace checks. |

Served the page on loopback under `/last-date-finder/` and stopped the server after testing. In Chrome, checked the desktop layout and dark mode at 320 CSS pixels, keyboard date entry and calendar activation, and accessible field names and result status in the accessibility tree. Tried the workshop, extension and missing-year IST examples. Inspected both downloaded files: the all-day reminder starts 21 December 2027 and ends 22 December, and the timed event starts 23 December 2027 at 17:00 UTC. DevTools exposed an example-button focus error. After fixing it, the extension and keyboard download ran without an application error. The strict connection policy blocked Chrome DevTools' own local probe.

The accessibility tree check did not verify spoken output with a screen reader. Calendar import and light mode were not checked manually. A keyboard check inadvertently opened Chrome's Lens help; the browser was returned to the local page. Only fictional text was entered during testing.

### Review

Claude Code supplied the command, model and effort settings, acting for Balu. The Codex capability used for independent review was parallel sub-agents. Each read the whole project without making edits.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Review | `codex exec` with three parallel read-only sub-agents, local shell, Node, headless Chrome and Git | `gpt-6.3-astra` | High | Finding unknown mistakes needs the deepest reasoning, especially where an apparently plausible date could produce a wrong reminder. | Confirmed and fixed all six Claude Code reports and 11 additional findings across correctness, safety and privacy, and accessibility and clarity. All 141 tests passed. See [the review](REVIEW.md) for reproductions, attribution and checks. |

The parent session committed failing regressions in `fe42863` and `26bd78b`, then repaired the corresponding logic in `114665b` and `ce976a1`. Chrome reproduced the display, focus and clearing problems before the page fixes in `603eed8`. Two further regressions failed and were fixed in `959163d`. Both Git whitespace checks passed.

Checked both color schemes at 320 CSS pixels, keyboard use, accessibility tree, literal markup, network activity and two downloaded calendar files on loopback. Removed the temporary browser profiles, test harness and downloads after checking. Spoken screen-reader output and calendar import remain unverified. No remote or publication was involved.

### Ship preparation and Automate

Claude Code supplied the `codex exec` command, `gpt-6.2-sol` model and medium effort settings for this run, acting for Balu. The workflows follow known patterns and the tests use offline fixtures.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Ship (prepare only) | `codex exec` with local edits, Node and Git | `gpt-6.2-sol` | Medium | Prepare the static artifact and verify its relative asset paths locally. | Added push and pull request tests and a Pages workflow for a successful `main` push or a manual run on `main` that passes tests. The artifact contains `index.html`, `styles.css` and `src/`. |
| Automate | `codex exec` with project skill authoring, local Node tests and Git | `gpt-6.2-sol` | Medium | Keep the public-page watcher small and test failure and issue behavior with offline fixtures. | Added a daily and manual watcher with 17 December baselines, bounded HTML fetches and deduplicated issues through the built-in GitHub token. Added and used `add-deadline-wording` for acceptance case 31. |

Case 31 initially returned no date. The focused wording rule now resolves **20 December 2026 at 17:00 UTC** with the full sentence as proof. The workshop, judging and results cases still pass. The full offline suite passed all 154 tests, including 12 watcher tests. The watcher compares deadline wording and leaves the workshop date, missing year and IST offset open until the source supplies the necessary context. A missing, conflicting or invalid deadline fails the check. Review each reported change before updating `watch/pages.json`.

#### Ship checklist

- [x] Served the allowlisted files locally under `/last-date-finder/`. The page, stylesheet and four JavaScript modules loaded over HTTP. Requests for tests, watcher data, planning docs and the workflow returned 404.
- [x] Ran the full offline suite and both Git whitespace checks. This stage made no UI changes or new browser, screen-reader or calendar-import checks.
- [ ] When publication is authorized, set Pages to GitHub Actions in the live repository. Verify push and pull request tests, automatic and manual Pages runs, the artifact and the deployed project subpath.
- [x] On 17 December 2026, Claude Code fetched both watched pages in a read-only check. The watcher reported “unchanged” for both. With an altered baseline, the watcher produced the expected issue text using a stand-in for GitHub. The check created nothing on GitHub.
- [x] Claude Code served the page locally with the README’s Python command on 17 December 2026.
- [ ] In a live repository with issues enabled, verify scheduled and manual watcher runs, issue creation and deduplication through the built-in token.
- [ ] Verify the official challenge cutoff and required submission forms before entering the challenge.

### Document

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Document | `codex exec` with local repository inspection and edits | `gpt-6-luna` | Medium | This is writing from facts already in the repository and does not need a stronger model. | Added README, MIT license and lifecycle table; reconciled the plan's stale case count and file/workflow descriptions. Checked documented commands and watcher behavior against tracked files. |

The sandbox blocked Git from creating `.git/index.lock`, so Codex requested elevated permissions to retry staging and committing the docs.
Claude Code resumed the session without the model flag. The retry ran on the default model `gpt-6.3-astra` at medium effort, as recorded in that turn’s context. The retry saved both documentation commits.

### Ship preparation and Codex Evidence Pack

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Ship preparation | `codex exec` with local Node, tests and Git | `gpt-6.2-sol` | Medium | Transform local session records into a self-contained HTML file and verify the output with offline tests. | Generated the Codex Evidence Pack from the supplied snapshot. The pack records main sessions, approval reviews and sub-agent reviews, including the first launch failure and the documentation retry’s model change. |

The original pack covered 16 sessions and 76 turns. All 156 offline tests passed. The email and account marker checks missed the privacy issue below.

### Review and Ship preparation

Claude Code’s independent read-only check caught a leak before anything was pushed or published. The original pack printed automatic approval prompts in full, including desktop state from the computer-use tool. Claude Code removed the pack from both local commits, replacing `35cbb7f` with `e93d69b` and `3e64cae` with `a81c3eb`, and purged the old objects.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Review and Ship preparation | `codex exec` with local Node tests and Git | `gpt-6.3-astra` | Medium | A privacy filter mistake could publish private data. | Wrote failing tests first. In `bd5a348`, limited approval reviews to action and decision summaries with usage and timing, omitted tool output, masked outside paths, ignored raw records and required headless checks with fictional text. Rebuilt the pack and corrected the lifecycle record in this run. |

The rebuilt pack includes the previous run and covers 18 sessions and 79 turns. The automatic approval reviewer used by `--approve-for-me`, `codex-auto-review`, ran at Low effort and used 2,355,149 tokens across 66 reviews. All 158 offline tests passed. The pack was 163,000 bytes and all seven requested scans returned zero matches. Claude Code supplied the README screenshot using headless Playwright and fictional text.

A watched site may refuse requests from GitHub runners. The watcher reports that as a failed check.

## Publishing, 17 December 2026

Before the first push, Claude Code replaced the author and committer email in all 28 commits with Balu's GitHub private no-reply address. Balu chose this to keep his personal email private. Content and commit messages stayed the same. Every commit ID changed.

The [evidence pack](../evidence/codex-evidence-pack.html) quotes the old IDs. Use this table to look up the published IDs, listed oldest first.

| Old commit ID | New commit ID |
| --- | --- |
| `31997c6` | `522d71a` |
| `8f2aee8` | `2c86d46` |
| `d3fd729` | `12cc133` |
| `4a8f405` | `a5a0928` |
| `6da2c7c` | `c7d470f` |
| `50873f0` | `6992aa5` |
| `8ccc37d` | `5102c55` |
| `678c77d` | `d945574` |
| `a079f18` | `d809985` |
| `56bac75` | `998f0a9` |
| `67010ea` | `5479cdd` |
| `9074f9f` | `36f16c6` |
| `130bc06` | `fe42863` |
| `28764da` | `114665b` |
| `a839784` | `26bd78b` |
| `8981bbd` | `ce976a1` |
| `0741f04` | `603eed8` |
| `984b9fd` | `959163d` |
| `5598a0f` | `f0559d1` |
| `713bbe4` | `1e41ac3` |
| `81b9d2e` | `2d8dcae` |
| `21f703c` | `8550f50` |
| `c29b116` | `9e803ed` |
| `b043737` | `9b86614` |
| `41911f0` | `e93d69b` |
| `4a174ca` | `a81c3eb` |
| `5826ba4` | `bd5a348` |
| `0f5de10` | `92ef35a` |

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Document after publishing | Codex with local file edits, shell, Node and Git | `gpt-6.2-sol` | Medium | Record the verified publication and make historical commit references usable. | Updated the README and project docs with the published commit IDs and Claude Code's verification results. The old IDs appeared only in the mapping table. All 158 offline tests passed. |

The first attempt at 20:03 IST stopped at the Codex usage limit before doing any work. Claude Code reran the same prompt at 21:42 IST after the limit reset.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Correct the run record | Codex with local file edits, shell, Node and Git | `gpt-6-luna` | Low | one-cell correction from the session record | Corrected the recorded model and effort, documented the usage-limit retry, and added this run record. |
| Final evidence pack | Codex with local file edits, shell, Node and Git | `gpt-6-luna` | Low | rerun the existing generator with no code changes | Rebuilt the pack with 25 sessions and 90 turns; 207,591 bytes. |
The first rebuild attempt stopped before committing because two copied records came from unrelated Codex chats; they were removed. This run and that attempt are not inside the pack, because the pack was built during this run.
