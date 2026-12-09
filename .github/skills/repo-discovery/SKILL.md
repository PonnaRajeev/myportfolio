---
name: "repo-discovery"
user-invocable: true
description: "Use when: analyzing a repository, detecting technology stacks, scanning file patterns, identifying IaC, cloud, containers, CI/CD, automation tools, or classifying a repository into ECAF-v8 Archetypes (Type I-IV)."
---

# Workflow Overview
The **Repository Discovery Skill** operationalizes Part 3 of the Enterprise Copilot Automation Framework v8 (ECAF-v8). It executes a deterministic, three-phase assessment of any codebase to identify its technology footprint, detect architectural stacks, and assign a definitive Repository Archetype (Type-I to Type-IV).

This skill provides the factual baseline necessary to generate customized, path-scoped Copilot instruction packs without human guesswork.

# Required Input & Prerequisite Checks
1. **Workspace Root Access:** Read permissions across all repository paths, dotfiles, and manifests.
2. **Detection Baseline:** The ECAF-v8 Technology Detection Matrix covering:
   - IaC (Terraform, OpenTofu, Pulumi, CloudFormation, Bicep, ARM, Crossplane)
   - Cloud Platforms (AWS, Azure, GCP, OCI, Alibaba Cloud, VMware, OpenStack)
   - Container Platforms (Docker, Kubernetes, OpenShift, AKS, EKS, GKE, Rancher, Tanzu)
   - CI/CD (GitHub Actions, Azure DevOps, GitLab, Jenkins, Harness, ArgoCD, FluxCD)
   - Automation (Ansible, Puppet, Chef, SaltStack, Rundeck)
   - Languages (Python, Bash, PowerShell, Go, Java, TypeScript)

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate Discovery] --> Phase1[Phase 1: Manifest & Lockfile Scan]
    Phase1 --> Phase2[Phase 2: File Pattern & Directory Match]
    Phase2 --> Phase3[Phase 3: Content Signature Extraction]
    Phase3 --> Classify[Evaluate Archetype: Type I - IV]
    Classify --> Output[Emit Technology Assessment Report]
```

### Step 1: Phase 1 – Manifest & Lockfile Scanning
Scan the root and subdirectories for deterministic lockfiles and project manifests:
- Terraform / OpenTofu: `.terraform.lock.hcl`, `opentofu.lock.hcl`, `terragrunt.hcl`
- Pulumi: `Pulumi.yaml`, `Pulumi.*.yaml`
- Kubernetes / Helm: `Chart.yaml`, `values.yaml`, `kustomization.yaml`
- CI/CD: `.github/workflows/*.yml`, `azure-pipelines.yml`, `.gitlab-ci.yml`, `Jenkinsfile`
- Automation: `site.yml`, `Puppetfile`, `Policyfile.rb`, `top.sls`
- Dependencies: `pyproject.toml`, `requirements.txt`, `package.json`, `go.mod`, `pom.xml`

### Step 2: Phase 2 – File Pattern & Directory Topology Matching
Inspect directory tree structures for domain-specific paths:
- Infrastructure: `terraform/`, `infra/`, `bicep/`, `cloudformation/`, `modules/`
- Cloud Configurations: `aws/`, `azure/`, `gcp/`, `cdk.json`
- Container Specs: `k8s/`, `manifests/`, `helm/`, `deploy/`, `Dockerfile*`
- Automation Playbooks: `ansible/`, `playbooks/`, `roles/`, `manifests/`
- Scripts: `scripts/`, `tools/`, `*.sh`, `*.ps1`, `*.py`

### Step 3: Phase 3 – Content Signature Extraction
Perform heuristic scanning on matching files to extract provider and runtime versions:
- Look for `provider "aws"`, `provider "azurerm"`, `provider "google"` in `.tf` files.
- Look for `apiVersion: apps/v1`, `kind: Deployment` in `.yaml` files.
- Look for `FROM ...` base image references in Dockerfiles.
- Look for `uses: actions/...` in workflow files.

### Step 4: Archetype Classification
Map the detected matrix to one of four ECAF-v8 Archetypes:
- **Type-I: Core Infrastructure (IaC Heavy):** Dominated by Terraform/Bicep/CloudFormation and cloud configurations.
- **Type-II: Application Workload & Microservices:** Application code accompanied by Dockerfiles, Helm charts, and CI/CD pipelines.
- **Type-III: Platform & Automation Orchestration:** Reusable GitHub Actions, Ansible playbooks, and platform tooling scripts.
- **Type-IV: Enterprise Policy & Architecture Standards:** Centralized governance rules, OPA/Rego policies, and documentation.

# Enforcement Gates & Validation Checklists
- [ ] Every detected technology has at least one verified file path evidence match.
- [ ] No speculative framework assignment without physical lockfiles or syntax matches.
- [ ] Output table explicitly enumerates which `.instructions.md` packs must be generated.

# Reference Templates & Expected Outputs
The skill emits a structured Markdown report formatted as follows:

```markdown
# Repository Technology Assessment & Discovery Report

## 1. Executive Summary
- **Repository Name:** `<repo-name>`
- **Assigned Archetype:** `Type-I: Core Infrastructure` (or Type II-IV)
- **Primary Domain:** Cloud Platform & Infrastructure as Code
- **Assessment Date:** `2026-12-06`

## 2. Technology Inventory Matrix
| Category | Detected Technology | Version / Signature | File Evidence Location | Required Instruction Pack |
| :--- | :--- | :--- | :--- | :--- |
| **IaC** | HashiCorp Terraform | Provider AWS `~> 5.40` | `terraform/vpc/main.tf` | `infrastructure-as-code.instructions.md` |
| **Cloud** | Amazon Web Services | AWS VPC, KMS, S3 | `terraform/modules/s3/` | `cloud-platforms.instructions.md` |
| **CI/CD** | GitHub Actions | Workflows present | `.github/workflows/deploy.yml` | `cicd.instructions.md` |
| **Security** | Checkov / Gitleaks | CI scan steps | `.github/workflows/ci.yml` | `security.instructions.md` (Mandatory) |

## 3. Required ECAF-v8 Instruction Suite
1. `.github/copilot-instructions.md` (Universal Baseline)
2. `.github/instructions/infrastructure-as-code.instructions.md`
3. `.github/instructions/cloud-platforms.instructions.md`
4. `.github/instructions/cicd.instructions.md`
5. `.github/instructions/security.instructions.md`
```
