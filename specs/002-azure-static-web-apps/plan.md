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

## 2. Affected files

| File | Change |
|---|---|
| `infra/azure/static-web-apps/template.json` | Adapt the supplied ARM template to provision one Free-tier SWA resource without linking the GitHub repository. |
| `infra/azure/static-web-apps/parameters.example.json` | Add non-secret parameter examples; keep tenant, subscription, client IDs, and credentials out of the file. |
| `.github/workflows/azure-static-web-apps-provision.yml` | Add a manually dispatched, OIDC-authenticated workflow (`permissions: contents: read`, `id-token: write`) that validates and applies the ARM template to the existing resource group, scoped to a protected GitHub deployment environment. |
| `.github/workflows/tests.yml` | Retain the test job and add dependent production/preview deployment and preview-cleanup jobs. Extend the `pull_request` trigger with `types: [opened, synchronize, reopened, closed]` so cleanup can run on `closed`; add a `concurrency` group keyed to the ref/PR; scope deploy jobs to the protected environment. Pin all third-party actions in this workflow to full commit SHAs — including re-pinning the pre-existing `actions/checkout`, `actions/setup-node`, and `actions/upload-artifact` steps, which currently use floating tags (`@v4`). |
| `staticwebapp.config.json` | Configure SWA to return the custom `404.html` with HTTP 404 for unknown paths. |
| `specs/002-azure-static-web-apps/spec.md` | Keep requirements and acceptance evidence synchronized with the implementation; retain `Pending` until verified. |
| `specs/002-azure-static-web-apps/tasks.md` | Track implementation, testing, owner setup, and acceptance checks. |
| `README.md` | Document both origins, provisioning/deployment flow, prerequisites, and verification. |
| `.github/instructions.md` | Update deployment instructions and commands if needed. |
| Bot-authored implementation PR | Submit the implementation branch for CI and owner review before merge; do not push directly to `main`. No separate PR-creation workflow is planned. |

No changes are planned to `index.html`, `styles.css`, or `script.js`.

## 3. Approach

1. Adapt the supplied ARM template under `infra/azure/static-web-apps/`. Parameterize the SWA
   resource name and location. Remove GitHub repository-link and PAT parameters so Azure does not
   generate a competing workflow.
2. Add a `workflow_dispatch` provisioning workflow. Authenticate to Azure with OIDC, use
   least-privilege permissions scoped to the existing resource group, validate/what-if before apply,
   and ensure repeated runs converge on the same resource. Do not fetch or print the SWA deployment
   token.
3. Extend the existing test workflow into a CI→CD flow. Production deploy runs only after the test
   job succeeds on `main` (including a manual dispatch targeting `main`). A same-repository PR gets
   an SWA preview only after tests pass; close the preview when the PR closes. To make the cleanup
   reachable, extend the `pull_request` trigger with `types: [opened, synchronize, reopened, closed]`
   and let the preview-cleanup job run only on the `closed` action. Fork PRs run CI only and never
   receive the deployment secret. Never use `pull_request_target`.
4. Serialize production deploys with a workflow-level `concurrency` group keyed to the branch/ref
   (`cancel-in-progress: true` for `main` pushes) so overlapping pushes publish only the newest
   revision and an older run cannot overwrite a newer one (AC-022, NFR-003).
5. Gate production and preview deployment on the non-secret `SWA_DEPLOY_READY` Actions variable.
   Keep it disabled until the SWA resource and protected token secret are configured. This avoids
   failing the first PR merge or deploying before bootstrap is complete; the guard is implemented as
   a job-level `if` so a disabled guard skips the job without failing CI.
6. Use the SWA deploy action, `Azure/static-web-apps-deploy`, pinned to a verified full commit SHA,
   with the protected environment secret (`azure_static_web_apps_api_token`), repository-root app
   location (`app_location: '/'`), empty API and output locations (`api_location: ''`,
   `output_location: ''`), and the no-build option (`skip_app_build: true`). Pin every action to a
   verified 40-character SHA and retain least-privilege permissions; the deploy jobs add only
   `id-token` if the action requires it and otherwise stay at `contents: read`.
7. Add the root `staticwebapp.config.json` 404 response override (`responseOverrides` for `404` with
   `rewrite: "/404.html"` and a `404` status) and update the README and working instructions with the
   operator bootstrap and deployment flow (including rollback: removing the Azure workflows and site
   config leaves GitHub Pages intact; deleting the Azure resource is a separate operator action).
8. Submit the implementation changes as a bot-authored PR targeting `main`. CI must pass and the PR
   must receive owner review before merge. Production deployment occurs only after merge.
9. For the first rollout, merge with CD readiness disabled; manually dispatch the provisioning
   workflow; add the SWA token to the protected GitHub environment; enable `SWA_DEPLOY_READY`; then
   manually dispatch the CI workflow on `main` for the first test-gated deploy. Subsequent successful
   pushes to `main` deploy automatically.

## 4. Decisions and alternatives

| Decision | Alternatives considered | Why this one |
|---|---|---|
| Add CD as a job dependent on the existing test job | Separate `workflow_run` deploy workflow or rerun tests | A `needs` dependency makes the CI gate explicit and preserves the original push/PR event context needed for previews. |
| Provision with OIDC and no GitHub repository integration | Use the ZIP unchanged with `repositoryToken`; create the resource in the portal | The supplied template's PAT can manage repository workflows/secrets and is broader than needed. The adapted template avoids PAT use and duplicate workflows. |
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
| An older overlapping `main` run overwrites a newer revision | Serialize with a `concurrency` group and `cancel-in-progress` on `main`; verify in T-009. |
| A preview is never cleaned up because the workflow ignores PR close | Subscribe the workflow to the `pull_request` `closed` action and gate the cleanup job to `closed` only. |

## 6. Test strategy

- **Automated regression suite:** run the repository's documented headless suite:
  `npm install --no-save jsdom@24 ; node tests/run.js` (current baseline: 58 passed, 0 failed).
  No site build step or package manifest is added.
- **Workflow/config review:** verify the deployment jobs depend on tests; production is limited to
  `main` and requires `SWA_DEPLOY_READY`; same-repository PRs get previews only after tests; fork
  PRs never receive the secret; the `pull_request` trigger includes `closed` and the cleanup job runs
  only on `closed`; a `concurrency` group serializes `main` runs; all action references are full-SHA
  pins; workflow permissions are least-privilege.
- **ARM validation:** parse the template and parameter example; run Azure template validation/what-if
  against the configured resource group before applying. Dispatch twice with identical inputs to
  verify idempotence.
- **Manual remote acceptance:** verify HTTPS/200, CSS and JS assets/200, custom 404 body and status,
  contact form success, both themes, mobile navigation, filtering, reduced motion, privacy
  invariants, preview cleanup, and continued GitHub Pages availability.
- **Owner setup:** configure the existing resource group, Entra federation and scoped RBAC; enable
  `main` branch protection with a required approving review and a required CI status check; configure
  GitHub environment identifiers and the protected token secret; enable `SWA_DEPLOY_READY` only after
  setup. Never send the token in chat or commit it.

