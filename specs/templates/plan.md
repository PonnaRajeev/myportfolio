# <Feature title> — Plan

<!--
  Template: specs/templates/plan.md
  Copy this into specs/NNN-<slug>/plan.md. It records HOW the spec will be satisfied.
  The plan must not silently narrow or expand the spec; if it does, change the spec first.
-->

| Field | Value |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Status | `Draft` \| `Approved` \| `Implemented` |
| Updated | <YYYY-MM-DD> |

## 1. Technical context

- Stack and constraints that apply (static HTML/CSS/JS, no build step, subpath hosting, both themes).
- The parts of the existing code this touches.

## 2. Affected files

| File | Change |
|---|---|
| `index.html` | <markup added/changed> |
| `styles.css` | <tokens/components> |
| `script.js` | <behaviour> |
| `tests/<file>.test.js` | <tests added/updated> |

## 3. Approach

Explain the implementation in prose. Note where behaviour is driven by DOM state
(`data-*` attributes, classes) rather than a state module, and how that stays true.

## 4. Decisions and alternatives

| Decision | Alternatives considered | Why this one |
|---|---|---|
| ... | ... | ... |

Record anything a future reader would otherwise re-litigate.

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| <e.g. breaks the `/myportfolio/` subpath, or one theme> | <how it is prevented/checked> |

## 6. Test strategy

- Which acceptance criteria are covered by automated tests, and where.
- Which criteria can only be checked manually (layout, both themes, reduced motion).
- Any new test fixtures needed in `tests/fixtures/`.
