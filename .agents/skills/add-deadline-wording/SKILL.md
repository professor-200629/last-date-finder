---
name: add-deadline-wording
description: Add support for a real contest sentence that Last Date Finder missed, with exact evidence and an offline regression test.
---

1. Read `AGENTS.md` and the date decisions and acceptance examples in `docs/PLAN.md`. Preserve the supplied public deadline wording and omit any personal details.
2. Append an acceptance example with the expected cutoff or next step, proof, tasks, warnings and calendar behavior. Add its test to `test/deadlines.test.mjs` with the existing fixed clock. Run it before editing the parser.
3. If the example passes, keep the test and record that it already worked. Otherwise make the smallest rule change in `src/` that supports the example. Preserve exact evidence and leave unsupported dates unresolved.
4. Check that workshop, judging and results dates still cannot become submission cutoffs. Reuse existing regressions and add a nearby counterexample when the change can affect it.
5. Run `node --test`, `git diff --check` and `git diff --cached --check`. Record the initial and final results, actual settings and any gaps in `docs/CODEX_LOG.md`.
