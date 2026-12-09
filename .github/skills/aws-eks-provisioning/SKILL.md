---
name: "aws-eks-provisioning"
user-invocable: true
description: "Use when: provisioning an Amazon EKS cluster, configuring IAM Roles for Service Accounts (IRSA), setting up AWS VPC CNI with network policies, configuring EKS KMS secret encryption, or deploying hardened EKS managed node pools."
---

# Workflow Overview
The **AWS EKS Provisioning Skill** guides the automated generation and deployment of enterprise-grade, CIS-compliant Amazon EKS clusters. It enforces private control plane endpoints, IAM Roles for Service Accounts (IRSA), envelope encryption for Kubernetes secrets using AWS KMS, and multi-AZ managed node groups.

# Required Input & Prerequisite Checks
1. AWS VPC with at least 3 private subnets across 3 distinct Availability Zones.
2. Terraform AWS Provider `~> 5.40` or AWS CDK project structure.
3. Pre-existing AWS KMS Customer Managed Key ARN for cluster encryption.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate EKS Provisioning] --> VPC[Step 1: Validate Multi-AZ Subnets & VPC Endpoints]
    VPC --> KMS[Step 2: Attach AWS KMS Customer Managed Key]
    KMS --> ControlPlane[Step 3: Provision Private EKS Control Plane]
    ControlPlane --> IRSA[Step 4: Enable OIDC Provider & IRSA Roles]
    IRSA --> NodeGroups[Step 5: Deploy Hardened Managed Node Groups]
    NodeGroups --> Policy[Step 6: Enforce AWS VPC CNI Network Policies]
```

### Step 1: Validate Multi-AZ Subnet Topologies
- Assert private subnets span >= 3 AZs.
- Ensure subnets carry the tag: `kubernetes.io/role/internal-elb: "1"`.

### Step 2: Configure Envelope Encryption with AWS KMS
- Configure cluster `encryption_config` with KMS CMK ARN targeting `"secrets"`.

### Step 3: Provision EKS Cluster Resource
- Configure `endpoint_private_access = true` and `endpoint_public_access = false`.
- Enable control plane logging: `api`, `audit`, `authenticator`, `controllerManager`, `scheduler`.

### Step 4: Enable OIDC Federation & IRSA
- Deploy IAM OIDC identity provider matching the cluster OIDC issuer URL.
- Create least-privilege IAM roles for application ServiceAccounts.

### Step 5: Provision Hardened Node Groups
- Multi-AZ node groups across private subnets.
- Enforce EBS volume KMS CMK encryption and IMDSv2 metadata tokens required (`http_tokens: "required"`).

### Step 6: Network Policies & Verification
- Enable Calico or AWS VPC CNI network policy support.
- Validate with `checkov -d .` for zero EKS security violations.

# Enforcement Gates & Validation Checklists
- [ ] Control plane private endpoint enabled; public endpoint disabled.
- [ ] Secrets envelope encryption enabled with AWS KMS CMK.
- [ ] Node groups distributed across >= 3 Availability Zones.
- [ ] IMDSv2 enforced (`http_tokens = "required"`, hop limit <= 1).
