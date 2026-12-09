---
name: "orr-verification"
user-invocable: true
description: "Use when: executing an Operational Readiness Review (ORR), validating production release readiness, auditing high availability, verifying disaster recovery backups, testing rollback capabilities, or verifying SLO/alerting coverage."
---

# Workflow Overview
The **Operational Readiness Review (ORR) Skill** operationalizes Part 14.2 of the Enterprise Copilot Automation Framework v8 (ECAF-v8). It serves as the final, mandatory gatekeeper evaluating whether a newly built service, infrastructure stack, or application release is operationally resilient, compliant, and auditable for production deployment.

# Required Input & Prerequisite Checks
1. Infrastructure manifests (Terraform/Bicep/CloudFormation).
2. Workload manifests (Kubernetes/Helm/ArgoCD).
3. CI/CD pipeline definitions (`.github/workflows/` or `azure-pipelines.yml`).
4. Observability and alerting rules (PrometheusRule, Datadog monitors, CloudWatch alarms).

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate ORR Review] --> Check1to4[Audit Architecture, HA, Secrets & Network]
    Check1to4 --> Check5to8[Audit Logging, Alerting, DR & Rollback]
    Check5to8 --> Evaluate{All 8 Checks Passed?}
    Evaluate -->|Yes| Signoff[Generate Signed ORR Attestation]
    Evaluate -->|No| Block[Block Promotion & Generate Remediation Plan]
```

### Step 1: High Availability & Multi-AZ Topology
- Inspect compute, database, and container nodes.
- Verify resources are distributed across >= 3 distinct Availability Zones.
- Confirm Auto-Scaling Groups and PodDisruptionBudgets are declared.

### Step 2: Remote State & Persistent Data Encryption
- Verify all storage volumes and object stores declare KMS/Key Vault Customer Managed Keys (CMK).
- Verify remote state backends have versioning and server-side encryption enabled.

### Step 3: Zero-Trust IAM & Least Privilege
- Audit IAM roles and Service Accounts.
- Verify zero wildcard actions (`*`) and zero wildcard resources (`*`).
- Ensure cloud authentication uses OIDC or Managed Identities.

### Step 4: Network Isolation & Ingress Boundary
- Verify default-deny Ingress and Egress network policies.
- Ensure management ports (22, 3389, 5432, 27017) have zero public exposure.
- Confirm TLS 1.3 is enforced on all external endpoints.

### Step 5: Structured Logging & Telemetry
- Validate logs output structured JSON with standard fields (`timestamp`, `level`, `service`, `trace_id`).
- Verify automated PII/credential scrubbing filters.

### Step 6: Actionable Alerting & Runbook Linkage
- Verify alert definitions are tied directly to SLO error budgets.
- Confirm every alert rule features a valid, documented `runbook_url`.

### Step 7: Disaster Recovery & Snapshot Backups
- Verify automated daily snapshot policies with cross-region replication.
- Verify RTO <= 60 minutes and RPO <= 15 minutes for Tier-1 workloads.

### Step 8: Automated Rollback Mechanism
- Verify CI/CD pipeline incorporates automated smoke testing and automated rollback triggers on failure.

# Enforcement Gates & Validation Checklists

| Gate Item | Evaluation Focus | Required Status |
| :--- | :--- | :--- |
| **Check 1: Multi-AZ HA** | Distributed across >= 3 AZs | **PASS** |
| **Check 2: Data Encryption** | CMK KMS / Key Vault on all storage | **PASS** |
| **Check 3: Least Privilege** | Zero wildcard IAM permissions | **PASS** |
| **Check 4: Network Security** | Default-deny; zero open management ports | **PASS** |
| **Check 5: Logging & PII** | Structured JSON with PII scrubbing | **PASS** |
| **Check 6: Alerts & Runbooks** | Actionable SLO alerts with runbook URLs | **PASS** |
| **Check 7: DR & Backup** | Cross-region snapshots; RPO <= 15m | **PASS** |
| **Check 8: Auto-Rollback** | Tested automated rollback logic in pipeline | **PASS** |

# Reference Templates & Expected Outputs
The skill generates an official **ORR Attestation Certificate**:

```markdown
# Operational Readiness Review (ORR) Attestation Report

- **Service / Workload:** `<workload-name>`
- **Target Environment:** `Production`
- **Assessment Verdict:** **APPROVED FOR PRODUCTION** (or BLOCKED)
- **Review Date:** `2026-12-06`
- **Assessing Body:** Enterprise Platform Engineering & SRE CoE

## 1. Evaluation Scorecard
- [x] Multi-AZ High Availability (3 AZs verified)
- [x] Storage Encryption at Rest (KMS CMK verified)
- [x] Zero Wildcard IAM Permissions (Audit passed)
- [x] Network Isolation & Security Groups (Default deny verified)
- [x] Structured JSON Logging & PII Scrubbing (Verified)
- [x] Prometheus SLO Alerts & Runbook URLs (Verified)
- [x] Disaster Recovery & Backup Lifecycle (Verified)
- [x] CI/CD Automated Rollback Mechanism (Verified)

## 2. Production Promotion Sign-Off
All mandatory gates pass without exception. Production promotion may proceed.
```
