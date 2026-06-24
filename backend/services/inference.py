import json
from typing import Dict, Any, List
from backend.llm.qwen import qwen_json
from backend.models.test import TestScenario, TestScenarioList

SYSTEM_PROMPT = """You are an expert QA engineer. You will be given a JSON object containing:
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
}"""

async def infer_scenarios(page_data: Dict[str, Any], scope: str) -> List[TestScenario]:
    """
    Constructs scenario inference prompts feeding scraped page details to Qwen
    and returns a structured list of test scenarios.
    """
    # Reduce payload sizes to avoid model overload
    scraped_dom = page_data.get("dom", "")[:8000]
    scraped_elements = page_data.get("elements", [])[:30]
    scraped_text = page_data.get("text", [])[:30]
    scraped_network = page_data.get("network", [])[:15]
    
    user_payload = {
        "dom_summary": scraped_dom,
        "interactive_elements": scraped_elements,
        "visible_text": scraped_text,
        "observed_network_calls": scraped_network,
        "scope": scope
    }
    
    user_message = json.dumps(user_payload, indent=2)
    
    try:
        response_dict = await qwen_json(SYSTEM_PROMPT, user_message)
        # Parse into TestScenario models
        scenarios = []
        for s in response_dict.get("scenarios", []):
            scenarios.append(TestScenario(
                id=s.get("id"),
                type=s.get("type"),
                name=s.get("name"),
                description=s.get("description"),
                steps=s.get("steps", []),
                priority=s.get("priority", "medium")
            ))
        return scenarios
    except Exception as e:
        print(f"Error inferring scenarios: {e}")
        # Fallback scenarios if LLM fails or returns invalid JSON
        fallback_scenarios = [
            TestScenario(
                id=f"fallback-ui-{scope}",
                type="ui_ux" if scope in ["full", "ui_ux"] else "content",
                name="Default Page Visual Audit",
                description="Scans the page structure for simple visual anomalies.",
                steps=["Open the application URL", "Audit CSS layout alignment"],
                priority="high"
            )
        ]
        return fallback_scenarios
