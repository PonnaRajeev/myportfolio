---
name: "gcp-gke-provisioning"
user-invocable: true
description: "Use when: provisioning a Google Kubernetes Engine (GKE) cluster, configuring Workload Identity, enabling Shielded GKE Nodes, setting up Private Clusters with authorized networks, or configuring Cloud KMS database encryption."
---

# Workflow Overview
The **GCP GKE Provisioning Skill** automates the generation of enterprise-grade, private Google Kubernetes Engine (GKE) clusters. It enforces Workload Identity, private node topologies, master authorized networks, Cloud KMS encryption for cluster secrets, and Datapath V2 (Cilium) network policies.

# Required Input & Prerequisite Checks
1. GCP Shared VPC Service Project with custom subnet and secondary IP ranges for pods/services.
2. Terraform Google Provider `~> 5.20` project structure.
3. Pre-existing Google Cloud KMS key for database (etcd) encryption.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate GKE Provisioning] --> VPC[Step 1: Validate Shared VPC & Secondary Ranges]
    VPC --> KMS[Step 2: Attach Cloud KMS Key for Database Encryption]
    KMS --> Cluster[Step 3: Provision Private GKE Control Plane]
    Cluster --> WI[Step 4: Configure Workload Identity Pool]
    WI --> Nodes[Step 5: Deploy Shielded Node Pools across Zones]
    Nodes --> Policy[Step 6: Enforce Datapath V2 & Network Policies]
```

### Step 1: Subnet & Secondary Range Verification
- Validate secondary IP ranges for `pods` and `services`.
- Assert `private_ip_google_access = true` on the target subnet.

### Step 2: Database Secret Encryption
- Configure `database_encryption` with state `ENCRYPTED` and `key_name` pointing to a Cloud KMS key.

### Step 3: Private Cluster Configuration
- Set `enable_private_nodes = true`.
- Set `enable_private_endpoint = true` (or constrain master authorized networks).

### Step 4: Workload Identity Federation
- Configure `workload_identity_config` with `workload_pool = "${var.project_id}.svc.id.goog"`.

### Step 5: Shielded Node Pools
- Enable `enable_secure_boot = true` and `enable_integrity_monitoring = true`.
- Distribute node pools evenly across regional zones (e.g., `us-central1-a`, `us-central1-b`, `us-central1-c`).

### Step 6: Network Security
- Set `datapath_provider = "ADVANCED_DATAPATH"` (eBPF / Cilium).

# Enforcement Gates & Validation Checklists
- [ ] GKE nodes have zero external public IP addresses.
- [ ] Workload Identity enabled for pod authentication.
- [ ] Cloud KMS etcd database encryption enabled.
- [ ] Shielded Node security features active.
