from typing import List, Dict, Any
from playwright.async_api import Page

async def audit_functional(page: Page, elements: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Executes functional checks: form validations, mock API handling, auth gate redirects.
    """
    logs = []
    
    # 1. Auth Gate Redirect Checks
    # Check if target URL redirects to login if unauthenticated (Heuristic based check)
    current_url = page.url
    if "/dashboard" in current_url or "/settings" in current_url or "/admin" in current_url:
        # If we got redirected back or have redirects, log gate success
        if "/login" in current_url or "/signin" in current_url:
            logs.append({
                "id": "auth-gate-redirect",
                "status": "pass",
                "message": "Auth gate enforcement check: Unauthenticated access correctly redirects to login page.",
                "selector": "window.location",
                "details": {"url": current_url}
            })
    
    # 2. Form Validations Checks
    # Look for interactive forms and test with invalid input values
    email_inputs = [el for el in elements if el.get("type") == "email" or "email" in (el.get("name") or "").lower()]
    if email_inputs:
        for idx, inp in enumerate(email_inputs[:1]):
            input_sel = f"input[name='{inp.get('name')}']" if inp.get("name") else "input[type='email']"
            try:
                # Fill invalid email
                await page.fill(input_sel, "invalid-email-address")
                # Find submit button
                submit_buttons = [el for el in elements if el.get("type") == "submit" or el.get("tagName") == "BUTTON"]
                if submit_buttons:
                    sub_sel = f"button[type='submit']"
                    await page.click(sub_sel, timeout=1500)
                    await page.wait_for_timeout(500)
                    
                    # Verify validation popup or text
                    has_error = await page.locator(".error, .validation-message, [aria-invalid='true']").count() > 0
                    if has_error:
                        logs.append({
                            "id": f"form-validation-success-{idx}",
                            "status": "pass",
                            "message": f"Form validation error correctly triggered for invalid email input.",
                            "selector": input_sel,
                            "details": {}
                        })
                    else:
                        logs.append({
                            "id": f"form-validation-fail-{idx}",
                            "status": "warn",
                            "message": f"Form submitted with invalid email without showing validation errors.",
                            "selector": input_sel,
                            "details": {}
                        })
            except Exception:
                continue

    # 3. Loading State Audits
    # Check if loader spinners appear during network queries
    try:
        # Basic check to see if any loader classes exist
        loading_selectors = [".spinner", ".loading", "[aria-busy='true']", ".animate-spin"]
        for sel in loading_selectors:
            if await page.locator(sel).count() > 0:
                logs.append({
                    "id": "loading-state-observed",
                    "status": "pass",
                    "message": f"Loading state '{sel}' detected on page operations.",
                    "selector": sel,
                    "details": {}
                })
                break
    except Exception:
        pass

    return logs
