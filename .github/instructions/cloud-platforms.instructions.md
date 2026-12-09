---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Cloud"
classification: "Domain-Specific Technical Standard"
applyTo:
  - "**/cloud/**/*.tf"
  - "**/aws/**"
  - "**/azure/**"
  - "**/gcp/**"
  - "**/oci/**"
  - "**/vmware/**"
enforcementLevel: "Strict Blocking"
---

# Multi-Cloud & Hybrid-Cloud Architecture Standard

## 1. Purpose & Scope
This standard establishes binding configurations for public hyperscalers (AWS, Microsoft Azure, Google Cloud Platform, Oracle Cloud Infrastructure, Alibaba Cloud) and private enterprise hypervisors (VMware vSphere, OpenStack). It guarantees zero-trust landing zones, high availability (HA), regional disaster recovery (DR), and sovereign data security.

## 2. Global Cloud Architecture Rules
- **Multi-AZ Resilience:** All production compute, container, and database instances must span a minimum of three distinct Availability Zones (AZs) within the designated region.
- **Regional Deployment Consistency:** Non-production and production resources must reside in enterprise-approved regional pairs (e.g., AWS `us-east-1` / `us-west-2`; Azure `eastus` / `centralus`).
- **Data Sovereignty:** Storage resources must comply with jurisdictional regulatory boundaries. Resources must explicitly define geo-restriction boundaries.

## 3. Platform-Specific Standards

### 3.1 Amazon Web Services (AWS)
- **IAM:** Enforce IAM Roles with AWS STS temporary credentials. Never create standalone `aws_iam_access_key` resources.
- **Networking:** Multi-tier VPC architecture (Public Web, Private Application, Isolated Data). Default VPCs must be programmatically destroyed or disabled.
- **Security:** AWS GuardDuty, SecurityHub, and CloudTrail must be enabled with multi-region and organizational log aggregation.

### 3.2 Microsoft Azure
- **Identity:** Enforce Azure Managed Identities (System-assigned or User-assigned) for Azure compute services. Service Principals with long-lived client secrets are prohibited.
- **Networking:** Implement Hub-Spoke virtual network topology with Azure Firewall or Network Virtual Appliances (NVAs). Disable all public IPs on Virtual Network NICs.
- **Governance:** Apply Azure Policy definition links directly to resource groups or subscription scopes.

### 3.3 Google Cloud Platform (GCP)
- **Identity:** Workload Identity Federation must be used for service-to-service and pipeline-to-GCP authentication. Do not generate service account JSON private keys.
- **Networking:** Deploy Shared VPC architecture. Enable Private Google Access across all custom subnets.
- **Security:** Cloud Armor policies must front all external HTTP(S) Load Balancers.

### 3.4 Oracle Cloud Infrastructure (OCI) & Others
- **Compartments:** Strictly isolate resources into dedicated departmental Compartments.
- **VMware / OpenStack:** Virtual machines must use enterprise template gold images, adhere to strict VLAN tagging, and bind to distributed virtual switches with anti-affinity rules.

## 4. Disaster Recovery (DR) and Backup Standards
- Recovery Point Objective (RPO) <= 15 minutes; Recovery Time Objective (RTO) <= 60 minutes for Tier-1 workloads.
- Automated snapshot policies, cross-region replication of immutable object backups, and soft-delete retention windows (minimum 30 days) must be defined on all key storage instances.

## 5. Cost Optimization Guardrails
- Automatically tag compute resources with scheduling rules (`AutoStop: true` for dev/test).
- Do not generate oversized instance SKUs. Compute choices must default to standard enterprise cost-performant types (e.g., AWS Graviton `m6g.*`, Azure `Dpsv5`).
