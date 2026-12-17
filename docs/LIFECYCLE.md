# Project lifecycle

Model and effort are recorded from the project work log. Commit IDs refer to local history.

| Stage | What was done | Files | Commits | Model and effort | Lesson |
| --- | --- | --- | --- | --- | --- |
| Understand | Identified missed relative deadlines and distinguished registration from submission. | `AGENTS.md`, `docs/PLAN.md` | `31997c6`, `8ccc37d` | `gpt-6.3-astra`, High | A date without its action is not enough. |
| Plan | Specified evidence, ambiguity, calendar, accessibility and privacy rules; expanded the acceptance cases to 31. | `AGENTS.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | `8f2aee8`, `d3fd729`, `678c77d` | `gpt-6.3-astra`, High then Medium | Concrete examples expose missing wording cases early. |
| Build | Implemented extraction, date rules, calendar serialization and static UI. | `src/`, `index.html`, `styles.css` | `4a8f405`, `6da2c7c`, `a079f18`, `67010ea`, `28764da`, `8981bbd`, `0741f04`, `984b9fd` | `gpt-6.3-astra`, Medium; later `gpt-6.2-sol`, Medium | Keep parsing independent of the page so it can serve tests and the watcher. |
| Test | Added offline regressions and checked date edge cases and calendar output. | `test/`, `docs/CODEX_LOG.md` | `d3fd729`, `130bc06`, `a839784`, `28764da`, `984b9fd` | `gpt-6.3-astra`, Medium; later `gpt-6.2-sol`, Medium | Tests from invented wording missed the motivating phrase. |
| Review | Reproduced and fixed 17 findings; recorded remaining verification gaps. | `test/review.test.mjs`, `docs/REVIEW.md`, `src/`, `index.html`, `styles.css` | `5598a0f`, `8981bbd`, `0741f04`, `984b9fd` | `gpt-6.3-astra`, High | Verify observed behavior and preserve uncertainty instead of trusting plausible output. |
| Document | Added this lifecycle record, README and MIT license; aligned plan claims with tracked files. | `README.md`, `LICENSE`, `docs/LIFECYCLE.md`, `docs/PLAN.md`, `docs/CODEX_LOG.md` | Current documentation commit | `gpt-6-luna`, Medium | Repository facts make useful documentation without a stronger model. |
| Ship | Prepared the static Pages artifact and workflow. Ship is prepared, not yet published. | `.github/workflows/pages.yml`, `.github/workflows/test.yml` | `81b9d2e` | `gpt-6.2-sol`, Medium | Local subpath checks cannot establish that deployment works. |
| Automate | Added a daily watcher with reviewed baselines and offline tests. | `.github/workflows/watch.yml`, `watch/`, `test/watch.test.mjs`, `.agents/skills/add-deadline-wording/SKILL.md` | `21f703c`, `713bbe4` | `gpt-6.2-sol`, Medium | Changed pages need review; the watcher must not bless a new baseline silently. |

No remote or publication was performed. The watcher has not been run against live pages.
