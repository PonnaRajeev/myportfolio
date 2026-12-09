# <Feature title>

<!--
  Template: specs/templates/spec.md
  Copy this into specs/NNN-<slug>/spec.md and fill it in. Delete the guidance comments.
  Keep the metadata block. Ids (FR/NFR/AC) are stable and never reused.
-->

| Field | Value |
|---|---|
| Spec id | `NNN-<slug>` |
| Status | `Draft` \| `Approved` \| `Implemented` \| `Verified` |
| Owner | <name> |
| Created | <YYYY-MM-DD> |
| Updated | <YYYY-MM-DD> |

## 1. Summary

One short paragraph: what this change is, in plain language, and why it matters.

## 2. Goals

- <Outcome the feature must achieve.>
- <Another.>

## 3. Non-goals

- <Explicitly out of scope, so reviewers do not expect it.>

## 4. User stories

| Id | As a... | I want... | So that... |
|---|---|---|---|
| US-001 | visitor | ... | ... |

## 5. Functional requirements

| Id | Requirement | Priority |
|---|---|---|
| FR-001 | The system MUST ... | Must |
| FR-002 | The system SHOULD ... | Should |

Write requirements in **EARS** form where it helps: `When <trigger>, the system shall <response>`.
Use MUST / SHOULD / MAY deliberately.

## 6. Non-functional requirements

| Id | Requirement |
|---|---|
| NFR-001 | <Accessibility / performance / determinism / privacy constraint.> |

## 7. Acceptance criteria

Each criterion must be **testable** and traceable (see the table in §8). Status is one of
`Pending`, `Implemented`, `Verified`, `Removed`.

| Id | Given | When | Then | Status |
|---|---|---|---|---|
| AC-001 | <precondition> | <action> | <observable result> | Pending |

## 8. Traceability

| Requirement | Acceptance criteria | Evidence (test file :: test name, or manual check) |
|---|---|---|
| FR-001 | AC-001 | `tests/<file>.test.js` :: `<it("...")>` |
| NFR-001 | AC-00N | Manual: <what to check and where> |

## 9. Edge cases

- <Boundary, empty, duplicate, failure, and overlap cases.>

## 10. Open questions

- [ ] <Unresolved decision, with who owns it.>
