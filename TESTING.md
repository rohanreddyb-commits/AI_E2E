# TESTING.md — Enterprise Feature Verification Guide

> Companion to `README.md`. This document is the test plan for the four enterprise
> features added on top of the existing E2E platform: **(1) PDF/DOCX requirement
> ingestion, (2) Requirement Traceability Matrix (RTM), (3) PDF/Excel report export,
> (4) fine-grained artifact management**, plus the **generated-code governance model**
> that ties them together. Run this on a machine with real Ollama (or another
> configured LLM provider) access — the flows marked **[LLM-REQUIRED]** could not be
> exercised in the sandbox this was built in (no outbound network, no local Ollama),
> so they need a first real pass here.

## 0. What was already verified (context, not to redo)

These were confirmed working in the build environment and don't need re-testing unless
you suspect a regression:

- Backend (`backend_node`) and frontend (`Frontend_node`) both `tsc --noEmit` clean and
  `next build` succeeds with the two new routes (`/projects/[id]/reports/rtm`,
  `/projects/[id]/run/[runId]/artifacts`) registered.
- The full backend boots, schema initializes without SQL errors, and every new route
  responds (empty-but-valid JSON) against a live server.
- `POST /api/projects/:id/requirements/upload` — uploaded a real `.txt` file end to end:
  extraction, `project_requirements` row, and `document_uploads` audit row all correct.
- `buildRequirementsCatalog()` — unit-verified with a mock AI-analysis object: produces
  correct sequential `req_key`s (`REQ-0001`, `REQ-0002`, ...) and correct `req_type`
  classification per catalog group.
- `generateRunReportExport(runId, 'xlsx')` and `('pdf')` — both exercised against a
  synthetic run with real DB fixtures. Excel produced a valid `.xlsx` buffer with all
  six sheets; PDF produced a real `%PDF`-header buffer via headless Chromium.
- What was **not** exercised at all: any flow requiring a live LLM call (`analyzeRequirements`,
  `generateTestPlan`, `generateVisualFlow`, workflow chat). Every test suite below that
  needs one is marked **[LLM-REQUIRED]**.

## 1. Prerequisites

- [ ] Ollama running locally with a model pulled: `ollama pull qwen2.5:14b` (or whatever
      `OLLAMA_MODEL`/`PENTEST_MODEL` is set to) — or another provider (Groq/NVIDIA/Gemini)
      reachable with a valid API key in `backend_node/.env`.
- [ ] `cd backend_node && npm install` (installs `multer`, `pdf-parse`, `mammoth`,
      `exceljs` alongside existing deps).
- [ ] Playwright's Chromium is installed: `npx playwright install chromium` (needed for
      both the existing test-execution engine *and* the new PDF export, which renders
      the HTML report headlessly via `page.pdf()`).
- [ ] `cd Frontend_node && npm install`
- [ ] Both dev servers running: `npm run dev` in `backend_node` (ports 8000/8001) and
      `npm run dev` in `Frontend_node` (port 3000).
- [ ] A real PDF and a real DOCX file with some requirement-style text in them (a PRD,
      a user story doc, even a one-page Word doc is fine) — needed for Suite 1. If you
      don't have one handy, any exported "Save As PDF" / "Save As DOCX" from a text
      editor works; the extractor doesn't care about formatting.
- [ ] A project already created in the platform with an `application_url` set (create
      one via the UI, or `POST /api/projects` — see Appendix A).

Throughout, replace `<PROJECT_ID>`, `<RUN_ID>`, `<WORKFLOW_ID>`, `<REQ_ID>` with real
IDs from your responses. `$API` = `http://localhost:8000`.

---

## 2. Suite 1 — Requirement Document Ingestion (PDF/DOCX)

### 2.1 Upload a PDF

```bash
curl -s -X POST "$API/api/projects/<PROJECT_ID>/requirements/upload" \
  -F "file=@/path/to/requirements.pdf"
```

**Expected**: `200 { "id": "<req_id>", "status": "uploaded", "extracted_chars": <N> }`
where `N > 0`. If the PDF is image-only (scanned, no real text layer), `extracted_chars`
will legitimately be near zero — that's correct extractor behavior, not a bug; use a
text-based PDF for this test.

