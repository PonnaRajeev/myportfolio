<!--
  Pull request template. Keep the sections; delete guidance comments before submitting.
  See .github/instructions.md §13 for the spec-driven workflow.
-->

## Summary

<What does this change do, and why? One short paragraph.>

## Spec

- Spec: `specs/NNN-<slug>/` — <link, or "N/A: non-behavioural change">
- Acceptance criteria addressed: `AC-00N`, `AC-00N`

<!-- Behavioural changes need a spec. Trivial edits (copy, a colour token) do not. -->

## Type of change

- [ ] `feat` — new user-visible behaviour
- [ ] `fix` — bug fix (with a regression test)
- [ ] `refactor` — no behaviour change
- [ ] `docs` — documentation / specs only
- [ ] `ci` — workflow or tooling
- [ ] `chore` — other

## Verification

- [ ] Test suite passes — `58 passed / 0 failed` (open `tests/index.html`, or `node tests/run.js`)
- [ ] New behaviour has a test; a fix has a regression test that failed before the fix
- [ ] Acceptance criteria in `spec.md` marked `Implemented`/`Verified` with evidence
- [ ] Manually checked in a browser after a CSS/layout change — **both** light and dark theme
- [ ] Reduced-motion path still respected

## Requirements check

- [ ] No email address, phone number, or credential added to the markup or `script.js`
- [ ] Relative asset paths only (no leading `/` — the site is served from `/myportfolio/`)
- [ ] No new dependency, framework, or build step
- [ ] Theme tokens used instead of hard-coded colours
- [ ] `.github/instructions.md` / `README.md` updated if commands, structure or behaviour changed

## Notes for the reviewer

<Anything that needs close attention: tricky logic, a deliberate trade-off, a known limit.>
