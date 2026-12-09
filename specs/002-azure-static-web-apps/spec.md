# Azure Static Web Apps deployment

| Field | Value |
|---|---|
| Spec id | `002-azure-static-web-apps` |
| Status | `Approved` |
| Owner | Rajeev Ponna |
| Created | 2026-12-09 |
| Updated | 2026-12-09 |

> Deployment/architectural change, not a user-facing feature. It adds a **second** hosting target
> (Azure Static Web Apps) alongside the existing GitHub Pages deploy, so the site is reachable at an
> Azure origin as well as `https://ponnarajeev.github.io/myportfolio/`. The site itself (markup, CSS,
> behaviour) is unchanged; the delivery path, Azure resource provisioning, and repository CI/CD
> surface change.

## 1. Summary

The portfolio is currently published by GitHub Pages from the `main` branch root. This change adds
Azure Static Web Apps (SWA, **Free tier**) as a second, additive deployment target. An adapted ARM
template provisions the SWA resource, and a CD job in the existing GitHub Actions test workflow
deploys the site only after the test job succeeds. Resource provisioning uses GitHub Actions OIDC
and does not connect the resource to GitHub or create a workflow through Azure. The static-site
deploy uses the SWA deployment token in a protected GitHub Actions environment secret; this is a
narrow, documented exception to the repository's OIDC-only cloud-authentication standard. The
repository has no build step, so the deploy job uploads the repository root as-is. Same-repository
pull requests can deploy preview environments after CI passes; fork pull requests run CI only.
Implementation changes are submitted as a bot-authored PR, and production deploy occurs after merge.
GitHub Pages keeps serving throughout; retiring it is out of scope.

## 2. Goals

- Provision the SWA resource reproducibly from an adapted ARM template in an existing resource group.
- Run resource provisioning only by an explicitly dispatched, OIDC-authenticated workflow.
- Publish the existing static site to Azure Static Web Apps on every successful push to `main`.
- Keep the SWA deployment token out of source, workflow text, and logs; require a one-time operator
  setup of the protected environment secret after the SWA resource is provisioned.
- Avoid a GitHub personal access token (PAT) and avoid Azure-generated repository workflows.
- Preserve the current site behaviour exactly: relative asset paths, both themes, reduced motion,
  project filtering, mobile nav, and a working contact form.
- Serve the custom `404.html` for unknown paths at the Azure origin.
- Keep GitHub Pages live (co-hosting), so the change is reversible with no downtime.
- Apply the repository's CI/CD controls to Azure resource provisioning and content deployment,
  including OIDC for provisioning, pinned actions, least-privilege permissions, and a green test
  gate. The SWA deployment token is the explicitly approved exception for content deployment.

## 3. Non-goals

- Retiring or modifying the GitHub Pages deployment.
- Moving the site off the `/myportfolio/`-relative asset model or adding a bundler/framework/build
  step (see [`.github/instructions.md`](../../.github/instructions.md) §1, §11).
- Azure Functions / an API tier — this is a static site only.
- Creating or managing the Azure subscription, resource group, Microsoft Entra application,
  federated identity credential, or its RBAC assignment. These prerequisites are configured by an
  operator; the workflow provisions only the SWA resource inside the existing resource group.
- Connecting the SWA resource to GitHub through ARM `repositoryUrl` / `repositoryToken` properties,
  or allowing Azure to generate a second deployment workflow.
- Custom domain, CDN tuning, or authentication/authorization on the Azure origin.
- Any change to `index.html`, `styles.css`, or `script.js` behaviour.

## 4. User stories

| Id | As a... | I want... | So that... |
|---|---|---|---|
| US-001 | site owner | a second, Azure-hosted origin for the portfolio | I can demonstrate an Azure deployment without losing the Pages site |
| US-002 | site owner | the Azure origin to redeploy automatically on merge to `main` | I do not deploy by hand |
| US-003 | visitor | the site to behave identically on the Azure origin | the experience does not depend on which host serves it |
| US-004 | maintainer | no credential in the repository, the config, or the logs | the public repo and CI runs stay safe to share |
| US-005 | maintainer | a failed test run to block the deploy | a broken revision never reaches the Azure origin |
| US-006 | maintainer | an approved, repeatable way to provision the SWA resource | resource creation is not a one-off portal procedure |
| US-007 | maintainer | the implementation bot to submit the deployment changes as a PR | CI and review happen before production deployment |

