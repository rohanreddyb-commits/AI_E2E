import asyncio
import uuid
from typing import Dict, Any, List
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel

from backend.models.run import RunConfig, RunStatus
from backend.models.test import TestScenario, TestResult
from backend.models.report import BugReport, RunSummary
from backend.services.discovery import setup_auth, discover_page
from backend.services.inference import infer_scenarios
from backend.services.executor import execute_run, stopped_runs, active_runs
from backend.services.reporter import generate_rca_report, compile_run_summary
from backend.routers.ws import broadcast_log
from playwright.async_api import async_playwright

router = APIRouter()

# In-memory runs database
runs_db: Dict[str, Dict[str, Any]] = {}

class RunResponse(BaseModel):
    runId: str
    scenarios: List[TestScenario]
    status: str

@router.post("/run", response_model=RunResponse)
async def start_run(config: RunConfig, background_tasks: BackgroundTasks):
    """
    POST /api/run
    Performs DOM discovery, infers E2E scenarios, and spins up execution in background.
    """
    run_id = str(uuid.uuid4())
    
    # 1. Perform Discovery phase
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            auth_state = config.auth.storageStatePath if config.auth.mode == "sso" else None
            context = await browser.new_context(storage_state=auth_state)
            page = await context.new_page()
            
            await setup_auth(page, config.auth, config.url)
            page_data = await discover_page(page, config.url)
            
            await context.close()
            await browser.close()
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=400, detail=f"Failed during discovery: {repr(e)}")
        
    # 2. Infer scenarios
    scenarios = await infer_scenarios(page_data, config.scope)
    
    # Save to db
    runs_db[run_id] = {
        "config": config,
        "scenarios": scenarios,
        "results": [],
        "summary": None,
        "bug_reports": [],
        "discovery_dom": page_data["dom"]
    }
    
    active_runs[run_id] = RunStatus.RUNNING

    # Helper function to broadcast events and accumulate results
    async def log_callback(event: Dict[str, Any]):
        # Keep results history in db
        if event.get("type") == "log" and "status" in event and event.get("testId") != "setup":
            runs_db[run_id]["results"].append(event)
        
        await broadcast_log(run_id, event)

    # 3. Queue Background execution
    background_tasks.add_task(
        execute_run,
        run_id,
        config,
        scenarios,
        log_callback
    )
    
    return RunResponse(
        runId=run_id,
        scenarios=scenarios,
        status="running"
    )

@router.get("/run/{run_id}")
async def get_run_status(run_id: str):
    """
    GET /api/run/{runId}
    Gets execution status and results.
    """
    if run_id not in runs_db:
        raise HTTPException(status_code=404, detail="Run not found")
        
    status = active_runs.get(run_id, RunStatus.IDLE)
    return {
        "runId": run_id,
        "status": status,
        "results": runs_db[run_id]["results"],
        "scenarios": runs_db[run_id]["scenarios"]
    }

@router.post("/run/{run_id}/stop")
async def stop_run(run_id: str):
    """
    POST /api/run/{runId}/stop
    Stops a running execution task.
    """
    if run_id not in runs_db:
        raise HTTPException(status_code=404, detail="Run not found")
        
    stopped_runs.add(run_id)
    active_runs[run_id] = RunStatus.STOPPED
    return {"status": "stopping"}

@router.get("/run/{run_id}/report")
async def get_run_report(run_id: str):
    """
    GET /api/run/{runId}/report
    Compiles final summary card and runs LLM RCA on failed test cases.
    """
    if run_id not in runs_db:
        raise HTTPException(status_code=404, detail="Run not found")
        
    run_data = runs_db[run_id]
    
    # Generate run summary if not compiled yet
    if not run_data["summary"]:
        run_data["summary"] = await compile_run_summary(run_data["results"])
        
    # Generate Bug Reports for failed runs
    if not run_data["bug_reports"]:
        reports = []
        for result in run_data["results"]:
            if result.get("status") in ["fail", "warn"]:
                # Trigger LLM RCA for each failed scenario
                findings = result.get("audit_findings", [])
                finding_msg = findings[0].get("message", "Validation mismatch") if findings else "Validation mismatch"
                selector = findings[0].get("selector", "body") if findings else "body"
                
                report = await generate_rca_report(
                    test_id=result.get("testId"),
                    test_name=result.get("testName"),
                    audit_type="Audit Check",
                    page_url=run_data["config"].url,
                    failed_step=result.get("step") or "Audit validation phase",
                    dom_snapshot=run_data["discovery_dom"],
                    target_selector=selector,
                    expected_outcome="Passing design tokens and copy rules",
                    actual_outcome=finding_msg,
                    screenshot_url=f"/screenshots/{run_id}_{result.get('testId')}.png" if result.get("screenshot") else None
                )
                reports.append(report)
        run_data["bug_reports"] = reports
        
    return {
        "runId": run_id,
        "summary": run_data["summary"],
        "reports": run_data["bug_reports"]
    }
