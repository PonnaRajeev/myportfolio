---
name: "azure-policy-enforcement"
user-invocable: true
description: "Use when: evaluating Azure Policy compliance, running PSRule for Azure, auditing Network Security Groups, checking Azure Key Vault soft-delete protection, or verifying CIS Microsoft Azure Benchmark alignment."
---

# Workflow Overview
The **Azure Policy Enforcement Skill** operationalizes continuous compliance and pre-merge policy validation for Azure infrastructure. It executes static compliance checks against Azure Resource Manager templates, Bicep files, and Terraform modules, enforcing CIS Microsoft Azure Foundations Benchmark and enterprise Azure Policy initiatives.

# Required Input & Prerequisite Checks
1. Azure Bicep, ARM templates, or Terraform `azurerm` manifests.
2. PSRule for Azure CLI or Checkov scanner available in CI/IDE.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate Azure Policy Check] --> Identity[Step 1: Audit Managed Identities & RBAC]
    Identity --> KV[Step 2: Verify Key Vault HSM, Soft-Delete & Purge]
    KV --> Storage[Step 3: Audit Storage Accounts & CMK Encryption]
    Storage --> NSG[Step 4: Audit NSGs & Inbound Management Ports]
    NSG --> Diag[Step 5: Verify Diagnostic Settings & Log Analytics]
    Diag --> Report[Step 6: Emit Azure Compliance Scorecard]
```

### Step 1: Managed Identity & Least Privilege
- Assert 100% of compute and application services utilize Managed Identities.
- Flag any hardcoded `client_secret` or `client_id` in configuration files.

### Step 2: Key Vault Governance
- Confirm `enable_rbac_authorization = true`.
- Confirm `soft_delete_retention_days >= 90` and `purge_protection_enabled = true`.
- Confirm `public_network_access_enabled = false`.

### Step 3: Storage Account Hardening
- Assert `min_tls_version = "TLS1_2"`.
- Assert `allow_nested_items_to_be_public = false`.
- Assert `infrastructure_encryption_enabled = true` (double encryption at rest).

### Step 4: Network Security Group (NSG) Rules
- Flag any rule with `source_address_prefix = "*"` or `"Internet"` targeting ports 22, 3389, 5432, 1433, 445.

### Step 5: Diagnostic Logging
- Verify diagnostic settings attached to every resource sending logs to Log Analytics.

# Enforcement Gates & Validation Checklists
- [ ] Zero static client secrets in repository.
- [ ] All Storage Accounts require TLS 1.2+ and private endpoints.
- [ ] NSG rules block all inbound internet management traffic.
- [ ] Soft-delete and purge protection active on Key Vaults.
