import re
from typing import Dict, List, Any

def parse_rgb(rgb_str: str) -> tuple:
    """
    Parses rgb(r, g, b) or rgba(r, g, b, a) or #hex color strings.
    """
    if not rgb_str:
        return (0, 0, 0)
    
    # Strip spaces
    rgb_str = rgb_str.replace(" ", "")
    
    # Try rgb / rgba
    match = re.match(r"rgba?\((\d+),(\d+),(\d+)", rgb_str)
    if match:
        return tuple(int(x) for x in match.groups())
        
    # Try hex
    if rgb_str.startswith("#"):
        h = rgb_str.lstrip("#")
        if len(h) == 3:
            h = "".join([c*2 for c in h])
        if len(h) == 6:
            return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
            
    return (0, 0, 0)

def get_luminance(rgb: tuple) -> float:
    """
    Computes WCAG relative luminance from sRGB values.
    """
    vals = []
    for c in rgb[:3]:
        c_s = c / 255.0
        if c_s <= 0.03928:
            vals.append(c_s / 12.92)
        else:
            vals.append(((c_s + 0.055) / 1.055) ** 2.4)
    return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]

def get_contrast_ratio(color1: str, color2: str) -> float:
    """
    Calculates contrast ratio between two colors.
    """
    rgb1 = parse_rgb(color1)
    rgb2 = parse_rgb(color2)
    
    l1 = get_luminance(rgb1)
    l2 = get_luminance(rgb2)
    
    lighter = max(l1, l2)
    darker = min(l1, l2)
    
    return (lighter + 0.05) / (darker + 0.05)

async def audit_ui_ux(elements: List[Dict[str, Any]], text_nodes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Runs UI/UX checks: color contrast, layout spacing, alignment, font consistency.
    """
    logs = []
    
    # 1. Color Contrast Checks (WCAG AA ratio 4.5:1)
    for idx, el in enumerate(elements):
        fg = el.get("styles", {}).get("color", "")
        bg = el.get("styles", {}).get("backgroundColor", "")
        # Filter transparent / standard defaults
        if fg and bg and "rgba(0,0,0,0)" not in bg and "transparent" not in bg:
            try:
                ratio = get_contrast_ratio(fg, bg)
                if ratio < 4.5:
                    logs.append({
                        "id": f"contrast-{idx}",
                        "status": "warn",
                        "message": f"Low color contrast on element <{el.get('tagName')}> with text '{el.get('text')}'. Ratio: {ratio:.2f}:1 (WCAG AA min 4.5:1).",
                        "selector": f"{el.get('tagName').lower()}[testid='{el.get('testid')}']" if el.get("testid") else el.get("tagName").lower(),
                        "details": {"fg": fg, "bg": bg, "ratio": ratio}
                    })
            except Exception:
                continue

    # 2. Font Consistency Checks
    fonts = {}
    for node in text_nodes:
        f_family = node.get("fontFamily", "").split(",")[0].strip().replace("'", "").replace('"', "")
        if f_family:
            fonts[f_family] = fonts.get(f_family, 0) + 1
            
    if len(fonts) > 2:
        logs.append({
            "id": "fonts-consistency",
            "status": "warn",
            "message": f"Font consistency warning: Found {len(fonts)} distinct font families on the page: {list(fonts.keys())}.",
            "selector": "body",
            "details": {"fonts": fonts}
        })

    # 3. Element Spacing / Alignment Checks
    # Look for elements sharing same vertical offset (misaligned by small margins)
    x_positions = {}
    for idx, el in enumerate(elements):
        bbox = el.get("boundingBox", {})
        x = bbox.get("x")
        if x is not None:
            # Group nearby coordinates
            found = False
            for group_x in x_positions:
                if abs(x - group_x) <= 3 and abs(x - group_x) > 0:
                    logs.append({
                        "id": f"align-{idx}",
                        "status": "warn",
                        "message": f"Minor visual misalignment. Elements at X coordinates {x} and {group_x} are off by {abs(x - group_x)}px.",
                        "selector": f"{el.get('tagName').lower()}",
                        "details": {"x1": x, "x2": group_x}
                    })
                    found = True
                    break
            if not found:
                x_positions[x] = True

    return logs
