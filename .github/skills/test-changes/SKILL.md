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

1. [`instructions.md`](../../../instructions.md) — §9 "Development Workflow" lists the lint,
   type-check and test commands. §8 defines the test layers.
2. [`README.md`](../../../README.md) — setup and any manual verification steps.
3. [`tests/`](../../../tests) — the static-site suite (see below).

If those files disagree, prefer `instructions.md` and flag the discrepancy in your report.

## This Repository's Test Commands

This repo has two distinct test surfaces. Use whichever matches the change.

| Change | How to test |
|---|---|
| `index.html`, `styles.css`, `script.js`, `404.html` | Browser suite: open `tests/index.html` |
| `tests/**` | Browser suite: open `tests/index.html` |
| CI / workflow files | `node tests/run.js` (the same suite, headless) |
| `.md`, `.github/**` | None — documentation only |

**Browser suite (no install required):** open `tests/index.html` in a browser.
It builds a fixture DOM, loads `../script.js` unmodified, runs the suite, and
prints `PASS`/`FAIL` in the page title plus `window.__TEST_RESULTS__`:
`{ passed, failed, todo, ok }`. The suite covers field validation, the contact
form submit/success/failure paths, project filtering, theme toggle, mobile nav,
and privacy regressions (no email or phone in the DOM).

**Headless (CI):** `node tests/run.js` — loads the same page in jsdom, prints a
report, writes `tests/report.txt`, and exits non-zero when anything fails.
Requires `npm install --no-save jsdom@24` first.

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

| Changed paths | Relevant checks |
|---|---|
| `src/**/*.py`, `nodes/`, `tools/` | `ruff check .`, `mypy src`, `pytest tests/unit -q` |
| `graph/state.py`, `graph/routing.py`, `graph/build.py` | above **plus** `pytest tests/integration -q` |
| `prompts/**` | eval run — `pytest tests/evals -q` (required by `instructions.md` §9) |
| `tests/**` | run the changed test file first, then its whole layer |
| `pyproject.toml` | full suite for every layer |
| `index.html`, `styles.css`, `script.js`, `404.html` | browser suite — `tests/index.html` |
| `tests/**` | browser suite — `tests/index.html` |
| `.github/workflows/**` | `node tests/run.js` after `npm install --no-save jsdom@24` |
| `README.md`, `instructions.md`, `docs/**` | none — documentation only |

Prefer the **narrowest** relevant check first. Escalate to a wider layer only when the narrow run
passes but the change touches shared behaviour, or when a previous run failed.

### 3. Confirm the tooling actually exists before running

Never assume a command is available. Check first, so a missing tool is reported as "not run"
rather than surfacing as a confusing failure:

```bash
# config / test presence
ls pyproject.toml tests/ 2>/dev/null
# tool availability
command -v pytest ruff mypy || true
```

If a tool is absent or no test directory exists, skip that check and record it as **not run**
with the reason. Do not attempt to install dependencies unless the user asks — see
`instructions.md` on dependency installs.

### 4. Run the selected checks

Run each command from the repository root and capture the **exit code** and the summary lines.

**Verify, do not mutate.** The documented commands include auto-fixing variants. When testing,
run the read-only forms — a test run must not silently rewrite the code under test:

| Documented (mutating) | Use for verification instead |
|---|---|
| `ruff format .` | `ruff format --check .` |
| `ruff check . --fix` | `ruff check .` |

Only run the fixing form if the user explicitly asks for formatting or lint fixes.

Run layers in order, stopping to report if a foundational layer fails:

1. Lint (fast, catches syntax/style breakage)
2. Type check
3. Unit tests
4. Integration tests
5. Evals (only when prompts changed, or when explicitly requested)

For long-running suites, run them in the background and report when they finish.

### 5. Report

Use this structure:

```markdown
## Test results for <short description of the change>

Changed: <files or areas>
Scope:   <what was selected, and why>

| Check | Command | Result | Notes |
|---|---|---|---|
| Lint | `ruff check .` | ✅ Passed | 0 findings |
| Types | `mypy src` | ❌ Failed | see below |
| Unit | `pytest tests/unit -q` | ✅ Passed | 42 passed |
| Integration | `pytest tests/integration -q` | ⏭️ Not run | tool not installed |
| Evals | `pytest tests/evals -q` | ⏭️ Not run | prompts unchanged |

### Failures
<Exact command, the failing test or error, and the relevant output excerpt>

### Not run
<Each skipped check with a concrete reason>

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

This repository contains a **static site** (`index.html`, `styles.css`, `script.js`,
`404.html`) plus a **dependency-free browser test suite** under `tests/`. There is no
`pyproject.toml`, no `tests/`-as-pytest directory, and no Node package.json — the
suite is plain JavaScript loaded in a browser. [`instructions.md`](../../../instructions.md)
additionally documents commands for a Python LangGraph/LangChain application that is
specified but not yet present here; those remain not-run in this repo.

Consequences when testing a change here:

- Static-site changes **do** have automated coverage. Run `tests/index.html` and report the
  real pass/fail counts. Do not describe it as "manually verified" when the suite ran.
- The suite is deterministic (58 tests). If a run is flaky, that is a bug worth reporting,
  not a reason to re-run until green.
- `pytest`, `ruff`, `mypy` and a system `python` are **not installed** on this machine.
  Report them as not run with that reason rather than failing on them.
- `node` is **not installed** on this machine either, so `node tests/run.js` only runs in CI.
  Locally, use the browser suite.
- `README.md` documents `python -m http.server 8000` for local preview — that serves the
  site for manual checking; it is not a test.
