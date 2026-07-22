import type { Page, Locator } from 'playwright';
import { SemanticSnapshot, ElementSnapshot } from './types';

export class DOMEngine {
  /**
   * Captures a rich semantic snapshot of the current page.
   * This is executed inside the browser context to be fast and avoid heavy IPC overhead.
   */
  public async captureSnapshot(page: Page, targetIntent?: string): Promise<SemanticSnapshot> {
    if (!page || page.isClosed()) {
      return { url: '', title: '', viewport: { width: 1920, height: 1080 }, elements: [] };
    }

    let url = '';
    let title = '';
    try {
      url = page.url();
      title = await page.title();
    } catch (_) {
      // Safe fallback if page context or title is unavailable during navigation
    }
    const viewport = (page.viewportSize && page.viewportSize()) || { width: 1920, height: 1080 };

    // Inject and execute a script to gather the semantic snapshot directly in the browser
    const script = `
      function getBoundingBox(el) {
        try {
          const rect = el.getBoundingClientRect();
          return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
        } catch (e) {
          return { x: -999, y: -999, width: 0, height: 0 };
        }
      }

      function getCssPath(el) {
        if (!(el instanceof Element)) return '';
        const path = [];
        let current = el;
        while (current && current.nodeType === Node.ELEMENT_NODE) {
          let selector = current.nodeName.toLowerCase();
          if (current.id) {
            selector += '#' + current.id;
            path.unshift(selector);
            break;
          } else {
            let sib = current, nth = 1;
            while (sib.previousElementSibling) {
              sib = sib.previousElementSibling;
              if (sib.nodeName.toLowerCase() == selector) nth++;
            }
            if (nth != 1) selector += ':nth-of-type(' + nth + ')';
          }
          path.unshift(selector);
          current = current.parentElement;
        }
        return path.join(' > ');
      }

      function getXPath(element) {
        if (element.id !== '') return 'id("' + element.id + '")';
        if (element === document.body) return element.tagName;

        let ix = 0;
        const siblings = element.parentNode ? element.parentNode.childNodes : [];
        if (!siblings) return '';

        for (let i = 0; i < siblings.length; i++) {
          const sibling = siblings[i];
          if (sibling === element) {
            return getXPath(element.parentNode) + '/' + element.tagName + '[' + (ix + 1) + ']';
          }
          if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
            ix++;
          }
        }
        return '';
      }

      function getDepth(el) {
        let depth = 0;
        let current = el.parentElement;
        while (current) {
          depth++;
          current = current.parentElement;
        }
        return depth;
      }

      function isElementVisible(el) {
        try {
          const style = window.getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
        } catch (e) {
          return false;
        }
      }

      const TARGET_INTENT = ${targetIntent ? JSON.stringify(targetIntent) : 'null'};
      const results = [];
      const query = 'a, button, input, select, textarea, [role], [tabindex], h1, h2, h3, h4, h5, h6, p, label';
      const nodes = document.querySelectorAll(query);

      nodes.forEach(node => {
        const el = node;
        const box = getBoundingBox(el);
        
        if (box.width === 0 || box.height === 0 || box.x < -100 || box.y < -100 || !isElementVisible(el)) {
          return;
        }

        if (el.getAttribute('aria-hidden') === 'true') {
          return;
        }

        results.push({
          tag: el.tagName.toLowerCase(),
          role: el.getAttribute('role') || '',
          ariaLabel: el.getAttribute('aria-label'),
          innerText: el.innerText ? el.innerText.trim() : (el.textContent ? el.textContent.trim() : ''),
          text: el.innerText ? el.innerText.trim() : (el.textContent ? el.textContent.trim() : ''),
          placeholder: el.getAttribute('placeholder'),
          name: el.getAttribute('name'),
          value: el.value || null,
          type: el.getAttribute('type'),
          className: el.className,
          classList: Array.from(el.classList),
          id: el.id || '',
          testId: el.getAttribute('data-testid') || el.getAttribute('data-test') || el.getAttribute('data-qa'),
          boundingBox: box,
          isVisible: true,
          isEnabled: !el.disabled,
          isClickable: el.tagName.toLowerCase() === 'button' || el.tagName.toLowerCase() === 'a' || el.getAttribute('role') === 'button' || (el.tabIndex >= 0),
          tabIndex: el.tabIndex,
          xpath: getXPath(el),
          cssPath: getCssPath(el),
          domDepth: getDepth(el),
          parentContainer: el.parentElement ? {
            tag: el.parentElement.tagName.toLowerCase(),
            role: el.parentElement.getAttribute('role')
          } : null
        });
      });

      function calculateScore(item) {
        let score = 0;
        if (item.testId) score += 100;

        if (TARGET_INTENT && item.innerText) {
           const textLower = item.innerText.toLowerCase();
           const intentLower = TARGET_INTENT.toLowerCase();
           if (textLower.includes(intentLower)) {
               score += 200;
           }
           if (intentLower.includes('electronic') && (textLower.includes('shop') || textLower.includes('categor') || textLower.includes('menu'))) score += 150;
        }

        if (item.role === 'button' || item.role === 'link' || item.tag === 'button' || item.tag === 'a') score += 50;
        if (item.tag === 'input' || item.tag === 'select' || item.tag === 'textarea') score += 40;
        if (item.text && item.text.length > 0) score += 20;
        if (item.ariaLabel) score += 10;
        if (item.id) score += 5;
        if (score === 0) score -= item.domDepth;
        return score;
      }

      results.sort((a, b) => calculateScore(b) - calculateScore(a));
      return results.slice(0, 50);
    `;

    let elements: ElementSnapshot[] = [];
    try {
      if (page && !page.isClosed()) {
        elements = await page.evaluate(`(() => { ${script} })()`);
      }
    } catch (evalErr: any) {
      // Return empty elements if page evaluates while closing or navigating
      elements = [];
    }

    return {
      url,
      title,
      viewport,
      elements: elements || []
    };
  }
}
