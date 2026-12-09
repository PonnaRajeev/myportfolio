# Specs — Spec-Driven Development

This directory holds the specifications for the portfolio. Behaviour is **specified here first**,
then implemented in `index.html` / `styles.css` / `script.js`, then verified by the suite in
[tests/](../tests). A change that alters user-visible behaviour is not finished until its spec
reflects it.

> **Publication note.** GitHub Pages serves the repository root and skips dotfile directories, so
> this `specs/` directory **is publicly readable** at
> `https://ponnarajeev.github.io/myportfolio/specs/` — exactly like [README.md](../README.md) and
> [tests/](../tests). That is fine for requirement text. If a spec ever needs to record something
> that must not be public, move that spec under `.github/` instead (Pages never serves it). See
> [§7 of the working instructions](../.github/instructions.md).

---

## 1. Why

The project has no build step and no framework, but it does have 58 tests that already encode the
real behaviour contract. Specs make that contract **explicit, reviewable, and traceable**:

- Reviewers can agree on *what* should happen before code is written.
- Tests get a reason to exist beyond "it passes".
- A future contributor can see why the form behaves the way it does without reverse-engineering
  `script.js`.

## 2. Layout

```
specs/
├── README.md                 # This file — the convention
├── templates/
│   ├── spec.md               # Requirements + acceptance criteria
│   ├── plan.md               # Technical approach
│   └── tasks.md              # Ordered work + traceability
└── NNN-<slug>/               # One directory per feature / significant change
    ├── spec.md
    ├── plan.md
    └── tasks.md
```

`NNN` is a zero-padded, monotonically increasing number (`001`, `002`, ...). The `slug` is a short
kebab-case name for the feature (`contact-form`, `project-filtering`). Create the directory when the
feature is proposed; never renumber or reuse an id after it is referenced.

## 3. Workflow

```
idea ──▶ /specify ──▶ spec.md ──▶ /app-plan ──▶ plan.md ──▶ /app-tasks ──▶ tasks.md ──▶ /app-plan-review ──▶ /app-review-fix ──▶ /app-implement ──▶ verify
         (what/why)             (how)                (order)                    (quality gate)      (resolve findings)    (code)          (tests)
```

1. **Specify** — run the [`/specify`](../.github/prompts/specify.prompt.md) prompt (or copy
   [templates/spec.md](templates/spec.md)) to capture goals, requirements and acceptance criteria.
   Get the spec reviewed before writing code.
2. **Plan** — run the `/app-plan` workspace skill (or copy
   [templates/plan.md](templates/plan.md)) to record the technical approach and the files affected.
3. **Tasks** — run the `/app-tasks` workspace skill (or copy
   [templates/tasks.md](templates/tasks.md)) to break the plan into ordered, traceable work items.
4. **Plan review** — run the `/app-plan-review` workspace skill with the spec id.
   It reviews the spec, plan, and tasks without editing them and reports actionable findings.
5. **Resolve review findings** — run the `/app-review-fix` workspace skill with the spec id. It
   triages the findings and edits the spec, plan, and tasks to fix them, preserving ids, scope, and
   traceability. It does not touch implementation code. Record any owner decision as an open question.
6. **Implement** — run the `/app-implement` workspace skill with the spec id to
   execute the ordered tasks, update their checkboxes, and keep acceptance-criterion statuses
   evidence-based.
7. **Verify** — run the suite per [§8 of the working instructions](../.github/instructions.md) and
   update the status of each acceptance criterion in `spec.md` to `Verified` with evidence.

Small changes (a copy tweak, a colour token) do not need a spec. **Behavioural changes do.** When in
doubt, write the spec — it is cheap and it is the point of the process.

The `.prompt.md` counterparts are retained for Local-harness users; use the workspace skills for
Copilot-harness slash commands.

## 4. Requirement and criterion ids

| Prefix | Meaning | Example |
|---|---|---|
| `FR-NNN` | Functional requirement | `FR-003` |
| `NFR-NNN` | Non-functional requirement | `NFR-001` |
| `AC-NNN` | Acceptance criterion (testable) | `AC-004` |
| `T-NNN` | Task | `T-002` |

Ids are **stable and never reused**. A removed requirement is marked `Removed`, not deleted, so old
references still resolve.

## 5. Traceability

Every acceptance criterion must trace to something that proves it:

- a **test** in `tests/` (preferred — name the test file and the `it("...")` string), or
- a **documented manual check** (for example "layout in both themes", which the suite cannot cover).

The reverse should also hold: goal-directed tests should reference the requirement they verify. The
`spec.md` Traceability table is the single place that maps criteria to evidence.

Statuses used in `spec.md`: `Draft`, `Approved`, `Implemented`, `Verified`, `Removed`.

## 6. Relationship to tests

Specs describe intent; tests prove it. Neither replaces the other.

- A **failing test is a finding**, not a spec to rewrite — see
  [§8 of the working instructions](../.github/instructions.md).
- The suite does **not** test layout, spacing, colour contrast, cross-browser behaviour, or
  animation. If a criterion depends on those, record it as a manual check, not a test.
- Some invariants (the privacy guards) are asserted by `tests/app-misc.test.js` on purpose. If you
  change the markup in a way that trips them, the spec says whether the change is intended.

## 7. Naming a feature directory

- One directory per feature or significant change, not per file.
- Prefer a noun phrase describing user-visible behaviour: `contact-form`, `project-filtering`,
  `theme-toggle`.
- Use `chore-` / `fix-` prefixes only when the change genuinely has no user-facing behaviour.

---

## Worked example

[`specs/001-contact-form/`](001-contact-form/) is a retro-fitted spec for the existing contact form,
traced line-by-line to the tests that already cover it. Use it as the reference for tone and depth.
