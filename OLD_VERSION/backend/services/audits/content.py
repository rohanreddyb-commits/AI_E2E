import re
from typing import Dict, List, Any
from spellchecker import SpellChecker

# Seed ignore list for common technical words and brand names
IGNORE_LIST = {
    "unisys", "jwt", "sso", "url", "api", "auth", "oauth", "username", "password", 
    "login", "logout", "signin", "signup", "signout", "playwright", "css", "html", 
    "dom", "har", "llm", "qwen", "ollama", "json", "cors", "nextjs", "react", "github",
    "checkbox", "dropdown", "modal", "config", "endpoint", "reproduce"
}

async def audit_content(elements: List[Dict[str, Any]], text_nodes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Runs Content checks: spelling, heading hierarchy, label and CTA clarity.
    """
    logs = []
    spell = SpellChecker()

    # 1. Spelling Checks on visible text
    checked_words = set()
    for idx, node in enumerate(text_nodes):
        text = node.get("text", "")
        # Clean text: keep only letters and spaces
        words_only = re.sub(r"[^a-zA-Z\s]", "", text)
        words = [w.lower() for w in words_only.split() if len(w) > 2]
        
        # Filter checked and ignored words
        words_to_check = [w for w in words if w not in checked_words and w not in IGNORE_LIST]
        if words_to_check:
            misspelled = spell.unknown(words_to_check)
            for word in misspelled:
                logs.append({
                    "id": f"spell-{idx}-{word}",
                    "status": "warn",
                    "message": f"Potential spelling error: '{word}' found in text node '{text}'.",
                    "selector": node.get("tagName", "body").lower(),
                    "details": {"word": word}
                })
                checked_words.add(word)

    # 2. Heading Hierarchy Validation (H1 -> H2 -> H3)
    headings = []
    for node in text_nodes:
        tag = node.get("tagName", "").upper()
        if tag in ["H1", "H2", "H3", "H4", "H5", "H6"]:
            headings.append(int(tag[1]))
            
    # Check hierarchy order
    h_level = 0
    for idx, level in enumerate(headings):
        if idx == 0 and level != 1:
            logs.append({
                "id": "heading-first-not-h1",
                "status": "warn",
                "message": f"Heading structure warning: Document does not start with H1 (starts with H{level}).",
                "selector": f"h{level}",
                "details": {"levels": headings}
            })
        elif idx > 0:
            prev = headings[idx-1]
            if level > prev + 1:
                logs.append({
                    "id": f"heading-skip-{idx}",
                    "status": "warn",
                    "message": f"Heading hierarchy skip: Navigated from H{prev} to H{level} directly, skipping levels.",
                    "selector": f"h{level}",
                    "details": {"prev": prev, "curr": level}
                })

    # 3. Interactive Elements Clarity (Labels / CTA Checks)
    for idx, el in enumerate(elements):
        tag = el.get("tagName", "").upper()
        text = el.get("text", "").lower().strip()
        placeholder = el.get("placeholder", "") or ""
        aria_label = el.get("ariaLabel", "") or ""
        testid = el.get("testid", "") or ""
        
        # Button/Link clarity check
        if tag in ["BUTTON", "A"]:
            if text in ["click here", "click", "submit", "submit2", "button", "link", "more", "read more"]:
                logs.append({
                    "id": f"cta-clarity-{idx}",
                    "status": "warn",
                    "message": f"Vague or repetitive CTA text '{el.get('text')}' on tag <{tag}>.",
                    "selector": f"{tag.lower()}[testid='{testid}']" if testid else tag.lower(),
                    "details": {"text": el.get("text")}
                })
                
        # Inputs/Labels checks
        elif tag == "INPUT":
            name = el.get("name", "") or ""
            input_id = el.get("id", "") or ""
            if not aria_label and not placeholder and not name:
                logs.append({
                    "id": f"label-missing-{idx}",
                    "status": "warn",
                    "message": f"Form input missing descriptive label, name, or placeholder.",
                    "selector": f"input[id='{input_id}']" if input_id else "input",
                    "details": {}
                })
            elif name and any(x in name.lower() for x in ["input1", "textfield", "field"]):
                logs.append({
                    "id": f"label-vague-{idx}",
                    "status": "warn",
                    "message": f"Vague input element name: '{name}'. Use descriptive names.",
                    "selector": f"input[name='{name}']",
                    "details": {"name": name}
                })

    return logs
