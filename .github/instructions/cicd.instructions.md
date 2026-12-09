---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-CICD"
classification: "Domain-Specific Technical Standard"
applyTo:
  - ".github/workflows/**/*.yml"
  - "**/azure-pipelines*.yml"
  - "**/.gitlab-ci.yml"
  - "**/Jenkinsfile*"
  - "**/.harness/**/*.yaml"
  - "**/argocd/**/*.yaml"
enforcementLevel: "Strict Blocking"
---

# Enterprise CI/CD Pipeline & Continuous Delivery Standard

## 1. Purpose & Scope
This instruction defines requirements for synthesizing continuous integration and delivery pipelines across GitHub Actions, Azure DevOps, GitLab CI, Jenkins, Harness, ArgoCD, and FluxCD.

## 2. Fundamental Security & Pipeline Integrity Controls
- **Immutable Action Pinning:** All third-party GitHub Actions or shared pipeline tasks must be pinned to a full-length cryptographic commit SHA (40 characters). Floating tags (`@v3`, `@main`) are strictly banned.
  *Compliant:* `uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4.1.1`
- **Minimal Workflow Permissions:** GitHub Actions must explicitly specify top-level `permissions` block adhering to least privilege. Workflows must default to `contents: read` unless specific deployment tokens are required.
- **OIDC Secretless Authentication:** Pipelines targeting cloud providers must use OpenID Connect (OIDC) federation. Long-lived credentials (`AWS_SECRET_ACCESS_KEY`, `AZURE_CLIENT_SECRET`) are prohibited.

## 3. Mandatory Quality & Security Scanning Gates
Every build pipeline must systematically incorporate the following validation phases prior to packaging:
1. **Source Code Static Analysis (SAST):** SonarQube, CodeQL, or Semgrep.
2. **Software Composition Analysis (SCA):** Snyk, Dependency-Check, or Trivy vulnerability scanning.
3. **Secret Scanning:** Trufflehog or Gitleaks validation failing on unencrypted patterns.
4. **IaC Security Scanning:** Checkov, tfsec, or KICS executing against infrastructure code.
5. **Container Image Scanning:** Trivy or Grype scanning container images; presence of `CRITICAL` or `HIGH` vulnerabilities must break the build.

## 4. Pipeline Promotion and Gating
- Production deployments require explicit Environment Protection Rules, mandatory approvals from designated code owners, and signed Git release tags.
- Post-deployment smoke tests and automated rollbacks must be declared within all continuous delivery stages.

## 5. Example GitHub Actions Enterprise Pipeline
```yaml
name: Enterprise Build & Verification Gate

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read
  security-events: write
  id-token: write

jobs:
  validate:
    name: Code & Security Gate
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Source Code
        uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4.1.1
        with:
          fetch-depth: 0

      - name: Run Secret Scanner (Gitleaks)
        uses: gitleaks/gitleaks-action@f9191d4e0e2d5ef85514b8dbf287114b35e39668 # v2.3.4
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}

      - name: Static Security Analysis (Semgrep)
        uses: returntocorp/semgrep-action@713efdd345f30344b036577e8acf165947a5cac3 # v1.0.0
        with:
          config: >-
            p/security-audit
            p/secrets

      - name: Run Trivy Vulnerability Scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          ignore-unfixed: true
          severity: 'CRITICAL,HIGH'
          exit-code: '1'
```
