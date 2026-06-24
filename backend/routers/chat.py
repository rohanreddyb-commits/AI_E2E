import json
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.llm.qwen import qwen_generate
from backend.routers.run import runs_db, active_runs

router = APIRouter()

class ChatRequest(BaseModel):
    runId: Optional[str] = None
    message: str

SYSTEM_PROMPT_TEMPLATE = """You are an AI assistant embedded in an E2E testing platform. You have full context of the
current test run including all test results, failures, and audit findings. Help the user
understand failures, suggest fixes, and accept directives to run additional tests.

Current run context:
{run_context_json}"""

@router.post("/chat")
async def chat_interaction(request: ChatRequest):
    """
    POST /api/chat
    Responds conversationally using local Qwen given the run ID context.
    """
    run_context = {}
    if request.runId:
        if request.runId not in runs_db:
            raise HTTPException(status_code=404, detail="Run context not found")
        
        run_data = runs_db[request.runId]
        run_context = {
            "runId": request.runId,
            "status": active_runs.get(request.runId, "idle"),
            "config": run_data["config"].dict(),
            "scenarios": [s.dict() for s in run_data["scenarios"]],
            "results": run_data["results"],
            "summary": run_data["summary"].dict() if run_data["summary"] else None,
            "bug_reports": [r.dict() for r in run_data["bug_reports"]]
        }
        
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        run_context_json=json.dumps(run_context, indent=2)
    )
    
    try:
        reply = await qwen_generate(system_prompt, request.message)
        return {"response": reply}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM Chat Error: {str(e)}")