**Verify**:
- `GET /api/projects/<PROJECT_ID>/documents` → one row with `extraction_status: "success"`,
  correct `original_filename`, `mime_type: "application/pdf"`, `extracted_chars` matching
  the upload response.
- `GET /api/projects/<PROJECT_ID>/requirements` → one row with `source_type: "pdf"`,
  `raw_content` containing the extracted text, `file_path` pointing at a real file under
  `backend_node/data/documents/`.

### 2.2 Upload a DOCX

Same as 2.1 but with a `.docx` file. Confirm `mime_type` in the audit row is
`application/vnd.openxmlformats-officedocument.wordprocessingml.document` and
`source_type: "docx"` on the requirement row.

### 2.3 Reject an unsupported file type

```bash
echo "fake" > /tmp/test.exe
curl -s -X POST "$API/api/projects/<PROJECT_ID>/requirements/upload" -F "file=@/tmp/test.exe"
```
**Expected**: `400 { "error": "Unsupported file type: test.exe" }`. No row should appear
in `project_requirements` or `document_uploads`.

### 2.4 Corrupt/unreadable file

Upload a `.pdf`-named file that isn't actually a valid PDF (e.g. rename a `.txt` to `.pdf`
with binary garbage, or truncate a real PDF).
**Expected**: `422 { "error": "Failed to extract text from document: ..." }`, AND a row
**does** appear in `document_uploads` with `extraction_status: "failed"` and a populated
`extraction_error` — this is the audit trail proving the failure was recorded, not
swallowed. Confirm no `project_requirements` row was created (the transaction only
commits on success).

### 2.5 UI pass

In the browser: Project → Requirements page. Drag a PDF and a DOCX onto the dropzone
(or click to browse). Confirm: per-file upload status chip (spinner → checkmark),
the file appears in "Saved Documents" with its real filename and a file icon, and the
existing "Add Requirements" textarea/paste flow still works unchanged.

---

## 3. Suite 2 — AI Requirement Analysis + RTM Catalog Population **[LLM-REQUIRED]**

This is the core thing that couldn't be tested in the sandbox. Run it for real here.

```bash
curl -s -X POST "$API/api/projects/<PROJECT_ID>/requirements/analyze" \
  -H "Content-Type: application/json" -d '{}'
```

**Expected**: `200 { "id": "<analysis_id>", "status": "analyzed", "requirements_cataloged": <N> }`
with `N > 0`. If this instead returns `{"error":"Analysis failed"}`, check the backend
console log — if you see `APIConnectionTimeoutError` / `Connection error` for every
provider including Ollama, that's an environment/connectivity problem (Ollama not
running, wrong `OLLAMA_HOST`, model not pulled), not an application bug — this is
*exactly* the failure mode hit in the build sandbox.

**Verify**:
- `GET /api/projects/<PROJECT_ID>/requirements/analysis` → populated `modules`,
  `features`, `business_rules`, `edge_cases`, `validations`, `error_scenarios` arrays
  (existing behavior, unchanged).
- `GET /api/projects/<PROJECT_ID>/requirements-catalog` → **new**: one row per item
  across all those arrays, each with a unique sequential `req_key` (`REQ-0001`,
  `REQ-0002`, ...), correct `req_type` (`module`/`feature`/`business_rule`/`edge_case`/
  `validation_rule`/`error_scenario`/`actor`), and `status: "active"`.
- Row count sanity check: `requirements_cataloged` from the analyze response should
  equal `modules.length + features.length + actors.length + business_rules.length +
  edge_cases.length + validations.length + error_scenarios.length` from the analysis.

### 3.1 Re-running analysis (multiple documents / re-analysis)

Upload a second requirement doc, run `/requirements/analyze` again. **Expected**: a
**new** `requirement_analysis` row, and a **new batch** of `requirements_catalog` rows
with `req_key`s continuing the sequence (not restarting at `REQ-0001`) — confirm via
`GET /api/projects/<PROJECT_ID>/requirements-catalog`, count should have grown, and the
old rows should still be `status: "active"` (re-analysis is additive, not a diff/replace
— see README §10 "Requirement versioning is explicit, not automatic").

---

