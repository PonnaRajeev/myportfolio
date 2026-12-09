---
name: "azure-aks-provisioning"
user-invocable: true
description: "Use when: provisioning an Azure Kubernetes Service (AKS) cluster, configuring Entra ID RBAC integration, setting up Azure CNI with Cilium, deploying private AKS clusters, or configuring Key Vault CMK encryption sets."
---

# Workflow Overview
The **Azure AKS Provisioning Skill** automates the generation of production-ready, Enterprise-Scale Azure Kubernetes Service (AKS) clusters. It enforces private cluster endpoints, Entra ID integrated RBAC, system-assigned managed identities, Azure CNI Overlay with Cilium, and multi-zone node pools.

# Required Input & Prerequisite Checks
1. Dedicated Azure VNet and private subnet resource IDs across Zones 1, 2, and 3.
2. Terraform `azurerm ~> 3.90` or Azure Bicep project structure.
3. Pre-configured Azure Key Vault with Managed HSM and Disk Encryption Set.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Start[Initiate AKS Provisioning] --> Subnet[Step 1: Validate Private Subnet & Route Table]
    Subnet --> Identity[Step 2: Assign User-Assigned Managed Identity]
    Identity --> Cluster[Step 3: Provision Private AKS Control Plane]
    Cluster --> Entra[Step 4: Enable Entra ID RBAC & Disable Local Accounts]
    Entra --> NodePools[Step 5: Deploy Multi-Zone System & User Node Pools]
    NodePools --> Addons[Step 6: Attach Key Vault Secrets Provider & Cilium]
```

### Step 1: Subnet & Network Verification
- Verify target subnet resides in a private spoke VNet routed to Azure Firewall.
- Ensure no public IPs are assigned to node network interfaces.

### Step 2: Managed Identity Association
- Attach User-Assigned Managed Identity for cluster control plane and kubelet.
- Prohibit Service Principal client secrets.

### Step 3: Private Cluster Provisioning
- Set `private_cluster_enabled = true`.
- Enforce network plugin: `azure` with `network_plugin_mode = "overlay"` and `network_policy = "cilium"`.

### Step 4: Entra ID RBAC & Local Account Disabling
- Configure `azure_active_directory_role_based_access_control` with `admin_group_object_ids`.
- Explicitly set `local_account_disabled = true`.

### Step 5: Multi-Zone Node Pools
- System node pool: `zones = ["1", "2", "3"]`, `only_critical_addons_enabled = true`.
- User node pool: Autoscaling enabled (min 3, max 12) across Zones 1, 2, and 3 with Disk Encryption Set attached.

### Step 6: Diagnostic & Security Add-ons
- Enable `key_vault_secrets_provider`.
- Stream logs to Azure Log Analytics Workspace.

# Enforcement Gates & Validation Checklists
- [ ] `private_cluster_enabled = true` verified.
- [ ] `local_account_disabled = true` verified.
- [ ] Node pools distributed across Availability Zones 1, 2, and 3.
- [ ] Azure Key Vault Secrets CSI driver enabled.
