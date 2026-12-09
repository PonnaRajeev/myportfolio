# Portfolio

Personal portfolio site for **Rajeev Ponna** — OpenShift Platform / Production Operations Engineer.

**Live:** https://ponnarajeev.github.io/myportfolio/

## About

A static, no-build portfolio built with plain HTML, CSS and JavaScript. It presents a professional
summary, technical skills, production platform projects, achievements, and a contact form.

## Structure

| File | Purpose |
|---|---|
| `index.html` | Page markup — hero, skills, projects, achievements, contact |
| `styles.css` | Design tokens, light/dark theming, responsive layout |
| `script.js` | Theme toggle, mobile nav, project filtering, counters, scroll reveal, form validation |
| `404.html` | Custom not-found page |
| `specs/` | Specifications (spec-driven development) — convention, templates, worked example |
| `tests/` | Dependency-free browser test suite (58 tests) plus a headless jsdom runner |
| `.github/instructions.md` | Contributor and AI-agent working instructions (not published) |
| `.github/` | CI workflow, review agent, SDD prompts, PR/issue templates, and the `test-changes` skill |

No build step, no dependencies, no framework. Open `index.html` directly or serve the folder.

## Features

- **Dark / light theme** — persisted in `localStorage`, defaults to the OS preference
- **Project filtering** — filter cards by technology (OpenShift, IBM Middleware, Security, Automation, Storage)
- **Scroll reveal** — sections animate in via `IntersectionObserver`
- **Animated counters** — hero statistics count up when scrolled into view
- **Contact form** — client-side validation plus AJAX submission to Formspree
- **Accessibility** — skip link, semantic landmarks, focus-visible rings, ARIA live regions
- **Responsive** — mobile navigation and fluid grids down to small screens
- **Reduced motion** — animations disabled when the OS requests it

## Spec-driven development

Behavioural changes are specified in [`specs/`](specs/) before implementation: a `spec.md`
(requirements + testable acceptance criteria + traceability), a `plan.md`, and a `tasks.md`.
Use workspace skills `/app-plan`, `/app-tasks`, `/app-plan-review`, `/app-review-fix`, and
`/app-implement`, or read
[`specs/README.md`](specs/README.md) for the workflow. These skills are available as slash commands
in the Copilot harness. After `/app-plan-review` reports findings, `/app-review-fix` resolves them in
the spec, plan, and tasks before implementation starts.
[`specs/001-contact-form/`](specs/001-contact-form/) is a worked example traced to the existing tests.

Small, non-behavioural edits do not need a spec.

## Contact form

The form posts to [Formspree](https://formspree.io) (`https://formspree.io/f/myewovev`), which emails
each submission and stores it in the Formspree dashboard.

Notes for anyone forking this:

- Replace the form ID with your own — submissions go to the account that owns it.
- Formspree rejects submissions from `file://` pages, so the form only works once deployed over `https://`.
- The free tier allows 50 submissions per month and keeps a 30-day dashboard archive. Submissions are
  emailed too, so keep those emails if you want longer history.
- Enable **Restrict to domain** in the Formspree form settings so only this site can submit to the endpoint.
- No personal contact details (email or phone) are published in the markup; the form and the LinkedIn
  profile are the contact routes.

## Local preview

```bash
# Any static server works, for example:
python -m http.server 8000
# then open http://localhost:8000
```

## Tests

The suite is dependency-free and runs in a browser — no install, no build.

```bash
# Browser: open tests/index.html  → expect "58 passed, 0 failed"
# Headless (CI only, requires Node):
npm install --no-save jsdom@24
node tests/run.js
```

It covers field validation, the contact form (including duplicate-submit and failure paths), project
filtering, theme toggle, mobile nav, and PRIVACY regressions. It does **not** test layout or visual
rendering — check a CSS change in a browser, in both themes.

CI runs the suite on every push and pull request (`.github/workflows/tests.yml`).

## Deployment

The portfolio uses an additive **dual-hosting** model:

1. **GitHub Pages (Primary):** Hosted from the `main` branch root. Any push to `main` redeploys automatically.
   URL: `https://ponnarajeev.github.io/myportfolio/`
2. **Azure Static Web Apps (Secondary):** Hosted on the Azure Free tier at the default SWA hostname over HTTPS.

### Azure Static Web Apps Architecture & Operations

- **Infrastructure Provisioning:** An adapted ARM template (`infra/azure/static-web-apps/template.json`) provisions a standalone Free-tier `Microsoft.Web/staticSites` resource without repository linking or PAT requirements. Provisioned via manually dispatched workflow (`.github/workflows/azure-static-web-apps-provision.yml`) using GitHub Actions OIDC federation.
- **Content Deployment:** Continuous delivery is integrated directly into `.github/workflows/tests.yml`. Content is deployed to Azure SWA only after the test suite passes.
  - Production deployments trigger on push to `main` or manual dispatch on `main`.
  - Preview deployments trigger for same-repository pull requests after tests pass; preview environments are automatically closed when the PR is closed.
  - Fork pull requests execute CI tests only and never receive deployment credentials.
- **Secret & Readiness Governance:**
  - Deployment uses the `AZURE_STATIC_WEB_APPS_API_TOKEN` secret scoped strictly to the protected `production` GitHub Actions environment.
  - Deploy jobs are gated by the `SWA_DEPLOY_READY` repository variable (`true`). If disabled or unset, deployment jobs are skipped without failing CI.
- **Bot-Authored PR Workflow:** Implementation changes are submitted via pull request; CI must pass and review is required before merging into `main`. Production deployment occurs only after merge.
- **Rollback & Co-hosting Reversibility:** GitHub Pages remains fully operational throughout. Removing Azure workflows or `staticwebapp.config.json` removes the Azure deployment path without affecting Pages. Deleting the provisioned Azure resource is a separate operator action in Azure.

```bash
git add .
git commit -m "Describe the change"
git push
```

## Prerequisites

- **Local preview:** None. No package manager, no build tooling, no environment variables.
- **Azure Deployment (Optional/Operator):** Azure resource group, Entra ID OIDC federated identity, and the `AZURE_STATIC_WEB_APPS_API_TOKEN` environment secret.
