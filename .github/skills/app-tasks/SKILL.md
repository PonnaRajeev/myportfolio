---
name: app-tasks
description: Create ordered, traceable implementation tasks from an SDD spec and approved plan.
disable-model-invocation: true
---

# App Tasks

Create `tasks.md` only for the supplied spec. Do not implement the tasks unless the user explicitly
asks to implement. If the user does not provide a spec id, ask which spec to break down.

## Read first

1. [`specs/README.md`](../../../specs/README.md) and
   [`specs/templates/tasks.md`](../../../specs/templates/tasks.md).
2. The target `spec.md` and `plan.md`.
3. [`specs/001-contact-form/tasks.md`](../../../specs/001-contact-form/tasks.md) as a worked example.

## Produce the task list

Create or update `specs/NNN-<slug>/tasks.md` from the template. Break the plan into small, ordered,
actionable tasks. Every task must reference the requirements and acceptance criteria it advances,
for example `refs FR-001, AC-001`.

Include closing tasks for:

- Focused tests for behavior the existing suite can verify.
- Running the documented test suite and recording the exact result.
- Manual checks for criteria the suite cannot cover.
- Updating acceptance statuses and traceability only when supported by observed evidence.
- Updating directly related documentation when structure or commands change.

Keep the completion checklist. Do not create tasks that broaden the approved spec or imply an
acceptance criterion is verified before evidence exists. No new dependency, framework, or build
step; preserve the repository's privacy rules and prefer `textContent` for user-derived content.

Summarize the task list and call out any unresolved questions after writing the file.
