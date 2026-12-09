# Working Instructions — Rajeev Ponna Portfolio

> **Audience:** engineers and AI agents contributing to this repository.
> **Status:** Current. Update this file when architecture, commands, or conventions change.
> **Stack:** Static HTML5 · CSS3 · vanilla JavaScript (ES2020+) · zero build step.
> **Live site:** https://ponnarajeev.github.io/myportfolio/

---

## 1. What This Project Is

A **static portfolio site** for Rajeev Ponna (OpenShift Platform / Production Operations Engineer).
It presents a professional summary, technical skills, production platform projects, achievements,
and a contact form. It is hosted on **GitHub Pages**, deployed from the `main` branch root.

This is deliberately **not** an application: there is no server, no framework, no bundler, and no
package manager in the project itself. The site is four static files plus a test suite and CI.

### Design principles

1. **No build step.** The browser loads `index.html`, `styles.css` and `script.js` directly. Never
   introduce a bundler, transpiler, or framework without an explicit decision recorded here.
2. **Progressive enhancement.** The page must be readable and navigable with JavaScript disabled.
   JS adds theme toggling, filtering and validation — it does not gate the content.
3. **Accessibility is a requirement, not a polish pass.** Semantic landmarks, ARIA where needed,
   visible focus, and a working reduced-motion path.
4. **Nothing personal is published in the markup.** No email address, no phone number. Contact is
   via the form and the LinkedIn link only. See §6.
5. **Verify against a real browser.** This project has a test suite, but it does not test layout or
   rendering — see §8.

---

## 2. Repository Layout

```
myportfolio/
├── index.html                    # The page: hero, skills, projects, achievements, contact
├── styles.css                    # Design tokens, theming, layout, components
├── script.js                     # Behaviour (single IIFE, no modules)
├── 404.html                      # Custom not-found page
├── README.md                     # Human-facing overview
├── specs/                        # Specifications (spec-driven development) — see §13
│   ├── README.md                 # The SDD convention
│   ├── templates/                # spec.md · plan.md · tasks.md
│   └── 001-contact-form/         # Retro-fitted worked example
├── tests/
│   ├── index.html                # Browser test runner — open this to run the suite
│   ├── harness.js                # Assertions, fetch stubbing, timeouts, runner
│   ├── run.js                    # Headless jsdom runner (used by CI)
│   ├── fixtures/dom-fixture.js   # Fixture DOM mirroring the real page
│   ├── validate-field.test.js
│   ├── set-field-error.test.js
│   ├── contact-form.test.js
│   ├── filter-projects.test.js
│   └── app-misc.test.js
└── .github/
    ├── instructions.md           # This file (deliberately not published — see §7)
    ├── copilot-instructions.md   # Universal baseline for AI agents
    ├── workflows/tests.yml       # CI: runs the suite on push/PR
    ├── agents/app-plan-review.agent.md  # Read-only review agent
    ├── agents/app-review-fix.agent.md  # Resolves review findings in the SDD artifacts
    ├── skills/test-changes/      # Skill: select and run the relevant tests
    ├── prompts/specify|app-plan|app-tasks|app-review-fix|app-implement.prompt.md  # SDD workflow prompts — see §13
    ├── skills/app-plan|app-tasks|app-plan-review|app-review-fix|app-implement/SKILL.md  # Copilot-harness SDD commands
    └── ISSUE_TEMPLATE/ · PULL_REQUEST_TEMPLATE.md  # Spec-linked templates
```

> **Note:** this file lives under `.github/` on purpose. GitHub Pages does **not** publish dotfile
> directories, so it stays in the repository without being served at
> `https://ponnarajeev.github.io/myportfolio/instructions.md`. Keep it there.

---

## 3. Environment & Setup

**Prerequisites: none.** No `package.json`, no `pyproject.toml`, no environment variables.

### Run the site locally

```bash
python -m http.server 8000     # or any static server
# then open http://localhost:8000
```

