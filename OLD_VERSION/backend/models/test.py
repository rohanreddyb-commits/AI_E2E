from pydantic import BaseModel
from typing import List, Optional, Literal

class TestScenario(BaseModel):
    id: str
    type: Literal["ui_ux", "content", "functional", "flow"]
    name: str
    description: str
    steps: List[str]
    priority: Literal["high", "medium", "low"]

class TestScenarioList(BaseModel):
    scenarios: List[TestScenario]

class TestResult(BaseModel):
    testId: str
    testName: str
    status: Literal["running", "pass", "warn", "fail", "idle"]
    duration: float = 0.0
    error_message: Optional[str] = None
    screenshot: Optional[str] = None  # Base64 string or file path
    timestamp: str
