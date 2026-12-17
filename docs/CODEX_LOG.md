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
