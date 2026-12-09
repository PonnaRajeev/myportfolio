---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-IaC"
classification: "Domain-Specific Technical Standard"
applyTo:
  - "**/*.tf"
  - "**/*.tofu"
  - "**/*.bicep"
  - "**/*.json"
  - "**/Pulumi*.yaml"
  - "**/crossplane/**/*.yaml"
enforcementLevel: "Strict Blocking"
---

# Infrastructure as Code (IaC) Engineering & Copilot Standard

## 1. Purpose & Scope
This standard governs the generation of Infrastructure as Code across Terraform, OpenTofu, Pulumi, CloudFormation, Bicep, ARM, and Crossplane. It enforces high availability, immutable provisioning, zero-drift execution, and centralized security posture enforcement.

## 2. Core Architectural Standards
- **Remote State Locking:** Local state files are strictly prohibited. State must reside in centralized, encrypted backends (AWS S3 with DynamoDB locking, Azure Blob with lease locking, GCP GCS with object locking) with versioning enabled.
- **Environment Isolation:** Hard-code zero environment boundaries. Deployments must utilize distinct state files per environment (`dev`, `stage`, `prod`, `dr`). Never rely on directory traversal or dynamic workspace switching to separate security zones.
- **Modular Topology:** Decompose infrastructure into reusable, composable modules following the Standard Module Structure:
  ```
  module-name/
  ├── main.tf (or main.bicep, etc.)
  ├── variables.tf
  ├── outputs.tf
  ├── versions.tf
  └── README.md
  ```

## 3. Required Generative Behaviors
1. **Explicit Provider Blocks:** Always declare exact provider source registries and constrain provider versions using pessimistic operator constraints (e.g., `~> 5.40`).
2. **Comprehensive Resource Tagging:** Every taggable resource must include the standard enterprise tagging map:
   - `Environment`: (`dev` | `stage` | `prod`)
   - `CostCenter`: Alphanumeric financial billing string
   - `Owner`: Platform or engineering team email
   - `ManagedBy`: (`Terraform` | `OpenTofu` | `Pulumi` | `Bicep` | `Crossplane`)
   - `SecurityZone`: (`Public` | `Internal` | `Restricted` | `PCI-DSS`)
3. **Variable Typing & Validation:** All variable declarations must possess explicit `type` constraints, a clear `description`, and validation blocks asserting boundary rules:
   ```hcl
   variable "environment" {
     type        = string
     description = "Deployment target environment."
     validation {
       condition     = contains(["dev", "stage", "prod"], var.environment)
       error_message = "The environment variable must be dev, stage, or prod."
     }
   }
   ```

## 4. Prohibited IaC Behaviors
- **Provisioners Avoidance:** Do not use `local-exec` or `remote-exec` provisioners unless an automated platform ticket approves cloud-init or custom extension impossibility.
- **Hardcoded CIDRs:** Subnet IP CIDR blocks must never be hardcoded into child modules. Utilize dynamic IPAM lookups or root module variables.
- **Plaintext Secret References:** Never pass database passwords or API tokens via variable defaults or plaintext files. Use dynamic references to HashiCorp Vault, AWS Secrets Manager, or Azure Key Vault.

## 5. Security & Compliance Rules
- **Block Storage Encryption:** Enforce server-side encryption with customer-managed keys (CMK) on all disk volumes (`aws_ebs_volume`, `azurerm_managed_disk`).
- **Object Storage Access Control:** Explicitly configure bucket-level public access blocks, access logging, and lifecycle transition rules.
- **Compute Isolation:** Deploy compute nodes into private subnets without public IPv4 assignments. Ingress must traverse application gateways, load balancers, or secure bastion proxies.

## 6. Output & Interface Expectations
Synthesized modules must emit clear, non-sensitive output attributes for dependent layers (e.g., IDs, ARNs, private IP references, and FQDNs). Sensitive outputs (e.g., connection strings) must be marked `sensitive = true`.

## 7. Example Output (Terraform Secure S3 Pattern)
```hcl
resource "aws_s3_bucket" "audit_logs" {
  bucket        = var.bucket_name
  force_destroy = false

  tags = merge(var.standard_tags, {
    Name = var.bucket_name
  })
}

resource "aws_s3_bucket_versioning" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = var.kms_key_arn
      sse_algorithm     = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```
