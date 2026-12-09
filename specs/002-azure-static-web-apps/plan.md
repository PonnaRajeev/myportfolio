# Azure Static Web Apps deployment — Plan

| Field | Value |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Status | `Approved` |
| Updated | 2026-12-09 |

## 1. Technical context

- The portfolio is static HTML, CSS, and JavaScript with no application build step or runtime dependency.
- GitHub Pages remains live from `main`; Azure Static Web Apps (SWA) is an additive hosting target.
- The existing `.github/workflows/tests.yml` runs the test suite on pushes to `main`, pull requests to
  `main`, and manual dispatch.
- The supplied ARM template links an SWA resource to GitHub using a GitHub PAT. The adapted template
  must provision only the SWA resource and omit `repositoryUrl`, `branch`, and `repositoryToken`.
- The existing resource group, Microsoft Entra federated identity, and resource-group RBAC are
  operator-managed prerequisites. Provisioning uses GitHub Actions OIDC.
- Content deployment uses the explicitly approved SWA deployment-token exception, stored as a
  protected GitHub Actions environment secret. The token is never output by provisioning or
  committed.
- Preview lifecycle and overlapping-run ordering are workflow concerns: the deploy workflow must also
  handle the `pull_request` `closed` event to delete a preview (FR-018, AC-017), and must serialize
  `main` runs with a `concurrency` group so an older run cannot overwrite a newer revision
  (AC-022, NFR-003).
- **An Azure-generated deploy workflow already exists on `main`.** When the SWA resource was created,
  the Azure portal committed `.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml`
  (commit `38bdd2a`) and a plain Actions secret. It triggers on `push: main` and on PRs to `main`
  (including `closed`), but it has no `permissions:` block, no test gate (`needs:`), no protected
  `environment:` scope, uses a floating `actions/checkout@v3` and `Azure/static-web-apps-deploy@v1`,
  passes `repo_token: ${{ secrets.GITHUB_TOKEN }}`, and sets `output_location: "."` without
  `skip_app_build`. It therefore contradicts FR-008, FR-009, FR-010, FR-011, FR-014, NFR-001,
  NFR-007, and NFR-010 and must be removed before this change can satisfy the spec. This supersedes
  the earlier assumption that no Azure-generated workflow is present and that readiness alone
  controls the first deploy.

## 2. Affected files

| File | Change |
|---|---|
| `infra/azure/static-web-apps/template.json` | Adapt the supplied ARM template to provision one Free-tier SWA resource without linking the GitHub repository. |
| `infra/azure/static-web-apps/parameters.example.json` | Add non-secret parameter examples; keep tenant, subscription, client IDs, and credentials out of the file. |
| `.github/workflows/azure-static-web-apps-provision.yml` | Add a manually dispatched, OIDC-authenticated workflow (`permissions: contents: read`, `id-token: write`) that validates and applies the ARM template to the existing resource group, scoped to a protected GitHub deployment environment. |
| `.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml` | **Delete** the Azure-generated workflow (present on `main`, commit `38bdd2a`). It duplicates deployment, bypasses the test gate and least-privilege permissions, uses floating action tags, and passes a repository `repo_token` — all contrary to FR-009–FR-011 and NFR-007. Superseded by the CD jobs in `tests.yml`. |
| `.github/workflows/tests.yml` | Retain the test job and add dependent production/preview deployment and preview-cleanup jobs. Extend the `pull_request` trigger with `types: [opened, synchronize, reopened, closed]` so cleanup can run on `closed`; add a `concurrency` group keyed to the ref/PR; scope deploy jobs to the protected environment. Pin all third-party actions in this workflow to full commit SHAs — including re-pinning the pre-existing `actions/checkout`, `actions/setup-node`, and `actions/upload-artifact` steps, which currently use floating tags (`@v4`). |
| `staticwebapp.config.json` | Configure SWA to return the custom `404.html` with HTTP 404 for unknown paths. |
| `specs/002-azure-static-web-apps/spec.md` | Keep requirements and acceptance evidence synchronized with the implementation; retain `Pending` until verified. |
| `specs/002-azure-static-web-apps/tasks.md` | Track implementation, testing, owner setup, and acceptance checks. |
| `README.md` | Document both origins, provisioning/deployment flow, prerequisites, and verification. |
| `.github/instructions.md` | Update deployment instructions and commands if needed. |
| Bot-authored implementation PR | Submit the implementation branch (branched directly from `main` so the file deletion is part of the PR diff) for CI and owner review before merge; do not push directly to `main`. No separate PR-creation workflow is planned. |
| GitHub Actions secret `AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00` | **Owner action (not a file):** delete the plain, Azure-generated repository secret after the generated workflow is removed. Replace it with the protected **environment** secret the new deploy job references (FR-017, NFR-001). Removing the workflow alone does not remove the secret. |

