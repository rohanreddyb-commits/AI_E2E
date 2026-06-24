import asyncio
import os
from typing import Dict, List, Any
from playwright.async_api import Page
from backend.models.run import AuthConfig

async def wait_for_idle_safe(page: Page, timeout: int = 5000):
    """
    Safely waits for networkidle state with a timeout, ignoring failures to prevent
    blocking on persistent network requests (like WebSockets or analytics).
    """
    try:
        await page.wait_for_load_state("networkidle", timeout=timeout)
    except Exception:
        pass

async def setup_auth(page: Page, auth_config: AuthConfig, base_url: str):
    """
    Executes login scripts based on specified auth modes.
    """
    if auth_config.mode == "manual":
        login_url = auth_config.login_url or base_url
        await page.goto(login_url)
        # Wait for either form input fields or wait states
        await wait_for_idle_safe(page)
        if auth_config.credentials:
            # Look for common username/password selectors
            for user_sel in ['[name="username"]', '[name="email"]', 'input[type="email"]', 'input[type="text"]']:
                try:
                    await page.fill(user_sel, auth_config.credentials.username, timeout=2000)
                    break
                except Exception:
                    continue
            for pass_sel in ['[name="password"]', 'input[type="password"]']:
                try:
                    await page.fill(pass_sel, auth_config.credentials.password, timeout=2000)
                    break
                except Exception:
                    continue
            for submit_sel in ['[type="submit"]', 'button[type="submit"]', 'button']:
                try:
                    await page.click(submit_sel, timeout=2000)
                    break
                except Exception:
                    continue
        await wait_for_idle_safe(page)

    elif auth_config.mode == "jwt" and auth_config.jwt:
        await page.goto(base_url)
        await page.evaluate(f'localStorage.setItem("token", "{auth_config.jwt}")')
        await page.reload()
        await wait_for_idle_safe(page)

    elif auth_config.mode == "sso":
        # Note: BrowserContext storage_state handles SSO cookies loading beforehand.
        await page.goto(base_url)
        await wait_for_idle_safe(page)

