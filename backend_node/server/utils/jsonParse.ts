/**
 * Cleans markdown code block blocks, trailing commas, comments, and invalid escape
 * sequences or raw control characters from a raw JSON string returned by local LLMs.
 */
export function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();

  // Strip markdown fences if present (```json ... ``` or ``` ... ```)
  if (cleaned.startsWith('```')) {
    const firstNewline = cleaned.indexOf('\n');
    if (firstNewline !== -1) {
      cleaned = cleaned.slice(firstNewline + 1);
    } else {
      cleaned = cleaned.replace(/^```[a-zA-Z]*/, '');
    }
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3).trim();
  }

  cleaned = cleaned.trim();

  // Extract first JSON object or array if there is prose around it
  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  let startIdx = -1;
  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    startIdx = firstBrace;
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
  }
  if (startIdx > 0) {
    cleaned = cleaned.slice(startIdx);
  }

  // Trim trailing prose after the last closing brace/bracket
  const lastBrace = cleaned.lastIndexOf('}');
  const lastBracket = cleaned.lastIndexOf(']');
  const endIdx = Math.max(lastBrace, lastBracket);
  if (endIdx !== -1 && endIdx < cleaned.length - 1) {
    cleaned = cleaned.slice(0, endIdx + 1);
  }

  // Helper to check if a double quote is structural in JSON
  const isStructuralCloseQuote = (str: string, index: number): boolean => {
    let i = index + 1;
    while (i < str.length && /\s/.test(str[i])) {
      i++;
    }
    if (i >= str.length) return true;
    const nextChar = str[i];
    return nextChar === ':' || nextChar === ',' || nextChar === '}' || nextChar === ']';
  };

  // Helper to check if a single quote is structural in JSON
  const isStructuralCloseSingleQuote = (str: string, index: number): boolean => {
    let i = index + 1;
    while (i < str.length && /\s/.test(str[i])) {
      i++;
    }
    if (i >= str.length) return true;
    const nextChar = str[i];
    return nextChar === ':' || nextChar === ',' || nextChar === '}' || nextChar === ']';
  };

  // Character-by-character traversal to clean comments, control characters and unescaped quotes inside string literals
  let result = '';
  let inString = false;
  let inSingleQuoteString = false;
  let escapeActive = false;

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];

    // Strip comments if not currently inside a string literal
    if (!inString && !inSingleQuoteString) {
      // Single-line comment: // ...
      if (char === '/' && cleaned[i + 1] === '/') {
        while (i < cleaned.length && cleaned[i] !== '\n') {
          i++;
        }
        if (i < cleaned.length && cleaned[i] === '\n') {
          result += '\n';
        }
        continue;
      }
      // Multi-line comment: /* ... */
      if (char === '/' && cleaned[i + 1] === '*') {
        i += 2;
        while (i < cleaned.length - 1 && !(cleaned[i] === '*' && cleaned[i + 1] === '/')) {
          i++;
        }
        i++; // skip '/' of '*/'
        result += ' ';
        continue;
      }
    }

    if (char === '"' && !escapeActive && !inSingleQuoteString) {
      if (!inString) {
        inString = true;
        result += char;
      } else {
        // If we are already in a string, check if this quote is structural
        if (isStructuralCloseQuote(cleaned, i)) {
          inString = false;
          result += char;
        } else {
          // Internal unescaped quote -> escape it
          result += '\\"';
        }
      }
    } else if (char === "'" && !escapeActive && !inString) {
      if (!inSingleQuoteString) {
        inSingleQuoteString = true;
        result += '"'; // Convert starting single quote to double quote
      } else {
        // Check if this single quote is structural
        if (isStructuralCloseSingleQuote(cleaned, i)) {
          inSingleQuoteString = false;
          result += '"'; // Convert ending single quote to double quote
        } else {
          // Internal single quote -> keep it as is (no escape needed since outer is double quote)
          result += char;
        }
      }
    } else if (inString || inSingleQuoteString) {
      if (char === '\\') {
        escapeActive = !escapeActive;
        result += char;
      } else {
        escapeActive = false;

        // If we are in a single-quoted string and see a double quote, escape it
        if (inSingleQuoteString && char === '"') {
          result += '\\"';
        }
        // Escape raw control characters inside string literals
        else if (char === '\n') {
          result += '\\n';
        } else if (char === '\r') {
          result += '\\r';
        } else if (char === '\t') {
          result += '\\t';
        } else if (char.charCodeAt(0) < 32) {
          // Strip other raw control characters (ASCII 0-31)
        } else {
          result += char;
        }
      }
    } else {
      escapeActive = false;
      result += char;
    }
  }

  cleaned = result;

  // Remove trailing commas before closing braces/brackets
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');

  // Replace invalid escape sequences: \X where X is not a valid JSON escape char
  // Valid JSON escapes: \" \\ \/ \b \f \n \r \t \uXXXX
  cleaned = cleaned.replace(/\\([^"\\/bfnrtu])/g, (_, c) => c);

  return cleaned;
}