Opening `index.html` directly via `file://` also works for most things — but **not** the contact
form, because Formspree rejects submissions from `file://` origins. Use the HTTP server (or the
deployed site) when testing the form.

### Run the tests locally

Open `tests/index.html` in a browser. No install, no build. The page prints `PASS`/`FAIL` in the
title and exposes `window.__TEST_RESULTS__` as `{ passed, failed, todo, ok }`.

---

## 4. Code Conventions

### HTML

- Semantic structure: `header`, `nav`, `main`, `section`, `article`, `footer`.
- **Relative asset paths only** (`styles.css`, `script.js`, `index.html#contact`). The site is served
  from a subpath (`/myportfolio/`), so a leading `/` would break it.
- Preserve the accessibility contract: skip link, `aria-label` on nav, `role="alert"` on field
  errors, `aria-live="polite"` on the form status, `aria-expanded` on the nav toggle.
- Every interactive control is a real `<button>` or `<a>`, reachable and operable by keyboard.

### CSS

- Use the custom properties in `:root` and `[data-theme="dark"]`. **Do not hard-code colours** that
  already exist as tokens.
- Any new UI must work in **both** themes. Test the dark theme explicitly — it is easy to forget.
- Respect `prefers-reduced-motion`; the existing block near the end of the file neutralises animation.
- Keep the responsive breakpoints coherent (there is a mobile nav breakpoint at 720px).

### JavaScript

- One IIFE, `"use strict"`, no modules, no dependencies.
- Query the DOM defensively; if a node is missing, degrade rather than throw.
- Wrap `localStorage` access in try/catch (private mode throws).
- Prefer `textContent` over `innerHTML` for anything derived from user input.
- **Do not mutate the DOM before the document is ready** — `script.js` is loaded with `defer`.

### Shell / PowerShell in this repo

- This environment runs PowerShell where `&&` is **not** supported. Chain with `;` and gate with
  `if ($?) { ... }`.
- Do not rewrite source files with PowerShell string replacement: `Get-Content -Raw` + `Set-Content`
  mangles UTF-8 (it turned an em-dash into `â€”` during development). Use an editor tool for edits.

---

## 5. Architecture

`script.js` is a single IIFE with six independent features. Each initialises defensively and no
feature depends on another.

| Feature | Mechanism | Notable detail |
|---|---|---|
| Theme toggle | `data-theme` attribute + `localStorage` | Defaults to OS `prefers-color-scheme`; storage failures are swallowed |
| Mobile nav | `is-open` class, `aria-expanded` | Closes on link click, outside click, Escape, and resize above 720px |
| Project filtering | `data-tags` on cards, `data-filter` on chips | Chip state is mutually exclusive via `aria-pressed` |
| Stat counters | `data-count-to` + `data-suffix`, rAF easing | Triggered once by `IntersectionObserver` |
| Scroll reveal | `.reveal` + `IntersectionObserver` | Falls back to immediately visible when IO is unavailable |
| Contact form | Client validation → `fetch` POST to Formspree | Duplicate submits blocked by a `data-submitting` guard |

### The state object is the DOM

There is no application state module. State lives in the DOM — attributes (`data-theme`,
`data-submitting`, `aria-invalid`), classes (`is-open`, `is-active`), and element values. This is why
the tests drive the app through real DOM events rather than calling functions directly.

---

## 6. Contact Form & Privacy

- The form POSTs to `https://formspree.io/f/myewovev` as `FormData` with `Accept: application/json`.
- A hidden honeypot field (`#_gotcha`) is present and **excluded from validation**. Do not "fix" it
  by adding it to the validation loop.
- On success the fields are cleared; on failure the status message is shown and the button restored.
- The button's resting label is captured once into `data-resting-label`. Do **not** read it live from
  `textContent` — that reintroduced a bug where an overlapping submit restored `"Sending…"` permanently.

