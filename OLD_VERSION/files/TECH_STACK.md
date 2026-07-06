# Tech Stack
## Agentic E2E Testing Platform

**Version:** 1.0.0  
**LLM Runtime:** Qwen (local via Ollama)  
**Last Updated:** 2026-06-22

---

## 1. Repository Structure

```
agentic-e2e/
├── frontend/                  # Next.js application
│   ├── app/                   # App Router pages
│   │   ├── page.tsx           # Control panel (home)
│   │   ├── run/
│   │   │   └── [runId]/
│   │   │       └── page.tsx   # Live run view
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ControlPanel/
│   │   ├── TestTree/
│   │   ├── LogPane/
│   │   ├── ChatPanel/
│   │   ├── BugReport/
│   │   └── ScopeSelector/
│   ├── hooks/
│   │   ├── useWebSocket.ts
│   │   └── useTestRun.ts
│   ├── lib/
│   │   ├── api.ts             # Backend API client
│   │   └── types.ts           # Shared TypeScript types
│   ├── tailwind.config.ts
│   ├── next.config.ts
│   └── package.json
│
├── backend/                   # FastAPI application
│   ├── main.py                # FastAPI app entry point
│   ├── routers/
│   │   ├── run.py             # POST /run, GET /run/{id}
│   │   ├── ws.py              # WebSocket /ws/{runId}
│   │   └── chat.py            # POST /chat
│   ├── services/
│   │   ├── discovery.py       # DOM scrape + HAR capture
│   │   ├── inference.py       # Qwen prompt + scenario generation
│   │   ├── executor.py        # Playwright test runner
│   │   ├── audits/
│   │   │   ├── ui_ux.py       # Font, colour, spacing checks
│   │   │   ├── content.py     # Spelling, labels, CTAs
│   │   │   ├── functional.py  # Form, API, auth tests
│   │   │   └── flow.py        # Journey tests
│   │   └── reporter.py        # Bug report + summary generation
│   ├── models/
│   │   ├── run.py             # RunConfig, RunStatus Pydantic models
│   │   ├── test.py            # TestScenario, TestResult models
│   │   └── report.py          # BugReport, RunSummary models
│   ├── llm/
│   │   └── qwen.py            # Ollama client wrapper
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## 2. Frontend Stack

### Core Framework

| Package | Version | Purpose |
|---|---|---|
| `next` | 14.x | App Router, SSR, API routes |
| `react` | 18.x | UI component layer |
| `typescript` | 5.x | Type safety |

### Styling

| Package | Version | Purpose |
|---|---|---|
| `tailwindcss` | 3.x | Utility-first CSS |
| `@shadcn/ui` | latest | Accessible component primitives |
| `lucide-react` | latest | Icon set |
| `clsx` | latest | Conditional class merging |
| `tailwind-merge` | latest | Tailwind class conflict resolution |

### State & Data

| Package | Version | Purpose |
|---|---|---|
| `zustand` | 4.x | Global run state (test tree, log stream) |
| `swr` | 2.x | API data fetching and revalidation |
| `zod` | 3.x | Runtime schema validation on API responses |

### Real-time

| Package | Version | Purpose |
|---|---|---|
| Native `WebSocket` API | — | Browser WebSocket for log streaming |
| Custom `useWebSocket` hook | — | Reconnect logic, message parsing |

### Dev Tooling

| Package | Version | Purpose |
|---|---|---|
| `eslint` | 8.x | Linting |
| `prettier` | 3.x | Formatting |
| `@types/node` | 20.x | Node type definitions |

---

## 3. Backend Stack

### Core Framework

| Package | Version | Purpose |
|---|---|---|
| `fastapi` | 0.111.x | REST API + WebSocket server |
| `uvicorn[standard]` | 0.29.x | ASGI server with WebSocket support |
| `pydantic` | 2.x | Request/response schema validation |
| `python-multipart` | 0.0.9 | File upload (auth.json storageState) |

### Browser Automation

| Package | Version | Purpose |
|---|---|---|
| `playwright` | 1.44.x | Browser automation (Chromium, Firefox, WebKit) |
| `playwright install` | — | Downloads browser binaries on first run |

Playwright is used exclusively in **async mode** (`async_playwright`). Each test run creates a fresh `BrowserContext` via:

```python
async with async_playwright() as p:
    browser = await p.chromium.launch(slow_mo=slow_mo_value)
    context = await browser.new_context(storage_state=auth_state)
    page = await context.new_page()
```

### LLM Integration — Qwen via Ollama

| Package | Version | Purpose |
|---|---|---|
| `httpx` | 0.27.x | Async HTTP client to hit Ollama REST API |
| `ollama` (CLI) | latest | Runs Qwen model locally |

**Ollama endpoint:** `http://localhost:11434/api/generate`

**Model:** `qwen2.5-coder:7b` (recommended for code-aware reasoning; swap to `qwen2.5:14b` for richer analysis if hardware allows)

Qwen is called for three tasks:
1. **Scenario inference** — given DOM + HAR, generate structured test plan (JSON output)
2. **Root cause analysis** — given failure context, generate bug report with fix recommendation
3. **Chat responses** — given run context + user message, respond conversationally

### Content Analysis

| Package | Version | Purpose |
|---|---|---|
| `pyspellchecker` | 0.8.x | Spelling error detection on scraped text |
| `beautifulsoup4` | 4.12.x | HTML parsing for content extraction |
| `lxml` | 5.x | Fast HTML/XML parser backend for BS4 |
| `Pillow` | 10.x | Screenshot processing and comparison |