## 4. Suite 3 — Test Plan Generation with RTM Linking **[LLM-REQUIRED]**

```bash
curl -s -X POST "$API/api/projects/<PROJECT_ID>/test-plans/generate" \
  -H "Content-Type: application/json" \
  -d '{"userPrompt": "Generate a smoke test suite covering the core login and checkout flows"}'
```

**Expected**: `200 { "id": "<plan_id>", "suite_type": "..." }` (existing behavior).

**Verify (new behavior)**:
- Inspect backend console logs during generation — the prompt sent to the LLM should
  include a "Requirement Keys" list (the `req_key`s from Suite 2). If Suite 2 wasn't run
  first (no catalog rows exist), this list is empty and no test case will link to
  anything — run Suite 2 first.
- For each test case created, check whether it linked to requirements:
  ```bash
  curl -s "$API/api/projects/<PROJECT_ID>/rtm" | jq '.requirements[] | select(.linked_test_case_count > 0)'
  ```
  You should see at least some requirements with `linked_test_case_count >= 1`. **This
  depends entirely on how well the LLM followed the "only cite req_keys from this list"
  instruction** — weaker/smaller local models may under-cite or hallucinate keys that
  don't exist (which get silently dropped by `linkTestCaseRequirements`, by design — an
  unresolvable key is never trusted). If **zero** test cases end up linked after a
  real run, that's worth flagging as a prompt-tuning issue for the model in use, not
  necessarily a code bug — check the raw LLM completion in logs to see whether it
  returned `covered_requirement_keys` at all.
- Run the **incremental** variant too: `POST /api/projects/<PROJECT_ID>/test-plans/incremental`
  — same linking behavior should apply.

---

## 5. Suite 4 — RTM Dashboard & API

### 5.1 Live computation

```bash
curl -s "$API/api/projects/<PROJECT_ID>/rtm" | jq .
```
**Expected fields**: `total_requirements`, `covered_requirements`,
`partially_covered_requirements`, `uncovered_requirements`, `failed_requirements`,
`requirement_coverage_pct`, `test_coverage_pct`, `execution_coverage_pct`, and a
`requirements[]` array with per-requirement `coverage_status`.

**Before any test run has executed**: every linked requirement should show
`coverage_status: "partially_covered"` (linked but not yet executed) and unlinked ones
`"uncovered"`. `execution_coverage_pct` should be `0`.

**After Suite 5 (a real execution run) completes**: requirements whose test cases all
passed should flip to `"covered"`; any requirement whose test case failed should show
`"failed"`. Re-run this query after Suite 5 and confirm the transition.

### 5.2 UI pass

Navigate to Project → **Traceability (RTM)** in the sidebar. Confirm:
- Three coverage stat cards match the API's `*_coverage_pct` values.
- Filter chips (`All` / `Covered` / `Partially Covered` / `Uncovered` / `Failed`) filter
  the table correctly and their counts match `rtm.requirements.filter(...)`.
- The requirement table lists real `req_key`/title/counts.

### 5.3 Snapshot + history

```bash
curl -s -X POST "$API/api/projects/<PROJECT_ID>/rtm/snapshot"
curl -s "$API/api/projects/<PROJECT_ID>/rtm/history" | jq .
```
**Expected**: snapshot returns the same shape as `/rtm` plus an `id`; history returns an
array with that snapshot, newest first. Click "Snapshot" in the UI and confirm a new
entry would appear (history view isn't wired into the dashboard UI yet — API-only
verification is sufficient here).

### 5.4 Export

```bash
curl -s "$API/api/projects/<PROJECT_ID>/rtm/export?format=xlsx" -o rtm.xlsx
curl -s "$API/api/projects/<PROJECT_ID>/rtm/export?format=pdf" -o rtm.pdf
file rtm.xlsx rtm.pdf   # should report "Microsoft Excel 2007+" and "PDF document"
```
Open both files. Excel: "RTM Summary" + "Requirement Matrix" sheets with real data. PDF:
a one-page (or more) table matching the matrix. Also click the PDF/Excel buttons on the
RTM dashboard page in the browser and confirm the download fires correctly.

---

## 6. Suite 5 — Execution Run + Artifact Capture