### Privacy rules (these are hard requirements)

- **Never commit an email address or phone number** into `index.html`, `script.js`, or `styles.css`.
  Both were deliberately removed so the public repo cannot be scraped for them.
- The failure message must not include contact details either — it was previously the leak path.
- `tests/app-misc.test.js` asserts these invariants. If you add contact markup, that test should fail;
  that is intended, not a test to update.
- Contact routes are: the form, the Location line, and the LinkedIn link only.

---

## 7. Deployment

The portfolio uses an additive **dual-hosting** model:

1. **GitHub Pages (Primary):** source = `main` branch, `/ (root)`. Every push to `main` redeploys the
   live site automatically.
2. **Azure Static Web Apps (Secondary):** deployed via GitHub Actions workflow CD jobs integrated into
   `.github/workflows/tests.yml`.

### Deployment architecture & controls

- **Co-hosting:** Both hosts serve the site in parallel. GitHub Pages remains live at all times.
  Removing Azure configuration or workflows has zero impact on Pages.
- **ARM Provisioning:** `.github/workflows/azure-static-web-apps-provision.yml` uses GitHub Actions
  OIDC federation (`permissions: id-token: write`) to deploy `infra/azure/static-web-apps/template.json`.
  No static Azure client secret or GitHub PAT is used; Azure does not generate repository workflows.
- **Content Deployment:** Integrated in `.github/workflows/tests.yml` after the `test` job succeeds:
  - Pushes to `main` or manual dispatch on `main` deploy to production.
  - Same-repository PRs deploy previews after tests pass; previews are closed on PR close.
  - Fork PRs run CI tests only and never receive deployment tokens.
  - Gated by repository variable `vars.SWA_DEPLOY_READY == 'true'`. When disabled or unset, deploy jobs
    skip without failing CI.
  - Authenticates via protected environment secret `AZURE_STATIC_WEB_APPS_API_TOKEN` under the
    `production` environment.
- **Rollback:** Deleting `.github/workflows/azure-static-web-apps-provision.yml`, the CD jobs in
  `tests.yml`, and `staticwebapp.config.json` rolls back the Azure delivery path cleanly while
  Pages continues serving. Deleting the Azure cloud resource is a separate operator action in Azure.

### What Pages publishes (verified on the live site)

Pages serves the repository root, but **skips dotfile directories**. Confirmed by request:

| Path | Live status |
|---|---|
| `/myportfolio/` | 200 |
| `/myportfolio/instructions.md` | 404 (moved under `.github/`) |
| `/myportfolio/.github/**` | 404 — never published |
| `/myportfolio/README.md` | **200 — published** |
| `/myportfolio/tests/**` | **200 — published** |

Two consequences:

- Keep this file under `.github/`. Moving it back to the root would publish it again.
- `README.md` and the whole `tests/` directory **are** publicly readable. That is fine today (no
  secrets), but do not put credentials, internal hostnames, or personal data in either. See §6.

---

## 8. Testing

The suite is dependency-free and runs in a real browser or headlessly via jsdom in CI.

| Command | When |
|---|---|
| Open `tests/index.html` | Local, any change |
| `npm install --no-save jsdom@24 ; node tests/run.js` | CI / headless (requires Node) |

### What the suite covers

58 tests across validation, the contact form (validation gating, unconfigured guard, success,
failure, duplicate-submit), project filtering, theme toggle, mobile nav, footer year, and privacy
regressions.

### Rules

- **Every bug fix lands with a regression test** that fails before the fix. The submit-label bug was
  caught this way; keep the pattern.
- **Tests must be deterministic.** The suite was previously flaky because async work leaked between
  tests. The harness now drains pending work between tests and waits on the actual `fetch` promises
  (`whenFetchesSettle`) rather than guessing at timer ticks. Do not reintroduce fixed-delay waits.
