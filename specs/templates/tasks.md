# <Feature title> — Tasks

<!--
  Template: specs/templates/tasks.md
  Copy this into specs/NNN-<slug>/tasks.md. Ordered, checkable work items.
  Every task references the requirement(s) it advances and the verification it produces.
-->

| Field | Value |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Plan | [`plan.md`](plan.md) |
| Updated | <YYYY-MM-DD> |

## Tasks

- [ ] **T-001** <task description> — refs `FR-001`, `AC-001`
- [ ] **T-002** <task description> — refs `FR-002`, `AC-002`
- [ ] **T-003** Add/update tests for `AC-001`..`AC-00N`
- [ ] **T-004** Run the suite ([§8 of the working instructions](../../.github/instructions.md)) and
      confirm N passed / 0 failed
- [ ] **T-005** Manual check: <layout / both themes / reduced motion>
- [ ] **T-006** Update spec status and §7/§8 tables to `Verified`
- [ ] **T-007** Update `README.md` / `.github/instructions.md` if structure or commands changed

## Completion checklist

- [ ] Every acceptance criterion in `spec.md` is `Implemented` or `Verified`.
- [ ] Every non-manual criterion has a named test.
- [ ] Both themes still work; reduced-motion path respected.
- [ ] No personal data (email/phone) added to the markup.
- [ ] CI is green.