### Async & Task Management

| Package | Version | Purpose |
|---|---|---|
| `asyncio` | stdlib | Async runtime for all I/O |
| `anyio` | 4.x | Task group management for parallel audit steps |

---

## 4. Local LLM Setup

### Prerequisites

1. Install Ollama: https://ollama.com/download

2. Pull the Qwen model:
```bash
ollama pull qwen2.5-coder:7b
```

3. Verify it's running:
```bash
ollama run qwen2.5-coder:7b "Say hello"
```

### Qwen Prompt Architecture

**System prompt for scenario inference:**
```
You are an expert QA engineer. You will be given a JSON object containing:
- dom: the full DOM tree of a web application page
- text: all visible text content
- network: API endpoints observed via HAR capture
- scope: the test scope requested by the user

Return ONLY a valid JSON object (no markdown, no explanation) with this structure:
{
  "scenarios": [
    {
      "id": "string",
      "type": "ui_ux | content | functional | flow",
      "name": "string",
      "description": "string",
      "steps": ["string"],
      "priority": "high | medium | low"
    }
  ]
}
```

**System prompt for RCA:**
```
You are an expert frontend developer performing root cause analysis on a failed E2E test.
You will be given the test name, the exact step that failed, the DOM snapshot at failure,
the selector that was targeted, and the expected vs actual outcome.

Return ONLY a valid JSON object with this structure:
{
  "root_cause": "string",
  "steps_to_reproduce": ["string"],
  "expected": "string",
  "actual": "string",
  "selector": "string",
  "recommended_fix": "string",
  "code_snippet": "string or null"
}
```

**System prompt for chat:**
```
You are an AI assistant embedded in an E2E testing platform. You have full context of the
current test run including all test results, failures, and audit findings. Help the user
understand failures, suggest fixes, and accept directives to run additional tests.

Current run context:
{run_context_json}
```

---

## 5. API Endpoints

```
POST   /api/run              Start a new test run
GET    /api/run/{runId}      Get run status and results
POST   /api/run/{runId}/stop Stop a running test
GET    /api/run/{runId}/report  Get full bug report
POST   /api/chat             Send a chat message (with run context)
WS     /ws/{runId}           WebSocket — live log stream
POST   /api/upload/auth      Upload auth.json storageState file
```

### Request: POST /api/run
```typescript
{
  url: string               // Target app URL
  auth: {
    mode: "manual" | "jwt" | "sso"
    credentials?: { username: string; password: string }
    jwt?: string
    storageStatePath?: string
  }
  scope: "full" | "targeted" | "ui_ux" | "content" | "flow"
  targetFeature?: string    // Used when scope = "targeted"
  slowMo: number            // 0–2000ms
}
```

### WebSocket Message Shape
```typescript
{
  type: "log" | "status" | "complete" | "error"
  testId: string
  testName: string
  step?: string
  status: "running" | "pass" | "warn" | "fail"
  timestamp: string         // ISO 8601
  screenshot?: string       // Base64 PNG, only on failure
}
```

---

## 6. Docker Setup

### docker-compose.yml
```yaml
version: "3.9"
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
      - NEXT_PUBLIC_WS_URL=ws://localhost:8000

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    volumes:
      - /tmp/screenshots:/app/screenshots
      - /tmp/auth:/app/auth
    extra_hosts:
      - "host.docker.internal:host-gateway"
    environment:
      - OLLAMA_HOST=http://host.docker.internal:11434
```

> **Note:** Ollama runs on the host machine (not in Docker) so the backend container reaches it via `host.docker.internal`.

---

## 7. Environment Variables

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

### Backend (.env)
```
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
SCREENSHOT_DIR=/tmp/screenshots
AUTH_DIR=/tmp/auth
LOG_LEVEL=INFO
```

---

## 8. Installation

```bash
# 1. Clone the repo
git clone https://github.com/your-org/agentic-e2e.git
cd agentic-e2e

# 2. Install Ollama and pull Qwen
ollama pull qwen2.5-coder:7b

# 3. Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
playwright install chromium

# 4. Frontend
cd ../frontend
npm install

# 5. Run (dev)
cd ../backend && uvicorn main:app --reload --port 8000 &
cd ../frontend && npm run dev
```

---

## 9. requirements.txt

```
fastapi==0.111.0
uvicorn[standard]==0.29.0
pydantic==2.7.1
python-multipart==0.0.9
playwright==1.44.0
httpx==0.27.0
beautifulsoup4==4.12.3
lxml==5.2.2
pyspellchecker==0.8.1
Pillow==10.3.0
anyio==4.3.0
python-dotenv==1.0.1
```

---

## 10. package.json (frontend)

```json
{
  "name": "agentic-e2e-frontend",
  "version": "1.0.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "zustand": "^4.5.0",
    "swr": "^2.2.5",
    "zod": "^3.23.0",
    "lucide-react": "^0.383.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0",
    "class-variance-authority": "^0.7.0"
  },
  "devDependencies": {
    "typescript": "^5.4.0",
    "@types/node": "^20.12.0",
    "@types/react": "^18.3.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "eslint": "^8.57.0",
    "eslint-config-next": "^14.2.0",
    "prettier": "^3.2.0"
  }
}
```
