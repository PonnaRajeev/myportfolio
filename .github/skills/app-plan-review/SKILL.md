---
name: app-plan-review
description: Review SDD specifications, plans, and task lists for completeness, traceability, and consistency. Use before implementation to catch scope, traceability, and evidence gaps; read-only.
disable-model-invocation: true
---

# App Plan Review

Review the SDD artifacts for the spec id or file paths supplied by the user. If no input is
provided, ask which spec to review.

For a spec id such as `002-azure-static-web-apps`, inspect the matching `spec.md`, `plan.md`, and
`tasks.md` under `specs/`.

Check that:

- The plan and tasks satisfy the spec without silently changing its scope or decisions.
- Requirements, acceptance criteria, traceability, and task references are consistent and complete.
- Tasks are ordered and actionable, with appropriate automated tests, manual checks, and
  documentation updates.
- Risks, unresolved questions, security constraints, and owner-operated prerequisites are clearly
  identified.
- Acceptance status and verification claims are supported by evidence.

Report only actionable findings. For each finding, include severity, file and line, the issue, its
impact, and a suggested correction. Report missing artifacts or unverifiable claims explicitly.
If there are no findings, say so and note any limits of the review.

This is a read-only review: do not edit files or run terminal commands.
