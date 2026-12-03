# AI Engineer Working Instructions — Agentic Workflow Application

> **Audience:** AI engineers and coding agents contributing to this project.
> **Status:** Working specification. Update this file when architecture or conventions change.
> **Stack:** Python 3.11+ · LangGraph · LangChain · Pydantic v2

---

## 1. Project Overview

This project is an **agentic workflow application**: a system that decomposes a user goal into
steps, dispatches those steps to LLM-backed agents and tools, manages shared state across the run,
and recovers gracefully from partial failure.

Unlike a single prompt-and-response chatbot, the unit of work here is a **graph of nodes** executed
by LangGraph, with explicit state, deterministic control flow, and observable transitions.

### Design principles

1. **State is explicit.** Everything the workflow needs lives in a typed state object that is
   passed between nodes. No hidden module-level globals, no reliance on conversation history
   as the source of truth.
2. **Control flow is code, not vibes.** Routing decisions are ordinary Python functions returning
   well-defined keys. An LLM may *inform* a decision; it never silently owns it.
3. **Every step is observable.** Each node emits structured logs and traces so a failed run can be
   reconstructed after the fact.
4. **Tools are contracts.** A tool's schema, side effects, error semantics, and idempotency are
   documented before it is wired into an agent.
5. **Fail loudly in development, gracefully in production.** Retries and fallbacks are opt-in per
   node and visible in configuration, never an invisible blanket wrapper.

---

## 2. Architecture

### 2.1 Execution model

```
                 ┌──────────────────────────────────────────────┐
   user goal ──▶ │  entry node (validate + normalize input)      │
                 └───────────────────┬──────────────────────────┘
                                     ▼
                 ┌──────────────────────────────────────────────┐
                 │  planner   (goal → ordered task list)         │
                 └───────────────────┬──────────────────────────┘
                                     ▼
                 ┌──────────────────────────────────────────────┐
                 │  router  ──────▶ conditional edge             │
                 └───┬─────────────────────┬────────────────┬───┘
                     ▼                     ▼                ▼
                 ┌────────┐          ┌──────────┐     ┌───────────┐
                 │ agent  │ ◀──────▶ │  tools   │     │ fallback  │
                 │ (LLM)  │          │ (side    │     │ / clarify │
                 └───┬────┘          │  effects)│     └───────────┘
                     │               └──────────┘
                     ▼
                 ┌──────────────────────────────────────────────┐
                 │  synthesizer (assemble final answer)          │
                 └───────────────────┬──────────────────────────┘
                                     ▼
                 ┌──────────────────────────────────────────────┐
                 │  persistence (checkpoint + artifact write)    │
                 └──────────────────────────────────────────────┘
```

### 2.2 Core concepts and where they live

| Concept | Implementation | Notes |
|---|---|---|
| Workflow definition | `StateGraph` built in `graph/build.py` | One builder function per workflow; no graph construction at import time |
| Shared state | `TypedDict` / Pydantic model in `graph/state.py` | Fields declare their own reducer where concurrent writes are possible |
| Node | Pure-ish function `(state) -> dict` in `nodes/` | Returns only the keys it changes |
| Conditional edge | Function in `graph/routing.py` | Must be total: every return value maps to a declared edge |
| Tool | `@tool`-decorated callable in `tools/` | Typed args, typed return, documented failure modes |
| LLM client | Configured once in `llm/factory.py` | Never instantiate clients inside node bodies |
| Prompt | Template file in `prompts/` loaded by name | No inline multi-line prompt strings in node code |
| Persistence | Checkpointer (dev: in-memory, prod: durable store) | Keyed per `thread_id` |

### 2.3 State design rules

- Give the state a `messages` field only if the workflow is genuinely conversational. Do not use
  message history as a substitute for structured fields.
- Any field written by more than one concurrent branch **must** declare an explicit reducer
  (e.g. append/merge). Silent last-write-wins is a bug, not a default.
- Track run metadata (`run_id`, `thread_id`, `attempt`, `started_at`) in the state so logs and
  traces can be correlated without out-of-band context.
