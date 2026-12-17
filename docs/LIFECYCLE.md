# Project lifecycle

Model and effort are recorded from the project work log. Commit IDs refer to the published history.

| Stage | What was done | Files | Commits | Model and effort | Lesson |
| --- | --- | --- | --- | --- | --- |
| Understand | Identified missed relative deadlines and distinguished registration from submission. | `AGENTS.md`, `docs/PLAN.md` | `522d71a`, `5102c55` | `gpt-6.3-astra`, High | A date without its action is not enough. |
| Plan | Specified evidence, ambiguity, calendar, accessibility and privacy rules; expanded the acceptance cases to 30. | `AGENTS.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | `2c86d46`, `12cc133`, `d945574` | `gpt-6.3-astra`, High then Medium | Concrete examples expose missing wording cases early. |
| Build | Implemented extraction, date rules, calendar serialization and static UI. | `src/`, `index.html`, `styles.css` | `a5a0928`, `c7d470f`, `d809985`, `5479cdd` | `gpt-6.3-astra`, Medium; later `gpt-6.2-sol`, Medium | Keep parsing independent of the page so it can serve tests and the watcher. |
| Test | Added offline regressions and checked date edge cases and calendar output. | `test/`, `docs/CODEX_LOG.md` | `12cc133`, `d945574`, `d809985` | `gpt-6.3-astra`, Medium | Tests from invented wording missed the motivating phrase. |
| Review | Reproduced and fixed 17 findings; recorded remaining verification gaps. | `test/review.test.mjs`, `docs/REVIEW.md`, `src/`, `index.html`, `styles.css` | `fe42863`, `26bd78b`, `114665b`, `ce976a1`, `603eed8`, `959163d`, `f0559d1` | `gpt-6.3-astra`, High | Verify observed behavior and preserve uncertainty instead of trusting plausible output. |
| Document | Added this lifecycle record, README and MIT license; aligned plan claims with tracked files. | `README.md`, `LICENSE`, `docs/LIFECYCLE.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | `9e803ed`, `9b86614` | `gpt-6-luna`, Medium for drafting. The `gpt-6.3-astra` retry at Medium made both commits. | Record the model used on a retry. |
| Ship | Prepared Pages and the evidence pack. Rebuilt the pack after privacy review. Claude Code verified the [live page](https://professor-200629.github.io/last-date-finder/) on 17 December 2026. On the first push, GitHub Actions Test run `50076300822` succeeded, and both the package and deploy jobs in Pages run `50076349605` succeeded. | `.github/workflows/pages.yml`, `.github/workflows/test.yml`, `tools/evidence-pack.mjs`, `test/evidence.test.mjs`, `evidence/codex-evidence-pack.html` | `2d8dcae`, `e93d69b`, `a81c3eb`, `bd5a348` | `gpt-6.2-sol`, Medium through `a81c3eb`, then `gpt-6.3-astra`, Medium | Deployment was checked once, on 17 December 2026. |
| Automate | Added acceptance case 31 in `1e41ac3` and a daily watcher with reviewed baselines and offline tests. Manual watcher run `50076528017` succeeded on GitHub on 17 December 2026. It reported “build-with-codex: unchanged” and “nightshift: unchanged” and opened no issue. | `.github/workflows/watch.yml`, `watch/`, `test/watch.test.mjs`, `.agents/skills/add-deadline-wording/SKILL.md` | `8550f50`, `1e41ac3` | `gpt-6.2-sol`, Medium | GitHub's runners could reach both pages that day. The pages may still block later runs. Review changed pages before updating baselines. |

In a separate read-only check on 17 December 2026, Claude Code checked both watched pages. The watcher reported both unchanged. Issue text was checked with a stand-in for GitHub.

No pull request has had an `@codex` review.

The [evidence pack](../evidence/codex-evidence-pack.html) also counts `codex-auto-review`, the automatic approval reviewer used by `--approve-for-me`. Its 66 reviews used Low effort and 2,355,149 tokens.
