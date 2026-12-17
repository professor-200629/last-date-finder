# Last Date Finder

A contest page said the project was due “one month from your workshop date.” It linked two forms that looked like one, even though one was for workshop registration and the other for the project. That made it easy to register and still miss the submission deadline.

Last Date Finder reads pasted email or notice text in your browser. It shows the date and its exact supporting words, asks for missing details, separates forms and tasks, and offers a calendar reminder only when its rules allow one.

![Last Date Finder calculates 21 December 2026 from a 21 November workshop, highlights “one month from your workshop date” and flags two forms and a missing closing time.](docs/screenshot.png)

For example, paste “Submit your project using the project form. Project submission deadline: one month from your workshop date.” and enter 21 November 2026 as the workshop date. The page calculates 21 December 2026 and shows the sentence as evidence; because no time or time zone was stated, the download is an all-day reminder, not a closing instant.

## Run and check

Serve this folder over HTTP so the browser can load JavaScript modules. With Python 3, run `python -m http.server 8000 --bind 127.0.0.1` from the project root and open http://127.0.0.1:8000/ in your browser. Press Ctrl+C to stop the server.

Claude Code served the page locally with this command on 17 December 2026.

There is no build step or dependency install. Run the offline tests from the project root with Node.js 24, the version used in the workflows.

```sh
node --test
```

The daily watcher is a separate GitHub Actions workflow. At 04:23 UTC each day (and on manual dispatch), it checks the reviewed pages in `watch/pages.json`, fetches bounded HTML, extracts only configured deadline lines, and compares them with their baselines using the same date rules. Missing, conflicting or unverifiable evidence fails the check; changed evidence creates a deduplicated issue. It does not update baselines. The workflow needs issue write access and uses GitHub's built-in token.

On 17 December 2026, Claude Code fetched both live pages in a read-only check and the watcher reported “unchanged” for both. With an altered baseline, it produced the expected issue text using a stand-in for GitHub. The check created nothing on GitHub.

## Privacy and limits

Pasted text is processed locally and is not stored or sent by the page. The app has no account, server, analytics or network calls. Clear removes the text and its results. Use fictional text when exploring examples.

This is a small rule-based English date finder, not a general language model. It cannot fetch pages, read email or PDFs, complete forms, infer unsupported dates, resolve every ambiguous phrase, or sync calendars. Verify the original notice whenever it asks for clarification. Screen-reader spoken output and importing a downloaded calendar file remain unchecked.

## How it was built

Claude Code chose the models and effort, wrote the prompts and ran the Codex command line. Codex wrote the code, tests and docs. Balu asked for the project and decides what is published.

See [the work log](docs/CODEX_LOG.md), [the plan](docs/PLAN.md) and [the review](docs/REVIEW.md) for decisions and checks.

Live page: not published yet
