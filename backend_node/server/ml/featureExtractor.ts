import { ElementFeatures } from '../models/types.js';

// Simple hash function for string features to keep numerical mappings deterministic
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash) % 100;
}

const ROLE_MAP: Record<string, number> = {
  'button': 1,
  'link': 2,
  'heading': 3,
  'textbox': 4,
  'checkbox': 5,
  'combobox': 6,
  'listbox': 7,
  'menuitem': 8,
  'text': 9,
  'main': 10,
};

const TAG_MAP: Record<string, number> = {
  'button': 1,
  'a': 2,
  'h1': 3,
  'h2': 4,
  'h3': 5,
  'input': 6,
  'select': 7,
  'textarea': 8,
  'div': 9,
  'span': 10,
};

/**
 * Extracts a 10-dimensional feature vector from accessibility tree nodes.
 */
export function extractFeatures(elements: any[]): ElementFeatures[] {
  return elements.map((el, index) => {
    const role = el.role || '';
    const tagName = el.tagName || '';
    const text = el.name || el.text || '';
    
    const roleVal = ROLE_MAP[role.toLowerCase()] ?? hashString(role);
    const tagVal = TAG_MAP[tagName.toLowerCase()] ?? hashString(tagName);
    const depth = el.depth ?? 0;
    const childCount = el.children?.length ?? 0;
    const textLength = text.length;
    
    let x = 0, y = 0, width = 0, height = 0;
    if (Array.isArray(el.bounds)) {
      [x, y, width, height] = el.bounds;
    } else if (el.bounds && typeof el.bounds === 'object') {
      x = el.bounds.x ?? 0;
      y = el.bounds.y ?? 0;
      width = el.bounds.width ?? 0;
      height = el.bounds.height ?? 0;
    }

    const interactiveRoles = ['button', 'link', 'textbox', 'checkbox', 'combobox', 'listbox', 'menuitem'];
    const isInteractive = interactiveRoles.includes(role.toLowerCase()) || el.clickable === true ? 1 : 0;

    const features = [
      tagVal,
      roleVal,
      depth,
      childCount,
      textLength,
      x,
      y,
      width,
      height,
      isInteractive
    ];

    return {
      id: el.id || el.ref || `el-${index}`,
      tagName,
      role,
      text,
      features
    };
  });
}