- **Stub the network.** Use `H.stubFetch(...)`; the harness restores the real `fetch` after each test.
- **Do not weaken a test to make a run pass.** A failing test is a finding.
- **The suite does not test rendering.** Layout, spacing and colour contrast are not covered. After a
  CSS change, look at the page in a browser — the suite passing is not evidence the design is right.

### Known limits

- No visual regression testing.
- No cross-browser testing. CI runs jsdom, which is **not** a browser: it lacks layout, and several
  APIs are stubbed in `tests/run.js`. A jsdom pass does not prove browser behaviour.
- The counters, scroll reveal, and any animation are effectively untested (jsdom never fires
  `IntersectionObserver`).

---

## 9. Development Workflow

```text
1. Behavioural change? Write/update the spec first: specs/NNN-<slug>/spec.md, get it reviewed.
   Then plan.md, then tasks.md. Skip this only for trivial non-behavioural edits. See §13.
2. Edit index.html / styles.css / script.js (or tests) following the plan/tasks.
3. Run the suite: open tests/index.html  → expect 58 passed / 0 failed.
4. If CSS or layout changed, check the page in a browser (light AND dark theme).
5. Commit; push to main.
6. Confirm CI is green, and that Pages redeployed.
```

Definition of done:

1. The test suite passes locally (58/0) and in CI.
2. New behaviour has a test; fixed bugs have a regression test.
3. Every acceptance criterion in the spec is `Implemented` or `Verified`, with evidence in §8.
4. Both themes still work; reduced-motion path still respected.
5. No personal data (email/phone) added to the markup.
6. `.github/instructions.md` / `README.md` updated if commands, structure or behaviour changed.

---

## 10. Git Conventions

- Small, focused commits with imperative subjects (`Fix submit button label restore`).
- Commit bodies explain *why* when the change is not self-evident.
- Never commit `.env`, credentials, or scratch files. This repo is **public**.
- Do not commit editor/session artifacts: screenshots, temp scripts, or `tests/report.txt`
  (generated by CI, not source).

---

## 11. Anti-Patterns (do not do these)

- ❌ Adding a framework, bundler, or dependency to the site itself.
- ❌ Absolute asset paths (`/styles.css`) — they break the `/myportfolio/` subpath.
- ❌ Hard-coding a colour instead of using a theme token.
- ❌ Publishing an email address, phone number, or any credential in the markup.
- ❌ Reading the submit button label live from `textContent`.
- ❌ Fixed-delay waits in tests (`setTimeout(... , 500)`); wait on a real signal instead.
- ❌ Rewriting source files via PowerShell `Set-Content` (mangles UTF-8).
- ❌ Treating a green jsdom run as proof the page renders correctly.
- ❌ Shipping a behavioural change without updating its spec in `specs/` (§13).
- ❌ Weakening a test to make a run pass — a failing test is a finding.

---

## 12. Open Questions

- [x] Keep `instructions.md` off the published site — **done**: moved to `.github/instructions.md`,
      which Pages does not serve (dotfile directories are skipped). Re-verify with
      `curl -o /dev/null -w "%{http_code}" https://ponnarajeev.github.io/myportfolio/instructions.md`
      if it is ever moved back.
- [ ] Decide whether `README.md` and `tests/**` should stay publicly served. Both are live today; move
      them under a dotfile directory if that changes, and note that `tests/index.html` is the documented
      way to run the suite locally, so it would need its paths updated.
- [ ] Add a favicon (`favicon.ico` / SVG) — currently browsers request one and 404.
- [ ] Add Open Graph / `twitter:card` meta tags so the LinkedIn share preview looks intentional.
- [ ] Consider a visual smoke check (screenshot diff) — the current suite cannot catch layout breakage.
- [ ] Consider an HTML validation step (e.g. `html-validate`) in CI.
- [ ] Add `develop` to the CI workflow triggers — [`tests.yml`](workflows/tests.yml) currently runs
      only on `main`/PR-to-`main`, so spec/implementation drift on `develop` is invisible until the
      PR. (See §13.)

