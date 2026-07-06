# Product Requirements Document
## Agentic E2E Testing Platform

**Version:** 1.0.0  
**Status:** Draft  
**Last Updated:** 2026-06-22

---

## 1. Overview

### 1.1 Product Summary

The Agentic E2E Testing Platform is an AI-powered end-to-end testing tool that autonomously logs into a web application, audits its UI/UX and content, generates test scenarios, executes them via Playwright, and streams live results back to the user. A built-in AI chat assistant (powered by a local Qwen LLM) allows users to direct tests, query results, and receive guided fix recommendations — all within a single interface.

### 1.2 Problem Statement

Writing and maintaining E2E tests is slow, brittle, and requires deep knowledge of the codebase. Developers either skip testing or spend significant time on selector upkeep. There is no tool that can autonomously discover what needs to be tested, run tests, and explain failures in plain language.

### 1.3 Goals

- Reduce time-to-first-test from hours to under 5 minutes
- Detect UI/UX regressions, content errors, and functional failures automatically
- Give developers a conversational interface to direct and understand test runs
- Run fully locally with no external LLM API dependency (Qwen via Ollama)

### 1.4 Non-Goals

- Not a replacement for unit or integration tests
- Not a CI/CD pipeline tool (v1 is local-first)
- Not a no-code test recorder

---

## 2. User Personas

### 2.1 Primary — Frontend Developer
Wants to quickly validate their app after a feature push without writing Playwright scripts manually.

### 2.2 Secondary — QA Engineer
Wants a high-level audit of a staging environment before a release. Needs a structured bug report they can hand to developers.

### 2.3 Tertiary — Product Manager
Wants to verify that content, spelling, and UX copy are correct on a deployed app without involving engineering.

---

## 3. Features

### 3.1 Control Panel

**F-01 — URL Input**  
User enters the target application URL. The system validates the URL is reachable before proceeding.

**F-02 — Auth Mode Selector**  
Three supported modes:
- `Manual` — user provides username/password; Playwright performs login
- `JWT` — user provides a JWT token; injected into `localStorage` or request headers
- `SSO / auth.json` — user uploads a Playwright `storageState` file for session reuse

**F-03 — Execution Speed Slider**  
Controls Playwright's `slow_mo` value. Range: 0ms (fast) to 2000ms (slow). Uses a logarithmic scale for usability. Affects all browser interactions during the test run.

**F-04 — Scope Selector**  
Before running, user selects test scope:
- `Full sweep` — all 4 audit types across all discovered pages
- `Targeted` — user specifies a feature name, route, or flow (e.g. "checkout", "/settings")
- `UI/UX only` — design audit only
- `Content only` — spelling, labels, CTAs only
- `Flow only` — user journey tests only

---

### 3.2 Discovery Phase

**F-05 — Authenticated DOM Scrape**  
Playwright logs into the app using the selected auth mode. After login, it:
- Captures the full DOM tree of each reachable page/route
- Records all interactive elements: inputs, buttons, links, forms, modals
- Captures computed CSS properties: font-family, font-size, line-height, color, spacing
- Records all visible text content (labels, placeholders, headings, button text)
- Captures network HAR (API endpoints and response shapes)

**F-06 — AI Scenario Inference (Qwen)**  
The scraped DOM, text content, and network map are passed to the local Qwen LLM with a structured prompt. Qwen infers:
- Business logic and user flows present in the app
- E2E test scenarios grouped by type (UI/UX, Content, Functional, Flow)
- Test priority ordering

**F-07 — Test Plan Output**  
Before execution, the system displays a structured test plan to the user showing all inferred scenarios. User can deselect, reorder, or add custom scenarios via the chat assistant.

---

### 3.3 Audit Types

**F-08 — UI/UX Audit**  
- Font family and size consistency across pages
- Colour contrast ratio (WCAG AA minimum 4.5:1 for normal text)
- Spacing and padding consistency (flags deviations from detected design system)
- Responsive layout checks at 375px, 768px, 1280px breakpoints
- Alignment issues (detects elements visually misaligned using bounding box comparison)

**F-09 — Content Audit**  
- Spelling and grammar check on all visible text
- Field label clarity (flags vague labels like "Input 1")
- Placeholder text appropriateness
- Button/CTA copy clarity (flags generic text like "Click here", "Submit2")
- Heading hierarchy validation (H1 → H2 → H3 order)

