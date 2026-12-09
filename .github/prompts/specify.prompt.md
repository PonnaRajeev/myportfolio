---
name: "specify"
description: "Use to turn a feature idea or change request into a spec.md with requirements and testable acceptance criteria, before any code is written. Spec-driven development step 1 of 3."
argumentHint: "[short feature name or description]"
---

# Specify — write the spec before the code

Turn the request below into a specification for this repository. Produce **`spec.md` only** — do not
write or modify implementation code, tests, or plans.

## Input

Feature / change: `{{input}}`

## Read first

1. [`specs/README.md`](../../specs/README.md) — the convention, ids, and traceability rules.
2. [`specs/templates/spec.md`](../../specs/templates/spec.md) — the exact structure to fill in.
3. [`specs/001-contact-form/spec.md`](../../specs/001-contact-form/spec.md) — the worked example.
4. [`.github/instructions.md`](../../.github/instructions.md) — stack, constraints, definition of done.

## Steps

1. Pick the next free spec id: scan `specs/` for existing `NNN-<slug>` directories and use the next
   number. Create `specs/NNN-<slug>/` and write `spec.md` from the template.
2. Write in plain language: summary, goals, non-goals, user stories.
3. Express requirements as `FR-NNN` / `NFR-NNN`. Use EARS form (`When <trigger>, the system shall
   <response>`) and deliberate MUST / SHOULD / MAY.
4. Write **testable** acceptance criteria as `AC-NNN` in Given / When / Then form.
5. Fill the traceability table. For each criterion name either a real test
   (`tests/<file>.test.js` :: the `it("...")` string) or a **manual check** for things the suite
   cannot cover (layout, both themes, reduced motion). It is fine to leave evidence as `TBD` for a
   not-yet-written feature — say so explicitly.
6. List edge cases and open questions.

## Constraints

- No speculative technologies: this is a static, no-build, dependency-free site. See
  [`.github/instructions.md`](../../.github/instructions.md) §1.
- Respect the hard privacy rule: no email address or phone number is ever introduced.
- Do not invent behaviour that already exists in `script.js`; check first, and if a spec already
  covers the area, extend that spec instead of creating a new one.
- Output the file, then a short summary of what you decided and what remains open.