## 5. Functional requirements

| Id | Requirement | Priority |
|---|---|---|
| FR-001 | When a commit is pushed to `main` and the test suite passes, the system SHALL publish the repository's static files to the Azure Static Web App and the site SHALL be reachable at the app's default hostname over HTTPS. | Must |
| FR-002 | The site-deploy workflow SHALL authenticate to Azure Static Web Apps with a deployment token supplied through a protected GitHub Actions environment secret, and the token SHALL NOT appear in the repository, in `staticwebapp.config.json`, or in workflow logs. | Must |
| FR-003 | When the repository's test suite fails, the system SHALL NOT deploy, and the failed run SHALL be visible in GitHub Actions. | Must |
| FR-004 | The repository SHALL contain a `staticwebapp.config.json` at the deployed app root that defines the not-found behaviour and any required response overrides. | Must |
| FR-005 | When a request targets a path with no matching file, the system SHALL respond with HTTP status `404` and the body of `404.html`. | Must |
| FR-006 | When `index.html` is served from the Azure origin, every referenced asset (`styles.css`, `script.js`, images if any) SHALL load with HTTP `200`, using relative paths only (no leading `/`). | Must |
| FR-007 | When the contact form is submitted from the Azure origin, the system SHALL POST the payload to the configured Formspree endpoint and receive a successful (`ok`) JSON response. | Must |
| FR-008 | The deploy workflow SHALL use the Azure Static Web Apps deploy action with the repository root as the app location, an empty API location, and the automatic app build disabled, because the repository has no build step. | Must |
| FR-009 | The CI/CD and infrastructure workflows SHALL pin every third-party action to a full-length (40-character) commit SHA. | Must |
| FR-010 | The deploy workflow SHALL declare a least-privilege top-level `permissions` block, defaulting to `contents: read`. | Must |
| FR-011 | When a pull request is opened or updated against `main`, the existing test workflow SHALL run. A same-repository pull request SHALL deploy a preview only after its test job passes; a pull request SHALL NOT publish to the production origin. Fork pull requests SHALL run tests but SHALL NOT receive a preview deployment or the SWA deployment secret. | Must |
| FR-012 | The repository documentation SHALL record the new Azure origin, resource provisioning and content-deployment mechanisms, their authentication models, and the co-hosting arrangement. | Must |
| FR-013 | The repository SHALL contain an adapted ARM template that provisions one Free-tier `Microsoft.Web/staticSites` resource in an existing resource group, with resource name and location supplied as deployment parameters. | Must |
| FR-014 | The ARM template SHALL NOT configure `repositoryUrl`, `branch`, or `repositoryToken`; it SHALL NOT connect the SWA resource to GitHub or cause Azure to generate a workflow. | Must |
| FR-015 | A manually dispatched infrastructure workflow SHALL deploy the ARM template using GitHub Actions OIDC, with Azure permissions scoped to the target resource group and no long-lived Azure credential. | Must |
| FR-016 | The infrastructure workflow SHALL be idempotent: repeating it with the same parameters SHALL converge on the same SWA resource without creating duplicates. | Must |
| FR-017 | After resource provisioning, an operator SHALL retrieve the SWA deployment token and store it as a protected GitHub Actions environment secret whose name matches the app-deploy workflow reference. The token SHALL NOT be sent to Copilot or committed. | Must |
| FR-018 | The site-deploy job SHALL follow the test job in the existing CI workflow. After tests pass, it SHALL deploy production only for a push to `main` or an explicit manual dispatch on `main`; it SHALL deploy previews only for eligible same-repository pull requests, and SHALL close previews when those pull requests close. | Must |
| FR-019 | ARM parameters and workflow configuration SHALL not hardcode a subscription ID, tenant ID, client ID, credential, or deployment token. Azure identity identifiers and resource-group settings SHALL be injected through GitHub environment configuration. | Must |
| FR-020 | Implementation changes SHALL be submitted as a bot-authored pull request targeting `main`; CI SHALL pass before merge, and production CD SHALL NOT run before that PR is merged. | Must |
| FR-021 | Production and preview deployment jobs SHALL skip without failure until the non-secret `SWA_DEPLOY_READY` GitHub Actions variable is enabled after resource provisioning and token setup. Once enabled, a manual dispatch on `main` SHALL run CI before the first production deploy. | Must |
| FR-022 | The repository SHALL delete any pre-existing Azure-generated deployment workflow (`.github/workflows/azure-static-web-apps-*.yml`) and the matching plain repository secret; all SWA deployment logic SHALL reside exclusively in `tests.yml` under a protected environment secret. | Must |