**F-10 — Functional Tests**  
- Form submission with valid and invalid inputs
- Validation error state triggering
- API call success and error handling (mocked network failures)
- Auth gate enforcement (unauthenticated access redirects)
- Loading state appearance and dismissal

**F-11 — Flow Tests**  
- Happy path: full user journey from entry to completion
- Edge cases: empty states, zero results, max input lengths
- Multi-step flows: wizards, checkout, onboarding sequences
- Error recovery: what happens after a failed step

---

### 3.4 Execution

**F-12 — Playwright Test Runner**  
- Each test run spawns a fresh isolated `BrowserContext` with its own storage state
- `slow_mo` applied globally per the speed slider setting
- Tests run sequentially per audit group (parallel execution in v2)
- Screenshots captured at each step; full-page screenshot on failure

**F-13 — WebSocket Live Log Stream**  
- FastAPI streams Playwright stdout/stderr events via WebSocket to the React UI
- Each event includes: timestamp, test name, step description, status (pass/warn/fail/running)
- Log pane in UI updates in real time
- Status dots in the test tree update live as each test completes

---

### 3.5 Reporting

**F-14 — Structured Bug Report**  
On any test failure, the system automatically generates a structured report containing:
- Test name and audit type
- Exact steps to reproduce (numbered, human-readable)
- Expected vs actual outcome
- Failing element selector and page URL
- Screenshot at failure point (linked)
- Recommended frontend fix (generated by Qwen)

**F-15 — Run Summary**  
After all tests complete, a summary card shows:
- Total tests run
- Pass / Warn / Fail counts
- Top 3 issues by severity
- Estimated fix time per issue (rough LLM estimate)

---

### 3.6 AI Chat Assistant

**F-16 — Persistent Chat Panel**  
A chat panel is embedded in the right side of the UI. The local Qwen LLM has full context of:
- The current test run scope and status
- All test results (pass, warn, fail)
- All bug reports generated in the session
- The original DOM/content audit findings

**F-17 — Chat Capabilities**  
The assistant can:
- Answer "why did this test fail?" with specific DOM context
- Accept directives like "now test only the signup flow"
- Explain what a specific test checks and why it matters
- Suggest what to fix and show code snippets for frontend fixes
- Queue additional test scenarios mid-run

**F-18 — Quick Action Buttons**  
Pre-seeded shortcut prompts shown above the chat input:
- "Why did [last failure] fail?"
- "Show only failures"
- "Run full sweep now"
- "Explain the spacing warning"

---

## 4. User Flows

### 4.1 Full Sweep Flow
```
Enter URL → Select auth mode → Authenticate → Full sweep selected →
Discovery runs → Test plan displayed → User confirms → Execution starts →
Live logs stream → Run completes → Summary shown → Chat for follow-up
```

### 4.2 Targeted Flow
```
Enter URL → Select auth mode → Authenticate → Targeted selected →
User types feature/route → Discovery scoped to target → Test plan shown →
Execution → Results → Bug reports if failures → Chat guidance
```

### 4.3 Mid-Run Redirection
```
Test running → User types in chat "also check the payments page" →
Qwen adds payment flow tests to queue → Queue updates in test tree →
New tests run after current batch → Results appended to report
```

---

## 5. Acceptance Criteria

| Feature | Acceptance Criterion |
|---|---|
| URL validation | Unreachable URLs show error before discovery starts |
| Auth — JWT | Token injected before first page navigation |
| Auth — SSO | `storageState` loaded into browser context correctly |
| DOM scrape | Captures all interactive elements and visible text on each route |
| Qwen inference | Returns structured test scenarios within 30s on local hardware |
| Test plan | Displayed before execution; user can deselect tests |
| Spelling check | Detects typos in button labels, headings, and form fields |
| Live logs | WebSocket events appear in UI within 200ms of Playwright emitting them |
| Failure screenshot | Full-page PNG captured and linked in bug report |
| Chat assistant | Responds to test queries within 5s on local Qwen |
| Scope selector | Changing scope before run filters the test plan correctly |

---

## 6. Out of Scope (v1)

- Parallel test execution
- CI/CD integration (GitHub Actions, Jenkins)
- Multi-user / team collaboration
- Historical run comparison
- Mobile device emulation (planned v2)
- Video recording of test runs (planned v2)

---

## 7. Success Metrics

- Time from URL entry to first test result: < 3 minutes
- Spelling/content error detection accuracy: > 95%
- User directs a targeted test via chat within first session: > 80% of users
- Bug report is actionable without further clarification: > 90% of reports