No changes are planned to `index.html`, `styles.css`, or `script.js`.

## 3. Approach

1. Adapt the supplied ARM template under `infra/azure/static-web-apps/`. Parameterize the SWA
   resource name and location. Remove GitHub repository-link and PAT parameters so Azure does not
   generate a competing workflow.
2. **Remove the Azure-generated workflow already on `main`**
   (`.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml`) as part of this change. It
   deploys on its own schedule, bypasses the test gate, lacks least-privilege `permissions`, uses
   floating action tags, and (once the new CD job lands) would double-deploy. Deleting the file stops
   future runs; the owner also deletes the generated repository secret it used (see §2). The implementation
   branch must be cut from `main` where this file exists so that its deletion appears in the PR diff
   and takes effect upon merge into `main`.
3. Add a `workflow_dispatch` provisioning workflow. Authenticate to Azure with OIDC, use
   least-privilege permissions scoped to the existing resource group, validate/what-if before apply,
   and ensure repeated runs converge on the same resource. Do not fetch or print the SWA deployment
   token.
4. Extend the existing test workflow into a CI→CD flow. Production deploy runs only after the test
   job succeeds on `main` (including a manual dispatch targeting `main`). A same-repository PR gets
   an SWA preview only after tests pass; close the preview when the PR closes. To make the cleanup
   reachable, extend the `pull_request` trigger with `types: [opened, synchronize, reopened, closed]`
   and let the preview-cleanup job run only on the `closed` action. Fork PRs run CI only and never
   receive the deployment secret. Never use `pull_request_target`.
5. Serialize production deploys with a workflow-level `concurrency` group keyed to the branch/ref
   (`cancel-in-progress: false` on production deployment to avoid cancelling an upload in flight and
   leaving a corrupted deployment, while queueing so the newest revision deploys cleanly per AC-022
   and NFR-003).
6. Gate production and preview deployment on the non-secret `SWA_DEPLOY_READY` Actions variable.
   Keep it disabled until the SWA resource and protected token secret are configured. This avoids
   failing the first PR merge or deploying before bootstrap is complete; the guard is implemented as
   a job-level `if` so a disabled guard skips the job without failing CI.
7. Use the SWA deploy action, `Azure/static-web-apps-deploy`, pinned to a verified full commit SHA,
   with the protected environment secret (`azure_static_web_apps_api_token`), repository-root app
   location (`app_location: '/'`), empty API and output locations (`api_location: ''`,
   `output_location: ''`), and the no-build option (`skip_app_build: true`). Pin every action to a
   verified 40-character SHA and retain least-privilege permissions; the deploy jobs add only
   `id-token` if the action requires it and otherwise stay at `contents: read`.
8. Add the root `staticwebapp.config.json` 404 response override (`responseOverrides` for `404` with
   `rewrite: "/404.html"` and a `404` status) and update the README and working instructions with the
   operator bootstrap and deployment flow (including rollback: removing the Azure workflows and site
   config leaves GitHub Pages intact; deleting the Azure resource is a separate operator action).
