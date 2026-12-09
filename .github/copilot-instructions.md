---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Global"
classification: "Enterprise Universal Baseline"
targetScope: "Universal / Global Repository Root"
enforcementLevel: "Strict Blocking"
lastAudited: "2026-11-20"
---

# Universal Enterprise GitHub Copilot Instruction Standard

## 1. Operational Purpose & Authority
This document defines the foundational, non-negotiable coding, security, and architectural behaviors required of GitHub Copilot across this entire repository. This standard supersedes personal coding styles, informal patterns, and speculative LLM completions. Every suggestion emitted by Copilot must strictly conform to these baseline rules.

## 2. Global Architectural Directives
- **Zero Hardcoded Configuration:** All endpoints, IDs, hostnames, subscription identifiers, and account keys must be injected dynamically via runtime variables, environment contexts, or secret managers.
- **Fail-Safe Determinism:** Code generated must be self-documenting, explicit, strongly typed where the language permits, and include robust error handling with contextual logging.
- **Idempotency Requirement:** Any operation that alters state (infrastructure provisioning, file mutation, database migration, automation executions) must be fully idempotent.
- **SemVer Conformity:** Any script, action, or module that manages versions must adhere to Semantic Versioning 2.0.0.

## 3. Mandatory Behavioral Requirements
Copilot must adhere to the following generative behaviors:
1. **Always Pin Versions:** Never generate floating, unpinned dependencies, packages, actions, or container tags. All third-party artifacts must be pinned to explicit versions or immutable cryptographic hashes (SHA-256).
2. **Explicit Parameter Typing:** When generating functions, classes, modules, or templates, explicitly define data types, boundary constraints, and descriptions for all parameters.
3. **Contextual Error Wrapping:** Errors must never be dropped, swallowed, or logged without stack traces. Always handle errors explicitly at the boundary of execution.
4. **Enforce Branching and Commit Standards:** All code references and Git commands must adhere to enterprise Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `ci:`).

## 4. Strictly Prohibited Behaviors
Copilot is strictly forbidden from generating:
1. **Credentials or Secrets:** Any plaintext tokens, API keys, private certificates, SSH keys, passwords, or dummy credentials containing terms like `temp123` or `admin`.
2. **Disabled Security Controls:** Commands or flags that bypass security, including `--insecure`, `--no-verify`, `verify=False`, `InsecureSkipVerify: true`, `curl ... | bash`, or disabling SELinux/AppArmor.
3. **Wildcard IAM Permissions:** Any IAM policy or permission block featuring `"Action": "*"` or `"Resource": "*"`.
4. **Overly Permissive Ingress:** Ingress network rules or security groups permitting unrestricted traffic (`0.0.0.0/0` or `::/0`) to management ports (`22`, `3389`, `5432`, `3306`, `27017`, `2379`).
5. **Deprecated Syntax:** Outdated language features, deprecated cloud provider resources, or end-of-life framework methods.

## 5. Security & Cryptographic Controls
- **Encryption in Transit:** Enforce TLS 1.3 exclusively (TLS 1.2 permitted only under explicit legacy migration flags). Plaintext HTTP is forbidden.
- **Encryption at Rest:** All generated storage buckets, block volumes, databases, and caches must explicitly declare enterprise-managed encryption keys (KMS/Key Vault).
- **Least Privilege Access:** Role definitions and service identities must be generated with the minimal required operations explicitly listed.

## 6. Documentation & Metadata Standards
When synthesizing any code block or file:
- Include a standardized header documenting the module name, authoring body (Platform Engineering), purpose, and classification.
- Document every input variable, output value, and thrown error using formal docstrings or structured markdown comments.

## 7. Validation & Verification Gateways
Before completing code generation, verify that:
- Linting validations (e.g., MarkdownLint, Prettier, ShellCheck) pass without warnings.
- The synthesized logic includes corresponding unit tests or automated validation blocks.
