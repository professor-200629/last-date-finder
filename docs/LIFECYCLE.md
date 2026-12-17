# Project lifecycle

Model and effort are recorded from the project work log. Commit IDs refer to local history.

| Stage | What was done | Files | Commits | Model and effort | Lesson |
| --- | --- | --- | --- | --- | --- |
| Understand | Identified missed relative deadlines and distinguished registration from submission. | `AGENTS.md`, `docs/PLAN.md` | `31997c6`, `8ccc37d` | `gpt-6.3-astra`, High | A date without its action is not enough. |
| Plan | Specified evidence, ambiguity, calendar, accessibility and privacy rules; expanded the acceptance cases to 30. | `AGENTS.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | `8f2aee8`, `d3fd729`, `678c77d` | `gpt-6.3-astra`, High then Medium | Concrete examples expose missing wording cases early. |
| Build | Implemented extraction, date rules, calendar serialization and static UI. | `src/`, `index.html`, `styles.css` | `4a8f405`, `6da2c7c`, `a079f18`, `67010ea` | `gpt-6.3-astra`, Medium; later `gpt-6.2-sol`, Medium | Keep parsing independent of the page so it can serve tests and the watcher. |
| Test | Added offline regressions and checked date edge cases and calendar output. | `test/`, `docs/CODEX_LOG.md` | `d3fd729`, `678c77d`, `a079f18` | `gpt-6.3-astra`, Medium | Tests from invented wording missed the motivating phrase. |
| Review | Reproduced and fixed 17 findings; recorded remaining verification gaps. | `test/review.test.mjs`, `docs/REVIEW.md`, `src/`, `index.html`, `styles.css` | `130bc06`, `a839784`, `28764da`, `8981bbd`, `0741f04`, `984b9fd`, `5598a0f` | `gpt-6.3-astra`, High | Verify observed behavior and preserve uncertainty instead of trusting plausible output. |
| Document | Added this lifecycle record, README and MIT license; aligned plan claims with tracked files. | `README.md`, `LICENSE`, `docs/LIFECYCLE.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | `c29b116`, `b043737` | `gpt-6-luna`, Medium for drafting. The `gpt-6.3-astra` retry at Medium made both commits. | Record the model used on a retry. |
| Ship | Prepared Pages and the evidence pack. Rebuilt the pack after privacy review. | `.github/workflows/pages.yml`, `.github/workflows/test.yml`, `tools/evidence-pack.mjs`, `test/evidence.test.mjs`, `evidence/codex-evidence-pack.html` | `81b9d2e`, `41911f0`, `4a174ca`, `5826ba4` | `gpt-6.2-sol`, Medium through `4a174ca`, then `gpt-6.3-astra`, Medium | Local subpath checks cannot establish that deployment works. |
| Automate | Added acceptance case 31 in `713bbe4` and a daily watcher with reviewed baselines and offline tests. | `.github/workflows/watch.yml`, `watch/`, `test/watch.test.mjs`, `.agents/skills/add-deadline-wording/SKILL.md` | `21f703c`, `713bbe4` | `gpt-6.2-sol`, Medium | Changed pages need review; the watcher must not bless a new baseline silently. |

On 17 December 2026, Claude Code checked both live pages read-only. The watcher reported both unchanged. Issue text was checked with a stand-in for GitHub. No remote was created and nothing was published.

The [evidence pack](../evidence/codex-evidence-pack.html) also counts `codex-auto-review`, the automatic approval reviewer used by `--approve-for-me`. Its 66 reviews used Low effort and 2,355,149 tokens.
