---
name: "aws-security-audit"
user-invocable: true
description: "Use when: executing an AWS security audit, verifying CIS AWS Foundations Benchmark compliance, scanning for wildcard IAM actions, checking S3 public access blocks, or validating AWS KMS key rotation."
---

# Workflow Overview
The **AWS Security Audit Skill** automates Zero Trust security assessments across AWS configurations. It audits IAM policies, S3 buckets, Security Groups, KMS encryption, and logging configurations, mapping all findings directly to the CIS AWS Foundations Benchmark v3.0 and NIST SP 800-53.

# Required Input & Prerequisite Checks
1. Terraform/CloudFormation code or AWS environment definitions.
2. Checkov / tfsec security scanner installed or available in CI.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate AWS Security Audit] --> IAM[Step 1: Audit IAM & Eliminate Wildcards]
    IAM --> S3[Step 2: Verify S3 Public Blocks & CMK Encryption]
    S3 --> Net[Step 3: Audit Security Groups & Management Ports]
    Net --> KMS[Step 4: Verify KMS Customer Managed Keys & Rotation]
    KMS --> Log[Step 5: Verify CloudTrail, Config & GuardDuty]
    Log --> Report[Step 6: Emit CIS AWS Compliance Register]
```

### Step 1: IAM Least Privilege Scan
- Flag any policy statement with `"Action": "*"` or `"Resource": "*"`.
- Flag standalone `aws_iam_access_key` resources.

### Step 2: S3 Storage Boundary Scan
- Verify every bucket declares `aws_s3_bucket_public_access_block` with all 4 flags set to true.
- Verify SSE configuration specifies `aws:kms` with a valid KMS CMK ARN.

### Step 3: Security Group & Network Scan
- Flag rules permitting inbound CIDR `0.0.0.0/0` on ports 22, 3389, 5432, 3306, 27017, 2379.

### Step 4: Cryptographic Key Scan
- Verify KMS keys configure `enable_key_rotation = true`.
- Confirm EBS, RDS, and S3 resources use CMK instead of default AWS managed keys.

### Step 5: Audit & Telemetry Scan
- Confirm CloudTrail logs are encrypted with KMS and aggregated across all regions.

# Enforcement Gates & Validation Checklists
- [ ] Zero wildcard IAM actions.
- [ ] 100% of S3 buckets feature public access blocks and KMS encryption.
- [ ] Zero management ports exposed to the public internet.
- [ ] CloudTrail multi-region logging verified active.