## 6. Non-functional requirements

| Id | Requirement |
|---|---|
| NFR-001 | **Secret hygiene:** the SWA deployment token is stored only as an encrypted, protected GitHub Actions environment secret; no secret, key, or credential is committed, echoed, or embedded in `staticwebapp.config.json`, ARM parameter files, or workflow text. |
| NFR-002 | **Public-by-default:** the repository and its Azure origin serve only public content; no credential, internal hostname, email address, or phone number is published (see [`.github/instructions.md`](../../.github/instructions.md) §6). |
| NFR-003 | **Determinism:** the production deploy is triggered only by a push to `main` (or a manual dispatch); pushes to other branches do not publish to the production origin. |
| NFR-004 | **No build dependency:** adding the deploy adds no build step, bundler, or runtime dependency to the site itself ([`.github/instructions.md`](../../.github/instructions.md) §1, §11). |
| NFR-005 | **Behavioural parity:** theme toggle, project filtering, scroll reveal, counters, mobile nav, form validation, reduced-motion handling, and accessibility landmarks behave identically at the Azure origin and on GitHub Pages. |
| NFR-006 | **Reversibility (co-hosting):** GitHub Pages continues to serve throughout; removing the Azure workflows and site config does not affect Pages. Removing repository files does not implicitly delete the provisioned Azure resource. |
| NFR-007 | **Supply-chain hygiene:** workflow steps use pinned actions and least-privilege permissions per [`.github/instructions/cicd.instructions.md`](../../.github/instructions/cicd.instructions.md) §2. |
| NFR-008 | **Provisioning identity:** the infrastructure workflow authenticates to Azure using OIDC federation; no Azure client secret or service-principal credential is stored in GitHub. |
| NFR-009 | **Narrow authentication exception:** the SWA deployment token is the only long-lived cloud deployment credential permitted by this spec, and only for the SWA content-deploy step. It is protected as an environment secret and is never used for ARM provisioning. |
| NFR-010 | **No GitHub PAT:** the repository SHALL NOT require a GitHub PAT for Azure provisioning, repository linking, or workflow generation. |
| NFR-011 | **Parameterized infrastructure:** environment-specific values are supplied at runtime or through protected GitHub configuration; no secret or subscription-specific identifier is stored in the checked-in ARM parameter example. |

## 7. Acceptance criteria

Each criterion is testable and traceable (see §8). Status is one of `Pending`, `Implemented`,
`Verified`, `Removed`. Evidence is largely a mix of manual `curl` checks against the deployed origin
and inspection of the GitHub Actions run, because the browser suite in `tests/` cannot exercise a
remote host.

