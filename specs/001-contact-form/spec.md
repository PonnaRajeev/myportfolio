# Contact form

| Field | Value |
|---|---|
| Spec id | `001-contact-form` |
| Status | `Verified` |
| Owner | Rajeev Ponna |
| Created | 2026-12-08 |
| Updated | 2026-12-08 |

> Retro-fitted spec. It documents behaviour that **already exists** and is already covered by
> [`tests/contact-form.test.js`](../../tests/contact-form.test.js) and
> [`tests/validate-field.test.js`](../../tests/validate-field.test.js). It is the reference example
> for the convention; do not treat it as new work.

## 1. Summary

The contact section lets a visitor send a message to Rajeev without publishing an email address.
Input is validated in the browser, then POSTed to a third-party form endpoint (Formspree) as an
AJAX request. The visitor never leaves the page, and no contact details are ever exposed in the
markup or in any failure message.

## 2. Goals

- Give visitors a working contact route without publishing personal contact details.
- Reject invalid input before any network request is made.
- Survive a failed request gracefully, always returning the form to a usable state.

## 3. Non-goals

- No server-side component; delivery is delegated to Formspree.
- No CAPTCHA. Spam is mitigated by a hidden honeypot field only.
- No email address is displayed, logged, or returned in messages.

## 4. User stories

| Id | As a... | I want... | So that... |
|---|---|---|---|
| US-001 | visitor | to send a message from the page | I can make contact without a mail client |
| US-002 | visitor | to be told what is wrong with my input | I can correct it and resubmit |
| US-003 | site owner | to keep my email private | the public repo cannot be scraped for it |

## 5. Functional requirements

| Id | Requirement | Priority |
|---|---|---|
| FR-001 | When the form is submitted, the system MUST validate `name`, `email` and `message` and MUST NOT send a request if any is invalid. | Must |
| FR-002 | The system MUST reject an empty/whitespace name, a name under 2 characters, an email without a valid shape, an empty/whitespace message, and a message under 10 characters. | Must |
| FR-003 | When a field is invalid, the system MUST mark it `aria-invalid="true"`, show its error element, and keep that error element wired with `role="alert"`. | Must |
| FR-004 | The system MUST exclude the honeypot field (`#_gotcha`) from validation and from the visible error contract. | Must |
| FR-005 | When a field that was marked invalid becomes valid, the system MUST clear its error. | Should |
| FR-006 | If the form action still holds the placeholder, the system MUST refuse to submit and MUST preserve the typed message. | Must |
| FR-007 | On a valid submit, the system MUST POST the payload as `FormData` to the configured endpoint and MUST request a JSON response via the `Accept` header. | Must |
| FR-008 | On success, the system MUST announce success, clear the fields, and restore the submit button to its resting label. | Must |
| FR-009 | On a non-ok response or a network rejection, the system MUST show an error that contains **no email address** and MUST restore the submit button. | Must |
| FR-010 | The system MUST ignore a second submit while one is already in flight, and MUST restore the resting label even when submissions overlap. | Must |

## 6. Non-functional requirements

| Id | Requirement |
|---|---|
| NFR-001 | Accessibility: invalid fields expose `aria-invalid`, errors use `role="alert"`, and the status region uses `aria-live="polite"`. |
| NFR-002 | Privacy: no email address or phone number appears in the markup, in `script.js`, or in any message shown to the visitor. |
| NFR-003 | Determinism: tests must wait on the real `fetch` promises (`whenFetchesSettle`), never on fixed delays. |
| NFR-004 | Resilience: if the DOM node is missing, the feature degrades rather than throwing. |

## 7. Acceptance criteria

