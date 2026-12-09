---
schemaVersion: "2.0.0"
governanceModel: "ECAF-v8-Observability"
classification: "Domain-Specific Technical Standard"
applyTo:
  - "**/monitoring/**"
  - "**/alerts/**"
  - "**/observability/**"
  - "**/*telemetry*"
  - "**/*metric*"
enforcementLevel: "Strict Blocking"
---

# Enterprise Observability, Telemetry & SRE Standard

## 1. Purpose & Scope
This instruction dictates the implementation of metrics, structured logging, distributed tracing, alerting, and telemetry instrumentation across Prometheus, Grafana, Datadog, Splunk, Elastic, Dynatrace, New Relic, Azure Monitor, and AWS CloudWatch.

## 2. The Three Pillars of Observability

### 2.1 Structured Logging Standards
- **Format:** All logs must emit structured JSON to `stdout` / `stderr`. Unstructured plain text logs are prohibited.
- **Mandatory Schema Fields:**
  - `timestamp`: ISO 8601 UTC format (`YYYY-MM-DDTHH:MM:SS.sssZ`).
  - `level`: Log severity (`DEBUG`, `INFO`, `WARN`, `ERROR`, `FATAL`).
  - `service`: Canonical service catalog name.
  - `trace_id` / `span_id`: Distributed OpenTelemetry trace identifiers.
  - `message`: Contextual description of the event.
- **PII Scrubbing:** Code must automatically scrub credit card numbers, passwords, Social Security numbers, authentication headers, and personal identity data prior to serialization.

### 2.2 Metrics & Instrumentation Standards
- **Metric Types:** Adhere strictly to OpenTelemetry / Prometheus metric types (Counter, Gauge, Histogram).
- **Naming Conventions:** Follow the Prometheus metric naming standard: `<namespace>_<subsystem>_<name>_<units>`. (e.g., `http_requests_total`, `db_query_duration_seconds_bucket`).
- **Cardinality Controls:** Do not inject unbounded high-cardinality values (e.g., user IDs, email addresses, order IDs, or raw URLs with query strings) into metric labels.

### 2.3 Distributed Tracing Standards
- All HTTP/gRPC ingress and egress calls must propagate W3C Trace Context headers (`traceparent`, `tracestate`).
- Critical architectural dependencies (external APIs, cache misses, database queries) must generate discrete, instrumented spans.

## 3. Alerting & Runbook Expectations
When generating alerting rules (PrometheusRule, Datadog Monitor, CloudWatch Alarm):
- Alerts must be actionable, symptomatic, and directly tied to Service Level Objectives (SLOs).
- Every alert definition must include a mandatory `runbook_url` pointing to an approved troubleshooting procedure.
- Alerts must define explicit debounce thresholds (`for: 5m`) to avoid flapping.

## 4. Example Prometheus Alerting Rule
```yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: payment-service-alerts
  namespace: monitoring
spec:
  groups:
    - name: PaymentServiceSLOAlerts
      rules:
        - alert: HighHTTPErrorRate
          expr: |
            (
              sum(rate(http_requests_total{service="payment-processor",status=~"5.."}[5m]))
              /
              sum(rate(http_requests_total{service="payment-processor"}[5m]))
            ) * 100 > 1.0
          for: 3m
          labels:
            severity: critical
            tier: platform
          annotations:
            summary: "Payment processor HTTP 5xx error rate exceeds 1%"
            description: "Current error rate is {{ $value | printf \"%.2f\" }}% over the last 5 minutes."
            runbook_url: "https://wiki.enterprise.com/ops/runbooks/payments/high-error-rate.html"
```