| Id | Given | When | Then | Status |
|---|---|---|---|---|
| AC-001 | a green test run on `main` | the deploy workflow completes | the site returns HTTP `200` at the SWA default hostname over HTTPS | Pending |
| AC-002 | the site is deployed | `index.html` is fetched and its assets requested | `styles.css` and `script.js` resolve with HTTP `200` (no `404`) | Pending |
| AC-003 | the site is deployed | an unknown path (e.g. `/no-such-page`) is requested | the response status is `404` and the body is the custom `404.html` | Pending |
| AC-004 | the site is deployed | the contact form is submitted from the Azure origin | Formspree accepts it and a success state is shown | Pending |
| AC-005 | the repository and workflow | they are inspected | no token/credential/secret is committed and top-level `permissions` is least-privilege | Implemented |
| AC-006 | a failing test suite | the test job runs | production and preview deployment jobs do not run, and the failed run is visible in GitHub Actions | Implemented |
| AC-007 | the deploy workflow | its actions are inspected | each `uses:` is pinned to a full-length commit SHA | Implemented |
| AC-008 | the site is deployed | the page is opened in a browser | both themes, mobile nav, project filtering, and reduced-motion behave as on GitHub Pages (manual) | Pending |
| AC-009 | the site is deployed | the privacy invariants are checked on the rendered body | no email address, phone number, or credential appears | Implemented |
| AC-010 | the GitHub Pages site | a push to `main` occurs | GitHub Pages still deploys and remains reachable (co-hosting preserved) | Implemented |
| AC-011 | a valid OIDC identity and existing resource group are configured | the infrastructure workflow is manually dispatched with valid parameters | the Free-tier SWA resource is provisioned and its default hostname is returned | Implemented |
| AC-012 | the infrastructure workflow has provisioned the resource once | it is dispatched again with identical parameters | the same resource is updated/converged; no duplicate SWA resource is created | Implemented |
| AC-013 | the ARM template, parameters, and workflows are inspected | provisioning and deployment configuration are reviewed | no GitHub PAT or long-lived Azure credential is present; ARM does not link a repository or generate a workflow | Implemented |
| AC-014 | the SWA resource is provisioned and its token is configured as a protected environment secret | a green test run reaches the deploy job | the app deploy uses only the secret reference and the token is absent from repository files and logs | Implemented |
| AC-015 | the repository and infrastructure workflow are inspected | the OIDC and permission configuration is reviewed | Azure login uses OIDC and permissions are least-privilege for the target resource group | Implemented |
| AC-016 | an implementation bot has prepared the Azure changes and branch protection with required review + required CI is enabled on `main` | it opens a pull request targeting `main` | the PR runs CI, requires review before merge, and does not deploy to production before merge | Pending |
| AC-017 | a same-repository pull request has passed its test job | the preview deploy job completes and the PR is later closed | a preview URL is available during review and the preview is closed after the PR closes | Implemented |
| AC-018 | a pull request originates from a fork | CI completes | no SWA preview deploy runs and no SWA deployment secret is available to the job | Implemented |
| AC-019 | the SWA resource or deployment secret is not ready | the CI workflow runs | production and preview deployment jobs are skipped without failing CI; after setup and readiness is enabled, a manual main-branch run tests before deploying | Implemented |
| AC-020 | the repository documentation | it is inspected | `README.md` and `.github/instructions.md` name the Azure origin, the OIDC provisioning and deployment-token content-deploy mechanisms, and the co-hosting arrangement | Implemented |
| AC-021 | a push to a non-`main` branch | the CI workflow runs | no production deploy job runs (production is guarded to `main` pushes and manual runs on `main`) | Implemented |
| AC-022 | rapid successive pushes to `main` | deploy runs overlap | the newest revision is the one published; an older run does not overwrite a newer revision | Implemented |
| AC-023 | the Azure workflows and site config are removed per the documented rollback | the procedure is followed | GitHub Pages remains reachable; removing repository files does not delete the provisioned Azure resource, which is a separate documented operator action | Implemented |
| AC-024 | the repository workflows and secrets are inspected on `main` | files and settings are reviewed | `.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml` is deleted, no workflow references the old secret, and the plain repository secret `AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00` is removed | Implemented |

## 8. Traceability