9. Submit the implementation changes as a bot-authored PR targeting `main`, branched from `main`. CI
   must pass and the PR must receive owner review before merge. Production deployment occurs only after
   merge.
10. For the first rollout: merge with CD readiness disabled; delete the generated repository secret;
    manually dispatch the provisioning workflow; add the SWA token to the protected GitHub
    environment; enable `SWA_DEPLOY_READY`; then manually dispatch the CI workflow on `main` for the
    first test-gated deploy. Subsequent successful pushes to `main` deploy automatically.

## 4. Decisions and alternatives

| Decision | Alternatives considered | Why this one |
|---|---|---|
| Add CD as a job dependent on the existing test job | Separate `workflow_run` deploy workflow or rerun tests | A `needs` dependency makes the CI gate explicit and preserves the original push/PR event context needed for previews. |
| Provision with OIDC and no GitHub repository integration | Use the ZIP unchanged with `repositoryToken`; create the resource in the portal | The supplied template's PAT can manage repository workflows/secrets and is broader than needed. The adapted template avoids PAT use and duplicate workflows. |
| Delete the Azure-generated workflow rather than adapt it | Keep it and drop the `tests.yml` CD jobs; or leave both | The generated workflow has no test gate, no `permissions`, no protected environment, floating action tags, and a `repo_token` — it cannot satisfy FR-008–FR-011 or NFR-007. Adapting it in place duplicates deployment logic across two files; one gated workflow in `tests.yml` is simpler and matches the spec's "CI→CD in the existing test workflow" model. |
| Delete the generated repository secret and re-add as an environment secret | Keep the existing plain repository secret and reference it | NFR-001/NFR-009 require the token in a protected environment secret; a plain repository secret is readable by any workflow, so it must be replaced, not reused. |
| Keep the SWA deployment token as a narrow exception | Use a GitHub PAT or leave content deployment manual | The owner approved this token only for SWA content deployment; it is protected as an environment secret and is never used for Azure provisioning. |
| Preview only same-repository PRs | Deploy fork PR previews or disable all previews | Fork PRs do not receive Actions secrets. Same-repository previews provide review environments without exposing the token to fork code. |
| Gate first deployment with `SWA_DEPLOY_READY` | Let the first `main` run fail for missing resource/secret | A non-secret readiness flag allows the implementation PR to merge safely before the resource and secret are configured. |
| Add `closed` to the `pull_request` trigger types | Rely on the default opened/synchronize/reopened set | Preview cleanup (FR-018/AC-017) can only run if the workflow is subscribed to the `closed` action. |
| Serialize `main` runs with `concurrency` | Let runs race | AC-022 requires the newest revision to win; a concurrency group makes that deterministic instead of order-dependent. |
| Keep GitHub Pages as a separate host | Replace Pages with Azure | Co-hosting is explicit in the spec and preserves a live, reversible deployment. |
| Require a bot-authored review PR before production CD | Push changes directly to `main`; open a PR after deployment | Review and CI must precede production deployment; a post-deploy PR has no meaningful changes to propose. |

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| OIDC identity or RBAC is missing or over-scoped | Document preflight setup; scope Azure access to the resource group and fail explicitly on authorization errors. |
| Deployment token leaks through a PR or log | Use an environment secret; skip fork PR deployment; never use `pull_request_target`; do not print the token. |
| A failing test still deploys | Make deployment jobs depend on the test job and require a successful conclusion. |
| First merge deploys before Azure is ready | Keep `SWA_DEPLOY_READY` disabled until provisioning and the secret handoff are complete. |
| Preview environments are public or consume Free-tier capacity | Publish no private content, close previews on PR close, and preview same-repository PRs only. |
| ARM creates a duplicate or configures GitHub integration | Remove repo-link properties and test repeat deployments for idempotence. |
| An action tag changes | Pin every third-party action in the modified workflows to a verified full commit SHA, including the pre-existing `tests.yml` actions. |
| Azure's 404 behavior differs from GitHub Pages | Verify status and custom body from a deployed unknown path. |
| Relative assets or Formspree fail on the Azure origin | Keep site paths unchanged; check assets remotely and add the SWA hostname to Formspree's allowed-domain settings. |
| Removing repository files is mistaken for Azure resource deletion | Document that file removal does not delete the Azure resource; deletion is a separate operator action. |
| A pull request merges without the intended review gate | Document branch protection (required review + required CI check on `main`) as an owner prerequisite in plan §6 and T-008; AC-016 depends on it. |
| An older overlapping `main` run overwrites a newer revision | Serialize with a `concurrency` group (`cancel-in-progress: false`) on `main` to queue deployments safely without interrupting an in-progress upload; verify in T-009. |
| A preview is never cleaned up because the workflow ignores PR close | Subscribe the workflow to the `pull_request` `closed` action and gate the cleanup job to `closed` only. |
| The pre-existing Azure-generated workflow keeps deploying (or double-deploys) | Delete `azure-static-web-apps-kind-beach-0e4ff7a00.yml` in this change (§2, §3 step 2) and confirm no run triggers on the next `main` push; also delete the generated repository secret so nothing references it. |
| The generated workflow's plain repository secret remains long-lived | Owner deletes `AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00` and adds the token only as a protected environment secret (§2, T-008). |

