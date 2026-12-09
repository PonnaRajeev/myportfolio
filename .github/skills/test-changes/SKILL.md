---
name: test-changes
description: 'Identify and run the tests relevant to a code change using this repository''s documented commands, then report what passed, failed, or was not run. Use when verifying a change, running tests, checking for regressions, validating before a commit or pull request, or when asked whether something still works.'
---

# Test Changes

Determine which tests apply to the current change, run them with this repository's documented
commands, and give an honest verdict — including what could **not** be run and why.

## When to Use

- After editing code, before committing or opening a pull request.
- When asked to "run the tests", "verify this change", or "check for regressions".
- When you need to know whether a change is safe to merge.
- When a user asks what tests exist, or whether something is covered.

Do **not** use this to author new tests. Use it to select, execute, and report.

## Source of Truth for Commands

Read the commands from the repository, never from memory or assumption:

1. [`instructions.md`](../../instructions.md) — §8 "Testing", §9 "Development Workflow" and §13
   "Spec-Driven Development" define the test surfaces, the rules, and the known limits.
2. [`README.md`](../../../README.md) — setup, features and deployment.
3. [`tests/`](../../../tests) — the suite itself, including the harness and runner.
4. [`.github/workflows/tests.yml`](../../workflows/tests.yml) — the exact CI invocation.
5. [`specs/`](../../../specs) — when a change has a spec, check that each acceptance criterion it
   claims is actually covered, and say which criteria a test does **not** cover.

If those files disagree, prefer `instructions.md` and flag the discrepancy in your report.

## This Repository's Test Commands

Two surfaces; pick the one matching the change. Neither requires a build step.

| Change | How to test |
|---|---|
| `index.html`, `styles.css`, `script.js`, `404.html` | Browser suite: open `tests/index.html` |
| `tests/**` | Browser suite: open `tests/index.html` |
| `.github/workflows/**` | `npm install --no-save jsdom@24` then `node tests/run.js` |
| `README.md`, `instructions.md`, `specs/**`, `.github/agents/**`, `.github/skills/**`, `.github/prompts/**`, `.github/*TEMPLATE*` | None — documentation/config only |

**Browser suite (no install required):** open `tests/index.html`. It builds a fixture DOM, loads
`../script.js` unmodified, and drives the real app through DOM events. The page reports `PASS`/`FAIL`
in the title and exposes `window.__TEST_RESULTS__` as `{ passed, failed, todo, ok }`. Expect
**58 passed / 0 failed**. It covers field validation, the contact form (gating, unconfigured guard,
success, failure, duplicate-submit), project filtering, theme toggle, mobile nav, footer year, and
privacy regressions.

**Headless (CI):** `node tests/run.js` — loads the same page in jsdom, prints a report, writes
`tests/report.txt`, and exits non-zero when anything fails. Requires `npm install --no-save jsdom@24`.
Node is not installed on every machine; if it is absent, say the headless run was skipped and use the
browser suite.

### Two things the suite does not prove

State these in the report rather than implying full coverage:

- **It does not test rendering.** Layout, spacing, responsive behaviour and colour contrast are not
  covered. A CSS change needs a look in a real browser, in both light and dark themes.
- **jsdom is not a browser.** It has no layout engine, and `tests/run.js` stubs `IntersectionObserver`
  and `matchMedia`. Anything driven by those (stat counters, scroll reveal) is effectively untested.

## Procedure

### 1. Determine the change under test

Establish the scope before running anything:

```bash
git status --short                      # staged + unstaged + untracked
git diff --name-only                    # unstaged
git diff --cached --name-only           # staged
git diff --name-only <base>...HEAD      # whole branch, if asked to verify a branch
```

If the change is unclear or the working tree is clean, ask which change to test rather than
guessing.

### 2. Map changed paths to test layers

This repository is a static site with one test surface. There are no lint or type-check layers.

| Changed paths | Relevant checks |
|---|---|
| `index.html`, `styles.css`, `script.js`, `404.html` | browser suite — open `tests/index.html` |
| `tests/**` (harness, fixture, test files) | browser suite — open `tests/index.html` |
| `.github/workflows/**` | `npm install --no-save jsdom@24` then `node tests/run.js` |
| `README.md`, `instructions.md` | none — documentation only |
| `.github/agents/**`, `.github/skills/**` | none — agent/skill config, no executable code |

Always run the **whole** suite, not a single file: the harness is stateful, and tests share one
fixture DOM. There is no supported way to filter to one file, so a partial run would produce
misleading results. (If the user explicitly asks for one file, edit
`tests/index.html` to drop the other `<script>` tags, run it, then restore the file.)