| Requirement | Acceptance criteria | Evidence |
|---|---|---|
| FR-001 | AC-001, AC-010 | Manual: `curl -sS -o /dev/null -w "%{http_code}" <swa-url>/` → `200`; GitHub Actions run log for the deploy job |
| FR-002 | AC-005 | Manual: search the repo for the token name and confirm the only hit is the `${{ secrets.* }}` reference; inspect the Actions log for masked values |
| FR-003 | AC-006 | Manual: temporarily point the deploy job at a failing suite (or rely on the shared gate) and confirm no upload step runs |
| FR-004 | AC-003 | Manual: inspect `staticwebapp.config.json` in the repository root |
| FR-005 | AC-003 | Manual: `curl -sS -o /dev/null -w "%{http_code}" <swa-url>/no-such-page` → `404` |
| FR-006 | AC-002 | Manual: `curl -sS -o /dev/null -w "%{http_code}" <swa-url>/styles.css` and `.../script.js` → `200` |
| FR-007 | AC-004 | Manual: submit the form at the Azure origin; confirm the success message; confirm Formspree's "Restrict to domain" includes the Azure origin |
| FR-008 | AC-001 | Manual: inspect the deploy job's action inputs in `.github/workflows/tests.yml` (`app_location: '/'`, `api_location: ''`, `output_location: ''`, `skip_app_build: true`); the action and its inputs are named in `plan.md` §3 |
| FR-009 | AC-007 | Manual: inspect `.github/workflows/tests.yml` and `.github/workflows/azure-static-web-apps-provision.yml`; each third-party `uses:` reference ends in a 40-character SHA |
| FR-010 | AC-005 | Manual: inspect the deploy and provisioning workflows' top-level `permissions` blocks |
| FR-011 | AC-006, AC-017, AC-018 | Inspect same-repository PR preview success and cleanup; confirm fork PRs run tests without deployment credentials |
| FR-012 | AC-020 | Manual: `README.md` and `.github/instructions.md` §7 name the Azure origin, the OIDC provisioning and deployment-token content-deploy mechanisms, and the co-hosting arrangement |
| NFR-001 | AC-005, AC-014 | Manual: search the repo for the token name and confirm the only hit is the `secrets` reference; no plaintext in `staticwebapp.config.json`; the token is absent from the deploy logs |
| NFR-002 | AC-009 | Manual: load the Azure origin and confirm no email/phone/credential is present (mirrors `tests/app-misc.test.js` privacy invariants) |
| NFR-003 | AC-006, AC-021, AC-022 | Manual: confirm tests run on `main` pushes, pull requests, and manual dispatch; production deploy is guarded to `main` pushes/manual runs only; a non-`main` push produces no production deploy; overlapping `main` runs publish only the newest revision |
| NFR-004 | AC-001 | Manual: confirm no `package.json` build script or bundler is added to the site |
| NFR-005 | AC-008 | Manual: browser check at the Azure origin — both themes, mobile nav, filtering, reduced motion |
| NFR-006 | AC-010, AC-023 | Manual: after the change, `curl` the GitHub Pages URL → `200`; follow the documented rollback and confirm it removes the Azure workflows/config without affecting Pages, and that resource deletion is a separate operator action |
| NFR-007 | AC-007 | Manual: workflow inspection per the CI/CD standard §2 |
| FR-013 | AC-013 | Manual: inspect `infra/azure/static-web-apps/template.json`; confirm one Free-tier `Microsoft.Web/staticSites` resource with parameterized name and location |
| FR-014 | AC-013 | Manual: confirm `repositoryUrl`, `branch`, and `repositoryToken` are absent from the template and the parameter example |
| FR-015 | AC-011, AC-015 | Manual: inspect the provisioning workflow — OIDC login, resource-group-scoped permissions, no stored credential — and the successful manual run |
| FR-016 | AC-012 | Manual: dispatch the infrastructure workflow twice with identical inputs; compare resource identity and deployment result |
| FR-017 | AC-014 | Manual: confirm the deploy job references only the protected environment secret and the token is absent from files and logs |
| FR-018 | AC-014, AC-017, AC-018 | Manual: inspect the test-job dependency, event/branch guards, preview close behavior, and deploy logs |
| FR-019 | AC-011, AC-015 | Manual: confirm no subscription/tenant/client id or credential is hardcoded; identity and resource-group settings are injected |
| NFR-008 | AC-011, AC-015 | Manual: confirm Azure login uses OIDC and no Azure client secret is stored in GitHub |
| NFR-009 | AC-014 | Manual: confirm the deployment token is used only for the SWA content-deploy step, never for ARM provisioning |
| NFR-010 | AC-013 | Manual: confirm no GitHub PAT is required for provisioning, repository linking, or workflow generation |
| NFR-011 | AC-011, AC-013 | Manual: confirm environment-specific values are supplied at runtime or via protected GitHub configuration, and the parameter example holds no secret or subscription-specific identifier |
| FR-020 | AC-016 | Inspect the bot-authored PR target, CI result, review gate, and absence of production deployment before merge |
| FR-021 | AC-019 | Inspect the readiness guards; verify CI passes with production and preview CD skipped before setup and a main-branch manual run deploys only after the test job passes |
| FR-022 | AC-024 | Manual: inspect `.github/workflows/` on `main` to confirm the generated file is deleted; inspect repository secrets to confirm `AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00` is removed |

