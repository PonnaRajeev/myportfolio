---
name: "app-plan"
description: "Use after a spec exists to record the technical approach, affected files, decisions and risks in plan.md. Spec-driven development step 2 of 3."
argumentHint: "[spec id, e.g. 002-project-filtering]"
---

# Plan — record how the spec will be satisfied

Produce **`plan.md` only** for the named spec — do not modify implementation code, tests, or the
spec itself.

## Input

Spec: `{{input}}`

## Read first

1. [`specs/README.md`](../../specs/README.md) and [`specs/templates/plan.md`](../../specs/templates/plan.md).
2. The target `specs/NNN-<slug>/spec.md`.
3. [`specs/001-contact-form/plan.md`](../../specs/001-contact-form/plan.md) — the worked example.
4. The code and tests the feature touches — read them, do not guess.

## Steps

1. Write `specs/NNN-<slug>/plan.md` from the template.
2. State the technical context and every affected file (`index.html`, `styles.css`, `script.js`,
   `tests/*`, docs).
3. Describe the approach in prose. Keep the repository's model: behaviour state lives in the DOM
   (`data-*` attributes, classes, `aria-*`), not in a state module.
4. Record decisions and the alternatives you rejected, with the reason.
5. List risks and their mitigations — especially the recurring ones for this repo: the
   `/myportfolio/` subpath, the two themes, `prefers-reduced-motion`, and the privacy rule.
6. Give the test strategy: which acceptance criteria a test will cover and where; which need a
   manual check.

## Constraints

- The plan must not silently widen or narrow the spec. If it must, say so under "Open questions" and
  put the change back through `/specify`.
- Do not add a framework, bundler, or dependency — see
  [`.github/instructions.md`](../../.github/instructions.md) §11.
- Output the file, then a short summary and any questions for the spec owner.
