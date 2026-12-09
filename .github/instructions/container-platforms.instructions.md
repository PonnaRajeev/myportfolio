---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Containers"
classification: "Domain-Specific Technical Standard"
applyTo:
  - "**/k8s/**/*.yaml"
  - "**/helm/**"
  - "**/manifests/**/*.yaml"
  - "**/Dockerfile"
  - "**/Containerfile"
enforcementLevel: "Strict Blocking"
---

# Enterprise Container Platform & Kubernetes Engineering Standard

## 1. Purpose & Scope
This instruction set dictates the generation of container images, Kubernetes manifests, Helm charts, and GitOps configurations across native Kubernetes, OpenShift, AKS, EKS, GKE, Rancher, and Tanzu.

## 2. Containerization (Dockerfile / Containerfile) Standards
- **Minimal Base Images:** Use official corporate enterprise base images or Chainguard / Distroless minimal runtime images. Heavy OS images (`ubuntu:latest`, `centos:7`) are prohibited.
- **Multi-Stage Builds:** Image compilation must leverage multi-stage builds separating build tools from the final runtime container.
- **Non-Root Execution:** Images must create and switch to a non-privileged system user (`USER 10001:10001`). Execution as root (`UID 0`) is strictly prohibited.
- **No Package Manager Caches:** Ensure package manager installations clean caches in the same execution layer (e.g., `apt-get clean && rm -rf /var/lib/apt/lists/*`).

## 3. Kubernetes Workload Security Contexts
Every Pod and Container manifest must explicitly define `securityContext` settings:
```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  runAsGroup: 10001
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop:
      - ALL
```

## 4. Resource Management & Quality of Service (QoS)
- **Mandatory Limits and Requests:** Every container must declare both `requests` and `limits` for CPU and Memory.
- **Memory Consistency:** Memory limits must match memory requests to achieve a `Guaranteed` QoS tier for mission-critical databases and microservices, preventing OOM-kill thrashing.
- **Ephemeral Storage Limits:** Ephemeral storage requests and limits must be configured to prevent local node disk exhaustion.

## 5. Networking & Ingress Governance
- **Default Deny Network Policies:** Every namespace must feature a default-deny Ingress and Egress `NetworkPolicy`.
- **Explicit Egress Authorization:** Workloads requiring egress must explicitly whitelist destination namespaces, CIDR blocks, or external ports.
- **Service Meshes:** For clusters using Istio, Linkerd, or OpenShift Service Mesh, declare `mTLS: STRICT` in the destination policies.

## 6. Probes & Lifecycle Controls
- Manifests must define deterministic `readinessProbe`, `livenessProbe`, and `startupProbe` definitions using HTTP endpoints or exec hooks. Do not use TCP socket checks where application health can be queried semantically.
- Workloads must specify a `terminationGracePeriodSeconds` sufficient for draining existing network connections gracefully.

## 7. Example Kubernetes Deployment Spec
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payment-processor
  namespace: financial-services
  labels:
    app.kubernetes.io/name: payment-processor
    app.kubernetes.io/part-of: payments
    app.kubernetes.io/managed-by: GitOps
spec:
  replicas: 3
  selector:
    matchLabels:
      app.kubernetes.io/name: payment-processor
  template:
    metadata:
      labels:
        app.kubernetes.io/name: payment-processor
    spec:
      securityContext:
        runAsNonRoot: true
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: service
          image: internal-registry.enterprise.com/payments/processor:v2.4.1
          imagePullPolicy: IfNotPresent
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop:
                - ALL
          resources:
            requests:
              cpu: "250m"
              memory: "512Mi"
            limits:
              cpu: "1000m"
              memory: "512Mi"
          ports:
            - containerPort: 8080
              name: http
          livenessProbe:
            httpGet:
              path: /healthz
              port: http
            initialDelaySeconds: 15
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /ready
              port: http
            initialDelaySeconds: 5
            periodSeconds: 5
```
