from pydantic import BaseModel
from typing import List, Optional

class BugReport(BaseModel):
    test_id: str
    test_name: str
    audit_type: str
    page_url: str
    root_cause: str
    steps_to_reproduce: List[str]
    expected: str
    actual: str
    selector: str
    screenshot_url: Optional[str] = None
    recommended_fix: str
    code_snippet: Optional[str] = None

class IssueSummaryItem(BaseModel):
    issue: str
    severity: str
    estimated_fix_time: str  # e.g., "15 mins", "1 hour"

class RunSummary(BaseModel):
    total_run: int
    passed_count: int
    warning_count: int
    failed_count: int
    top_issues: List[IssueSummaryItem]