This exercises the *existing* execution engine, but with the **new** artifact-registry
side effect. Requires at least one workflow **approved** (compiled to a Playwright
spec) — either from Suite 4's LLM-generated flow (approve it via
`POST /api/workflows/<WORKFLOW_ID>/approve` or the Workflow Builder UI) or an existing
approved workflow already in your DB.

```bash
curl -s -X POST "$API/api/projects/<PROJECT_ID>/runs" -H "Content-Type: application/json" -d '{}'
# -> { "id": "<RUN_ID>", "status": "queued" }
curl -s -X POST "$API/api/runs/<RUN_ID>/execute"
```

Wait for the run to finish (`GET /api/runs/<RUN_ID>` → `status: "completed"` or
`"failed"`), then:

```bash
curl -s "$API/api/runs/<RUN_ID>/artifacts" | jq .
```

**Expected**: one row per screenshot Playwright captured (at minimum: on-failure
screenshots per the existing `playwright.config.ts screenshot: 'only-on-failure'`
setting, plus any explicit `screenshot` workflow blocks) and one `artifact_type: "video"`
row if the spec ran to completion. Check:
- `capture_phase` classification: the **last** screenshot for a test case is
  `"final_state"` if the test passed, `"failure"` if it failed; all earlier screenshots
  are `"step"`.
- `file_path` on screenshot rows resolves to a real file when combined with
  `$API/<file_path>` (test by opening that URL in a browser — should render the image).
- Filter params work: `?type=screenshot`, `?type=video`, `?phase=failure`.
- `GET /api/test-cases/<test_case_id>/artifacts` returns the same rows scoped to that
  test case across runs.
- `GET /api/projects/<PROJECT_ID>/artifacts/summary` returns correct grouped counts.

**UI pass**: open the run's live monitor page, click the new "Artifacts" button next to
"Download Video" — confirm the artifact grid page loads, groups by test case, filters by
type, and renders both images and the video player correctly.

**Regression check**: confirm the *existing* `test_case_reports.screenshots`/`.video_path`
columns are still populated exactly as before (the artifact registry is additive, not a
replacement) — `GET /api/run-test-cases/<run_test_case_id>/report` should look unchanged.

---

## 7. Suite 6 — Report Export (PDF/Excel)

Using the `<RUN_ID>` from Suite 5:

```bash
curl -s "$API/api/runs/<RUN_ID>/export?format=xlsx" -o report.xlsx
curl -s "$API/api/runs/<RUN_ID>/export?format=pdf" -o report.pdf
```

**Verify the Excel workbook** has all six sheets with real (not just structurally valid)
data:
1. **Executive Summary** — project name, environment, browsers, run status, AI executive
   summary text.
2. **Execution Statistics** — total/passed/failed/skipped counts matching the run's
   actual outcome, execution duration in ms.
3. **Self-Healing Analytics** — if the run triggered any self-healing, rows here with
   original/healed selectors and confidence; "Total Heal Events" and "Most Frequently
   Healed Component" summary rows at the bottom. If no healing occurred, sheet should
   just have headers + the two summary rows showing 0/N-A — not an error.
4. **AI Analysis** — root cause analysis, recommendations, observations (from
   `consolidated_reports`).
5. **Artifacts** — one row per artifact from Suite 5, type/phase/step/path.
6. **Traceability (RTM)** — req_key/title/test case/execution status, joined from
   `test_case_requirements` for this run's test cases (will be empty if Suite 3/4's
   linking didn't happen for this run's test cases — that's expected, not a bug).

**Verify the PDF** renders the same content as the existing HTML download (`GET
/api/runs/<RUN_ID>/download-report`) — open both side by side; the PDF should be a
faithful headless-Chromium print of that HTML, same dark theme, same tables/screenshots.

**UI pass**: on the Reports → Consolidated page, confirm three buttons per report row
(HTML / PDF / Excel), all trigger real downloads with correct filenames
(`report-<runId>.{html,pdf,xlsx}`).

---

## 8. Suite 7 — Generated-Code Governance

### 8.1 Editing an approved workflow flags it stale