| Id | Given | When | Then | Status |
|---|---|---|---|---|
| AC-001 | empty fields | the form is submitted | no request is sent and all three fields are marked invalid | Verified |
| AC-002 | a valid email is required | an invalid email is submitted with other fields valid | submission is blocked | Verified |
| AC-003 | the action holds the placeholder | the form is submitted | no request is sent and the typed message is preserved | Verified |
| AC-004 | valid input | the form is submitted | it POSTs `FormData` to the endpoint with `Accept: application/json`, including the honeypot | Verified |
| AC-005 | a successful response | the response resolves | success is announced, fields are cleared, and the button label is restored | Verified |
| AC-006 | a non-ok response or a network rejection | the request settles | an error is shown with no email address, and the button is re-enabled | Verified |
| AC-007 | a submission already in flight | a second submit occurs | the second is ignored and the resting label is still restored | Verified |
| AC-008 | an invalid field on blur | — | `aria-invalid=true` and the matching `role="alert"` error are shown | Verified |
| AC-009 | the honeypot field | validation runs | it is never marked invalid | Verified |
| AC-010 | the rendered page | — | no email address or phone number appears in the body | Verified |

## 8. Traceability

| Requirement | Acceptance criteria | Evidence |
|---|---|---|
| FR-001 | AC-001, AC-002 | `tests/contact-form.test.js` :: "blocks submission when fields are empty and sends no request"; :: "marks all three invalid fields on an empty submit"; :: "blocks submission for an invalid email even when other fields are valid" |
| FR-002 | AC-001, AC-002 | `tests/validate-field.test.js` :: "rejects an empty name" … "accepts a normal message" |
| FR-003 | AC-008 | `tests/set-field-error.test.js` :: "marks invalid fields with aria-invalid=true on blur"; :: "shows the matching error element for each invalid field"; :: "keeps every error element wired via role=alert" |
| FR-004 | AC-009 | `tests/validate-field.test.js` :: "does not set aria-invalid on the excluded honeypot field" |
| FR-005 | AC-008 | `tests/validate-field.test.js` :: "clears the name error once the field becomes valid"; `tests/set-field-error.test.js` :: "re-validates on input only after a field has been marked invalid" |
| FR-006 | AC-003 | `tests/contact-form.test.js` :: "refuses to submit when the action still holds the placeholder"; :: "preserves the typed message when it refuses to submit" |
| FR-007 | AC-004 | `tests/contact-form.test.js` :: "posts to the configured endpoint with the form data"; :: "requests a JSON response via the Accept header"; :: "sends the payload as FormData including the honeypot field" |
| FR-008 | AC-005 | `tests/contact-form.test.js` :: "announces success and clears the fields"; :: "re-enables the submit button and restores its label after success" |
| FR-009 | AC-006 | `tests/contact-form.test.js` :: "shows an error when the server responds with a non-ok status"; :: "shows an error when the network request rejects"; :: "never leaks an email address in the failure message"; :: "re-enables the submit button after a failure" |
| FR-010 | AC-007 | `tests/contact-form.test.js` :: "ignores a second submit while one is already in flight"; :: "restores the resting label even when submissions overlap" |
| NFR-001 | AC-008 | `tests/set-field-error.test.js` :: "keeps every error element wired via role=alert" |
| NFR-002 | AC-010 | `tests/app-misc.test.js` :: "renders no email address anywhere in the fixture body"; :: "renders no phone number in the fixture body" |
| NFR-003 | — | `tests/harness.js` — `whenFetchesSettle` drains the real `fetch` promises |
| NFR-004 | — | `script.js` — contact feature initialises defensively |

## 9. Edge cases

- Empty and whitespace-only input.
- Message exactly 10 characters is valid; 9 is not.
- Two-character name is valid; one character is not.
- Second submit while the first is in flight (and the overlapping-label regression).
- Network rejection vs. non-ok HTTP status.
- Honeypot present in the payload but absent from validation.

## 10. Open questions

- [ ] Should the rate-limit / domain restriction on the Formspree side be documented here as a
      requirement, or remain a README note? (owner: Rajeev)
- [ ] Should the form support a retry affordance after failure, or is "re-enable and let the visitor
      resubmit" sufficient? (owner: Rajeev)
