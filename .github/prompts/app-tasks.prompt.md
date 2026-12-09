---
name: "app-tasks"
description: "Use after the plan to break the work into ordered, traceable tasks in tasks.md, then implement in that order. Spec-driven development step 3 of 3."
argumentHint: "[spec id, e.g. 002-project-filtering]"
---

# Tasks — ordered, traceable work items

Produce **`tasks.md` only** unless asked to implement. When asked to implement, follow the tasks in
order and update their checkboxes as you go.

## Input

Spec: `{{input}}`

## Read first

1. [`specs/README.md`](../../specs/README.md) and [`specs/templates/tasks.md`](../../specs/templates/tasks.md).
2. The target `specs/NNN-<slug>/spec.md` and `plan.md`.
3. [`specs/001-contact-form/tasks.md`](../../specs/001-contact-form/tasks.md) — the worked example.

## Steps

1. Write `specs/NNN-<slug>/tasks.md` from the template.
2. Break the plan into small, ordered tasks. Each task references the requirement(s) and acceptance
   criteria it advances (`refs FR-00N, AC-00N`).
3. Always include the closing tasks: add/update tests, run the suite, the manual check for anything
   the suite cannot cover, update the spec status, and update docs if structure/commands changed.
4. Keep the completion checklist.

## If implementing

- Work the tasks in order; tick each one as it is done.
- **Every bug fix lands with a regression test** that fails before the fix (working instructions §8).
- Do not weaken a test to make a run pass — a failing test is a finding.
- Run the suite the repository way: open `tests/index.html`, or
  `npm install --no-save jsdom@24 ; node tests/run.js`. Expect 58 passed / 0 failed for the current
  suite; update this number in the docs if the suite grows.
- After a CSS or layout change, look at the page in a browser in **both** themes.
- Mark each `AC-NNN` `Implemented` or `Verified` in `spec.md` and record the evidence.

## Constraints

- No new dependency, framework, or build step.
- No email address or phone number in the markup.
- Prefer `textContent` over `innerHTML` for anything derived from user input.