async def discover_page(page: Page, url: str) -> Dict[str, Any]:
    """
    Navigates to a URL, records API requests, and scrapes the interactive elements,
    computed styles, layout bounding boxes, and visible text contents.
    """
    api_calls = []

    # Listen to network requests
    def handle_request(request):
        if request.resource_type in ["xhr", "fetch"]:
            api_calls.append({
                "url": request.url,
                "method": request.method,
                "headers": dict(request.headers)
            })

    page.on("request", handle_request)

    # Navigate to the target page
    response = await page.goto(url, wait_until="load")
    if not response or response.status >= 400:
        status_code = response.status if response else "Unknown"
        raise Exception(f"Failed to reach {url}. Status code: {status_code}")
    await wait_for_idle_safe(page)

    # Scrape script
    scrape_js = """
    () => {
        const items = [];
        const allElements = document.querySelectorAll('body *');
        
        // Find visible text contents
        const visibleText = [];
        
        allElements.forEach(el => {
            const rect = el.getBoundingClientRect();
            // Basic visibility check
            if (rect.width > 0 && rect.height > 0) {
                const style = window.getComputedStyle(el);
                if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                    // Check if it has direct text nodes
                    let hasText = false;
                    for (const node of el.childNodes) {
                        if (node.nodeType === Node.TEXT_NODE) {
                            const txt = node.textContent.trim();
                            if (txt.length > 0) {
                                hasText = true;
                            }
                        }
                    }
                    if (hasText) {
                        visibleText.push({
                            tagName: el.tagName,
                            text: el.textContent.trim().substring(0, 100),
                            fontSize: style.fontSize,
                            fontFamily: style.fontFamily,
                            color: style.color
                        });
                    }
                    
                    // Check if interactive
                    const tag = el.tagName.toLowerCase();
                    const isInteractive = 
                        ['a', 'button', 'input', 'select', 'textarea'].includes(tag) ||
                        el.getAttribute('role') === 'button' ||
                        style.cursor === 'pointer' ||
                        el.onclick !== null;
                        
                    if (isInteractive) {
                        items.push({
                            tagName: el.tagName,
                            id: el.id || null,
                            className: el.className || null,
                            type: el.getAttribute('type') || null,
                            name: el.getAttribute('name') || null,
                            placeholder: el.getAttribute('placeholder') || null,
                            ariaLabel: el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || null,
                            role: el.getAttribute('role') || null,
                            text: el.textContent.trim().substring(0, 50),
                            href: el.getAttribute('href') || null,
                            testid: el.getAttribute('data-testid') || null,
                            boundingBox: {
                                x: rect.x,
                                y: rect.y,
                                width: rect.width,
                                height: rect.height
                            },
                            styles: {
                                color: style.color,
                                backgroundColor: style.backgroundColor,
                                fontSize: style.fontSize,
                                fontFamily: style.fontFamily,
                                lineHeight: style.lineHeight,
                                padding: style.padding,
                                margin: style.margin
                            }
                        });
                    }
                }
            }
        });
        
        return {
            htmlOutline: document.body.innerHTML.substring(0, 50000), // Dom tree outline
            interactiveElements: items,
            textNodes: visibleText
        };
    }
    """
    
    scrape_data = await page.evaluate(scrape_js)
    interactive_elements = scrape_data.get("interactiveElements", [])
    
    # 1. Take a page screenshot for YOLO inference
    screenshot_path = "temp_discovery_screenshot.png"
    try:
        await page.screenshot(path=screenshot_path)
    except Exception as e:
        print(f"Failed to take screenshot for YOLO: {e}")
        screenshot_path = None

    # 2. Run YOLO inference if screenshot and model weights exist
    model_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "best.pt"))
    
    if screenshot_path and os.path.exists(model_path):
        try:
            from ultralytics import YOLO
            from PIL import Image
            
            # Load model and run inference on CPU to avoid Blackwell compatibility warning/error
            model = YOLO(model_path)
            yolo_results = model(screenshot_path, device="cpu", verbose=False)
            
            # Get screenshot and viewport dimensions for scaling
            with Image.open(screenshot_path) as img:
                img_w, img_h = img.size
                
            viewport = page.viewport_size
            if viewport:
                vp_w = viewport["width"]
                vp_h = viewport["height"]
            else:
                vp_w, vp_h = img_w, img_h
                
            scale_x = img_w / vp_w if vp_w > 0 else 1.0
            scale_y = img_h / vp_h if vp_h > 0 else 1.0
            
            # Keep track of which visual elements matched DOM elements
            matched_cv_indices = set()
            
            # Parse predictions
            cv_predictions = []
            for r in yolo_results:
                boxes = r.boxes
                for box in boxes:
                    x1, y1, x2, y2 = box.xyxy[0].tolist()
                    conf = box.conf[0].item()
                    cls = int(box.cls[0].item())
                    class_name = model.names[cls]
                    
                    # Convert to CSS pixels
                    vx1 = x1 / scale_x
                    vy1 = y1 / scale_y
                    vx2 = x2 / scale_x
                    vy2 = y2 / scale_y
                    vw = vx2 - vx1
                    vh = vy2 - vy1
                    
                    cv_predictions.append({
                        "class_name": class_name,
                        "conf": conf,
                        "coords": (vx1, vy1, vx2, vy2, vw, vh)
                    })
            
            # Match predictions to DOM elements
            for el in interactive_elements:
                bbox = el.get("boundingBox")
                if not bbox:
                    continue
                ex1 = bbox.get("x", 0)
                ey1 = bbox.get("y", 0)
                ew = bbox.get("width", 0)
                eh = bbox.get("height", 0)
                ex2 = ex1 + ew
                ey2 = ey1 + eh
                
                dom_area = ew * eh
                if dom_area <= 0:
                    continue
                    
                best_iou = 0.0
                best_pred = None
                best_pred_idx = -1
                
                for idx, pred in enumerate(cv_predictions):
                    vx1, vy1, vx2, vy2, vw, vh = pred["coords"]
                    cv_area = vw * vh
                    if cv_area <= 0:
                        continue
                        
                    # Calculate intersection
                    ix1 = max(vx1, ex1)
                    iy1 = max(vy1, ey1)
                    ix2 = min(vx2, ex2)
                    iy2 = min(vy2, ey2)
                    
                    iw = max(0.0, ix2 - ix1)
                    ih = max(0.0, iy2 - iy1)
                    intersection_area = iw * ih
                    
                    union_area = dom_area + cv_area - intersection_area
                    iou = intersection_area / union_area if union_area > 0 else 0.0
                    io_min = intersection_area / min(dom_area, cv_area) if min(dom_area, cv_area) > 0 else 0.0
                    
                    # Overlap criteria
                    if iou > 0.4 or io_min > 0.7:
                        if iou > best_iou:
                            best_iou = iou
                            best_pred = pred
                            best_pred_idx = idx
                            
                if best_pred:
                    el["detectedAs"] = best_pred["class_name"]
                    el["visualConfidence"] = round(best_pred["conf"], 2)
                    matched_cv_indices.add(best_pred_idx)
            
            # Add visual-only elements that didn't match any DOM element
            for idx, pred in enumerate(cv_predictions):
                if idx in matched_cv_indices:
                    continue
                # If confidence is high enough (e.g. > 0.3) and not matched, add it
                if pred["conf"] > 0.3:
                    vx1, vy1, vx2, vy2, vw, vh = pred["coords"]
                    class_name = pred["class_name"]
                    
                    interactive_elements.append({
                        "tagName": "CV_DETECTED",
                        "id": None,
                        "className": f"yolo-{class_name}",
                        "type": None,
                        "name": None,
                        "placeholder": None,
                        "ariaLabel": None,
                        "role": class_name,
                        "text": f"CV Detected {class_name}",
                        "href": None,
                        "testid": None,
                        "boundingBox": {
                            "x": round(vx1, 1),
                            "y": round(vy1, 1),
                            "width": round(vw, 1),
                            "height": round(vh, 1)
                        },
                        "styles": {},
                        "detectedAs": class_name,
                        "visualConfidence": round(pred["conf"], 2),
                        "isVisualOnly": True
                    })
                    
        except Exception as e:
            print(f"Error executing YOLO analysis: {e}")
        finally:
            if screenshot_path and os.path.exists(screenshot_path):
                try:
                    os.remove(screenshot_path)
                except Exception:
                    pass
    else:
        if not os.path.exists(model_path):
            print("YOLO model not found at backend/models/best.pt. Running standard DOM discovery.")
            
    return {
        "dom": scrape_data["htmlOutline"],
        "elements": interactive_elements,
        "text": scrape_data["textNodes"],
        "network": api_calls
    }
