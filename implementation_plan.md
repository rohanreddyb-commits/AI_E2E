# Implementation Plan - Scratchpad State Memory & AI Execution Logging in Existing Engine

Incorporate **Scratchpad Execution Memory and Live AI Decision Tracking** directly into the existing `healing-engine` and `executor.ts` modules without creating unnecessary new files.

## User Review Required

> [!IMPORTANT]
> - **Zero Redundant Files**: No new service files created. All scratchpad state management and AI reasoning telemetry will be added directly into existing files ([healing-pipeline.ts](file:///c:/AI_E2E/backend_node/server/services/healing-engine/pipeline/healing-pipeline.ts), [learning-engine.ts](file:///c:/AI_E2E/backend_node/server/services/healing-engine/services/learning-engine.ts), and [executor.ts](file:///c:/AI_E2E/backend_node/server/services/executor.ts)).
> - **Live WebSocket Scratchpad Streaming**: Scratchpad notes, element candidate rankings, and AI reasoning traces will stream live over your existing WebSocket logger (`ws/liveLog.ts`) and persist to SQLite (`unisys.db`).

## Proposed Changes

---

### Healing Engine & Execution Core

#### [MODIFY] [healing-pipeline.ts](file:///c:/AI_E2E/backend_node/server/services/healing-engine/pipeline/healing-pipeline.ts)
- Add a light in-memory `ScratchpadState` interface to track step context:
  - Current testing goal and step description.
  - Snapshot summary & candidate ranking rationale.
  - Active intent & Gemini reasoning notes.
- Emit scratchpad state updates at each stage of healing (intent analysis, pre-flight check, verification result).

#### [MODIFY] [learning-engine.ts](file:///c:/AI_E2E/backend_node/server/services/healing-engine/services/learning-engine.ts)
- Extend `recordAttempt` to persist scratchpad reasoning logs and candidate breakdown metrics directly into SQLite (`healing_attempts` table).

#### [MODIFY] [executor.ts](file:///c:/AI_E2E/backend_node/server/services/executor.ts)
- Stream scratchpad entries and live AI decision logs to the frontend via `broadcastLogToWebSocket()`.

---

### Backend API Routes

#### [MODIFY] [runs.ts](file:///c:/AI_E2E/backend_node/server/routes/runs.ts)
- Expose scratchpad logs alongside test run details so the frontend can display real-time AI thinking and scratchpad state.

---

## Verification Plan

### Automated Tests
- Run `npm run dev` / Playwright tests and verify scratchpad logs are correctly captured during healing and step execution.

### Manual Verification
- View a test execution run in the frontend dashboard and confirm that live scratchpad reasoning notes (goal, DOM findings, candidate ranking, and step outcome) appear cleanly in the UI.
