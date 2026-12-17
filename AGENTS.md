# Last Date Finder

- Follow `docs/PLAN.md` and the stage requested. Keep work in this folder. Do not push, publish, contact services, or create a remote without explicit authorization.
- Use static HTML, CSS and browser JavaScript modules. Keep GitHub Pages subpaths working. Prefer built-ins and no build step.
- Keep pasted text in memory only. Never send, store, log or render it as HTML. Use fictional examples only, with no personal details.
- Never guess a cutoff. Preserve exact evidence, distinguish submission from registration, and explain uncertainty. Keep calendar export consistent with the displayed result.
- Support phones, keyboard navigation and screen readers. Check labels, focus, announced results and warnings without color.
- Record actual work in `docs/CODEX_LOG.md` with stage, feature, model, effort, reason and result. Mark unknown settings as unknown.

## Checks

- Never use desktop computer use or capture desktop or browser state on the owner's machine in this project. Check pages only in a headless browser with fictional text.

- Run `git diff --check` and `git diff --cached --check` for whitespace.
- Once tests exist, run `node --test` from the project root. Use Node's built-in runner, fixed clocks and offline fixtures. Add a regression case for each date-rule change.
- After UI changes, check the page on a narrow screen, with keyboard and screen reader, and inspect a downloaded calendar file. Report checks actually performed and any gaps.
