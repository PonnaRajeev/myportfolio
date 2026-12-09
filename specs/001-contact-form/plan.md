# Contact form — Plan

| Field | Value |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Status | `Implemented` |
| Updated | 2026-12-08 |

> Retro-fitted plan describing the approach the existing implementation already takes.

## 1. Technical context

- Static site, no build step, no dependencies; the contact feature is one of six independent
  features inside the single `script.js` IIFE.
- Deployed from a subpath (`/myportfolio/`), so all paths are relative.
- Formspree rejects `file://` origins, so the form only works over `https://` or a local server.
- Behaviour state lives in the DOM (`aria-invalid`, `data-submitting`, element values), not in a
  state module — tests therefore drive real DOM events.

## 2. Affected files

| File | Change |
|---|---|
| `index.html` | Contact form markup: fields, error elements, `role="alert"` region, honeypot, status `aria-live` region |
| `script.js` | Contact feature: `validateField`, `setFieldError`, submit handler, `fetch` POST, button-label handling |
| `tests/validate-field.test.js` | Field-validation rules and the honeypot exclusion |
| `tests/set-field-error.test.js` | The `aria-invalid` + `role="alert"` DOM contract |
| `tests/contact-form.test.js` | Submit gating, payload, success, failure, duplicate-submit |

## 3. Approach

A submit handler prevents the default action, runs `validateField` over the three real fields
(excluding the honeypot), and marks each invalid field with `setFieldError`. If any field is
invalid, or the action still holds the placeholder, it returns without a request — preserving the
typed input. Otherwise it sets `data-submitting`, swaps the button label (capturing the resting
label once into `data-resting-label`), POSTs `FormData` with `Accept: application/json`, and on
resolution either clears the fields and announces success, or shows a contact-free error. In all
paths the button is restored and `data-submitting` cleared.

## 4. Decisions and alternatives

| Decision | Alternatives considered | Why this one |
|---|---|---|
| DOM as state | an explicit JS state object | the site has no state module; DOM attributes keep behaviour and markup in sync and are directly observable by tests |
| Capture resting label once into `data-resting-label` | read `textContent` at restore time | reading it live reintroduced a bug where overlapping submits left `"Sending…"` permanently |
| Honeypot excluded from validation | validate every field | the honeypot is a bot trap; validating it would flag legitimate visitors |
| `FormData` + `Accept: application/json` | URL-encoded body | Formspree's AJAX mode expects this and returns JSON we can branch on |

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| An overlapping submit restores the wrong label | `data-submitting` guard + single `data-resting-label` capture; regression test "restores the resting label even when submissions overlap" |
| A failure message leaks contact details | failure copy contains no email/phone; `tests/contact-form.test.js` "never leaks an email address in the failure message" and the privacy guards in `app-misc.test.js` |
| Flaky async tests | wait on real promises via `whenFetchesSettle`; no fixed delays |
| Form breaks the subpath | relative paths only, per working instructions §4 |

## 6. Test strategy

- **Automated:** FR-001 … FR-010 via `contact-form`, `validate-field`, `set-field-error`, and the
  privacy guards in `app-misc`. The network is stubbed with `H.stubFetch`; the harness restores the
  real `fetch` after each test.
- **Manual:** the visual form layout, focus rings, and the two themes — the suite does not test
  rendering.
- **Fixtures:** `tests/fixtures/dom-fixture.js` provides the form DOM; no new fixture was needed.
