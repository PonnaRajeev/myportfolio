---
name: "gcp-security-audit"
user-invocable: true
description: "Use when: executing a Google Cloud Platform security audit, verifying CIS GCP Foundations Benchmark compliance, scanning for service account keys, auditing Cloud Storage bucket policies, or checking Cloud KMS CMEK encryption."
---

# Workflow Overview
The **GCP Security Audit Skill** automates Zero Trust security evaluations across Google Cloud Platform resources. It audits Cloud IAM bindings, GCS buckets, Compute Engine disks, firewall rules, and VPC Service Controls, mapping findings directly to CIS GCP Foundations Benchmark v3.0 and NIST SP 800-53.

# Required Input & Prerequisite Checks
1. Terraform/GCP manifests or environment configuration definitions.
2. Checkov / tfsec scanner available in execution environment.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate GCP Security Audit] --> IAM[Step 1: Audit Cloud IAM & Service Account Keys]
    IAM --> GCS[Step 2: Verify GCS Uniform Access & CMEK Encryption]
    GCS --> Net[Step 3: Audit Firewall Rules & Inbound Management Ports]
    Net --> KMS[Step 4: Verify Cloud KMS Rotation Intervals <= 90 Days]
    KMS --> Org[Step 5: Verify Organization Policy Constraints]
    Org --> Report[Step 6: Emit CIS GCP Compliance Report]
```

### Step 1: Cloud IAM Audit
- Flag primitive roles (`roles/owner`, `roles/editor`) assigned to user or service accounts.
- Flag any `google_service_account_key` resources (private keys).

### Step 2: Cloud Storage (GCS) Audit
- Verify `uniform_bucket_level_access = true`.
- Verify `public_access_prevention = "enforced"`.
- Confirm CMEK encryption with Cloud KMS.

### Step 3: Firewall Rules Audit
- Flag ingress firewall rules allowing `0.0.0.0/0` on ports 22, 3389, 5432, 3306, 27017.

### Step 4: Cloud KMS Key Rotation
- Verify keys configure `rotation_period` less than or equal to 90 days (`7776000s`).

### Step 5: Organization Policy Verification
- Check enforcement of `iam.disableServiceAccountKeyCreation` and `compute.vmExternalIpAccess`.

# Enforcement Gates & Validation Checklists
- [ ] Zero service account JSON keys generated in code.
- [ ] 100% of GCS buckets enforce uniform access and public access prevention.
- [ ] Zero firewall rules permit open management access from internet.
- [ ] Cloud KMS CMEK rotation <= 90 days verified.