```bash
curl -s -X PATCH "$API/api/workflows/<WORKFLOW_ID>" \
  -H "Content-Type: application/json" \
  -d '{"blocks": [{"block_type": "navigate", "value": "https://example.com", "description": "changed step"}]}'
```
**Expected**: `{ "success": true, "regeneration_needed": true }` — **only if** the
workflow's `status` was `"approved"` *before* this PATCH (i.e. it had already been
compiled once). If it was still `"draft"`, expect `regeneration_needed: false`.

**Verify**: `GET /api/workflows/<WORKFLOW_ID>` → `regeneration_needed: 1`,
`version` incremented. `GET /api/projects/<PROJECT_ID>/governance/stale-workflows` should
now list this workflow.

### 8.2 Regenerating clears the flag

```bash
curl -s -X POST "$API/api/workflows/<WORKFLOW_ID>/regenerate"
```
**Expected**: `{ "success": true, "code": "...", "regenerated": true }`, and the
returned `code` reflects the **edited** blocks from 8.1 (not the original pre-edit
compiled spec — this is the actual governance guarantee: regeneration always recompiles
from the current workflow definition). Verify `regeneration_needed` is back to `0` and
`compiled_at`/`source_hash` updated in the DB.

### 8.3 Requirement-change impact analysis

Pick a `<REQ_ID>` from Suite 2/3 that has at least one linked, approved test case/workflow.

```bash
curl -s "$API/api/requirements-catalog/<REQ_ID>/impact" | jq .
```
**Expected**: `{ requirement: {...}, testCases: [...], workflows: [...] }` listing the
real test cases and workflows that trace back to this requirement. This is a dry run —
confirm nothing in the DB changed after calling it.

```bash
curl -s -X POST "$API/api/requirements-catalog/<REQ_ID>/mark-changed" \
  -H "Content-Type: application/json" -d '{"title": "Updated requirement title"}'
```
**Expected**: `{ success: true, previous_requirement_id, newRequirementId,
flaggedWorkflowIds: [...], impacted_test_cases: N }`.

**Verify**:
- `GET /api/projects/<PROJECT_ID>/requirements-catalog` → the old requirement row is now
  `status: "superseded"` with `superseded_by` pointing at the new row; the new row has
  `version` incremented by 1 and the updated `title`.
- `GET /api/projects/<PROJECT_ID>/rtm` → the requirement still shows as covered/linked
  under its **new** id (coverage was carried forward, not reset to "uncovered" — this
  matters, confirm it explicitly).
- Every workflow in `flaggedWorkflowIds` now has `regeneration_needed: 1` (only
  previously-`approved` ones should be flagged — draft workflows tracing to the same
  requirement should **not** appear in `flaggedWorkflowIds`).
- The RTM dashboard's "impacted by a requirement change" banner should now show these
  workflows with working "Regenerate" buttons that clear the flag (repeat 8.2 via UI).

---

## 9. Regression checklist (things that must NOT have broken)

- [ ] Existing plain-text requirement flow (`POST /api/projects/:id/requirements` with
      `raw_content` JSON body, no file) still works exactly as before.
- [ ] `GET /api/runs/:id/download-report` (original HTML export) still produces
      identical output to before these changes — it now calls a refactored
      `buildRunReportHtml()` but the markup/logic is unchanged.