---

## 13. Spec-Driven Development

Behaviour is specified in `specs/` **before** it is implemented. The full convention lives in
[`specs/README.md`](../specs/README.md); this section is the summary.

**Three steps, three files, one directory per feature:**

```text
specs/NNN-<slug>/
├── spec.md   # what/why: requirements (FR/NFR) + testable acceptance criteria (AC) + traceability
├── plan.md   # how: approach, affected files, decisions, risks, test strategy
└── tasks.md  # order: checkable tasks, each referencing the requirements it advances
```

Run the matching prompts to produce the planning files, resolve the review findings, then implement
the tasks:
[`/specify`](prompts/specify.prompt.md) → `/app-plan` → `/app-tasks` → `/app-plan-review` →
`/app-review-fix` → `/app-implement`. The latter four are workspace skills for Copilot-harness slash
commands (plus the Local-harness prompt files); `/app-plan-review` reports findings and `/app-review-fix`
resolves them in the planning artifacts.
The templates in [`specs/templates/`](../specs/templates) can also be used directly.

**Rules**

- A **behavioural** change needs a spec. Trivial edits (copy, a colour token) do not. When unsure,
  write the spec.
- Ids are stable and never reused: `FR-`/`NFR-`/`AC-`/`T-`.
- Every acceptance criterion traces to a named test, or to a **manual check** for what the suite
  cannot cover (layout, both themes, reduced motion) — see §8.
- Ids alone are not a spec: keep the traceability table in `spec.md` §8 current.
- Never delete a requirement to make a change fit — mark it `Removed` and update the spec.
- The privacy rule (§6) is a non-functional requirement for every feature that touches markup.

**Worked example:** [`specs/001-contact-form/`](../specs/001-contact-form) retro-fits the contact
form and traces every criterion to a real test.

---

# Appendix A — Planned Agentic Workflow Application

> **Status: not implemented.** Nothing in this appendix exists in the repository yet. It records the
> intended conventions for a separate Python project so the guidance is not lost. **Do not apply
> these rules to the static site above.** If that project is started in this repo, move this appendix
> into its own `instructions.md` under the new project root.
**Intended stack:** Python 3.11+ · LangGraph · LangChain · Pydantic v2

## A.1 Overview

An agentic workflow application decomposes a user goal into steps, dispatches them to LLM-backed
agents and tools, manages shared state across the run, and recovers from partial failure. The unit of
work is a **graph of nodes** executed by LangGraph, with explicit state, deterministic control flow,
and observable transitions.

Principles: state is explicit; control flow is code, not vibes; every step is observable; tools are
contracts; fail loudly in development and gracefully in production.

## A.2 Architecture

```
   user goal ──▶ entry node (validate + normalize)
                        ▼
                 planner (goal → ordered task list)
                        ▼
                 router ──▶ conditional edge
                        ├──▶ agent (LLM) ◀──▶ tools (side effects)
                        └──▶ fallback / clarify
                        ▼
                 synthesizer (assemble final answer)
                        ▼
                 persistence (checkpoint + artifact write)
```

| Concept | Implementation | Note |
|---|---|---|
| Workflow | `StateGraph` in `graph/build.py` | One builder per workflow; never at import time |
| State | `TypedDict` / Pydantic in `graph/state.py` | Fields declare their own reducer where writes are concurrent |
| Node | `(state) -> dict` in `nodes/` | Returns only the keys it changes |
| Conditional edge | Function in `graph/routing.py` | Must be total — every return value maps to a declared edge |
| Tool | `@tool` callable in `tools/` | Typed args/return, documented failure modes |
| LLM client | `llm/factory.py` | Never instantiate clients inside node bodies |
| Prompt | Template in `prompts/` | No inline multi-line prompt strings in node code |

