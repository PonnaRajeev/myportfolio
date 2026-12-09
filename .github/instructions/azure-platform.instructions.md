---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Azure"
classification: "Platform-Specific Technical Standard"
applyTo:
  - "**/azure/**"
  - "**/*azurerm*.tf"
  - "**/*.bicep"
  - "**/bicepconfig.json"
  - "**/azuredeploy*.json"
enforcementLevel: "Strict Blocking"
---

# Microsoft Azure Enterprise Cloud Platform & Copilot Standard

## 1. Operational Purpose & Scope
This standard governs all Infrastructure as Code and cloud configurations deployed on Microsoft Azure. It establishes mandatory requirements for Microsoft Entra ID integration, Managed Identities, Azure Key Vault CMK encryption, Hub-Spoke network isolation, and Azure Kubernetes Service (AKS) governance.

## 2. Identity & Access Management (Entra ID)
- **Zero Static Service Principal Secrets:** Long-lived client secrets are prohibited. All service-to-service authentication must utilize System-Assigned or User-Assigned **Managed Identities**.
- **Workload Identity Federation:** CI/CD runners (GitHub Actions, Azure DevOps) must authenticate to Azure subscriptions exclusively via Entra ID federated credentials.
- **Azure Role-Based Access Control (RBAC):** Assign fine-grained built-in Azure RBAC roles (e.g., `AcrPush`, `Key Vault Secrets User`) or custom roles with minimal actions. `Owner` and `Contributor` roles are prohibited for runtime application identities.
- **Privileged Identity Management (PIM):** Administrative changes require Just-in-Time (JIT) role activation.

## 3. Network Architecture & Boundary Security
- **Hub-Spoke VNet Topology:** Spoke VNets host application workloads. All egress and cross-spoke traffic must traverse the central Hub Azure Firewall or Network Virtual Appliance (NVA).
- **Zero Public IPs on Workloads:** VMs, database instances, and AKS node pools must never assign public IP addresses (`enable_node_public_ip = false`).
- **Azure Private Endpoints:** Ingress to PaaS services (Key Vault, Azure SQL, Blob Storage, ACR) must use Azure Private Endpoints within private subnets with private DNS zone integration.
- **Network Security Groups (NSGs):** Every subnet must associate an NSG with default-deny rules. Ingress from `Internet` to management ports (`22`, `3389`, `5432`, `1433`) is strictly blocked.

## 4. Cryptographic Protection & Key Vault Governance
- **Azure Key Vault with Managed HSM:** All secrets, certificates, and cryptographic keys must reside in Azure Key Vault with soft-delete (retention >= 90 days) and purge protection enabled.
- **Customer-Managed Key (CMK) Encryption:** All Managed Disks, Storage Accounts, and Azure SQL databases must enforce double encryption at rest using Key Vault Customer Managed Keys via Disk Encryption Sets.
- **Storage Account Security:** Mandatory settings: `min_tls_version = "TLS1_2"`, `enable_https_traffic_only = true`, and `public_network_access_enabled = false`.

## 5. Container & Application Platforms (AKS / Container Apps)
- **AKS Private Cluster:** Clusters must enable `private_cluster_enabled = true` or restrict API server access via authorized IP ranges.
- **Identity & RBAC:** Enable Entra ID RBAC integration (`azure_active_directory_role_based_access_control`) and disable local admin accounts (`local_account_disabled = true`).
- **Network Policy & Mesh:** Enforce Azure CNI with Cilium eBPF or Azure Network Policies.
- **Availability Zones:** Node pools must span Zones `["1", "2", "3"]`.

## 6. Observability, Security & Microsoft Sentinel
- **Diagnostic Settings:** 100% of provisioned Azure resources must stream audit metrics and logs to an enterprise Log Analytics Workspace.
- **Microsoft Defender for Cloud:** Defender for Containers, Defender for Storage, and Defender for Key Vault must be enabled.
- **Azure Policy:** Code must satisfy enterprise Azure Policy initiatives (e.g., CIS Microsoft Azure Foundations Benchmark).

## 7. Example Output (Bicep Hardened Key Vault & Private Endpoint Pattern)
```bicep
param location string = resourceGroup().location
param keyVaultName string
param subnetId string
param tags object

resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: keyVaultName
  location: location
  tags: tags
  properties: {
    sku: {
      family: 'A'
      name: 'premium'
    }
    tenantId: subscription().tenantId
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    enablePurgeProtection: true
    publicNetworkAccess: 'Disabled'
    networkAcls: {
      defaultAction: 'Deny'
      bypass: 'AzureServices'
    }
  }
}

resource privateEndpoint 'Microsoft.Network/privateEndpoints@2023-09-01' = {
  name: '${keyVaultName}-pe'
  location: location
  tags: tags
  properties: {
    subnet: {
      id: subnetId
    }
    privateLinkServiceConnections: [
      {
        name: '${keyVaultName}-conn'
        properties: {
          privateLinkServiceId: keyVault.id
          groupIds: [
            'vault'
          ]
        }
      }
    ]
  }
}
```
