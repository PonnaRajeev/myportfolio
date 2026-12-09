---
name: "iac-drift-remediation"
user-invocable: true
description: "Use when: identifying infrastructure state drift, reconciling Terraform/OpenTofu state files, remediating policy-as-code violations from Checkov or TFLint, or refactoring unmanaged cloud resources into compliant modules."
---

# Workflow Overview
The **IaC Drift Remediation Skill** guides platform and DevOps engineers through detecting, analyzing, and eliminating configuration drift between declarative IaC definitions (Terraform, OpenTofu, Bicep) and live cloud provider infrastructure.

It incorporates automated policy-as-code remediation, enforces standard tagging dictionaries, and ensures idempotent state convergence without service disruption.

# Required Input & Prerequisite Checks
1. Access to active IaC manifests and plan outputs (`terraform plan -detailed-exitcode`).
2. TFLint and Checkov CLI tools available in the execution environment or CI logs.
3. Access to cloud backend state configuration (S3, Azure Blob, or GCS).

# Step-by-Step Execution Plan

```mermaid
graph TD
    Trigger[Drift Alert / CI Failure] --> AnalyzePlan[Step 1: Inspect Detailed Plan Output]
    AnalyzePlan --> Categorize[Step 2: Classify Drift Root Cause]
    Categorize --> PolicyCheck[Step 3: Run Policy as Code Scan]
    PolicyCheck --> Refactor[Step 4: Refactor Manifests & Import State]
    Refactor --> Validate[Step 5: Verify Idempotency & Clean Plan]
```

### Step 1: Inspect Detailed Plan Output
- Run `terraform plan -detailed-exitcode` or inspect scheduled drift pipeline logs.
- Identify drifted resources: modified attributes (`~`), unplanned replacements (`-/+`), or out-of-band deletions (`-`).

### Step 2: Classify Drift Root Cause
- **Out-of-Band Console Changes:** An engineer made manual changes in the AWS/Azure/GCP console.
- **Provider API Defaults Drift:** Upstream provider updates altered default attribute values.
- **Missing Dynamic Attributes:** Attributes computed at runtime (e.g., dynamic tags, lifecycle rules) not captured in code.

### Step 3: Run Policy-as-Code Verification
- Execute `checkov -d .` and `tflint --recursive` to ensure any proposed code adjustments do not introduce security regressions.
- Verify compliance with ECAF-v8 tagging and naming taxonomies.

### Step 4: Refactor Code & Reconcile State
- If the out-of-band change was legitimate, codify the live state into the corresponding `.tf` or `.bicep` module.
- If out-of-band resources were created manually, generate `import` blocks or run `terraform import` into standard module structures.
- If the out-of-band change was unauthorized, configure the plan to overwrite and restore the desired state.

### Step 5: Verify Idempotency
- Execute a final `terraform plan`.
- Ensure output reads: `No changes. Your infrastructure matches the configuration.`

# Enforcement Gates & Validation Checklists
- [ ] No plaintext secrets added during state reconciliation.
- [ ] Refactored resources retain all mandatory ECAF-v8 enterprise tags (`Organization`, `CostCenter`, `Owner`, `Environment`).
- [ ] Remote state locks are active throughout the remediation lifecycle.
- [ ] Checkov scan passes with zero `CRITICAL` or `HIGH` violations.

# Reference Templates & Expected Outputs

### Terraform Import & Reconciled Resource Example
```hcl
# Import block for reconciling unmanaged live resource
import {
  to = module.security_monitoring.aws_s3_bucket.remediated_bucket
  id = "acme-fin-prod-useast1-s3-security-001"
}

# Compliant codified resource matching live infrastructure
module "security_monitoring" {
  source      = "../modules/hardened-s3"
  bucket_name = "acme-fin-prod-useast1-s3-security-001"
  kms_key_arn = var.enterprise_kms_key_arn

  standard_tags = {
    Organization = "EnterpriseGlobal"
    BusinessUnit = "FinTech"
    Environment  = "Production"
    CostCenter   = "CC-84920"
    Owner        = "platform-sre@enterprise.com"
    DataClass    = "Confidential-PII"
    ManagedBy    = "Terraform"
  }
}
```
