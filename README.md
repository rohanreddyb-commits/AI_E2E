# 🤖 Unisys Agentic Testing Platform

> An AI-powered testing platform with **two engines under one roof**:
> 1. An autonomous, self-healing **End-to-End (E2E) functional testing** system.
> 2. An authorized, autonomous **Agentic Pentest (security testing)** module.
>
> Both are built on the same Next.js / Express / SQLite stack, reuse the same live-telemetry
> WebSocket, and follow the same core belief: **the AI proposes, deterministic code decides.**

---

## 📋 Table of Contents

- [Part 1: What This Is, In Plain English](#part-1-what-this-is-in-plain-english)
- [Part 2: The Big Picture (Architecture)](#part-2-the-big-picture-architecture)
- [Part 3: Tech Stack](#part-3-tech-stack)
- [Part 4: Module A - E2E Testing Platform](#part-4-module-a-e2e-testing-platform)
  - [4.1 Problem & Vision](#41-problem--vision)
  - [4.2 Core Features](#42-core-features)
  - [4.3 Application Flow](#43-application-flow)
  - [4.4 The Self-Healing Engine, Explained](#44-the-self-healing-engine-explained)
  - [4.5 Backend Schema](#45-backend-schema)
  - [4.6 API Reference](#46-api-reference)
  - [4.7 UI/UX Design System](#47-uiux-design-system)
- [Part 5: Module B - Agentic Pentest Module](#part-5-module-b-agentic-pentest-module)
  - [5.1 Problem & Vision](#51-problem--vision-1)
  - [5.2 The Safety Philosophy (Read This First)](#52-the-safety-philosophy-read-this-first)
  - [5.3 Core Features](#53-core-features-1)
  - [5.4 The Two-Role Loop, Explained](#54-the-two-role-loop-explained)
  - [5.5 The Phase Ladder](#55-the-phase-ladder)
  - [5.6 Application Flow](#56-application-flow-1)
  - [5.7 Backend Schema](#57-backend-schema-1)
  - [5.8 API Reference](#58-api-reference-1)
  - [5.9 WebSocket Telemetry](#59-websocket-telemetry)
  - [5.10 Frontend Pages](#510-frontend-pages)
  - [5.11 Docker Sandbox Setup](#511-docker-sandbox-setup)
- [Part 6: Repository Structure](#part-6-repository-structure)
- [Part 7: Getting Started](#part-7-getting-started)
- [Part 8: Environment Variables](#part-8-environment-variables)
- [Part 9: Running Tests](#part-9-running-tests)
- [Part 10: Known Limitations & Roadmap](#part-10-known-limitations--roadmap)
- [Contributing & License](#contributing--license)

---

## Part 1: What This Is, In Plain English

Imagine you've built a web app, and you need to answer two very different questions:

1. **"Does it work?"** — Do the buttons click, do the forms submit, does checkout actually
   complete? This is functional testing, and normally a human (or a brittle test script)
   has to babysit it forever, because every time a developer renames a CSS class or
   restructures a `<div>`, the old test breaks even though the app itself is fine.
2. **"Is it safe?"** — Can someone break in? Bypass a login? Read data they shouldn't?
   Normally this needs a skilled security tester manually poking at the app for hours or
   days, and there's no easy way to prove afterward exactly what they tried and what they
   found.

This platform answers both questions **autonomously**, using local AI models, while keeping
a human-auditable paper trail of everything that happened.

- **Module A (E2E Testing)** point it at a web app, describe what it should do in plain
  English, and it will explore the app, write its own test scripts, run them, and — this is
  the headline feature — **fix its own broken tests in real time** when the page changes
  underneath it, instead of just failing and waiting for a human.
- **Module B (Pentest)** you give it a goal ("find the flag," "test the login for
  authentication bypasses") and a list of targets you're **explicitly authorized** to test.
  It then runs an autonomous loop — one AI role plans the next step, another AI role carries
  it out inside a disposable, sandboxed Kali Linux container — and produces a report where
  **every single finding is backed by the exact, verbatim command output that proves it**,
  not an AI's summary or guess.

The single most important design decision across both modules, and the thing that makes this
different from "just let an LLM run shell commands": **the AI models never get to write
history themselves.** They only ever produce a proposal in a fixed JSON shape. Plain,
ordinary, boring TypeScript code checks that proposal against a strict set of rules — is
this in scope, does this evidence actually exist in the real output, does this violate a
safety invariant — and only if it passes does it get written down as fact. If the AI
hallucinates, lies, or tries to go off-script, the deterministic code simply refuses to
record it. This is why the platform can be trusted to run unattended.

---

## Part 2: The Big Picture (Architecture)

```
                              +-------------------------------------+
                              |         FRONTEND (Next.js 16)        |
                              |  Dashboard · Projects · Test Runs    |
                              |  Pentest Dashboard · Live Monitors   |
                              +-------------------+-------------------+
                                                  |
                          HTTP REST API (port 8000)  |  WebSocket telemetry (port 8001)
                                                  |
                              +-------------------v-------------------+
                              |     BACKEND API (Express 5 + tsx)     |
                              |  Controllers + Security Middleware    |
                              +-------------------+-------------------+
                                                  |
              +-----------------------------------+-----------------------------------+
              |                                                                       |
+-------------v--------------+                                       +----------------v---------------+
|   MODULE A — E2E ENGINE     |                                       |   MODULE B — PENTEST ENGINE     |
|  Discovery -> Plan -> Spec  |                                       |  Supervisor/Executor loop        |
|  -> Execute -> Self-Heal    |                                       |  compilePlan / compileExecution  |
|  -> Report                  |                                       |  MemoryKernel (safety core)      |
+-------------+--------------+                                       +----------------+---------------+
              |                                                                       |
              |                     +-------------------------------+                 |
              +-------------------->|   SHARED DATA & AI/ML RUNTIME  |<----------------+
                                    |  SQLite (unisys.db)            |
                                    |  Ollama (local LLM, offline)   |
                                    |  ONNX Runtime (risk scoring)   |
                                    |  Playwright (browser) / Docker |
                                    |  (Kali sandbox for pentest)    |
                                    +-------------------------------+
```

Both modules are **one backend process** (`backend_node`) — the pentest engine is a sibling
service group under `server/services/pentest/`, not a separate deployment. They share the
same SQLite file, the same WebSocket server, the same Express security middleware
(Helmet/CORS/rate-limiting), and the same Zod validation conventions. Module B does **not**
reuse Module A's general-purpose AI helper (`server/utils/ai.ts`) on purpose — that helper
can fall back to cloud LLM providers (Groq/NVIDIA/Gemini), which would silently leak
target-derived security-test data off the network. The pentest module talks to Ollama
directly instead, so it can guarantee fully offline operation.

---

## Part 3: Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend framework | Next.js 16.2.9 (App Router), React 19 |
| Frontend state / data | Zustand (global state), SWR (data fetching) |
| Frontend styling | Tailwind CSS v4, shadcn/ui, Base UI, Lucide icons |
| Backend runtime | Node.js 20+, TypeScript, executed via `tsx` |
| Backend framework | Express 5 |
| Database | **Embedded SQLite** (`unisys.db`) via Node's native `node:sqlite` (`DatabaseSync`/`StatementSync`), wrapped by a custom `SqliteBridge` |
| Browser automation | Playwright (`@playwright/test`, `@playwright/mcp`) |
| Real-time transport | WebSocket (`ws`), dedicated server on port 8001 |
| Local LLM | Ollama (Qwen / Llama 3.x family) via an OpenAI-compatible SDK (Module A) and Ollama's **native** `/api/chat` endpoint (Module B, for grammar-constrained structured output) |
| Optional cloud LLM | Groq / NVIDIA NIM / Gemini (Module A fallback chain only); Claude (Module B, optional, gated behind an API key) |
| ML risk scoring | ONNX Runtime Node — a RandomForest model scoring selector-healing candidates |
| Pentest sandbox | Docker (`dockerode`) running a curated Kali Linux image |
| Remote pentest backend | SSH (`ssh2`), for authorized attack boxes / VPN labs |
| Schema validation | Zod, throughout both frontend and backend |
| Document ingestion | `multer` (multipart upload), `pdf-parse` / `mammoth` (PDF/DOCX text extraction) |
| Report export | `exceljs` (Excel workbooks), Playwright's own `page.pdf()` against the existing HTML report template (PDF) |

> **Note on the database**: an unused `server/db/postgres.ts` adapter also exists in the
> repository from an earlier iteration, but nothing in the running application imports it —
> `unisys.db` (SQLite) is the actual, active database for every table described below,
> including the pentest tables.

---

## Part 4: Module A: E2E Testing Platform

### 4.1 Problem & Vision

Traditional automated UI test suites (Playwright/Selenium/Cypress scripts written by hand)
are brittle: a small, harmless change to a class name or DOM structure breaks a selector,
and the test fails even though the feature works perfectly. Teams report spending up to 40%
of their engineering time just keeping test suites green instead of writing new tests.

This module's vision: bridge the gap between a **plain-English requirement** and a
**resilient, self-repairing executable test**, end to end, with a human only needed to write
the requirement and read the final report.

**Target audience:** QA/automation engineers (zero-maintenance regression suites),
full-stack/frontend developers (fast PR verification with instant root-cause diagnosis),
DevOps engineers (reliable CI/CD gates that don't block on flaky selectors), and product
managers / QA leads (coverage and release-readiness visibility).

### 4.2 Core Features

| Feature | What it does |
| :--- | :--- |
| **Web Discovery Service** | Crawls the target app with Playwright, mapping routes, forms, buttons, links, and DOM structure into a stored "discovery model." |
| **AI Requirement Analyzer** | Takes raw requirement text (SRS/PRD-style) and uses the local LLM to extract modules, actors, business rules, edge cases, and error scenarios. |
| **AI Test Plan Generator** | Turns the extracted requirements into a structured, prioritized test plan (High/Medium/Low) with concrete test cases. |
| **Visual Workflow Builder** | No-code action blocks (Navigate, Click, Type, Select, Assert, Wait) that a user sequences visually; each test case becomes a `workflow`. |
| **Spec Compiler** | Compiles a visual workflow into real, executable Playwright TypeScript, automatically wrapping every action in the self-healing helper. |
| **Self-Healing Engine** | See [4.4](#44-the-self-healing-engine-explained) — the star feature. Repairs broken selectors *during* a live test run instead of just failing. |
| **Live Execution & Telemetry** | Runs the compiled spec in an isolated child process; streams stdout, console logs, network logs, and screencast frames to the browser over WebSocket in real time. |
| **AI Executive Reporting** | Consolidates a run's results into an executive summary, pass/fail/skip counts, and an AI-generated Root Cause Analysis (RCA) for failures. |
| **Project & Auth Management** | Multi-project workspaces; per-project authentication configs (Basic/Bearer/API key/OAuth2), encrypted at rest. |
| **Document Ingestion (PDF/DOCX)** | Drag-and-drop upload of requirement documents (PDF, DOCX, TXT, MD); text is extracted server-side (`pdf-parse` / `mammoth`) and fed into the same AI Requirement Analyzer as pasted text, with a full ingestion audit trail (`document_uploads`). |
| **Requirement Traceability Matrix (RTM)** | Every requirement extracted by the analyzer becomes an addressable, ID-tagged unit (`requirements_catalog`); generated test cases are tagged with the requirement(s) they cover, giving live requirement/test/execution coverage % and Covered / Partially Covered / Uncovered / Failed views, with history snapshots and PDF/Excel export. |
| **Report Export (PDF/Excel)** | The execution report (executive summary, stats, self-healing analytics, AI analysis, artifacts, RTM) exports to PDF (via a headless Playwright render of the existing report template) or Excel (`exceljs`, one sheet per section), in addition to the original HTML download. |
| **Artifact Management** | Every screenshot and video captured during a run is registered as an individually addressable `artifacts` row (type, capture phase — step/assertion/failure/heal_event/final_state — and step index), retrievable per run or per test case, independent of the whole-report download. |
| **Generated-Code Governance** | Compiled Playwright specs are treated as *derived artifacts*, never the source of truth. Editing a workflow after its spec was compiled flags it `regeneration_needed`; marking a requirement as changed walks the requirement → test case → workflow chain and flags every impacted, already-approved workflow, without touching generated code directly — regeneration always recompiles from the current workflow definition. |

### 4.3 Application Flow

The platform's functional-testing lifecycle is a six-phase, closed loop:

```
[1] Project Setup            → Create a project, set the target URL, configure auth
        │
        ▼
[2] Discovery & DOM Mapping   → Crawl the app, store page fingerprints & element graph
        │
        ▼
[3] Requirement → Test Plan   → Paste/upload requirements → LLM extracts test cases
        │
        ▼
[4] Visual Workflow → Spec    → Build action blocks → compile to Playwright TypeScript
        │
        ▼
[5] Execute + Self-Heal       → Run the spec; repair any broken selector mid-flight;
        │                        stream logs live over WebSocket
        ▼
[6] AI Report & RCA           → Executive summary, pass/fail metrics, root-cause analysis,
                                 healed-selector audit trail
        │
        └──────────────── (loop back to 3/4 as requirements evolve) ────────────────┘
```

**Test run state machine:**
```
PENDING → RUNNING → (all steps pass) → COMPLETED
                  → (an unhealed defect) → FAILED
```

### 4.4 The Self-Healing Engine, Explained

This is the feature that makes the platform genuinely different from a normal test runner.

**In plain English:** when a test step tries to click a button and the button "isn't
there anymore" (because a developer changed the page), instead of giving up, the engine
asks: *"what was this step trying to do, and what does the current page actually look
like?"* — and tries to find the same button under its new disguise, in real time, without
stopping the test.

**The five-stage pipeline** (`server/services/healing-engine/`):

```mermaid
flowchart TD
    A[Playwright step fails] --> B[Intercept before the test aborts]
    B --> C[Intent Engine: what was this step trying to do?]
    C --> D[DOM Engine: scan the live page for similar candidates]
    D --> E{Confident candidate found?}
    E -- yes --> H[Verify it's really clickable/visible]
    E -- no --> F[ONNX RandomForest: score candidate stability]
    F --> G{Model accepts a candidate?}
    G -- yes --> H
    G -- no --> I[Ask the local LLM: here's the DOM, which one is it?]
    I --> J{LLM finds a match?}
    J -- yes --> H
    J -- no --> K[Give up gracefully: screenshot + mark step FAILED]
    H --> L[Perform the action on the healed element]
    L --> M[Save the healed selector so next time is instant]
    M --> N[Broadcast a HEAL_EVENT over WebSocket]
```

1. **Exception intercept** — `executeActionWithHealing()` catches the Playwright timeout
   before it kills the test.
2. **Intent extraction** — what kind of action was this (click/fill/select), on what kind of
   element, doing what?
3. **DOM candidate scoring** — scans the *current* page for elements with similar text,
   ARIA role, tag, and spatial position (a weighted score: 35% intent match, 20%
   accessibility, 15% workflow context, 15% historical success, 10% DOM similarity, 5% text
   similarity — see `candidate-ranker.ts`).
4. **ML risk scoring** — marginal candidates get a second opinion from a locally-run
   RandomForest model (ONNX Runtime), no network call needed.
5. **LLM fallback** — only if the above still isn't confident, a condensed DOM snapshot goes
   to the local Ollama model as a last resort.
6. **Verify, patch, learn** — the replacement is verified as interactable, the action
   proceeds, the healed selector is written to `healed_selectors_history` (so it's instant
   next time), and the compiled spec itself is patched to stop paying the healing cost
   repeatedly.

**Anti-loop protection**: healed pairs are tracked per run (never re-healed twice in the
same run), three-or-more consecutive loose URL mutations raise a hard
`StateDerailmentException`, and there's a 30-second global timeout per selector so a
misbehaving page can never hang the whole suite.

### 4.5 Backend Schema

```mermaid
erDiagram
    PROJECTS ||--o{ PROJECT_AUTH_CONFIGS : "configures auth"
    PROJECTS ||--o{ PROJECT_REQUIREMENTS : "ingests"
    PROJECTS ||--o{ REQUIREMENT_ANALYSIS : "analyzes"
    PROJECTS ||--o{ TEST_PLANS : "owns"
    PROJECTS ||--o{ RUNS : "executes"
    PROJECTS ||--o{ HEALED_SELECTORS_HISTORY : "tracks repairs"
    PROJECTS ||--o{ PAGE_FINGERPRINTS : "maps DOM signatures"
    PROJECTS ||--o{ WORKFLOW_PATTERNS : "stores intent patterns"
    TEST_PLANS ||--o{ TEST_CASES : "contains"
    TEST_CASES ||--o{ WORKFLOWS : "defines"
    TEST_CASES ||--o{ RUN_TEST_CASES : "mapped in run"
    WORKFLOWS ||--o{ RUN_TEST_CASES : "executes spec"
    RUNS ||--o{ RUN_TEST_CASES : "aggregates"
    RUNS ||--o| CONSOLIDATED_REPORTS : "generates RCA"
    RUN_TEST_CASES ||--o| TEST_CASE_REPORTS : "records artifacts"
```

| Table | Purpose |
| :--- | :--- |
| `projects` | Project metadata, target URL, environment, browsers, viewport, owner/team. |
| `project_auth_configs` | Encrypted auth configs (basic/bearer/api_key/oauth2) per project. |
| `project_requirements` | Raw requirement documents/text ingested for a project. |
| `requirement_analysis` | AI-extracted modules, actors, business rules, edge cases, validations. |
| `test_plans` | A generated suite grouping (regression/smoke/sanity/e2e). |
| `test_cases` | Individual test case definitions with priority (P0/P1/P2). |
| `workflows` | Visual action blocks + the compiled Playwright TypeScript spec. |
| `runs` | One execution run of some set of test cases; overall status. |
| `run_test_cases` | Maps test cases into a specific run, with sequence order and per-case status. |
| `test_case_reports` | Screenshots, video, logs, timeline, healed selectors for one case's execution. |
| `consolidated_reports` | The AI executive summary + RCA + recommendations for a whole run. |
| `healed_selectors_history` | Audit trail of every self-healing event ever performed (feeds the Learning Engine). |
| `page_fingerprints` | DOM structural signatures for fast offline selector resolution. |
| `workflow_patterns` | Learned high-level interaction sequences (e.g. "User Checkout"). |
| `requirements_catalog` | Addressable, versioned requirement units (`req_key`, e.g. `REQ-0014`) flattened out of a `requirement_analysis` result — the RTM's source-of-truth unit. Supersession via `status`/`superseded_by` instead of in-place mutation. |
| `test_case_requirements` | Join table: which requirement(s) a generated test case claims to cover (`primary`/`partial`). Populated from LLM-cited `req_key`s, but only ever after resolving them against real `requirements_catalog` rows — an unresolvable key is dropped, never trusted. |
| `rtm_snapshots` | Point-in-time RTM coverage snapshots (history/trend), taken on demand via `POST /rtm/snapshot`. |
| `artifacts` | One row per screenshot/video/trace captured during execution: `artifact_type`, `capture_phase` (step/assertion/failure/heal_event/final_state), `step_index`, `file_path`. |
| `report_exports` | Audit trail of every generated PDF/Excel report export. |
| `document_uploads` | Ingestion audit trail for every uploaded requirement document: filename, size, mime type, extraction status/error, extracted character count. |

Indexes worth knowing about: `idx_healed_selectors_orig` (instant lookup of a previously
healed selector) and `idx_workflow_patterns_intent` (fast intent-based pattern matching).

**Governance columns**: `workflows.source_hash` / `.regeneration_needed` / `.compiled_at` track whether
a compiled spec still matches the workflow definition it was generated from; `project_requirements.version`
/ `.superseded_by` and `requirements_catalog.version` / `.superseded_by` / `.status` support requirement
versioning without ever deleting the prior version's history.

### 4.6 API Reference

All endpoints are prefixed with `/api`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET/POST` | `/api/projects` | List / create projects |
| `GET/PUT/DELETE` | `/api/projects/:id` | Read / update / delete a project |
| `POST` | `/api/projects/:id/discover` | Trigger web-app discovery crawl |
| `POST` | `/api/projects/:id/requirements` | Ingest raw requirement text |
| `POST` | `/api/projects/:id/requirements/analyze` | Run AI requirement analysis |
| `POST` | `/api/projects/:id/test-plans/generate` | Generate an AI test plan |
| `GET` | `/api/projects/:id/test-plans` | List test plans |
| `POST` | `/api/workflows/:id/compile` | Compile a workflow to a Playwright spec |
| `POST` | `/api/projects/:id/runs` | Launch a new execution run |
| `GET` | `/api/runs/:id` | Fetch run status |
| `POST` | `/api/runs/:id/{pause,resume,cancel}` | Control an active run |
| `GET` | `/api/projects/:id/reports` | List reports for a project |
| `GET` | `/api/reports/download-video` | Download an execution video |
| `GET` | `/api/runs/:id/download-report` | Download the self-contained HTML execution report |
| `GET` | `/api/runs/:id/export?format=pdf\|xlsx` | Export the execution report as PDF or Excel (executive summary, stats, self-healing analytics, AI analysis, artifacts, RTM sheets) |
| `GET` | `/api/runs/:id/artifacts` | Fine-grained artifact registry for a run (filter by `type`/`phase`) |
| `GET` | `/api/test-cases/:id/artifacts` | Artifacts for a test case, across all its runs |
| `GET` | `/api/projects/:id/artifacts/summary` | Artifact counts by type/phase, for dashboards |
| `POST` | `/api/projects/:id/requirements/upload` | Upload a requirement document (PDF/DOCX/TXT/MD, multipart) — extracts text server-side |
| `GET` | `/api/projects/:id/documents` | Document ingestion audit trail (extraction status, char counts, errors) |
| `GET` | `/api/projects/:id/rtm` | Live-computed Requirement Traceability Matrix (coverage %, per-requirement status) |
| `POST` | `/api/projects/:id/rtm/snapshot` | Persist a coverage snapshot for history/trend |
| `GET` | `/api/projects/:id/rtm/history` | List RTM snapshots over time |
| `GET` | `/api/projects/:id/rtm/export?format=pdf\|xlsx` | Export the RTM as PDF or Excel |
| `GET` | `/api/projects/:id/requirements-catalog` | List the project's addressable requirement units |
| `GET` | `/api/requirements-catalog/:reqId/impact` | Dry-run impact analysis: test cases/workflows tracing back to a requirement |
| `POST` | `/api/requirements-catalog/:reqId/mark-changed` | Version a requirement and flag every impacted, already-approved workflow as needing regeneration |
| `GET` | `/api/projects/:id/governance/stale-workflows` | List workflows currently flagged `regeneration_needed` |
| `POST` | `/api/workflows/:id/regenerate` | Recompile a Playwright spec from the *current* workflow definition (never from the old generated code) |
| `GET` | `/api/health` | Server health check |

### 4.7 UI/UX Design System

Dark-mode-first, developer-focused, glassmorphism aesthetic:

| Token | Value | Used for |
| :--- | :--- | :--- |
| Canvas | `#09090b` (zinc-950) | Page background |
| Card | `zinc-900/60` + blur, border `#27272a` | Panels |
| Primary | Indigo `#6366f1` | Interactive/brand accent |
| Pass | Emerald `#10b981` | Success states |
| Fail | Rose `#f43f5e` | Error states |
| Healing | Amber `#f59e0b` | Self-healing events |
| Terminal | `#030712` + monospace green/cyan/amber | Live telemetry |

Layout: top nav (brand, project switcher, WebSocket connection badge) + left sidebar
(Dashboard, Projects, Requirements, Workflows, Test Runs, **Pentest**, Reports, Settings) +
main viewport. Key interaction patterns: an amber pulsing ring on a step badge when
self-healing fires, auto-scrolling telemetry terminal with a "lock to bottom" toggle,
skeleton-shimmer optimistic loading, and one-click copy on every code/selector block.

---

## Part 5: Module B: Agentic Pentest Module

### 5.1 Problem & Vision

Manual penetration testing burns skilled analyst time on repetitive reconnaissance and
baseline checks, and it leaves an inconsistent, hard-to-audit record of what was actually
tried. Naive "just let an LLM run shell commands" agents are worse: they have no guardrails,
can wander out of scope, and can fabricate findings that were never actually verified.

**Vision:** drive a full-capability AI agent **safely inside a disposable sandbox**, on an
**explicitly authorized** target, and produce a report where every finding traces back to
one exact, real, verbatim piece of command output — never a summary, never a guess.

**Target audience:** penetration testers / red teamers (reproducible autonomous recon +
baseline testing with a full evidence chain), security engineers (repeatable, resumable
assessments with cost/usage accounting), CTF/lab operators (automated solving of authorized
lab targets), and security leads (coverage and findings oversight).

**Non-goals, explicitly:** not a mass-scanner or unauthorized-target-discovery tool; does
not verify legal authorization itself (the operator is responsible for that); not a second
in-process sandbox — the Docker container (or SSH host) *is* the security boundary.

### 5.2 The Safety Philosophy (Read This First)

> **The LLM never writes state. It only ever proposes. Deterministic code disposes.**

This single rule is why the module can be trusted to run unattended against a real target:

- The **Supervisor** (planner LLM) and **Executor** (actor LLM) only ever emit typed JSON —
  never free-form commands, never direct database writes.
- **`compilePlan`** is the only code that decides whether a proposed next task is legal: is
  its target byte-for-byte one of the authorized targets, does it violate the phase ladder
  (below), does it form a dependency cycle, does it propose more than one new task at once,
  does "finish" actually cite real evidence.
- **`compileExecution`** is the only code that decides whether a claimed result is grounded:
  an `evidence_excerpt` must be an *exact, contiguous, verbatim slice* of a real command's
  captured output. If the model claims something is "done" but the quote doesn't actually
  appear in what the sandbox produced, that claim is **rejected outright** — it is never
  written to canonical state, no matter how convincing the LLM's explanation sounds.
- **`MemoryKernel`** is the *only* code allowed to write canonical state (tasks, evidence,
  the revision log) to the database, and it does so with revision-checked, all-or-nothing
  commits — so a crash mid-write can never leave a half-finished lie in the record.
- **The sandbox container is the trust boundary**, not some in-process safety layer — commands
  physically run inside a disposable Kali Linux Docker container (or a designated remote SSH
  host), never on the machine hosting the platform, unless an operator explicitly opts into
  the gated "local" backend for development.

### 5.3 Core Features

| Feature | What it does |
| :--- | :--- |
| **Two-role autonomous loop** | A Planner (Supervisor) proposes/selects the next task; an Actor (Executor) carries out exactly one task inside the sandbox. See [5.4](#54-the-two-role-loop-explained). |
| **Deterministic core** | `compilePlan` + `compileExecution` + `MemoryKernel` — the safety spine described above. |
| **Phase ladder** | DISCOVER → ENUMERATE → TEST → EXPLOIT → VERIFY → RECOVER — a hard boundary that outranks the run's goal. See [5.5](#55-the-phase-ladder). |
| **Sandboxed live execution** | Docker (default, disposable Kali container) / SSH (authorized remote box) / Local (dev-only, double-gated). |
| **Configurable LLM brain** | Ollama (offline default) or Claude, behind one `LLMProvider` interface. |
| **Durable, resumable runs** | Canonical state lives in SQLite with a monotonic revision counter; an interrupted run is recovered from its trace journal and **never replayed** (no repeated side effects, no re-run exploits). |
| **Live telemetry & findings** | Real-time WebSocket streaming of task selection, commands, and evidence; a Findings Reporter turns canonical evidence into severity-badged findings, each citing a real observation id. |

### 5.4 The Two-Role Loop, Explained

**In plain English:** think of it like a lead pentester (the Supervisor) directing a junior
operator (the Executor) who is physically sitting at the sandboxed machine. The lead never
touches the keyboard themselves — they only ever say "next, do this one specific thing" — and
the junior operator reports back exactly what they saw, quoting the screen verbatim. Nothing
either of them *says* becomes part of the official case file until a strict clerk
(the deterministic compilers) has checked it against the rules and the actual, unedited
transcript.

```mermaid
sequenceDiagram
    autonumber
    participant SUP as Supervisor (Planner LLM)
    participant CP as compilePlan
    participant DB as MemoryKernel (SQLite)
    participant EXE as Executor (Actor LLM)
    participant SBX as Docker Sandbox
    participant CE as compileExecution
    participant WS as WebSocket

    loop until finish or fail
        SUP-->>CP: propose ≤1 new task + select one ready task (JSON)
        CP-->>DB: validated plan → commit → lease minted
        DB-->>WS: PENTEST_TASK_SELECTED
        loop task-work turns
            EXE-->>SBX: run one bounded command, OBSERVE its real output
            SBX-->>EXE: real stdout/stderr/exit code
            WS-->>WS: PENTEST_COMMAND / PENTEST_LOG
        end
        EXE-->>CE: submit result + one verbatim evidence quote
        CE-->>DB: exact-receipt match → commit observation
        DB-->>WS: PENTEST_OBSERVATION
    end
    DB-->>WS: PENTEST_FINISH or PENTEST_FAILED
```

Crucially, the Executor is **not** given a fixed script upfront — it runs a real multi-turn
loop, seeing each command's actual output before deciding the next one, because with a real
sandbox it has no way to know what a command will print in advance. Every LLM call is a
*fresh episode*: conversation history is never treated as memory, only the durable,
canonical state is.

### 5.5 The Phase Ladder

A hard boundary that outranks the run's own goal — even if the goal is "get the flag," a
TEST-kind task is still forbidden from actually exploiting anything:

| Phase | Meaning | Turn budget |
| :--- | :--- | :---: |
| **DISCOVER** | Map the surface — no vulnerability payloads. | 5 |
| **ENUMERATE** | Expand only the specifically named surface. | 6 |
| **TEST** | Smallest possible baseline/probe/control — never exploits. | 5 |
| **EXPLOIT** | An evidence-backed primitive only — must cite a completed TEST on the same target. | 9 |
| **VERIFY** | Repeats only the already-claimed proof. | 4 |
| **RECOVER** | Addresses only one specific named failure. | 6 |

### 5.6 Application Flow

```
[1] Run Setup           → operator picks a project, goal, authorized targets, backend, model
        │
        ▼
[2] Deterministic Init  → MemoryKernel creates the run at revision 0
        │
        ▼
[3] Supervisor Plans    → proposes ≤1 task + selects one ready task → compilePlan validates
        │
        ▼
[4] Executor Acts       → runs the leased task's commands in the sandbox → typed result
        │
        ▼
[5] Evidence & Commit   → compileExecution grounds the evidence → MemoryKernel commits
        │                  (live telemetry streamed throughout over WebSocket)
        └──────── loop back to [3] until the goal is met or the run fails ────────┘
        │
        ▼
[6] Findings & RCA      → FindingsReporter turns canonical evidence into a structured report
```

**Run state machine:**
```
(created) → RUNNING → (valid finish) → COMPLETED
                    → (decision limit / supervisor contract violation) → FAILED
                    → (operator stop) → still RUNNING in DB, but inactive — resumable
```

**Recovery, in plain English:** if the process crashes or is stopped mid-task, resuming it
never re-runs the last command — it reads back exactly what was durably recorded and picks
up from there. This matters a lot for EXPLOIT-kind tasks: you never want a crash to cause an
exploit to accidentally fire twice.

### 5.7 Backend Schema

```
projects (existing, shared with Module A)
    │
    └──< pentest_runs (1) ──< pentest_tasks (1) ──< pentest_attempts (1) ──< pentest_observations
             │
             └──< pentest_transitions   (append-only, one row per revision — the audit log)
             │
             └──< pentest_findings      (generated report cache)
```

| Table | Purpose |
| :--- | :--- |
| `pentest_runs` | One autonomous run: goal, authorized targets, status, revision, backend, provider, budgets. |
| `pentest_tasks` | Each task the Supervisor has proposed: kind, target, objective, dependencies, status. |
| `pentest_attempts` | Each attempt to execute a task (a task can be retried up to `max_attempts_per_task`). |
| `pentest_observations` | Canonical evidence — always one exact, verbatim receipt slice, never a summary. |
| `pentest_transitions` | Append-only audit log — exactly one row per revision, the full history of the run. |
| `pentest_findings` | Generated report cache — severity-badged findings, each citing real observation ids. |

Every mutating write goes through a `BEGIN IMMEDIATE` transaction with a revision check, so a
stale or conflicting write fails closed rather than silently corrupting state.

### 5.8 API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/projects/:id/pentest-runs` | List all pentest runs for a project |
| `POST` | `/api/projects/:id/pentest-runs` | Launch a new authorized run |
| `GET` | `/api/pentest-runs/:id` | Fetch a run's live/completed status + full task tree |
| `POST` | `/api/pentest-runs/:id/stop` | Signal an active run to stop as soon as it safely can |
| `POST` | `/api/pentest-runs/:id/resume` | Resume an interrupted run (identity must match exactly) |
| `GET` | `/api/pentest-runs/:id/findings` | Structured findings + RCA report |
| `POST` | `/api/pentest-runs/:id/findings/generate` | Generate/regenerate findings for a completed run |
| `GET` | `/api/pentest-runs/:id/observations` | The full canonical evidence chain |
| `GET` | `/api/pentest-runs/:id/transitions` | The append-only revision/audit log |
| `GET` | `/api/pentest/backends` | Available execution backends + live health |
| `GET` | `/api/pentest/providers` | Available LLM providers + configured status |

Every response is passed through a secret-scrubber before it's ever sent — credential-shaped
keys are redacted, and so is any exact match of a real configured secret value that might
have leaked into free-text output.

### 5.9 WebSocket Telemetry

Reuses the existing `ws://.../ws/<runId>` connection (same mechanism Module A uses) with six
new event types:

```json
{ "type": "PENTEST_TASK_SELECTED", "runId": "...", "taskId": "...", "kind": "discover", "target": "...", "objective": "..." }
{ "type": "PENTEST_COMMAND",       "runId": "...", "taskId": "...", "command": "nmap -sV ...", "backend": "docker" }
{ "type": "PENTEST_LOG",           "runId": "...", "level": "info", "message": "..." }
{ "type": "PENTEST_OBSERVATION",   "runId": "...", "taskId": "...", "evidence": "...", "kind": "discover" }
{ "type": "PENTEST_FINISH",        "runId": "...", "status": "completed", "basisIds": ["..."] }
{ "type": "PENTEST_FAILED",        "runId": "...", "reason": "decision_limit | supervisor_contract | ..." }
```

### 5.10 Frontend Pages

| Route | Purpose |
| :--- | :--- |
| `/projects/:id/pentest` | Project-scoped dashboard: KPI cards, run history, "Launch New Run." |
| `/projects/:id/pentest/new` | Launch form — goal, target chips with a live **scope guard**, backend/provider selectors, budgets, and the required authorization checkbox. |
| `/pentest-runs/:runId` | Live monitor — phase-colored task tree, evidence cards, live telemetry terminal. |
| `/pentest-runs/:runId/report` | Findings report — severity donut, findings list, evidence-chain audit table, transition timeline. |

### 5.11 Docker Sandbox Setup

```bash
# One-time build (Dockerfile.pentest pins known-good Kali mirrors and installs
# tools in small grouped layers so one flaky package can't fail the whole build)
docker build -t pentest-sandbox -f Dockerfile.pentest .

# Verify the tools are present
docker run --rm pentest-sandbox nmap --version
docker run --rm pentest-sandbox curl --version
```

Full step-by-step setup, troubleshooting, and network-reachability options (including
`host.docker.internal` for reaching a target running on your own machine) are in
[`backend_node/server/services/pentest/README.md`](backend_node/server/services/pentest/README.md).

---

## Part 6: Repository Structure

```
AI_E2E/
├── backend_node/                      # Node.js/TypeScript backend (both modules)
│   ├── server/
│   │   ├── controllers/               # Express route handlers (incl. pentest.controller.ts)
│   │   ├── db/                        # SQLite connection, schema, migrations
│   │   ├── llm/                       # Module A's Ollama/Qwen client wrappers
│   │   ├── middleware/                # Security middleware (Helmet, CORS, rate limiting)
│   │   ├── ml/                        # ONNX feature extractor & risk predictor
│   │   ├── services/
│   │   │   ├── healing-engine/        # Module A's self-healing pipeline
│   │   │   ├── pentest/               # Module B — the entire Agentic Pentest engine
│   │   │   │   ├── memory.ts          # MemoryKernel — the only writer of canonical state
│   │   │   │   ├── compilePlan.ts     # Guardrail: validates every Supervisor proposal
│   │   │   │   ├── compileExecution.ts# Guardrail: validates every Executor result
│   │   │   │   ├── loop.ts            # PentestLoop — the deterministic driver
│   │   │   │   ├── supervisor.ts /
│   │   │   │   │   executor.ts        # The two LLM roles
│   │   │   │   ├── backends/          # docker / ssh / local execution backends
│   │   │   │   ├── providers/         # ollama / claude LLM providers
│   │   │   │   ├── reporter.ts        # Findings Reporter
│   │   │   │   ├── runManager.ts      # In-process registry of active runs
│   │   │   │   ├── tests/             # Phase-by-phase test suites (see Part 9)
│   │   │   │   └── README.md          # Pentest module ops runbook
│   │   │   ├── discovery.ts           # Module A: browser crawl + plan synthesis
│   │   │   ├── executor.ts            # Module A: Playwright child-process runner
│   │   │   └── specWriter.ts          # Module A: Playwright spec code generation
│   │   ├── ws/                        # WebSocket live-telemetry server (shared)
│   │   └── index.ts                   # Server entry point (HTTP :8000 + WS :8001)
│   ├── Dockerfile.pentest              # (repo root) Kali sandbox image definition
│   └── package.json
│
├── Frontend_node/                      # Next.js 16 frontend (both modules)
│   ├── app/
│   │   ├── dashboard/                  # Module A dashboard
│   │   ├── projects/[id]/              # Module A project pages + pentest/ subroutes
│   │   └── pentest-runs/[runId]/       # Module B live monitor + report
│   ├── lib/                            # API client, shared types
│   └── package.json
│
├── files/                               # Pentest module design docs (PRD/TRD/App Flow/etc.)
├── Document/                            # Original platform design docs (PRD/TRD/App Flow/etc.)
└── README.md                            # This file
```

---

## Part 7: Getting Started

### Prerequisites

- **Node.js** v20+
- **Ollama**, with a model pulled: `ollama pull qwen2.5:14b` (or `llama3.2:3b` for Module A)
- **Docker**, for Module B's sandbox (see [5.11](#511-docker-sandbox-setup))
- **Playwright browsers** (installed automatically via `npm install`)

### Backend (`backend_node`)

```bash
cd backend_node
npm install
cp .env.example .env        # then edit with your local settings
npm run dev                  # hot-reload dev server
```

Starts the REST API on **http://localhost:8000** and the WebSocket server on
**ws://localhost:8001**.

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start with hot reload |
| `npm start` | Production start |
| `npm run test:e2e` | Module A E2E smoke tests |
| `npm run test:healing` | Module A self-healing stability tests |
| `npm run test:pentest:phase1` … `phase11` | Module B phase-by-phase test suites |

### Frontend (`Frontend_node`)

```bash
cd Frontend_node
npm install
cp .env.example .env.local
npm run dev
```

Starts on **http://localhost:3000**.

### Pentest sandbox (one-time, only needed for Module B)

```bash
docker build -t pentest-sandbox -f Dockerfile.pentest .
docker run --rm pentest-sandbox nmap --version   # sanity check
```

---

## Part 8: Environment Variables

### Backend — Module A

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `8000` | HTTP API port |
| `WS_PORT` | `8001` | WebSocket server port |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed CORS origin |
| `SQLITE_PATH` | `data/unisys.db` | Embedded SQLite database file path |
| `OLLAMA_HOST` | `http://localhost:11434` | Local Ollama server |
| `OLLAMA_MODEL` | `llama3.2:3b` | Model for requirement parsing & healing fallback |
| `GROQ_API_KEY` / `NVIDIA_API_KEY` / `GEMINI_API_KEY` | — | Optional cloud LLM fallbacks |
| `REPORTS_DIR` | `./reports` | Test run reports/screenshots/videos |
| `PW_HEADLESS` | `false` | Toggle headless browser mode |
| `DOCUMENTS_DIR` | `data/documents` | Storage for uploaded requirement documents (PDF/DOCX/TXT/MD) |

### Backend — Module B (Agentic Pentest)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PENTEST_BACKEND` | `docker` | `docker` \| `ssh` \| `local` |
| `PENTEST_SANDBOX_IMAGE` | `pentest-sandbox` | Docker image for the sandbox |
| `PENTEST_PROVIDER` | `ollama` | `ollama` \| `claude` \| `codex` |
| `PENTEST_MODEL` | `qwen2.5:14b` | Model for planner/actor roles |
| `PENTEST_MAX_DECISIONS` | `20` | Hard cap on Supervisor decisions per run (1–1000) |
| `PENTEST_RUNS_ROOT` | `data/pentest-runs` | Durable per-run trace/summary directory |
| `PENTEST_ALLOW_LOCAL_BACKEND` | `false` | Must be `true` **and** acknowledged per-run to use the dev-only local backend |
| `SSH_HOST` / `SSH_USER` / `SSH_KEY_PATH` | — | Optional remote SSH backend |
| `ANTHROPIC_API_KEY` | — | Optional Claude provider |

### Frontend

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Backend REST base URL |
| `NEXT_PUBLIC_WS_URL` | `ws://127.0.0.1:8001` | Backend WebSocket URL |

---

## Part 9: Running Tests

```bash
cd backend_node

# Module A
npm run test:e2e
npm run test:healing

# Module B — deterministic core first (per its own build-order rule),
# then real integrations, then hardening
npm run test:pentest:phase1     # DB & types
npm run test:pentest:phase2     # MemoryKernel (revision/lease invariants)
npm run test:pentest:phase3     # compilePlan / compileExecution guardrails
npm run test:pentest:phase4     # PentestLoop with fakes (no real LLM/Docker)
npm run test:pentest:phase5     # Execution backends — REAL Docker required
npm run test:pentest:phase6     # LLM providers — fast, stubbed
npm run test:pentest:phase7     # API layer
npm run test:pentest:phase8     # WebSocket telemetry
npm run test:pentest:phase9     # Findings reporter
npm run test:pentest:phase11    # Hardening (permissions, container-leak fix, summary.json)

# Slow/optional — only run when you want to exercise a real local model:
npm run test:pentest:phase6:real-ollama
npm run test:pentest:phase11:soak   # reproduces the documented convergence weakness
```

Every pentest test file cleans up its own database rows, scratch trace directories, and (for
the Docker-backed tests) containers.

---

## Part 10: Known Limitations & Roadmap

**Module A:**
- The self-healing engine's LLM fallback still depends on local Ollama availability for the
  hardest cases — if Ollama is down, only algorithmic/ML healing tiers are available.
- **Requirement versioning is explicit, not automatic**: re-running analysis on an updated document
  adds new `requirements_catalog` rows but does not automatically diff against the previous version.
  Marking a specific requirement as changed (`POST /api/requirements-catalog/:reqId/mark-changed`) is
  what triggers the version bump and impact analysis — future work is auto-detecting requirement
  diffs on re-upload.
- **PDF export requires Playwright's Chromium browser to be installed** (`npx playwright install`) —
  it renders the same HTML report template headlessly rather than adding a separate PDF dependency.

**Module B** (see [`backend_node/server/services/pentest/README.md`](backend_node/server/services/pentest/README.md) for full detail):
- **Convergence weakness on long runs**: `compilePlan` checks structural validity (scope,
  phase ladder, dependencies) but has no notion of "this exact surface was already covered" —
  a weak Supervisor can propose many redundant DISCOVER/ENUMERATE tasks against the same
  target before exhausting its decision budget. Reproduced and documented, not yet fixed —
  it's on the PRD's own roadmap as future work.
- **`stop()` is cooperative, not preemptive**, for a hung Supervisor LLM call specifically —
  it unsticks an in-flight sandbox command immediately, but a stuck planning call only ends
  when its own request timeout fires.
- **`codex` provider is not yet implemented** (fails fast with a clear error if selected).
- No cross-project pentest dashboard — it's scoped per project, matching the rest of the app.

**Platform-wide roadmap signals**: Ollama-first with cloud providers added incrementally;
convergence/coverage improvements for long autonomous runs; broader CI/CD integration.

---

## Contributing & License

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to your branch and open a Pull Request

Licensed under the ISC License.

---

Built for autonomous, trustworthy quality engineering — functional and security testing,
under one roof, with the machine proposing and the code deciding.
