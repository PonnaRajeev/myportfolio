# Contact form — Tasks

| Field | Value |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Plan | [`plan.md`](plan.md) |
| Updated | 2026-12-08 |

> Retro-fitted: these tasks are already complete. They are recorded so the traceability convention
> has a concrete example.

## Tasks

- [x] **T-001** Add the contact form markup with fields, error elements, and the status region —
      refs `FR-003`, `NFR-001`
- [x] **T-002** Implement `validateField` for name/email/message, excluding the honeypot —
      refs `FR-002`, `FR-004`
- [x] **T-003** Implement `setFieldError` (`aria-invalid` + `role="alert"` error) and clear-on-valid —
      refs `FR-003`, `FR-005`
- [x] **T-004** Implement the submit handler: gating, placeholder guard, `FormData` POST with
      `Accept: application/json` — refs `FR-001`, `FR-006`, `FR-007`
- [x] **T-005** Handle success (clear + announce + restore) and failure (contact-free error),
      including the `data-submitting` duplicate guard and resting-label capture —
      refs `FR-008`, `FR-009`, `FR-010`
- [x] **T-006** Add tests: validation rules, error contract, submit gating, payload, success,
      failure, duplicate/overlap, honeypot, privacy — refs `AC-001`..`AC-010`
- [x] **T-007** Run the suite — 58 passed / 0 failed
- [x] **T-008** Manual check: form layout and focus rings in both themes
- [x] **T-009** Update spec §7/§8 tables to `Verified`
- [x] **T-010** Document the form and privacy rules in `README.md` and `.github/instructions.md` §6

## Completion checklist

- [x] Every acceptance criterion in `spec.md` is `Verified`.
- [x] Every non-manual criterion has a named test.
- [x] Both themes still work; reduced-motion path respected.
- [x] No personal data (email/phone) added to the markup.
- [x] CI is green.
