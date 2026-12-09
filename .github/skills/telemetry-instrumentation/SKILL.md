---
name: "telemetry-instrumentation"
user-invocable: true
description: "Use when: instrumenting applications with OpenTelemetry, setting up structured JSON logging, configuring PII scrubbing, creating Prometheus metrics for Golden Signals, writing PrometheusRule alerts, or integrating runbooks with monitoring."
---

# Workflow Overview
The **Telemetry Instrumentation Skill** operationalizes Part 11 and Part 12 of the Enterprise Copilot Automation Framework v8 (ECAF-v8). It establishes a standard workflow for integrating OpenTelemetry (OTel), configuring zero-leak structured JSON logging, exposing Prometheus metrics for the Four Golden Signals, and deploying SLO-backed alert definitions with linked operational runbooks.

# Required Input & Prerequisite Checks
1. Application source code and target runtime language (Python, Go, TypeScript, Java).
2. Existing monitoring topology (Prometheus Operator, Grafana, Datadog, AWS CloudWatch).
3. Defined Service Level Objectives (e.g., 99.9% availability, p99 latency < 250ms).

# Step-by-Step Execution Plan

```mermaid
graph TD
    App[Target Application] --> Logging[Step 1: Configure Structured JSON + PII Redaction]
    Logging --> Metrics[Step 2: Instrument Golden Signals Metrics]
    Metrics --> Tracing[Step 3: Propagate W3C Distributed Tracing]
    Tracing --> Alerting[Step 4: Generate PrometheusRule with Runbook URLs]
    Alerting --> Validate[Step 5: Verify Scrape Endpoints & Cardinality]
```

### Step 1: Structured JSON Logging & PII Scrubbing
- Configure application loggers to emit single-line JSON to standard out.
- Inject standardized schema fields: `timestamp` (ISO 8601 UTC), `level`, `service`, `trace_id`, `span_id`, `message`.
- Attach a pre-serialization filter that redacts:
  - Credit card numbers (`\b(?:\d{4}[ -]?){3}\d{4}\b`)
  - Email addresses and Social Security numbers
  - Authorization headers, bearer tokens, and passwords

### Step 2: Golden Signals Metric Instrumentation
- Instrument the Four Golden Signals using OpenTelemetry or Prometheus client libraries:
  1. **Latency:** Histogram (`http_request_duration_seconds_bucket`) with exponential or standard web buckets (`[0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5]`).
  2. **Traffic:** Counter (`http_requests_total{method="POST", handler="/api/v1/pay"}`).
  3. **Errors:** Counter (`http_requests_total{status=~"5.."}`).
  4. **Saturation:** Gauge (`process_open_fds`, `jvm_memory_used_bytes`).
- Control label cardinality: do not use dynamic URL parameters or user IDs as label values.

### Step 3: Distributed Tracing Context Propagation
- Initialize the OpenTelemetry TracerProvider targeting the enterprise collector endpoint.
- Ensure all outbound HTTP/gRPC clients inject W3C trace context headers (`traceparent`).
- Wrap critical downstream database queries and message queue publications in custom spans.

### Step 4: Synthesize SLO-Backed PrometheusRules
- Generate PrometheusRule custom resources matching service SLOs:
  - Error rate alert: Triggers when 5xx rate exceeds error budget consumption thresholds.
  - Latency alert: Triggers when p99 latency exceeds SLA target for >= 5 minutes.
  - Attach mandatory `runbook_url` pointing to corporate wiki runbook.

# Enforcement Gates & Validation Checklists
- [ ] No high-cardinality metric labels (e.g., user IDs, session IDs).
- [ ] All logs emit valid structured JSON with UTC timestamps.
- [ ] PII scrubbing verified with test inputs containing dummy credentials and card numbers.
- [ ] PrometheusRule passes validation and includes valid `runbook_url` annotations.

# Reference Templates & Expected Outputs

### OpenTelemetry Python Logging & Metric Initialization Pattern
```python
"""Enterprise OpenTelemetry and Logging Instrumentation Module."""

import json
import logging
import re
from typing import Any, Dict
from opentelemetry import metrics, trace

tracer = trace.get_tracer("payment-service")
meter = metrics.get_meter("payment-service")

# Golden Signals Metrics
request_counter = meter.create_counter(
    name="http_requests_total",
    description="Total count of processed HTTP requests",
    unit="1",
)
latency_histogram = meter.create_histogram(
    name="http_request_duration_seconds",
    description="HTTP request processing latency",
    unit="s",
)

PII_REGEX = re.compile(r"(?i)(password|token|secret|authorization|bearer)\s*[:=]\s*['\"]?[^'\",\s]+['\"]?")


class PIIFilter(logging.Filter):
    """Filters sensitive strings prior to log serialization."""
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = PII_REGEX.sub(r"\1: [REDACTED]", record.msg)
        return True
```
