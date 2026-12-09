---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-AWS"
classification: "Platform-Specific Technical Standard"
applyTo:
  - "**/aws/**"
  - "**/*aws*.tf"
  - "**/cloudformation/**"
  - "**/cdk.json"
  - "**/template.yaml"
enforcementLevel: "Strict Blocking"
---

# AWS Enterprise Cloud Platform & Copilot Standard

## 1. Operational Purpose & Scope
This standard governs all code, templates, and infrastructure configurations provisioned on Amazon Web Services (AWS). It establishes binding rules for IAM least-privilege, network isolation, cryptographic data protection with AWS KMS, multi-AZ high availability, and automated governance.

## 2. Identity & Access Management (IAM)
- **Zero Static Credentials:** Creation of standalone `aws_iam_access_key` resources is strictly prohibited.
- **OIDC & STS Temporary Credentials:** All workload and CI/CD access must use AWS STS `AssumeRoleWithWebIdentity` backed by OpenID Connect (OIDC) identity providers.
- **No Wildcard Permissions:** Prohibit `"Action": "*"` and `"Resource": "*"` in IAM policies. Every action and ARN must be explicitly scoped.
- **Service-Linked Roles & Boundaries:** Workload roles must attach enterprise IAM permission boundaries (`EnterpriseExecutionBoundary`).

## 3. Network Architecture & Boundary Security
- **Multi-Tier VPC Topology:** All compute workloads must reside in Private Subnets with no direct route to an Internet Gateway.
- **Default VPC Decommissioning:** Default VPCs must be disabled or destroyed. Custom multi-AZ VPCs (spanning >= 3 AZs) are mandatory.
- **Private Endpoints (AWS PrivateLink):** Access to AWS APIs (S3, Secrets Manager, ECR, CloudWatch) from private subnets must traverse VPC Interface or Gateway Endpoints.
- **Security Groups:** Default-deny ingress. Management ports (`22`, `3389`, `5432`, `3306`, `27017`) must never be exposed to `0.0.0.0/0` or `::/0`.

## 4. Cryptographic Controls & Key Management
- **Customer Managed Keys (CMK):** All persistent data storage (EBS volumes, S3 buckets, RDS instances, DynamoDB tables, EFS filesystems) must enforce encryption using AWS KMS Customer Managed Keys. AWS-managed default keys (`aws/s3`, `aws/ebs`) are not permitted for production workloads.
- **S3 Public Access Block:** Every S3 bucket must declare `aws_s3_bucket_public_access_block` enabling all four blocking options (`block_public_acls`, `block_public_policy`, `ignore_public_acls`, `restrict_public_buckets`).
- **TLS Enforcement:** S3 bucket policies must include a deny statement for requests that do not enforce `aws:SecureTransport: "true"` with TLS 1.3/1.2.

## 5. Compute & Container Standards (EKS / ECS / Lambda)
- **Amazon EKS:** Must run with private endpoint access enabled, IAM Roles for Service Accounts (IRSA), AWS VPC CNI with network policies, and EBS KMS disk encryption.
- **AWS ECS Fargate:** Tasks must specify non-root execution, `readOnlyRootFilesystem: true`, and stream logs to CloudWatch using awslogs log driver.
- **AWS Lambda:** Functions must run inside VPC private subnets, enforce Python 3.11+ / Node 20+ runtimes, and inject credentials via IAM Execution Roles.

## 6. Audit, Logging & SRE Telemetry
- **Continuous Audit:** AWS CloudTrail must be enabled with multi-region and organizational log aggregation to an encrypted, immutable S3 bucket.
- **Threat Detection:** AWS GuardDuty, Security Hub, and AWS Config conformance packs must be active across all accounts.
- **CloudWatch EMF:** Application metrics should leverage CloudWatch Embedded Metric Format (EMF) for structured, high-cardinality telemetry.

## 7. Example Output (Terraform Hardened AWS KMS & S3 Pattern)
```hcl
resource "aws_kms_key" "app_storage" {
  description             = "Enterprise CMK for application encrypted storage"
  deletion_window_in_days = 30
  enable_key_rotation     = true

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "Enable IAM User Permissions"
        Effect = "Allow"
        Principal = {
          AWS = "arn:aws:iam::${var.account_id}:root"
        }
        Action   = "kms:*"
        Resource = "*"
      }
    ]
  })

  tags = var.enterprise_tags
}

resource "aws_s3_bucket" "secure_store" {
  bucket        = "enterprise-${var.environment}-useast1-s3-storage-001"
  force_destroy = false
  tags          = var.enterprise_tags
}

resource "aws_s3_bucket_public_access_block" "secure_store" {
  bucket = aws_s3_bucket.secure_store.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "secure_store" {
  bucket = aws_s3_bucket.secure_store.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.app_storage.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}
```
