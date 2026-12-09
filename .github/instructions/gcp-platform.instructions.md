---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-GCP"
classification: "Platform-Specific Technical Standard"
applyTo:
  - "**/gcp/**"
  - "**/*google*.tf"
  - "**/*gcp*.tf"
  - "**/cloudbuild*.yaml"
enforcementLevel: "Strict Blocking"
---

# Google Cloud Platform (GCP) Enterprise Standard

## 1. Operational Purpose & Scope
This standard governs all code, manifests, and infrastructure configurations provisioned on Google Cloud Platform (GCP). It enforces Workload Identity Federation, Customer-Managed Encryption Keys (CMEK), Shared VPC topologies, and hardened Google Kubernetes Engine (GKE) clusters.

## 2. Identity & Access Management (Cloud IAM)
- **Zero Service Account JSON Keys:** Generation or storage of service account private keys (`service_account_key`) is strictly prohibited.
- **Workload Identity Federation:** All external entities (GitHub Actions, Azure DevOps, on-prem nodes) and GKE Pods must authenticate using Google Cloud Workload Identity Federation.
- **Least Privilege Roles:** Use fine-grained predefined roles or custom roles. Broad primitive roles (`roles/owner`, `roles/editor`, `roles/viewer`) are strictly banned for production service accounts.
- **Organization Policies:** Deployments must comply with GCP Organization Policies (e.g., `constraints/iam.disableServiceAccountKeyCreation`, `constraints/compute.vmExternalIpAccess`).

## 3. Network Architecture & Boundary Security
- **Shared VPC Infrastructure:** Application projects must attach as Service Projects to a centralized Host Project managing the Shared VPC.
- **Private Google Access:** All subnets must configure `private_ip_google_access = true`.
- **Private Service Connect (PSC):** Access to managed Google APIs and external SaaS services must use Private Service Connect endpoints.
- **Cloud Armor & WAF:** External HTTP(S) Load Balancers must be fronted by Cloud Armor security policies with rate-limiting, geo-blocking, and OWASP Top 10 rule enforcement.
- **VPC Service Controls (VPC-SC):** Sensitive data projects must be isolated within a strict VPC Service Controls security perimeter to prevent data exfiltration.

## 4. Cryptographic Controls & Cloud KMS
- **Customer-Managed Encryption Keys (CMEK):** Storage buckets (GCS), Compute Engine persistent disks, BigQuery datasets, and Cloud SQL databases must enforce encryption with Cloud KMS keys. Google-default encryption alone is insufficient for enterprise data.
- **Key Ring & Rotation:** Cloud KMS keys must be configured with automated rotation intervals not exceeding 90 days (`rotation_period = "7776000s"`).
- **GCS Uniform Bucket-Level Access:** All Cloud Storage buckets must declare `uniform_bucket_level_access = true`. Public access prevention must be set to `enforced`.

## 5. Container Platforms (Google Kubernetes Engine - GKE)
- **GKE Autopilot or Hardened Standard:** Clusters must enforce:
  - Private Cluster configuration (`enable_private_nodes = true`, `enable_private_endpoint = true` or master authorized networks).
  - Workload Identity enabled (`workload_pool = "${var.project_id}.svc.id.goog"`).
  - Shielded GKE Nodes (Secure Boot and integrity monitoring enabled).
  - Network Policy enabled (Calico or Datapath Provider `ADVANCED_DATAPATH` / Cilium).
  - GKE Database Encryption with Cloud KMS for etcd secrets.

## 6. Observability, Telemetry & Security Command Center
- **Cloud Logging & Cloud Monitoring:** Resources must export audit logs to BigQuery/Cloud Storage via log sinks.
- **Security Command Center (SCC):** Premium tier event threat detection and container threat detection must be enabled across all folders and projects.

## 7. Example Output (Terraform Hardened GCS Bucket with Cloud KMS)
```hcl
resource "google_kms_crypto_key" "storage_key" {
  name            = "enterprise-${var.environment}-gcs-key"
  key_ring        = var.key_ring_id
  rotation_period = "7776000s" # 90 days

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_storage_bucket" "secure_bucket" {
  name                        = "enterprise-${var.environment}-uscentral1-gcs-data-001"
  project                     = var.project_id
  location                    = "US-CENTRAL1"
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  versioning {
    enabled = true
  }

  encryption {
    default_kms_key_name = google_kms_crypto_key.storage_key.id
  }

  labels = var.enterprise_labels
}
```
