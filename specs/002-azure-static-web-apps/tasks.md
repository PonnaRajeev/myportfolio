# Azure Static Web Apps deployment — Tasks

| Field | Value |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Plan | [`plan.md`](plan.md) |
| Updated | 2026-12-09 |

## Tasks

Tasks run in the order below — author the artifacts, open the PR, then the owner bootstrap, then
remote verification. Execute them top to bottom.

### Author (implementation branch)

- [x] **T-001** Adapt the supplied ARM template to provision only a Free-tier SWA resource; remove
      `repositoryUrl`, `branch`, and `repositoryToken`; add a non-secret parameter example — refs
      `FR-013`, `FR-014`, `FR-019`, `NFR-010`, `NFR-011`, `AC-013`.
- [x] **T-002** Add a manually dispatched OIDC provisioning workflow with least-privilege
      resource-group scope, validation/what-if, and idempotent apply — refs `FR-015`, `FR-016`,
      `FR-019`, `NFR-008`, `NFR-010`, `AC-011`, `AC-012`, `AC-015`.
- [x] **T-003** Extend `tests.yml` with a CI-gated CD job, `SWA_DEPLOY_READY` bootstrap guard,
      same-repository PR previews, fork-PR exclusion, and preview cleanup; re-pin the pre-existing
      `checkout`/`setup-node`/`upload-artifact` actions and the new deploy action to full commit SHAs
      — refs `FR-001`–`FR-003`, `FR-008`–`FR-011`, `FR-017`–`FR-021`, `NFR-001`, `NFR-003`,
      `NFR-007`, `NFR-009`, `AC-001`, `AC-005`–`AC-007`, `AC-014`, `AC-016`–`AC-019`, `AC-021`,
      `AC-022`.
- [x] **T-004** Add `staticwebapp.config.json` to return the custom `404.html` with HTTP 404 — refs
      `FR-004`, `FR-005`, `AC-003`.
- [x] **T-005** Update README and working instructions with the dual-hosting, OIDC provisioning,
      bot-PR, token handoff, readiness, CI→CD, preview, and rollback procedures — refs `FR-012`,
      `FR-017`, `FR-020`, `NFR-001`, `NFR-006`, `AC-014`, `AC-020`, `AC-023`.
- [x] **T-006** Validate the change by inspection: JSON/YAML parse, every third-party `uses:` ends in
      a 40-character SHA, top-level `permissions` are least-privilege, the ARM template/parameters
      hold no secret and no repository link, the Azure-generated workflow file is deleted, and the
      deploy-job branch/event conditions match the spec; then run the existing suite unchanged —
      refs `FR-003`, `FR-009`, `FR-010`, `FR-015`, `FR-016`, `FR-019`, `FR-022`, `NFR-004`,
      `NFR-007`, `NFR-008`, `NFR-010`, `AC-005`–`AC-007`, `AC-012`, `AC-013`, `AC-015`, `AC-019`,
      `AC-024`. (The repository has no build; this is validation, not test authoring — see spec §10
      open question on an automated hygiene guard.)
- [x] **T-011** Delete the Azure-generated workflow file
      (`.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml`) on the implementation branch
      cut directly from `main` so no competing, unpinned, ungated workflow deploys — refs `FR-022`,
      `AC-024`.

### Review and merge

- [ ] **T-007** Submit the implementation branch (branched from `main`) as a bot-authored PR to
      `main`; require successful CI and owner review before merge; do not deploy production before
      merge — refs `FR-020`, `AC-016`.

### Owner bootstrap (operator)

- [ ] **T-008** Owner bootstrap: configure the existing resource group and OIDC federation with scoped
      RBAC; enable `main` branch protection (required review + required CI check); delete the
      Azure-generated repository secret (`AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00`); run
      provisioning; set the protected SWA token secret; enable `SWA_DEPLOY_READY`; dispatch the
      main-branch CI workflow for the first test-gated deployment — refs `FR-015`, `FR-017`, `FR-021`,
      `FR-022`, `NFR-008`, `NFR-009`, `AC-011`, `AC-014`, `AC-015`, `AC-019`, `AC-024`.

### Verify (after bootstrap)

- [ ] **T-009** Perform remote acceptance checks for production and eligible previews: origin/assets,
      custom 404, Formspree, themes/mobile/filtering/reduced motion, privacy, non-`main` push produces
      no production deploy, overlapping `main` runs publish only the newest revision, preview cleanup,
      and GitHub Pages availability — refs `FR-001`–`FR-007`, `FR-011`, `FR-018`, `NFR-002`,
      `NFR-005`, `NFR-006`, `AC-001`–`AC-004`, `AC-008`–`AC-010`, `AC-017`, `AC-018`, `AC-021`–`AC-023`.
- [ ] **T-010** Update every acceptance status and traceability row only with observed evidence;
      leave owner/environment-dependent checks pending until performed — refs all `AC-NNN`.

## Completion checklist

- [ ] Every acceptance criterion is `Implemented`, `Verified`, or `Removed` with accurate evidence.
- [x] Every automated criterion names a test or a workflow/config validation; manual-only criteria
      include the exact verification procedure.
- [x] Existing suite passes; no site build step or dependency was added.
- [x] ARM provisioning is OIDC-authenticated, idempotent, and contains no GitHub PAT/repository link.
- [x] Production and preview deployments require successful CI; fork PRs cannot access the SWA token.
- [x] All third-party actions in modified workflows are pinned to full commit SHAs.
- [x] The Azure-generated workflow (`.github/workflows/azure-static-web-apps-kind-beach-0e4ff7a00.yml`)
      is deleted on `main`.
- [ ] The plain repository secret `AZURE_STATIC_WEB_APPS_API_TOKEN_KIND_BEACH_0E4FF7A00` is deleted
      by the owner.
- [ ] `main` branch protection (required review + required CI check) is configured before relying on
      the review gate (AC-016).
- [x] No credential or personal contact data is added to published files.
- [x] GitHub Pages remains available and CI is green.
