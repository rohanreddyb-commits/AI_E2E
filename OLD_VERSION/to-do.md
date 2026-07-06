# Agentic E2E Testing Platform — To-Do List

This document outlines the step-by-step checklist to build and verify the **Agentic E2E Testing Platform**. The tasks are organized sequentially based on dependencies described in [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md).

---

## Phase 0: Project Setup & Environment Configurations

- [x] **0.1 Setup Local LLM (Ollama)**
  - [x] Download and install Ollama from [Ollama Website](https://ollama.com) (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L175-L190)).
  - [x] Pull Qwen model: `qwen2.5:latest` (existing).
  - [x] Verify Ollama is running at `http://localhost:11434` with `qwen2.5:latest`.
- [x] **0.2 Define Project Structure**
  - [x] Initialize folders for `backend/` and `frontend/` (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L10-L65)).
  - [x] Configured for host local execution (no Docker).
- [x] **0.3 Configure Environment Variables**
  - [x] Create [frontend/.env.local](file:///c:/Rohan_projects/unisys_/frontend/.env.local) (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L320-L326)).
  - [x] Create [backend/.env](file:///c:/Rohan_projects/unisys_/backend/.env) (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L328-L336)).
- [x] **0.4 Backend Dependencies & Virtual Environment**
  - [x] Create Python virtual environment: `python -m venv venv`.
  - [x] Create [backend/requirements.txt](file:///c:/Rohan_projects/unisys_/backend/requirements.txt) and install packages (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L366-L382)).
  - [x] Install Playwright browsers: `playwright install chromium`.
- [x] **0.5 Frontend Setup**
  - [x] Create frontend application package using Next.js App Router, TS, Tailwind CSS.
  - [x] Create [frontend/package.json](file:///c:/Rohan_projects/unisys_/frontend/package.json) (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L385-L421)).
  - [x] Initialize shadcn/ui with Zinc base, class-based dark mode (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L309-L332)).
  - [x] Install `lucide-react` icons.

---

## Phase 1: Backend Development

### 1.1 Models & Schemas (Pydantic v2)
- [x] Create [backend/models/run.py](file:///c:/Rohan_projects/unisys_/backend/models/run.py)
  - [x] Define `RunConfig` (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L258-L272)).
  - [x] Define `RunStatus`.
- [x] Create [backend/models/test.py](file:///c:/Rohan_projects/unisys_/backend/models/test.py)
  - [x] Define `TestScenario` (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L201-L214)).
  - [x] Define `TestResult` models.
- [x] Create [backend/models/report.py](file:///c:/Rohan_projects/unisys_/backend/models/report.py)
  - [x] Define `BugReport` schema (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L216-L232)).
  - [x] Define `RunSummary` schema.

### 1.2 Local LLM Wrapper
- [x] Create [backend/llm/qwen.py](file:///c:/Rohan_projects/unisys_/backend/llm/qwen.py)
  - [x] Implement `qwen_generate` with async client & timeout setup (Reference: [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md#L54-L86)).
  - [x] Implement `qwen_json` parsing helper to strip markdown code blocks.

### 1.3 Discovery Service (DOM Scrape & HAR Capture)
- [x] Create [backend/services/discovery.py](file:///c:/Rohan_projects/unisys_/backend/services/discovery.py)
  - [x] Setup auth routine `setup_auth(page, auth_config)` for `manual`, `jwt`, and `sso` modes (Reference: [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md#L134-L160)).
  - [x] Build DOM scraper to extract interactive elements, computed CSS (font family, colors, spacing), and visible text (Reference: PRD `F-05`).
  - [x] Record network HAR requests and API endpoints (Reference: PRD `F-05`).

### 1.4 AI Scenario Inference
- [x] Create [backend/services/inference.py](file:///c:/Rohan_projects/unisys_/backend/services/inference.py)
  - [x] Construct System/User prompts for scenario generation (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L193-L214)).
  - [x] Invoke `qwen_json` to get inferred test scenarios grouped by audit types (UI/UX, Content, Functional, Flow) with priority.

### 1.5 Audit Modules
- [x] Create [backend/services/audits/ui_ux.py](file:///c:/Rohan_projects/unisys_/backend/services/audits/ui_ux.py)
  - [x] Implement checks for font size consistency, colour contrast (WCAG AA 4.5:1), layout spacing deviation, layout responsiveness at 375px/768px/1280px, and element misalignment (Reference: PRD `F-08`).
- [x] Create [backend/services/audits/content.py](file:///c:/Rohan_projects/unisys_/backend/services/audits/content.py)
  - [x] Implement spelling & grammar validation using `pyspellchecker` on text content.
  - [x] Implement checks for vague labels, placeholders, CTA clarity, and heading hierarchy (`H1` -> `H2` -> `H3` order) (Reference: PRD `F-09`).
- [x] Create [backend/services/audits/functional.py](file:///c:/Rohan_projects/unisys_/backend/services/audits/functional.py)
  - [x] Implement form submissions, validation error trigger checks, mock network failures, auth gates, and loading indicator presence (Reference: PRD `F-10`).
- [x] Create [backend/services/audits/flow.py](file:///c:/Rohan_projects/unisys_/backend/services/audits/flow.py)
  - [x] Implement happy paths, empty states, multi-step wizards, and error recovery flows (Reference: PRD `F-11`).

### 1.6 Executor & Reporter Services
- [x] Create [backend/services/executor.py](file:///c:/Rohan_projects/unisys_/backend/services/executor.py)
  - [x] Implement Playwright test runner in async mode (`async_playwright`).
  - [x] Ensure a isolated `BrowserContext` per run with global `slow_mo` speed control (Reference: [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md#L27-L28), PRD `F-03`, `F-12`).
  - [x] Handle capturing page screenshots at steps and full-page screenshots on failure.
- [x] Create [backend/services/reporter.py](file:///c:/Rohan_projects/unisys_/backend/services/reporter.py)
  - [x] Build Bug Report Generator using local Qwen RCA prompt (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L216-L232), PRD `F-14`).
  - [x] Build Summary Card statistics generator (Reference: PRD `F-15`).

### 1.7 Routers & Entrypoint
- [x] Create [backend/routers/run.py](file:///c:/Rohan_projects/unisys_/backend/routers/run.py)
  - [x] Implement `POST /api/run` to initiate a test run.
  - [x] Implement `GET /api/run/{runId}` to get execution status and details.
  - [x] Implement `POST /api/run/{runId}/stop` to abort a run.
- [x] Create [backend/routers/ws.py](file:///c:/Rohan_projects/unisys_/backend/routers/ws.py)
  - [x] Build WebSocket server connection logic at `/ws/{runId}` to stream log events in real-time (Reference: [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md#L90-L113), PRD `F-13`).
- [x] Create [backend/routers/chat.py](file:///c:/Rohan_projects/unisys_/backend/routers/chat.py)
  - [x] Build chat prompt router at `POST /api/chat` with dynamic run context (Reference: [TECH_STACK.md](file:///c:/Rohan_projects/unisys_/files/TECH_STACK.md#L234-L242), PRD `F-16`, `F-17`).
- [x] Create [backend/main.py](file:///c:/Rohan_projects/unisys_/backend/main.py)
  - [x] Assemble FastAPI routing endpoints, setup CORS, and handle storage state file uploads at `POST /api/upload/auth` (Reference: PRD `F-02`).

---

## Phase 2: Frontend Development

### 2.1 Styling & Base Config
- [x] Configure Tailwind CSS v4 design tokens and styles
  - [x] Set up default fonts (`Geist Sans` and `Geist Mono`), custom surface panel colors, and animations inside [frontend/app/globals.css](file:///c:/Rohan_projects/unisys_/frontend/app/globals.css) (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L262-L305)).
  - [x] Set up semantic CSS color tokens for base palette, status colors (pass, warn, fail, running, idle), and purple AI accent.

### 2.2 Types & Custom Hooks
- [x] Create [frontend/lib/types.ts](file:///c:/Rohan_projects/unisys_/frontend/lib/types.ts)
  - [x] Declare frontend models matching Pydantic schemas.
- [x] Create [frontend/lib/api.ts](file:///c:/Rohan_projects/unisys_/frontend/lib/api.ts)
  - [x] Implement backend API client helper functions.
- [x] Create [frontend/hooks/useWebSocket.ts](file:///c:/Rohan_projects/unisys_/frontend/hooks/useWebSocket.ts)
  - [x] Implement live WebSocket connection hook (Reference: [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md#L114-L130)).
- [x] Create [frontend/hooks/useTestRun.ts](file:///c:/Rohan_projects/unisys_/frontend/hooks/useTestRun.ts)
  - [x] Connect Zustand updates for runtime states and trigger run scripts.

### 2.3 Component Tree Development (Build Order)
- [x] **StatusDot**
  - [x] Create [frontend/components/TestTree/StatusDot.tsx](file:///c:/Rohan_projects/unisys_/frontend/components/TestTree/StatusDot.tsx) (Reference: [copilot-instructions.md](file:///c:/Rohan_projects/unisys_/files/copilot-instructions.md#L163-L192)).
- [x] **TestItem**
  - [x] Create `TestItem.tsx` representing individual scenario details, timing, and error link.
- [x] **TestGroup**
  - [x] Create `TestGroup.tsx` grouping scenarios by audit type, with background tints (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L203-L213)).
- [x] **TestTree**
  - [x] Create `TestTree.tsx` to list and render the hierarchy of test groups and scenarios.
- [x] **LogPane**
  - [x] Create `LogPane.tsx` showing formatted lines based on severity (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/frontend/components/LogPane/LogPane.tsx)). Set accessibility roles `role="log" aria-live="polite"`.
- [x] **ChatPanel**
  - [x] Create `ChatPanel.tsx` containing message list, prompt quick buttons (Reference: PRD `F-18`), and chat text input.
- [x] **BugReport**
  - [x] Create `BugReport.tsx` and `BugReportCard.tsx` showing failures, selectors, screenshots, and code snippet fixes (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/frontend/components/BugReport/BugReportCard.tsx)).
- [x] **ControlPanel**
  - [x] Create `ControlPanel.tsx` showing URL input, auth mode selection, speed slider, and scope buttons (Reference: PRD `F-01` to `F-04`).

### 2.4 Application Pages
- [x] Create [frontend/app/layout.tsx](file:///c:/Rohan_projects/unisys_/frontend/app/layout.tsx)
  - [x] Add GeistSans & GeistMono font configurations (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L28-L33)).
- [x] Create [frontend/app/page.tsx](file:///c:/Rohan_projects/unisys_/frontend/app/page.tsx)
  - [x] Render base control panel page to start a new test run.
- [x] Create [frontend/app/run/[runId]/page.tsx](file:///c:/Rohan_projects/unisys_/frontend/app/run/%5BrunId%5D/page.tsx)
  - [x] Implement live dashboard layout (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L136-L154)). Show Topbar, Scope bar, Test tree, Log pane, and Chat panel.
  - [x] Add layout responsive thresholds collapsing the chat panel under 1024px viewport (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L359-L370)).
  - [x] Support keyboard shortcuts (Cmd+K to focus chat, Esc to blur) (Reference: [DESIGN_STACK.md](file:///c:/Rohan_projects/unisys_/files/DESIGN_STACK.md#L390-L390)).

---

## Phase 3: Integration & Verification

- [x] **3.1 End-to-End Execution Flow**
  - [x] Validate URL input returns feedback (Reference: PRD Acceptance Criteria).
  - [x] Verify Discovery Phase scrapes correct elements and triggers Qwen scenario inference.
  - [x] Verify User confirmation of Test Plan before execution starts.
- [x] **3.2 Audit Verification**
  - [x] Validate UI/UX audit captures colour contrast issues & viewport layout breaks.
  - [x] Validate Content audit reports spelling mistakes and label/copy warnings.
  - [x] Validate Functional audit correctly catches validation issues and gate redirects.
- [x] **3.3 Real-Time Streaming**
  - [x] Check if Playwright execution stdout/stderr streams to UI log pane via WebSockets within 200ms.
- [x] **3.4 AI Assistant RCA & Redirection**
  - [x] Test asking "Why did the test fail?" and check if it parses DOM context for correct explanation.
  - [x] Test queueing additional scenarios mid-run via chat (e.g. "also check the payments page") and verify they execute.
- [x] **3.5 Responsive & Accessibility Validation**
  - [x] Shrink layout viewport below 1024px to check if chat panel collapses to drawer.
  - [x] Check keyboard focus rings and `aria-label` tags for screen readers.