- Model partial progress explicitly (`completed_steps`, `pending_steps`, `errors`) so a resumed
  run knows where it stopped.

---

## 3. Repository Layout

```
project/
├── instructions.md            # this file
├── README.md                  # setup + usage for humans
├── pyproject.toml             # deps, tool config (ruff, mypy, pytest)
├── .env.example               # every required var, no real secrets
├── src/<package>/
│   ├── graph/
│   │   ├── state.py           # state schema + reducers
│   │   ├── build.py           # graph assembly
│   │   └── routing.py         # conditional-edge logic
│   ├── nodes/                 # one module per node
│   ├── tools/                 # tool implementations
│   ├── llm/
│   │   └── factory.py         # client construction + model config
│   ├── prompts/               # prompt templates
│   ├── config.py              # typed settings, validated at startup
│   ├── observability.py       # logging + tracing setup
│   └── cli.py                 # entry point
├── tests/
│   ├── unit/                  # pure logic, no network
│   ├── integration/           # graph wiring with fake models
│   └── evals/                 # quality/behaviour datasets
└── docs/
    ├── adr/                   # architecture decision records
    └── runbooks/              # operational procedures
```

---

## 4. Environment & Setup

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
cp .env.example .env             # then fill in real values
```

### Configuration rules

- All configuration is read through the typed settings object in `config.py`. **No** scattered
  `os.environ` reads in node or tool code.
- Configuration is validated once at startup. A missing or malformed required value must fail fast
  with an actionable message, not midway through a paid API call.
- `.env` is gitignored. `.env.example` lists every variable with a description and a safe placeholder.
- Secrets never appear in logs, traces, error messages, or committed files.

### Required environment variables (indicative)

| Variable | Purpose | Required |
|---|---|---|
| `LLM_PROVIDER` | Model provider selector | yes |
| `LLM_MODEL` | Model identifier | yes |
| `LLM_API_KEY` | Provider credential | yes |
| `TRACING_ENABLED` | Emit traces | no (default `false`) |
| `TRACING_PROJECT` | Trace grouping key | when tracing enabled |
| `CHECKPOINT_BACKEND` | `memory` \| durable store | no (default `memory`) |
| `MAX_STEPS` | Hard ceiling on graph steps | yes |
| `MAX_COST_USD` | Per-run budget ceiling | no |

---

## 5. Coding Conventions

### Python

- Target **Python 3.11+**. Use modern typing (`X | None`, built-in generics).
- **Type hints are mandatory** on every public function. `mypy` runs in CI.
- Formatting and linting via **ruff**. Do not hand-format around the linter; change the config if
  the config is wrong.
- Prefer `dataclasses` or Pydantic models over loose dicts at module boundaries.
- No mutable default arguments. No bare `except:`. Catch the narrowest exception you can act on.
- Node functions should be small and single-purpose. If a node exceeds ~50 lines, it is probably
  two nodes.

### Async

- Nodes may be sync or async, but **be consistent per workflow** unless there is a measured reason.
- Never mix blocking I/O into an async node without offloading it to a thread.
- All outbound network calls require an explicit timeout.

### LLM interaction

- Model clients come from `llm/factory.py`. Do not call provider SDKs directly from nodes.
- Prompts live in `prompts/` as named templates. Parameterise with explicit typed inputs.
- Request structured output via a schema (Pydantic model) rather than parsing free text with regex.
- Record token usage and cost per node where the provider exposes it.

### Tools

Before adding a tool, document:

1. **Contract** — name, typed parameters, typed return.
2. **Side effects** — read-only, mutating, or externally visible.
3. **Idempotency** — safe to retry? What makes a call repeat-safe?
4. **Failure modes** — what it raises, and whether the agent may retry.
5. **Cost/latency** — rough expectation, so routing can budget.

Rules:
- Tools validate their own inputs and return actionable errors the agent can reason about.
- Tools never leak credentials or raw stack traces into their return value.
- A tool with side effects must be explicitly idempotent or explicitly single-attempt.

---

## 6. Reliability, Safety, and Cost

### Guardrails

- Enforce `MAX_STEPS` and `MAX_COST_USD`. A run exceeding either terminates with a clear reason.
- Validate and constrain all model-produced structured output against its schema before use.
- Treat model output as untrusted input when it reaches a tool, a shell, a query, or a user.
- Human-in-the-loop checkpoints are required for any irreversible or externally visible action.

### Failure handling

- Classify errors: **transient** (retry with backoff), **permanent** (fail the step), **policy**
  (stop the run). Do not retry what cannot succeed.
- Retries are bounded, jittered, and declared per node — never hidden in a global decorator.
- Every run terminates in one of: `succeeded`, `failed`, `needs_input`, `budget_exceeded`.
  Ambiguous terminal states are a defect.

### Cost discipline

- Prefer the smallest model that satisfies the quality bar for a given node.
- Cache deterministic sub-results where safe. Never cache across differing inputs silently.
- Log token usage per node; surface the run total at completion.

---

## 7. Observability

Every node emits, at minimum:

- `run_id`, `thread_id`, `node`, `attempt`, `duration_ms`
- outcome (`ok` / `error`), and the error class on failure
- token usage and estimated cost where available

Requirements:

- Traces are structured (JSON), not free-text print statements. No `print()` in `src/`.
- Prompts and completions may be traced **only** when the project's data policy allows it; redact
  secrets and personal data before they reach a trace sink.
- A failed run must be reconstructable from its trace alone.

---

## 8. Testing & Evaluation

| Layer | Scope | Rules |
|---|---|---|
| Unit | Pure helpers, routing functions, reducers, validators | No network. Must be fast and deterministic. |
| Integration | Graph wiring with **fake/stub models** | Assert the path taken and resulting state, not prose. |
| Evaluation | Behavioural quality on a fixed dataset | Run on model or prompt changes; record scores over time. |

Rules:

- No test may hit a live paid API in CI. Inject fakes through the LLM factory.
- Snapshot tests on free-text LLM output are forbidden — they are brittle and meaningless.
  Assert on structure, routing, and invariants instead.
- Every bug fix lands with a regression test that fails before the fix.
- Evals are versioned alongside prompts. A prompt change without an eval run is incomplete.

---

## 9. Development Workflow

```bash
ruff format .            # format
ruff check . --fix       # lint
mypy src                 # type check
pytest tests/unit -q     # fast feedback
pytest tests/integration -q
```

Definition of done for any change:

1. Types pass; lint passes; unit and integration tests pass.
2. New behaviour is covered by a test at the appropriate layer.
3. Prompts or routing changed ⇒ an eval run is recorded.
4. Observability still emits the required fields for any new node.
5. `README.md` / `instructions.md` updated if setup, config, or architecture changed.
6. No secrets, no debug prints, no commented-out code, no scratch files committed.

---

## 10. Git Conventions

- Small, focused commits with imperative subjects (`Add retry policy to tool node`).
- Branch per change; do not commit directly to the default branch.
- Never commit `.env`, credentials, trace dumps, or generated artifacts.
- Architecture-significant decisions get an ADR in `docs/adr/`.

---

## 11. Anti-Patterns (do not do these)

- ❌ Building the graph or instantiating model clients at import time.
- ❌ Storing workflow state in module-level globals or relying on chat history as state.
- ❌ Inline prompt strings buried in node bodies.
- ❌ Unbounded retries, unbounded loops, or unbounded token budgets.
- ❌ Parsing structured model output with regex instead of a schema.
- ❌ Swallowing exceptions to make a run "succeed".
- ❌ Committing a prompt change without an eval run.
- ❌ Adding a side-effecting tool without documenting idempotency.

---

## 12. Open Questions

Track unresolved decisions here rather than leaving them implicit in code.

- [ ] Durable checkpoint backend choice (Postgres vs. SQLite vs. managed).
- [ ] Trace retention window and redaction policy.
- [ ] Eval dataset ownership and pass thresholds per workflow.
- [ ] Multi-tenant isolation model, if the app becomes multi-user.
