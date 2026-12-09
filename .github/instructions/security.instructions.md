---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Security"
classification: "Domain-Specific Technical Standard"
applyTo:
  - "**"
enforcementLevel: "Absolute Veto"
---

# Enterprise Security, Zero Trust & Cryptographic Standard

## 1. Purpose & Authority
This standard defines absolute security requirements. Operating under the Principle of Absolute Veto, these rules supersede all other repository instructions, functional requests, or rapid prototyping shortcuts.

## 2. Cryptographic Controls
- **Cipher Suites & Protocols:** Only TLS 1.3 or TLS 1.2 with FIPS 140-3 validated cryptographic ciphers (ECDHE-ECDSA-AES256-GCM-SHA384, ECDHE-RSA-AES256-GCM-SHA384) are permitted. SHA-1, MD5, DES, 3DES, and RC4 are explicitly banned.
- **Key Generation:** Asymmetric keys must be RSA >= 3072-bit or ECC >= 256-bit (SECP256R1/Ed25519). Symmetric encryption must employ AES-256-GCM or ChaCha20-Poly1305.
- **Key Rotation Policy:** All data encryption keys must be configured with automated cryptographic key rotation policies not exceeding 365 days.

## 3. Secret Zeroization and Credential Management
- No secret, credential, token, key, or sensitive string may be generated into code, mock files, commit messages, or comments.
- Applications must consume secrets via mounted RAM-backed file shares (e.g., Kubernetes `emptyDir` memory volumes) or direct API fetches against approved KMS/Vault endpoints.
- Environment variables containing sensitive credentials must be rejected if process inspection cannot be disabled.

## 4. Supply Chain Security & Software Integrity
- **Software Bill of Materials (SBOM):** Build routines must generate an SPDX or CycloneDX format SBOM artifact signed using Sigstore Cosign.
- **Dependency Provenance:** Base images, packages, and binaries must be verified using cryptographically signed provenance assertions (SLSA Level 3+).
- **External Network Downloads:** Running unverified remote files directly into interpreters (e.g., `wget -qO- https://... | sh`) is prohibited. All downloads must download, calculate SHA-256 checksums against an expected hash, and verify signatures before execution.

## 5. Network Security Boundaries
- **Default Ingress/Egress:** Zero ingress and egress by default. All firewall, network security group (NSG), security group, and proxy configs must define explicit, granular CIDR boundaries and port assignments.
- **Management Ports:** Remote management interfaces (SSH, RDP, WinRM) must never be exposed to public networks. Access must require private zero-trust Network Access (ZTNA) or corporate VPN tunnels.