> **Note on automated evidence.** This repository's suite (`tests/`) is a DOM/behaviour harness and
> cannot exercise a remote host or a GitHub Actions run, so every criterion above is a documented
> manual check. Adding a repository-hygiene test (asserting no secret-shaped string is committed and
> that workflow actions are SHA-pinned) is proposed under §10 rather than assumed here. Whether AC-016
> holds depends on an owner-configured GitHub branch-protection rule (required review + required CI
> check), which is a documented prerequisite rather than something this repository can assert.

## 9. Edge cases

- **Missing or expired deployment token** — the workflow fails at the deploy step; GitHub Pages is
  unaffected. The failure must not print the token.
- **Rapid successive pushes to `main`** — overlapping runs must not publish a stale revision; the
  workflow must not cancel the deploy of the newest commit in favour of an older one.
- **Push to a non-`main` branch** (e.g. `develop`) — no production deploy occurs.
- **PR previews** — previews are enabled only for same-repository PRs; fork PRs receive no deployment
  secret. Preview environments are public and must be closed when the PR closes.
- **Formspree domain restriction** — the Formspree form's allowed-domain list must include the Azure
  origin, or submissions from it are rejected; the GitHub Pages domain must remain allowed while
  co-hosting.
- **`404.html` semantics** — SWA does not automatically use `404.html` the way GitHub Pages does; the
  routing/response override in `staticwebapp.config.json` must produce the correct status and body.
- **Publicly served repository files** — as on Pages, `README.md`, `specs/**`, and `tests/**` are
  readable at the Azure origin too; nothing published may contain credentials (they must not today).
- **Free-tier limits** — Free tier has a per-app size/storage and bandwidth allowance; the site is
  tiny, but a PR-preview explosion is the realistic risk.
- **Custom-domain absence** — the site is served at the generated `*.azurestaticapps.net` hostname;
  no custom domain is configured in this change.
- **OIDC bootstrap** — an operator must configure the Entra federated credential and resource-group
  RBAC assignment before the infrastructure workflow can provision the resource.
- **Branch protection** — AC-016's review-before-merge guarantee depends on a `main` branch-protection
  rule requiring an approving review and a passing CI check; without it, nothing in the repository
  enforces the gate. This is an owner-configured prerequisite (see plan §5 and T-008).
- **SWA deploy-token handoff** — the ARM deployment does not write GitHub secrets. An operator must
  retrieve the SWA deployment token and add it to the protected GitHub environment before the
  content-deploy workflow can succeed.
- **Initial deployment bootstrap** — the non-secret readiness variable remains disabled until the
  SWA resource and protected token secret are configured; this prevents the implementation PR merge
  from causing a premature production deploy.
- **ARM template adaptation** — the supplied archive includes `repositoryToken` / GitHub-link
  parameters. Those fields must be removed from the checked-in template and parameter example so
  Azure does not create its own workflow or require a broad GitHub PAT.
- **Provisioning scope** — the target resource group must already exist; the workflow does not
  create or modify subscription-level infrastructure.

## 10. Open questions

- [ ] **Co-hosting duration:** when (if ever) should GitHub Pages be retired? For now both stay live
      (owner: Rajeev).
- [ ] **Custom domain:** is a custom domain intended later, and does that change the Formspree
      domain restriction? (owner: Rajeev)
- [ ] **Automated guard:** should the repository gain a hygiene test or CI step that fails on a
      committed secret-shaped string and on non-SHA-pinned actions? See §8 note. (owner: Rajeev)
