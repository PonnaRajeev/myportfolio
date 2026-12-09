---
name: app-plan
description: Create or update an SDD implementation plan from an approved repository spec.
disable-model-invocation: true
---

# App Plan

Create `plan.md` only for the supplied spec. Do not modify implementation code, tests, or the spec.
If the user does not provide a spec id, ask which spec to plan.

## Read first

1. [`specs/README.md`](../../../specs/README.md) and
   [`specs/templates/plan.md`](../../../specs/templates/plan.md).
2. The target `specs/NNN-<slug>/spec.md`.
3. [`specs/001-contact-form/plan.md`](../../../specs/001-contact-form/plan.md) as a worked example.
4. The code and tests the feature touches; read them rather than guessing.

## Produce the plan

Create or update `specs/NNN-<slug>/plan.md` using the template. Include:

- Technical context and every affected file.
- An implementation approach consistent with the repository's existing patterns.
- Decisions and alternatives considered, with reasons.
- Risks and mitigations, including relevant deployment paths, accessibility, privacy, and security.
- A test strategy mapping acceptance criteria to automated tests or documented manual checks.

Do not silently expand or narrow the spec. If the plan requires a scope change or a decision the
spec owner has not made, record the open question and ask the owner to resolve it before
implementation. Do not add a framework, bundler, dependency, or build step unless the approved spec
explicitly requires one.

Summarize the plan and identify any unresolved questions after writing the file.