State rules: give the state a `messages` field only if the workflow is genuinely conversational; any
field written by concurrent branches **must** declare a reducer; track `run_id`/`thread_id`/`attempt`
in state; model partial progress explicitly.

## A.3 Repository Layout (planned)

```
src/<package>/
├── graph/{state.py,build.py,routing.py}
├── nodes/            # one module per node
├── tools/            # tool implementations
├── llm/factory.py    # client construction
├── prompts/          # prompt templates
├── config.py         # typed settings, validated at startup
├── observability.py  # logging + tracing setup
└── cli.py
tests/{unit,integration,evals}/
docs/{adr,runbooks}/
```

## A.4 Configuration

All configuration is read through the typed settings object in `config.py` — no scattered
`os.environ` reads in nodes or tools. Validate once at startup and fail fast with an actionable
message. `.env` is gitignored; `.env.example` lists every variable with a safe placeholder.

## A.5 Conventions

- Python 3.11+, modern typing, type hints mandatory, `mypy` in CI, `ruff` for lint/format.
- Prefer dataclasses/Pydantic over loose dicts at module boundaries. No mutable default args, no bare
  `except`.
- Nodes may be sync or async but be consistent per workflow; never block in an async node; every
  outbound call needs a timeout.
- Prompts live in `prompts/` as named templates; request structured output via a Pydantic schema
  rather than parsing free text with regex.

### Tool contracts

Before adding a tool, document: **contract** (typed params/return), **side effects** (read-only,
mutating, externally visible), **idempotency** (safe to retry? what makes it repeat-safe),
**failure modes** (what it raises, may the agent retry), **cost/latency**. Tools validate their own
inputs, never leak credentials or stack traces, and a side-effecting tool must be explicitly
idempotent or explicitly single-attempt.

## A.6 Reliability, Safety, Cost

- Enforce `MAX_STEPS` and `MAX_COST_USD`; a run exceeding either terminates with a clear reason.
- Validate model-produced structured output against its schema before use.
- Treat model output as untrusted when it reaches a tool, shell, query, or user.
- Human-in-the-loop checkpoints are required for any irreversible or externally visible action.
- Classify errors: **transient** (retry with backoff), **permanent** (fail the step), **policy**
  (stop the run). Do not retry what cannot succeed. Every run terminates in exactly one of
  `succeeded`, `failed`, `needs_input`, `budget_exceeded`.

## A.7 Observability

Every node emits `run_id`, `thread_id`, `node`, `attempt`, `duration_ms`, outcome, and token usage
where available. Traces are structured JSON, never `print()`. Redact secrets and personal data before
they reach a trace sink. A failed run must be reconstructable from its trace alone.

## A.8 Testing & Evaluation

| Layer | Scope | Rules |
|---|---|---|
| Unit | Pure helpers, routing, reducers, validators | No network; fast and deterministic |
| Integration | Graph wiring with **fake/stub models** | Assert the path taken and resulting state, not prose |
| Evaluation | Behavioural quality on a fixed dataset | Run on model or prompt change; record scores over time |

No test may hit a live paid API in CI. Snapshot tests on free-text LLM output are forbidden — assert
on structure, routing and invariants. Every bug fix lands with a regression test. A prompt change
without an eval run is incomplete.

## A.9 Commands (once implemented)

```bash
ruff format .            # format
ruff check . --fix       # lint
mypy src                 # type check
pytest tests/unit -q     # fast feedback
pytest tests/integration -q
pytest tests/evals -q    # on prompt or routing changes
```

## A.10 Anti-Patterns

- ❌ Building the graph or instantiating model clients at import time.
- ❌ Workflow state in module-level globals, or relying on chat history as state.
- ❌ Inline prompt strings buried in node bodies.
- ❌ Unbounded retries, loops, or token budgets.
- ❌ Parsing structured model output with regex instead of a schema.
- ❌ Swallowing exceptions to make a run "succeed".
- ❌ Adding a side-effecting tool without documenting idempotency.
