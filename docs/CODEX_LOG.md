# Codex work log

Claude Code helped me prepare the idea and these prompts. Claude Code also operates the Codex command line for me. Codex writes the project's code, tests and docs.

## 17 December 2026

The project owner supplied the command, model and effort settings for this session. Both stages were part of one request.

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Understand | `codex exec` with local shell inspection | `gpt-6.3-astra` | High | The hardest decisions involve what a date actually refers to. A workshop form and a project entry can have separate requirements. | Checked the empty folder, initialized Git on `main` and identified the need to distinguish registration, submission and personal dates. |
| Plan | `codex exec` with local file edits | `gpt-6.3-astra` | High | Work through ambiguous dates and calendar consequences before writing the parser. | Wrote `AGENTS.md` and `docs/PLAN.md` with date rules, 15 fictional acceptance examples, risks, file layout and later automation scope. Started this log. |

The examples describe expected behavior. No app code, automated tests or workflows were written or run in these stages.

**Plan verification and commit attempt.** In the same run, Codex used the local shell to check the example table and save the planning baseline. All 15 rows were numbered in order and had seven columns. Git denied permission to create `.git/index.lock` during staging. The files remain uncommitted. No workaround was attempted.

### Planning history and review

The owner reported that the first planning attempt failed before any work because Codex CLI 0.142.3 did not support the model. Planning was rerun with 0.167.0-alpha.3.2. In a human-requested plan check, Claude Code identified the two gaps in 12-hour times and IST handling.

### Approved plan revision and logic build

| Stage | Codex feature | Model | Effort | Why this choice | Result |
| --- | --- | --- | --- | --- | --- |
| Plan revision | `codex exec` with local edits and Git | `gpt-6.3-astra` | Medium | The owner had decided the rules. The remaining risk was careful parsing. | Saved the original planning files first, then expanded the plan to 24 examples with clock, zone, year, weekday and relative-date decisions. |
| Build and test | `codex exec` with local shell and Node's built-in runner | `gpt-6.3-astra` | Medium | Check the parser against exact evidence and fixed-clock expectations. | All 47 initial tests failed before implementation. Added three DOM-free modules and further regression cases for action boundaries, clocks, forms and extensions. All 76 tests passed, including the 24 examples. No page or manual UI checks in this stage. |

The owner authorized Git writes. Windows still denied creation of `.git/index.lock` twice. The ordered commits are in a separate local Git directory, `.local-history`, with the project folder as its work tree. The original repository remains unchanged. No remote was created and nothing was pushed.