## 6. Test strategy

- **Automated regression suite:** run the repository's documented headless suite:
  `npm install --no-save jsdom@24 ; node tests/run.js` (current baseline: 58 passed, 0 failed).
  No site build step or package manifest is added.
- **Workflow/config review:** verify the deployment jobs depend on tests; production is limited to
  `main` and requires `SWA_DEPLOY_READY`; same-repository PRs get previews only after tests; fork
  PRs never receive the secret; the `pull_request` trigger includes `closed` and the cleanup job runs
  only on `closed`; a `concurrency` group serializes `main` runs; all action references are full-SHA
  pins; workflow permissions are least-privilege. Confirm
  `.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml` no longer exists and that no
  workflow references the old `AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00` secret.
- **ARM validation:** parse the template and parameter example; run Azure template validation/what-if
  against the configured resource group before applying. Dispatch twice with identical inputs to
  verify idempotence.
- **Manual remote acceptance:** verify HTTPS/200, CSS and JS assets/200, custom 404 body and status,
  contact form success, both themes, mobile navigation, filtering, reduced motion, privacy
  invariants, preview cleanup, and continued GitHub Pages availability.
- **Owner setup:** configure the existing resource group, Entra federation and scoped RBAC; enable
  `main` branch protection with a required approving review and a required CI status check; delete
  the Azure-generated repository secret
  (`AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00`); configure GitHub environment identifiers
  and the protected token secret; enable `SWA_DEPLOY_READY` only after setup. Never send the token in
  chat or commit it.

## 7. Open questions

- [x] **Removing the pre-existing Azure-generated workflow.** Resolved: codified in `FR-022`,
      `AC-024`, and `T-011`. The implementation branch is cut from `main`, deletes
      `.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml`, and the owner deletes the
      plain repository secret during T-008.
- [ ] **Secret and variable names.** The workflow will reference a protected environment secret
      (proposed `azure_static_web_apps_api_token`) and the `SWA_DEPLOY_READY` repository variable. The
      operator must create these with names that exactly match the workflow text; confirm the intended
      environment name (e.g. `production`) and secret/variable names before T-008. (owner: Rajeev)
- [ ] **Action SHA pins.** Verify and record the full 40-character SHAs for `actions/checkout`,
      `actions/setup-node`, `actions/upload-artifact`, and `Azure/static-web-apps-deploy` at
      implementation time; the deploy action's SHA must be verified against its upstream tag before
      pinning. (owner: implementer)
- [ ] **Whether the generated workflow's `output_location: "."` reveals a config need.** The generated
      workflow sets an output directory; the no-build approach uses `skip_app_build: true` with empty
      output. Confirm on the first real deploy that SWA serves the repository root without a build.
      (owner: implementer, during T-009)

