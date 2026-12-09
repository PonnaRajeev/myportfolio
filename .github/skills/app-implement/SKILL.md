---
name: app-implement
description: Implement an approved SDD spec by completing its tasks and verifying acceptance criteria.
disable-model-invocation: true
---

# App Implement

Implement the supplied spec by following its plan and tasks. Make the smallest changes that satisfy
the approved requirements, validate them, and keep task and acceptance-criterion statuses accurate.
If the user does not provide a spec id, ask which spec to implement.

## Preconditions

1. Read [`specs/README.md`](../../../specs/README.md) and
   [`instructions.md`](../../instructions.md).
2. Read the target `spec.md`, `plan.md`, and `tasks.md`, along with the applicable instructions,
   implementation, tests, and workflows those artifacts identify.
3. If any SDD artifact is missing, do not implement; state which step must happen first.
4. If an unresolved question changes scope, architecture, security, or externally visible behavior,
   stop and ask the spec owner.
5. Inspect the worktree first. Preserve unrelated and pre-existing changes.

## Implementation procedure

1. Follow `tasks.md` in order and stay within the approved spec and plan.
2. Read relevant code and tests before each task; follow repository patterns.
3. Add or update focused tests for testable acceptance criteria. For a bug fix, add a regression test
   that fails before the fix. Never weaken or remove tests just to pass.
4. Mark a task complete only after its changes and required verification are done.
5. Run the smallest relevant validation and the documented suite when applicable. Report exact
   commands and outcomes.
6. Perform manual checks only when the environment is available; leave unavailable checks
   unverified.
7. Update acceptance statuses and traceability only with observed evidence. Mark an acceptance
   criterion `Verified` only when its evidence was observed.
8. Complete the task checklist and update directly related documentation when required.

## Safety constraints

- Do not add a framework, bundler, dependency, or build step unless the approved spec requires it.
- Preserve relative asset paths and the `/myportfolio/` deployment path. Do not add email addresses,
  phone numbers, credentials, or other prohibited personal data.
- For Azure ARM provisioning, use GitHub Actions OIDC and resource-group-scoped RBAC. Do not use a
  GitHub PAT or ARM repository-link integration.
- For SWA content deployment, reference only the protected GitHub Actions environment secret. Never
  request, print, commit, or disclose its value. Pin third-party actions to full commit SHAs and use
  least-privilege workflow permissions.
- Do not provision cloud resources, change repository secrets, or trigger production deployment.
  Do not push commits or create/merge a PR unless the user explicitly authorizes it. Never push
  directly to `main`.
- Surface failures and blockers clearly; do not silently skip tasks or claim incomplete work is done.

Summarize completed tasks, changed files, validation commands and results, acceptance criteria
verified, and remaining manual checks or owner actions.
