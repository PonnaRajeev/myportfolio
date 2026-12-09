---
name: app-review-fix
description: Resolve app-plan-review findings by editing a spec's SDD artifacts (spec.md, plan.md, tasks.md) so scope, ids, and traceability stay intact. Use after /app-plan-review and before /app-implement, when review findings need to be fixed.
disable-model-invocation: true
---

# App Review Fix

Take the findings produced by `/app-plan-review` for a spec id and **apply the corrections** to that
spec's SDD artifacts. This is the resolution step between review and implementation:

```
/specify ─▶ /app-plan ─▶ /app-tasks ─▶ /app-plan-review ─▶ /app-review-fix ─▶ /app-implement ─▶ verify
```

`/app-plan-review` reports; this step fixes. It edits the planning artifacts only — never the
implementation code, the tests, or the deployed configuration.

## Input

A spec id (for example `002-azure-static-web-apps`), or explicit file paths. If no input is given,
ask which spec to fix.

The findings come from one of:

1. the request text (findings pasted inline), or
2. a findings file named in the request, or
3. nothing — in which case run the `/app-plan-review` checks yourself first and use those findings.

## Read first

1. [`specs/README.md`](../../../specs/README.md) — the convention, ids, and traceability rules.
2. [`specs/templates/`](../../../specs/templates) — `spec.md`, `plan.md`, `tasks.md` structure.
3. The target `specs/NNN-<slug>/spec.md`, `plan.md`, and `tasks.md`.
4. [`specs/001-contact-form/`](../../../specs/001-contact-form) — the worked example.
5. [`.github/instructions.md`](../../instructions.md) — stack, constraints, definition of done.
6. [`skills/app-plan-review/SKILL.md`](../app-plan-review/SKILL.md) — the finding taxonomy to mirror.

## Procedure

1. **Collect the findings.** If they are not already supplied, derive them with the app-plan-review
   checks (scope, traceability, ordering, tests/manual checks, risks, evidence).
2. **Triage every finding** and record a decision for each: `Accepted`, `Partially accepted`, or
   `Declined` — always with a one-line reason. A `Declined` finding must cite why (for example
   "out of scope per spec §3", "already covered by AC-00N").
3. **Map each accepted finding to the artifact(s)** it changes: `spec.md` (a requirement, an
   acceptance criterion, the traceability table, status), `plan.md` (approach, affected files,
   decisions, risks, test strategy), and/or `tasks.md` (add, reorder, retitle, re-`refs`).
4. **Apply the minimal edit** that resolves the finding. Prefer the smallest change that removes the
   ambiguity; do not rewrite unrelated text.
5. **Preserve ids.** Never renumber or reuse `FR-`/`NFR-`/`AC-`/`T-` ids. Add new ids for genuinely
   new items; mark a superseded item `Removed` rather than deleting it.
6. **Re-verify consistency** after editing (see checklist below). Traceability is authoritative:
   every `AC-NNN` must be referenced by at least one requirement row, and every requirement must
   reach at least one criterion.
7. **Report** using the structure below, then hand back to `/app-implement`.

## Guardrails

- **Do not touch implementation.** `index.html`, `styles.css`, `script.js`, `404.html`, `tests/**`,
  and workflow/infra files are `/app-implement`'s job. Only update a doc named by the plan
  (`README.md`, `.github/instructions.md`) when a finding explicitly asks for it.
- **Do not invent requirements.** If a finding needs a product, scope, security, or externally
  visible decision the reviewer cannot make, add it to the spec's **Open questions** with an owner
  and surface it — do not choose silently.
- **Do not silently widen or narrow scope.** If a fix must change scope, change the spec explicitly
  (goal, requirement, or non-goal) and say so in the report.
- **Keep evidence honest.** Never mark a criterion `Verified`; that requires observed evidence and
  happens during implementation/verification. Leave acceptance statuses `Pending` unless a fix
  legitimately moves them to `Implemented`.
- **No secrets or personal data.** Do not introduce a credential, subscription/tenant/client id,
  email address, or phone number into any artifact.
- **Keep the no-build, no-dependency model.** Do not add a framework, bundler, or package.

## Consistency checklist (run after editing)

- [ ] Every accepted finding is resolved, or explicitly recorded as deferred/declined with a reason.
- [ ] Every `AC-NNN` has a requirement row and an evidence entry (test or manual check).
- [ ] Every `FR-NNN`/`NFR-NNN` appears in the traceability table at least once.
- [ ] Every `refs` in `tasks.md` resolves to a real `FR-`/`NFR-`/`AC-` id, and the referenced
      criterion is actually produced by that task.
- [ ] No id was renumbered, reused, or deleted; superseded items are `Removed`.
- [ ] `tasks.md` still contains the closing tasks (tests, run the suite, manual checks, spec status,
      docs) and an execution order is expressed.
- [ ] `spec.md`, `plan.md`, and `tasks.md` agree on status and scope.
- [ ] No secret, credential, or personal data was added.

## Report format

```markdown
## Review fixes for <spec id>

Findings supplied: <source — inline / file / generated>

| # | Finding (short) | Severity | Decision | Artifacts changed | Resolution |
|---|---|---|---|---|---|
| 1 | <what> | High | Accepted | `spec.md` §5, `tasks.md` T-006 | <what changed> |
| 2 | <what> | Low | Declined | — | <why> |

### Deferred / owner decisions
<Each item added to Open questions, with its owner>

### Verification
<The consistency checklist result and any command you ran; note what you did not run>

### Next step
Run `/app-implement <spec id>` once the findings are resolved and (if any) the open questions are answered.
```

## Notes for this repository

- The planning artifacts are Markdown; there is no lint/build step for them. Validate by inspection
  (and, if a change touched a `.json`/`.yml` the plan names, that is `/app-implement`'s concern).
- `specs/001-contact-form/` shows the intended granularity: one traceability row per requirement,
  each criterion named to a real test or a documented manual check.
- This skill is read-write by design; `/app-plan-review` stays read-only. Keep the separation.
