# Agentic E2E Testing Platform — AI Copilot Instructions

You are helping build the **Agentic E2E Testing Platform** — an AI-powered end-to-end testing tool.
Read all three reference documents before generating any code:

- `PRD.md` — what the product does, all features (F-01 through F-18), user flows, and acceptance criteria
- `TECH_STACK.md` — every package, the full repo structure, all API endpoints, and the Qwen/Ollama integration
- `DESIGN_STACK.md` — colour tokens, fonts, component patterns, Tailwind config, and shadcn setup

---

## Project Context

- **Frontend:** Next.js 14 App Router + React 18 + TypeScript + Tailwind CSS + shadcn/ui (zinc base)
- **Backend:** FastAPI + Uvicorn + Playwright (async) + Pydantic v2
- **LLM:** Qwen 2.5 Coder 7B running locally via Ollama at `http://localhost:11434`
- **Real-time:** Native WebSocket — FastAPI server side, `useWebSocket` custom hook on the client
- **State:** Zustand for global run state; SWR for API data fetching

---

## Rules for Code Generation

### Always
- Use TypeScript for all frontend files — no `.js` files in `frontend/`
- Use Pydantic v2 models for all FastAPI request/response schemas
- Use `async`/`await` for all Playwright calls — never sync Playwright API
- Create a fresh `BrowserContext` per test run — never reuse contexts between runs
- Reference design tokens from `DESIGN_STACK.md` — never hardcode hex colours
- Use Geist Sans for UI text, Geist Mono for logs and code
- Use `lucide-react` icons per the icon table in `DESIGN_STACK.md`
- Add `aria-label` to all icon-only buttons
- Wrap log pane in `role="log" aria-live="polite"`

### Never
- Never use `localStorage` in the frontend — run state lives in Zustand
- Never call the Ollama API from the frontend — all Qwen calls go through the FastAPI backend
- Never use default exports in component files (only in page files)
- Never use `position: fixed` — use `sticky` or layout grid
- Never hardcode the Ollama host — read from `OLLAMA_HOST` env variable
- Never run Playwright in sync mode — always `async_playwright()`
- Never share `BrowserContext` between test runs

### Naming
- Components: PascalCase (`TestGroup.tsx`)
- Hooks: camelCase starting with `use` (`useWebSocket.ts`)
- Utilities: camelCase (`parseLogEvent.ts`)
- Pydantic models: PascalCase (`RunConfig`, `TestResult`)
- FastAPI routers: snake_case files (`run.py`, `ws.py`)
- Environment variables: UPPER_SNAKE_CASE

---

## Qwen Integration Pattern

All three Qwen use cases (scenario inference, RCA, chat) follow this pattern:

```python
# backend/llm/qwen.py
import httpx, os, json

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5-coder:7b")

async def qwen_generate(system_prompt: str, user_message: str) -> str:
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            f"{OLLAMA_HOST}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "system": system_prompt,
                "prompt": user_message,
                "stream": False,
            }
        )
        response.raise_for_status()
        return response.json()["response"]

async def qwen_json(system_prompt: str, user_message: str) -> dict:
    raw = await qwen_generate(system_prompt, user_message)
    # Strip markdown fences if model wraps output
    clean = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    return json.loads(clean)
```

The system prompts for each use case are defined in `TECH_STACK.md` section 4.

---

## WebSocket Pattern

```python
# backend/routers/ws.py
from fastapi import WebSocket
import asyncio

active_connections: dict[str, WebSocket] = {}

@router.websocket("/ws/{run_id}")
async def websocket_endpoint(websocket: WebSocket, run_id: str):
    await websocket.accept()
    active_connections[run_id] = websocket
    try:
        while True:
            await asyncio.sleep(1)  # Keep alive
    except Exception:
        del active_connections[run_id]

async def broadcast_log(run_id: str, event: dict):
    if ws := active_connections.get(run_id):
        await ws.send_json(event)
```

```typescript
// frontend/hooks/useWebSocket.ts
export function useWebSocket(runId: string) {
  const [events, setEvents] = useState<LogEvent[]>([]);
  
  useEffect(() => {
    const ws = new WebSocket(`${process.env.NEXT_PUBLIC_WS_URL}/ws/${runId}`);
    ws.onmessage = (e) => {
      const event = JSON.parse(e.data) as LogEvent;
      setEvents(prev => [...prev, event]);
    };
    return () => ws.close();
  }, [runId]);
  
  return events;
}
```

---

## Auth Modes Implementation

```python
# backend/services/discovery.py

async def setup_auth(page, auth_config: AuthConfig):
    if auth_config.mode == "manual":
        await page.goto(auth_config.login_url)
        await page.fill('[name="username"]', auth_config.credentials.username)
        await page.fill('[name="password"]', auth_config.credentials.password)
        await page.click('[type="submit"]')
        await page.wait_for_load_state("networkidle")

    elif auth_config.mode == "jwt":
        await page.goto(auth_config.url)
        await page.evaluate(
            f'localStorage.setItem("token", "{auth_config.jwt}")'
        )
        await page.reload()
        await page.wait_for_load_state("networkidle")

    elif auth_config.mode == "sso":
        # storageState already loaded into context at BrowserContext creation
        await page.goto(auth_config.url)
        await page.wait_for_load_state("networkidle")
```

---

## Status Dot Component

```tsx
// frontend/components/TestTree/StatusDot.tsx
import { cn } from '@/lib/utils';

type Status = 'pass' | 'warn' | 'fail' | 'running' | 'idle';

const styles: Record<Status, string> = {
  pass:    'bg-green-500 ring-1 ring-green-700',
  warn:    'bg-yellow-400 ring-1 ring-yellow-600',
  fail:    'bg-red-500 ring-1 ring-red-700',
  running: 'bg-blue-400 ring-1 ring-blue-600 animate-pulse',
  idle:    'bg-zinc-700 ring-1 ring-zinc-600',
};

const labels: Record<Status, string> = {
  pass: 'Passed', warn: 'Warning', fail: 'Failed',
  running: 'Running', idle: 'Pending',
};

export function StatusDot({ status }: { status: Status }) {
  return (
    <span
      className={cn('w-2 h-2 rounded-full inline-block flex-shrink-0', styles[status])}
      aria-label={labels[status]}
    />
  );
}
```

---

## Folder Creation Order

Build in this order — each layer depends on the one before:

1. `backend/models/` — Pydantic schemas first
2. `backend/llm/qwen.py` — Ollama client
3. `backend/services/discovery.py` — DOM scrape
4. `backend/services/audits/` — all 4 audit modules
5. `backend/services/executor.py` — test runner
6. `backend/services/reporter.py` — bug report generator
7. `backend/routers/` — FastAPI routes + WebSocket
8. `backend/main.py` — app assembly
9. `frontend/lib/types.ts` — TypeScript types
10. `frontend/hooks/` — useWebSocket, useTestRun
11. `frontend/components/` — in order: StatusDot → TestItem → TestGroup → TestTree → LogPane → ChatPanel → BugReport → ControlPanel
12. `frontend/app/` — pages last
