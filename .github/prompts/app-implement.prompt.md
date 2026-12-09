---
name: "app-implement"
description: "Implement an existing spec by completing its ordered tasks and verifying the acceptance criteria."
argumentHint: "[spec id, e.g. 002-azure-static-web-apps]"
---

# Implement — execute the spec's task list

Implement the named spec by following its plan and tasks. Make the smallest changes that satisfy
the requirements, validate them, and keep task and acceptance-criterion status accurate.

## Input

Spec: `{{input}}`

## Read first

1. [`specs/README.md`](../../specs/README.md) and [`.github/instructions.md`](../instructions.md).
2. The target `specs/NNN-<slug>/spec.md`, `plan.md`, and `tasks.md`.
3. Any applicable files under `.github/instructions/`.
4. The existing source files, tests, and workflows named by the plan or tasks.

## Preconditions

- If `spec.md`, `plan.md`, or `tasks.md` is missing, do not implement. State which SDD step must
  happen first.
- If an unresolved question changes scope, architecture, security, or externally visible behaviour,
  stop and ask the spec owner rather than choosing silently.
- Inspect the worktree first. Preserve unrelated and pre-existing changes; do not overwrite or revert
  them.

## Implementation steps

1. Follow `tasks.md` in order. Keep changes within the approved spec and plan.
2. Before each task, read the relevant implementation and test code; follow existing repository
   patterns rather than guessing.
3. Add or update focused tests for the acceptance criteria. For a bug fix, add a regression test that
   fails before the fix. Never weaken or remove a test just to get a passing run.
4. Update the task checkbox only after that task's work and required verification are complete.
5. Run the smallest relevant validation, then the documented test suite when applicable. Report the
   exact commands and outcomes.
6. Perform manual checks only when the required environment is available. Record what was checked
   and leave unavailable checks unverified; do not claim success without evidence.
7. Update the spec's acceptance-criterion statuses and traceability with accurate evidence. Mark a
   criterion `Verified` only when its evidence was actually observed. Keep environment-dependent
   criteria pending if they cannot be verified.
8. Complete the tasks and completion checklist, and update directly related documentation when
   required.

## Safety and repository constraints

- Do not add a framework, bundler, dependency, or build step unless the approved spec explicitly
  requires it.
- Preserve relative asset paths and the `/myportfolio/` deployment path. Do not add email addresses,
  phone numbers, credentials, or other prohibited personal data.
- For Azure ARM provisioning, authenticate with GitHub Actions OIDC and scope Azure RBAC to the
  target resource group. Do not use a GitHub PAT or the ARM `repositoryToken` / repository-link
  integration; do not let Azure generate a second workflow.
- For SWA content deployment, follow the spec's narrow deployment-token exception: reference only
  the protected GitHub Actions environment secret. Never request, print, commit, or place its value
  in a config file or chat. Pin third-party actions to full commit SHAs and use least-privilege
  workflow permissions.
- Do not provision cloud resources, change repository secrets, or trigger a production deployment.
  Do not push commits or create/merge a PR unless the user explicitly authorizes that action. When
  authorized, submit a bot-authored PR for review; never push directly to `main`. Report any
  required owner-operated steps.
- Surface failures and blockers clearly. Do not silently skip a task or mark incomplete work done.

## Completion response

Summarize the tasks completed, files changed, validation commands and results, acceptance criteria
verified, and any remaining manual checks or owner actions.
