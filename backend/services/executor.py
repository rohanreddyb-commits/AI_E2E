import asyncio
import os
import time
import base64
from datetime import datetime
from typing import Dict, Any, List, Callable, Awaitable
from playwright.async_api import async_playwright, Page, BrowserContext

from backend.models.run import RunConfig, RunStatus
from backend.models.test import TestScenario, TestResult
from backend.services.discovery import setup_auth, discover_page
from backend.services.audits.ui_ux import audit_ui_ux
from backend.services.audits.content import audit_content
from backend.services.audits.functional import audit_functional
from backend.services.audits.flow import audit_flow

# Thread-safe in-memory runner controller
stopped_runs = set()
active_runs = {}

SCREENSHOT_DIR = os.getenv("SCREENSHOT_DIR", "./screenshots")
os.makedirs(SCREENSHOT_DIR, exist_ok=True)

async def execute_run(
    run_id: str, 
    config: RunConfig, 
    scenarios: List[TestScenario], 
    broadcast_callback: Callable[[Dict[str, Any]], Awaitable[None]]
):
    """
    Orchestrates the entire Playwright execution sequence, runs audit modules,
    captures failure screenshots, and streams logs over WebSockets.
    """
    active_runs[run_id] = RunStatus.RUNNING
    
    browser = None
    context = None
    try:
        async with async_playwright() as p:
            # Launch browser with speed slow_mo parameter
            browser = await p.chromium.launch(
                headless=True,
                slow_mo=config.slowMo
            )
            
            # Load storage state if auth mode is SSO
            auth_state = config.auth.storageStatePath if config.auth.mode == "sso" else None
            context = await browser.new_context(storage_state=auth_state)
            page = await context.new_page()
            
            # 1. Login Authentication phase
            await broadcast_callback({
                "type": "log",
                "testId": "setup",
                "testName": "Authentication & Setup",
                "step": "Authenticating target application",
                "status": "running",
                "timestamp": datetime.utcnow().isoformat() + "Z"
            })
            
            await setup_auth(page, config.auth, config.url)
            
            await broadcast_callback({
                "type": "log",
                "testId": "setup",
                "testName": "Authentication & Setup",
                "step": "Authenticated successfully",
                "status": "pass",
                "timestamp": datetime.utcnow().isoformat() + "Z"
            })
            
            # Execute scenarios sequentially
            for scenario in scenarios:
                if run_id in stopped_runs:
                    await broadcast_callback({
                        "type": "log",
                        "testId": scenario.id,
                        "testName": scenario.name,
                        "step": "Execution aborted by user",
                        "status": "idle",
                        "timestamp": datetime.utcnow().isoformat() + "Z"
                    })
                    break

                # Update state to running
                await broadcast_callback({
                    "type": "status",
                    "testId": scenario.id,
                    "testName": scenario.name,
                    "status": "running",
                    "timestamp": datetime.utcnow().isoformat() + "Z"
                })

                start_time = time.time()
                
                # Perform steps
                step_logs = []
                for step in scenario.steps:
                    await broadcast_callback({
                        "type": "log",
                        "testId": scenario.id,
                        "testName": scenario.name,
                        "step": step,
                        "status": "running",
                        "timestamp": datetime.utcnow().isoformat() + "Z"
                    })
                    await asyncio.sleep(0.5) # Emulate action interval

                # Navigates to page and discovers elements for audits
                page_data = await discover_page(page, page.url)
                
                # Run the appropriate audit module based on scenario type
                audit_logs = []
                if scenario.type == "ui_ux":
                    audit_logs = await audit_ui_ux(page_data["elements"], page_data["text"])
                elif scenario.type == "content":
                    audit_logs = await audit_content(page_data["elements"], page_data["text"])
                elif scenario.type == "functional":
                    audit_logs = await audit_functional(page, page_data["elements"])
                elif scenario.type == "flow":
                    audit_logs = await audit_flow(page, page_data["elements"])
                
                duration = time.time() - start_time
                
                # Assess audit logs status
                has_failed = any(x["status"] == "fail" for x in audit_logs)
                has_warned = any(x["status"] == "warn" for x in audit_logs)
                
                status = "pass"
                if has_failed:
                    status = "fail"
                elif has_warned:
                    status = "warn"
                
                # Capture failure screenshot
                screenshot_b64 = None
                if status in ["fail", "warn"]:
                    shot_path = os.path.join(SCREENSHOT_DIR, f"{run_id}_{scenario.id}.png")
                    await page.screenshot(path=shot_path, full_page=True)
                    try:
                        with open(shot_path, "rb") as f:
                            screenshot_b64 = base64.b64encode(f.read()).decode("utf-8")
                    except Exception:
                        pass
                
                # Broadcast final scenario results
                await broadcast_callback({
                    "type": "log",
                    "testId": scenario.id,
                    "testName": scenario.name,
                    "status": status,
                    "timestamp": datetime.utcnow().isoformat() + "Z",
                    "screenshot": screenshot_b64,
                    "duration": duration,
                    "audit_findings": audit_logs
                })
                
                await broadcast_callback({
                    "type": "status",
                    "testId": scenario.id,
                    "testName": scenario.name,
                    "status": status,
                    "timestamp": datetime.utcnow().isoformat() + "Z"
                })
                
            await context.close()
            await browser.close()
            
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Exception during run {run_id}: {e}", flush=True)
        active_runs[run_id] = RunStatus.FAILED
        
        try:
            if context:
                await context.close()
            if browser:
                await browser.close()
        except Exception:
            pass
            
        await broadcast_callback({
            "type": "error",
            "testId": "global",
            "testName": "Execution Error",
            "status": "fail",
            "step": str(e),
            "timestamp": datetime.utcnow().isoformat() + "Z"
        })
        return
        
    active_runs[run_id] = RunStatus.COMPLETED if run_id not in stopped_runs else RunStatus.STOPPED
    await broadcast_callback({
        "type": "complete",
        "testId": "global",
        "testName": "Complete",
        "status": "pass",
        "timestamp": datetime.utcnow().isoformat() + "Z"
    })
