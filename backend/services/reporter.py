import json
from typing import List, Dict, Any, Optional
from backend.llm.qwen import qwen_json
from backend.models.report import BugReport, RunSummary, IssueSummaryItem
from backend.models.test import TestResult

SYSTEM_PROMPT = """You are an expert frontend developer performing root cause analysis on a failed E2E test.
You will be given the test name, the exact step that failed, the DOM snapshot at failure,
the selector that was targeted, and the expected vs actual outcome.

Return ONLY a valid JSON object with this structure:
{
  "root_cause": "string",
  "steps_to_reproduce": ["string"],
  "expected": "string",
  "actual": "string",
  "selector": "string",
  "recommended_fix": "string",
  "code_snippet": "string or null"
}"""

async def generate_rca_report(
    test_id: str,
    test_name: str,
    audit_type: str,
    page_url: str,
    failed_step: str,
    dom_snapshot: str,
    target_selector: str,
    expected_outcome: str,
    actual_outcome: str,
    screenshot_url: Optional[str] = None
) -> BugReport:
    """
    Triggers local Qwen RCA inference to identify the root cause, steps to reproduce, and recommended code fix.
    """
    user_payload = {
        "test_name": test_name,
        "failed_step": failed_step,
        "dom_snapshot": dom_snapshot[:5000], # Keep DOM snapshot length concise
        "selector": target_selector,
        "expected": expected_outcome,
        "actual": actual_outcome
    }
    
    user_message = json.dumps(user_payload, indent=2)
    
    try:
        rca_data = await qwen_json(SYSTEM_PROMPT, user_message)
        return BugReport(
            test_id=test_id,
            test_name=test_name,
            audit_type=audit_type,
            page_url=page_url,
            root_cause=rca_data.get("root_cause", "Visual or layout validation deviation."),
            steps_to_reproduce=rca_data.get("steps_to_reproduce", [failed_step]),
            expected=rca_data.get("expected", expected_outcome),
            actual=rca_data.get("actual", actual_outcome),
            selector=rca_data.get("selector", target_selector),
            screenshot_url=screenshot_url,
            recommended_fix=rca_data.get("recommended_fix", "Review elements coordinates or contents."),
            code_snippet=rca_data.get("code_snippet")
        )
    except Exception as e:
        print(f"Error generating RCA report: {e}")
        # Fallback report
        return BugReport(
            test_id=test_id,
            test_name=test_name,
            audit_type=audit_type,
            page_url=page_url,
            root_cause="Audit check warning or failure observed on interactive node.",
            steps_to_reproduce=[failed_step],
            expected=expected_outcome,
            actual=actual_outcome,
            selector=target_selector,
            screenshot_url=screenshot_url,
            recommended_fix="Verify markup matches design system specifications.",
            code_snippet=None
        )

async def compile_run_summary(results: List[Dict[str, Any]]) -> RunSummary:
    """
    Compiles summary metrics for a given test run including estimation offsets for fixes.
    """
    total = len(results)
    passed = sum(1 for r in results if r.get("status") == "pass")
    warned = sum(1 for r in results if r.get("status") == "warn")
    failed = sum(1 for r in results if r.get("status") == "fail")
    
    # Compute top 3 issues
    top_issues = []
    
    # Iterate through logs to find specific audit warnings/failures
    flat_issues = []
    for r in results:
        findings = r.get("audit_findings", [])
        for f in findings:
            if f.get("status") in ["fail", "warn"]:
                flat_issues.append(f)
                
    # Basic deduplication / ranking of issues
    seen_issues = {}
    for issue in flat_issues:
        msg = issue.get("message", "")
        # Standardize the issue title
        title = "Contrast Issue" if "contrast" in msg.lower() else ("Visual Misalignment" if "misalignment" in msg.lower() else "Copy Spelling Error")
        seen_issues[title] = seen_issues.get(title, 0) + 1
        
    sorted_issues = sorted(seen_issues.items(), key=lambda x: x[1], reverse=True)
    
    for title, count in sorted_issues[:3]:
        severity = "High" if "contrast" in title.lower() or "misalignment" in title.lower() else "Medium"
        est_time = "15 mins" if severity == "Medium" else "30 mins"
        top_issues.append(IssueSummaryItem(
            issue=f"{title} ({count} counts)",
            severity=severity,
            estimated_fix_time=est_time
        ))
        
    # If no issues found, populate with a generic success notice
    if not top_issues:
        if failed > 0 or warned > 0:
            top_issues.append(IssueSummaryItem(
                issue="Miscellaneous Audit Failures",
                severity="High",
                estimated_fix_time="20 mins"
            ))
        else:
            top_issues.append(IssueSummaryItem(
                issue="No quality deviations detected",
                severity="None",
                estimated_fix_time="0 mins"
            ))
            
    return RunSummary(
        total_run=total,
        passed_count=passed,
        warning_count=warned,
        failed_count=failed,
        top_issues=top_issues
    )
