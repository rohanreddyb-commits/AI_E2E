# 🤖 Unisys Agentic E2E Testing Platform

> An AI-powered, self-healing end-to-end testing platform that automatically discovers web applications, generates Playwright test specs, executes them, and repairs broken selectors in real-time — no manual test maintenance required.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Key Features](#key-features)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup (backend_node)](#backend-setup-backend_node)
  - [Frontend Setup (Frontend_node)](#frontend-setup-frontend_node)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Self-Healing Engine](#self-healing-engine)
- [Agentic Pentest Module](#agentic-pentest-module)
- [Running Tests](#running-tests)
- [Contributing](#contributing)

---

## Overview

The **Unisys Agentic E2E Testing Platform** is a full-stack autonomous testing system that bridges the gap between software requirements and executable test coverage. It uses a local LLM (Qwen via Ollama) and Playwright's Model Context Protocol (MCP) to:

1. **Discover** — Crawl a target web application and map its routes, DOM elements, and interactive components.
2. **Plan** — Align discovered elements against imported requirements specifications and generate a prioritized test plan.
3. **Compile** — Convert visual workflow block definitions into executable Playwright TypeScript spec files.
4. **Execute** — Run the generated test suites in real-time with live WebSocket log streaming.
5. **Heal** — Automatically detect and repair broken element selectors using an LLM-driven multi-stage healing pipeline.
6. **Report** — Produce AI-synthesized diagnostics, root cause analysis, and downloadable HTML execution reports.

---

## Architecture

```
+------------------------------------------------------------------+
|                     Frontend (Next.js 16)                        |
|  Landing Page -> Projects -> Requirements -> Workflows -> Reports|
|                  WebSocket Live Log Streaming                    |
+---------------------------+--------------------------------------+
                            |  HTTP / REST (Port 8000)
                            |  WebSocket (Port 8001)
+---------------------------v--------------------------------------+
|                  Backend API (Express + TypeScript)              |
|                                                                  |
|  +-----------+  +-------------+  +---------------------------+  |
|  | Discovery |  | Spec Writer |  |   Test Executor           |  |
|  | Service   |  | (Qwen LLM)  |  |   (Playwright child proc) |  |
|  +-----+-----+  +-------------+  +---------------------------+  |
|        |                                                         |
|  +-----+--------------------------------------------------------+|
|  |            Self-Healing Engine Pipeline                      ||
|  | IntentEngine -> DOMEngine -> LLM Candidates -> Verification ||
|  +-------------------------------------------------------------+|
|                                                                  |
|  +------------------+   +-------------------+                   |
|  |  PostgreSQL DB   |   |  Playwright MCP   |                   |
|  |  (Projects,      |   |  (Browser         |                   |
|  |   Runs, Tests)   |   |   Automation)     |                   |
|  +------------------+   +-------------------+                   |
+------------------------------------------------------------------+
```

---

## Tech Stack

### Backend (backend_node)

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js + TypeScript (tsx) |
| Web Framework | Express 5 |
| Database | PostgreSQL (pg) |
| Browser Automation | Playwright MCP (@playwright/mcp) |
| LLM Integration | Ollama (Llama 3.2 3B) via OpenAI-compatible API |
| ML Risk Scoring | ONNX Runtime Node (RandomForest model) |
| Real-time Streaming | WebSockets (ws) |
| Security | Helmet, CORS, express-rate-limit |
| Schema Validation | Zod |

### Frontend (Frontend_node)

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript + React 19 |
| UI Components | shadcn/ui + Base UI |
| Styling | Tailwind CSS v4 |
| State Management | Zustand |
| Data Fetching | SWR |
| Forms & Validation | Zod |

---

## Key Features

### 🔍 Automated Web Discovery
- Playwright MCP browser session crawls target apps
- Extracts accessibility trees, interactive DOM nodes, and navigation structure
- ONNX RandomForest ML model scores elements by interaction risk

### 📋 Requirements Management
- Import and manage software requirement specifications (SRS)
- Automatic alignment of requirements to discovered UI elements
- Priority-based coverage mapping (High / Medium / Low)

### 🧱 Visual Workflow Builder
- Block definitions (CLICK, INPUT, VERIFY, HOVER, SELECT)
- LLM compiles block sequences into Playwright TypeScript specs
- Side-by-side spec code preview

### ▶️ Live Test Execution
- Real-time WebSocket streaming of test logs to the UI
- Parallel and sequential test suite orchestration
- Screenshots and video capture per test case

### 🩺 AI Self-Healing Engine
A 5-stage pipeline that auto-repairs broken tests:
1. **Stabilization** — Wait for page network idle state
2. **Intent Resolution** — Infer semantic intent (CLICK, INPUT, VERIFY) of the failed step
3. **DOM Snapshot** — Capture live interactive elements from the current page
4. **LLM Candidate Generation** — Generate top 3 XPath candidates via Qwen
5. **Verification & Learning** — Execute, verify, and persist successful selectors to historical cache

### 📊 AI-Powered Reporting
- Executive summary, AI insights, RCA, and engineering fix recommendations
- Downloadable HTML reports with embedded screenshots
- Per-step healed selector logs with explanations

---

## Repository Structure

```
unisys_/
├── backend_node/              # Node.js/TypeScript backend
│   ├── server/
│   │   ├── controllers/       # Express route handlers
│   │   ├── db/                # PostgreSQL connection & migrations
│   │   ├── llm/               # LLM (Qwen/Ollama) client wrappers
│   │   ├── middleware/        # Security middleware
│   │   ├── ml/                # ONNX feature extractor & risk predictor
│   │   ├── models/            # TypeScript interfaces & data models
│   │   ├── routes/            # Health check routes
│   │   ├── services/
│   │   │   ├── audits/        # Heuristic audit modules (UI/UX, content, flow)
│   │   │   ├── healing-engine/ # Self-healing pipeline (core, services, pipeline)
│   │   │   ├── discovery.ts   # Browser crawl + plan synthesis orchestrator
│   │   │   ├── executor.ts    # Playwright child-process runner
│   │   │   ├── mcpClient.ts   # Playwright MCP session factory
│   │   │   ├── reporter.ts    # HTML report generation
│   │   │   └── specWriter.ts  # Playwright spec code generation
│   │   ├── utils/             # AI helpers, JSON parse, auth utilities
│   │   ├── ws/                # WebSocket live log server
│   │   └── index.ts           # Server entry point (HTTP :8000 + WS :8001)
│   ├── generated-tests/       # Auto-generated Playwright spec files
│   ├── reports/               # Test run reports, screenshots, videos
│   ├── playwright.config.ts
│   ├── .env.example
│   └── package.json
│
└── Frontend_node/             # Next.js 16 frontend
    ├── app/
    │   ├── dashboard/         # Dashboard module
    │   ├── projects/          # Project management + new project wizard
    │   ├── layout.tsx         # Root layout
    │   └── page.tsx           # Landing page
    ├── components/            # Reusable UI components
    ├── hooks/                 # Custom React hooks
    ├── lib/                   # Utilities, API client, type definitions
    ├── .env.example
    └── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** v20+
- **PostgreSQL** v14+
- **Ollama** with Llama model: `ollama pull llama3.2:3b`
- **Playwright browsers** (installed automatically)

---

### Backend Setup (backend_node)

```bash
# 1. Navigate to the backend directory
cd backend_node

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL credentials and Ollama settings

# 4. Start the development server (hot-reload enabled)
npm run dev
```

The API server starts on **http://localhost:8000** and the WebSocket server on **ws://localhost:8001**.

| Script | Description |
|--------|-------------|
| `npm run dev` | Start with tsx watch (hot reload) |
| `npm start` | Production start |
| `npm run test:e2e` | Run E2E smoke tests |
| `npm run test:healing` | Run self-healing stability tests |

---

### Frontend Setup (Frontend_node)

```bash
# 1. Navigate to the frontend directory
cd Frontend_node

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env.local

# 4. Start the development server
npm run dev
```

The frontend starts on **http://localhost:3000**.

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Build production bundle |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## Environment Variables

### Backend (backend_node/.env)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8000` | HTTP API server port |
| `WS_PORT` | `8001` | WebSocket server port |
| `PGHOST` | `localhost` | PostgreSQL host |
| `PGPORT` | `5432` | PostgreSQL port |
| `PGUSER` | `postgres` | PostgreSQL username |
| `PGPASSWORD` | `postgres` | PostgreSQL password |
| `PGDATABASE` | `unisys_db` | PostgreSQL database name |
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama LLM server URL |
| `OLLAMA_MODEL` | `llama3.2:3b` | Ollama model name |
| `REPORTS_DIR` | `./reports` | Directory for test reports |
| `GENERATED_TESTS_DIR` | `./generated-tests` | Directory for generated specs |
| `AUTH_STATE_DIR` | `./auth-states` | Browser auth states directory |
| `PW_HEADLESS` | `false` | Run Playwright headless |

### Frontend (Frontend_node/.env.local)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Backend HTTP API base URL |
| `NEXT_PUBLIC_WS_URL` | `ws://127.0.0.1:8001` | Backend WebSocket URL |

---

## API Reference

All endpoints are prefixed with `/api`.

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/projects` | List all projects |
| `POST` | `/api/projects` | Create a new project |
| `GET` | `/api/projects/:id` | Get project details |

### Workflows
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/projects/:id/workflows` | List workflows |
| `POST` | `/api/workflows/:id/compile` | Compile workflow to spec |

### Test Runs
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/runs` | Trigger a new test run |
| `GET` | `/api/runs/:id` | Get run status |
| `DELETE` | `/api/runs/:id` | Stop a running test |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/projects/:id/reports` | Get all reports for a project |
| `GET` | `/api/runs/:id/consolidated-report` | Get consolidated AI report |
| `GET` | `/api/runs/:id/download-report` | Download full HTML report |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server health check |

---

## Self-Healing Engine

The self-healing engine automatically repairs broken Playwright test steps.

### Pipeline Flow

```
Failed Selector Detected
         |
         v
  1. Stabilize       - Wait for networkidle
         |
         v
  2. Intent Engine   - Determine action semantic (CLICK/INPUT/VERIFY)
         |
         v
  3. DOM Engine      - Capture live accessibility tree snapshot
         |
         v
  4. Historical Cache - Check PostgreSQL for previously healed selectors
         |
         v
  5. LLM Candidates  - Generate top 3 XPath candidates via Qwen
         |
         v
  6. Pre-flight Check - Parallel DOM visibility check
         |
         v
  7. Execute & Verify - Try candidates, verify via URL mutation / DOM
         |
         v
  8. Learning Engine  - Persist successful selector to historical cache
```

### Anti-Loop Protection
- Tracks healed selectors per run — skips already-healed pairs
- Detects 3+ consecutive loose URL mutations -> raises StateDerailmentException
- 30-second global healing timeout per selector

---

## Agentic Pentest Module

An **authorized, autonomous penetration-testing** capability, native to this stack and
modeled on a Supervisor/Executor loop where **deterministic TypeScript code — never the
LLM — owns scope, evidence, and canonical state.** The model only ever proposes typed JSON;
`compilePlan`/`compileExecution` validate every proposal before `MemoryKernel` commits it.

Full docs: [`backend_node/server/services/pentest/README.md`](backend_node/server/services/pentest/README.md)
(safety model, env vars, Docker sandbox setup, test commands, known limitations).

```
Supervisor (Planner LLM) ──propose──▶ compilePlan ──validated──▶ MemoryKernel (SQLite)
Executor (Actor LLM)     ──propose──▶ compileExecution ──validated──▶ MemoryKernel
                                             │
                          live commands run in a disposable Docker (Kali) sandbox
```

**Core guarantees:**
- Byte-for-byte scope enforcement against the run's authorized targets.
- Canonical findings resolve to one exact, verbatim slice of a real command receipt — no
  summary-derived or fabricated evidence.
- Interrupted runs are recovered from durable trace journals and **never replayed**.
- Resume refuses on any identity drift, including a change to the Supervisor/Executor
  instruction strings themselves.
- Ollama (offline, default) or Claude behind one provider interface; the sandbox container is
  the security boundary for live commands.

**New routes:** `/projects/:id/pentest` (dashboard + launch), `/pentest-runs/:runId` (live
monitor), `/pentest-runs/:runId/report` (findings). **New API:** `/api/projects/:id/pentest-runs`,
`/api/pentest-runs/:id/*`, `/api/pentest/{backends,providers}`.

---

## Running Tests

```bash
# E2E Smoke Tests
cd backend_node && npm run test:e2e

# Self-Healing Stability Tests
cd backend_node && npm run test:healing

# Agentic Pentest Module (phase-by-phase; see its README for what each covers)
cd backend_node && npm run test:pentest:phase1   # ... through phase11
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to your branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## License

ISC License

---

Built with heart for autonomous quality engineering