- [ ] `npm run test:e2e` and `npm run test:healing` (Module A's existing suites) still
      pass.
- [ ] Pentest module (`npm run test:pentest:phase1` through `phase11`) — untouched by
      this work, should be unaffected; spot-check `phase1` and `phase7` (API layer) if
      you want extra confidence.
- [ ] Workflow `approve` endpoint still compiles and runs correctly for a workflow that
      was never edited after approval (the common path, not just the governance edge
      case in Suite 7).
- [ ] `migrateStaleSpecs()` on server boot (unrelated legacy migration in `index.ts`)
      still runs without throwing.

---

## 10. Pass/Fail tracking

| Suite | Test | Result | Notes |
| :--- | :--- | :---: | :--- |
| 1 | Upload PDF | ☐ | |
| 1 | Upload DOCX | ☐ | |
| 1 | Reject unsupported type | ☐ | |
| 1 | Corrupt file → failed audit row | ☐ | |
| 2 | Analyze → catalog populated | ☐ | **LLM** |
| 2 | Re-analysis is additive | ☐ | **LLM** |
| 3 | Test plan generation links requirements | ☐ | **LLM** — see note on model citation quality |
| 4 | Live RTM computation | ☐ | |
| 4 | RTM flips to covered after execution | ☐ | |
| 4 | Snapshot + history | ☐ | |
| 4 | RTM export (xlsx/pdf) | ☐ | |
| 5 | Run produces artifact rows | ☐ | |
| 5 | Artifact phase classification correct | ☐ | |
| 5 | Artifact viewer UI | ☐ | |
| 6 | Report export xlsx (all 6 sheets) | ☐ | |
| 6 | Report export pdf matches HTML | ☐ | |
| 7 | PATCH flags regeneration_needed | ☐ | |
| 7 | Regenerate recompiles from current blocks | ☐ | |
| 7 | mark-changed versions + flags impact | ☐ | |
| 9 | Regression checklist | ☐ | |

---

## Appendix A — Creating a test project (if you don't have one)

```bash
curl -s -X POST "$API/api/projects" -H "Content-Type: application/json" -d '{
  "name": "RTM Test Project",
  "url": "https://example.com",
  "environment": "qa",
  "browsers": ["chromium"]
}'
```

## Appendix B — Full endpoint reference (new in this work)

| Method | Endpoint | Feature |
| :--- | :--- | :--- |
| `POST` | `/api/projects/:id/requirements/upload` | Ingestion |
| `GET` | `/api/projects/:id/documents` | Ingestion |
| `GET` | `/api/projects/:id/requirements-catalog` | RTM |
| `GET` | `/api/requirements-catalog/:reqId/impact` | Governance |
| `POST` | `/api/requirements-catalog/:reqId/mark-changed` | Governance |
| `GET` | `/api/projects/:id/governance/stale-workflows` | Governance |
| `POST` | `/api/workflows/:id/regenerate` | Governance |
| `GET` | `/api/projects/:id/rtm` | RTM |
| `POST` | `/api/projects/:id/rtm/snapshot` | RTM |
| `GET` | `/api/projects/:id/rtm/history` | RTM |
| `GET` | `/api/projects/:id/rtm/export?format=pdf\|xlsx` | RTM |
| `GET` | `/api/runs/:id/export?format=pdf\|xlsx` | Report export |
| `GET` | `/api/runs/:id/artifacts` | Artifacts |
| `GET` | `/api/test-cases/:id/artifacts` | Artifacts |
| `GET` | `/api/run-test-cases/:id/artifacts` | Artifacts |
| `GET` | `/api/projects/:id/artifacts/summary` | Artifacts |

## Appendix C — New/changed DB tables

`requirements_catalog`, `test_case_requirements`, `rtm_snapshots`, `artifacts`,
`report_exports`, `document_uploads` (all new) · `workflows.source_hash` /
`.regeneration_needed` / `.compiled_at` (new columns) · `project_requirements
.original_filename` / `.mime_type` / `.version` / `.superseded_by` (new columns). Full
column definitions are in `backend_node/server/db/sqlite.ts` and summarized in
`README.md` Part 4.5.

## Appendix D — If a suite fails, where to look first

| Symptom | Likely cause | Where to look |
| :--- | :--- | :--- |
| Analyze/generate returns `{"error": "..."}` with connection-error logs | LLM provider unreachable | `backend_node/.env` (`OLLAMA_HOST`, API keys), `ollama serve` running, model pulled |
| `requirements_cataloged: 0` after analyze | Analysis returned empty arrays for all categories | Check raw LLM output in logs; may be a prompt/model quality issue, not a code bug |
| Test cases never get `linked_test_case_count > 0` | Model isn't returning `covered_requirement_keys` | Check the raw completion for `POST .../test-plans/generate` in logs; try a larger/more capable model |
| PDF export throws | Chromium not installed | `npx playwright install chromium` |
| Excel export throws | Should not happen — pure JS, no external deps beyond `exceljs` | File a real bug if this occurs |
| Artifacts table empty after a run | No screenshots were captured (e.g. workflow has no `screenshot` blocks and the run passed, so Playwright's `only-on-failure` setting captured nothing) | Add an explicit `screenshot` workflow block, or force a failure to test the failure-phase path |