Prefer this order, stopping to report if a step fails:

1. Browser suite (`tests/index.html`) — expect 58 passed / 0 failed
2. If `styles.css` or any layout changed: a manual look in a browser, light **and** dark theme
3. If `.github/workflows/**` changed: the headless run, or confirm CI on the pushed commit

### 3. Confirm the tooling actually exists before running

Never assume a command is available — check first, so a missing tool is reported as "not run"
rather than surfacing as a confusing failure.

- The browser suite needs **no** tooling beyond a browser. If you cannot open one, say so and treat
  the change as unverified.
- The headless runner needs `node` and a jsdom install:
  ```bash
  command -v node || echo "node: not installed"
  ls tests/index.html tests/run.js
  ```

If `node` is absent, skip the headless run and record it as **not run (node not installed)**, then
use the browser suite instead. Do not install dependencies unless the user asks.

### 4. Run the selected checks

Capture the **exit code** and the reported counts, not a paraphrase.

- **Browser suite:** open `tests/index.html` and read the summary — it renders
  `N passed, M failed, K todo` and sets the page title to `PASS`/`FAIL`. Also read
  `window.__TEST_RESULTS__` if you have page access. Expect **58 / 0 / 0**.
- **Headless:** `node tests/run.js` prints the same summary and exits non-zero on any failure.

There are no mutating checks in this repository — nothing auto-formats or auto-fixes. Do not add a
fixing step to make a run pass.

**Flakiness is a finding, not a retry.** The suite is expected to be deterministic; it uses explicit
completion signals and a per-test timeout rather than fixed delays. If a run is flaky, report it as a
bug — do not re-run until green.

For a long run, run it in the background and report when it finishes.

### 5. Report

Use this structure:

```markdown
## Test results for <short description of the change>

Changed: <files or areas>
Scope:   <what was selected, and why>

| Check | Command | Result | Notes |
|---|---|---|---|
| Browser suite | open `tests/index.html` | ✅ Passed | 58 passed / 0 failed |
| Headless suite | `node tests/run.js` | ⏭️ Not run | node not installed locally |
| Visual check | browser, light + dark | ✅ Done | hero grid intact at 360px and 1280px |
| CI | GitHub Actions | ✅ Passed | run #N on <sha> |

### Failures
<Exact command, the failing test, and the relevant output excerpt>

### Not run
<Each skipped check with a concrete reason>

### Not covered
<What this suite cannot prove for this change — e.g. layout, colour contrast, cross-browser>

### Verdict
<A single sentence: is the change verified, partially verified, or unverified?>
```

## Honesty Rules

These are the point of the skill. Violating them makes the report worthless:

1. **Never report a check as passed unless you ran it and saw it pass.** "It should pass" is not
   a result.
2. **Never omit a check you skipped.** Absent results read as success; list them in "Not run".
3. **State the reason for every skip** — missing tool, no test directory, not applicable, or
   out of scope. "Not run" without a reason is a non-answer.
4. **Report the exit code, not a paraphrase.** If a command failed, quote the actual failure.
5. **Do not weaken or delete a test to make a run pass.** A failing test is a finding to report.
6. **Distinguish "no tests exist" from "tests pass".** A change with no automated coverage is
   *unverified*, not verified. Say so plainly.
7. **Do not claim a layer was unnecessary without saying why.** The mapping table is the reason.

## Notes for This Repository

The repository is a **static site** (`index.html`, `styles.css`, `script.js`, `404.html`) plus a
**dependency-free browser test suite** under `tests/`, and CI in `.github/workflows/tests.yml`.
There is no package.json, no `pyproject.toml`, and no build step.

Consequences when testing a change here:

- Static-site changes **do** have automated coverage. Run `tests/index.html` and report the real
  counts (expect 58 / 0). Do not describe a change as "manually verified" when the suite actually ran.
- The suite is deterministic. If a run is flaky, that is a bug worth reporting — not a reason to
  re-run until green.
- Neither `node` nor a system `python` is guaranteed on this machine. If `node` is missing, report the
  headless run as **not run (node not installed)** and use the browser suite.
- `pytest`, `ruff` and `mypy` do not apply to this repo. Mention them only if asked why they are
  absent — they belong to the planned Python project in `.github/instructions.md` Appendix A, not here.
- `README.md` documents `python -m http.server 8000` for local preview. That serves the site for
  manual checking; it is **not** a test.
- Local preview matters for one case the suite cannot cover: the contact form only works over
  `https://` (Formspree rejects `file://`), so end-to-end form verification means the deployed site.
