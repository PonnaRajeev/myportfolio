---
name: "container-hardening"
user-invocable: true
description: "Use when: hardening Dockerfiles, refactoring container images to multi-stage builds, enforcing non-root users, eliminating package caches, generating Kubernetes Pod Security Restricted contexts, or resolving container CVE vulnerabilities."
---

# Workflow Overview
The **Container Hardening Skill** operationalizes Part 4.4 and Part 7 of the Enterprise Copilot Automation Framework v8 (ECAF-v8). It provides an automated procedure for refactoring Dockerfiles, container configurations, and Kubernetes workload specs to eliminate vulnerabilities, strip unnecessary build tooling, and enforce the Kubernetes `Restricted` Pod Security Standard.

# Required Input & Prerequisite Checks
1. Existing `Dockerfile`, `Containerfile`, or Kubernetes workload manifest (`deployment.yaml`, `statefulset.yaml`).
2. Target application runtime requirements (e.g., Python 3.11, Node 20, Go 1.22, Java 21).
3. Access to Trivy or Grype vulnerability scanning tools.

# Step-by-Step Execution Plan

```mermaid
graph TD
    Input[Legacy Dockerfile / Manifest] --> MultiStage[Step 1: Refactor to Multi-Stage Build]
    MultiStage --> NonRoot[Step 2: Create Non-Root System User]
    NonRoot --> Distroless[Step 3: Select Distroless/Minimal Base]
    Distroless --> SecContext[Step 4: Inject Restricted SecurityContext]
    SecContext --> Scan[Step 5: Trivy Scan & Policy Verification]
```

### Step 1: Multi-Stage Build Architecture
- Split the Dockerfile into at least two distinct stages:
  1. `builder` stage: Installs dependencies, compilers, and build toolchains.
  2. `runtime` stage: Copies only compiled binaries/bytecode and production dependencies from `builder`.

### Step 2: Non-Root System User Injection
- Never run as root (`UID 0`).
- Create an explicit system user and group with designated IDs (`UID 10001:10001`).
- Switch to the non-root user via `USER 10001:10001` before the runtime entrypoint.

### Step 3: Base Image Minimization & Layer Cleaning
- Replace bloated distribution images (`ubuntu`, `debian`, `centos`) with Google Distroless, Chainguard, or Alpine minimal images.
- Ensure package manager caches and temp directories are purged in the same layer (`rm -rf /var/cache/* /tmp/*`).

### Step 4: Kubernetes Pod SecurityContext Injection
Update the corresponding Kubernetes Deployment/StatefulSet specification:
- Enforce `readOnlyRootFilesystem: true`.
- Configure `allowPrivilegeEscalation: false`.
- Drop all capabilities: `capabilities: drop: ["ALL"]`.
- Add `seccompProfile: type: RuntimeDefault`.
- Map transient write directories (e.g., `/tmp`, `/var/run`) to memory-backed `emptyDir` volumes.

### Step 5: Vulnerability & Policy Gate
- Run `trivy image <image_tag>` asserting zero `CRITICAL` or `HIGH` vulnerabilities.
- Verify manifest conformance using `kubeconform -strict`.

# Enforcement Gates & Validation Checklists
- [ ] No `USER root` or missing `USER` directive in final Dockerfile stage.
- [ ] All base images pinned to specific version tags or SHA-256 digests.
- [ ] Kubernetes manifest specifies both `requests` and `limits` for CPU and Memory.
- [ ] `readOnlyRootFilesystem: true` verified with necessary `emptyDir` mounts.

# Reference Templates & Expected Outputs

### Hardened Production Dockerfile Pattern (Python 3.11 Example)
```dockerfile
# Stage 1: Build & Dependency Resolution
FROM python:3.11-slim-bookworm AS builder

WORKDIR /build

RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc python3-dev && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

# Stage 2: Hardened Runtime Container
FROM gcr.io/distroless/python3-debian12:nonroot

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /root/.local /home/nonroot/.local
COPY --chown=nonroot:nonroot src/ /app/src/

ENV PATH=/home/nonroot/.local/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

USER 65532:65532

EXPOSE 8080
ENTRYPOINT ["python", "/app/src/main.py"]
```
