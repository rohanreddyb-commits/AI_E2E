/**
 * Cleans markdown code block blocks and trailing commas from a raw JSON string.
 */
export function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();

  // Strip markdown fences if present
  if (cleaned.startsWith('```')) {
    const firstNewline = cleaned.indexOf('\n');
    if (firstNewline !== -1) {
      cleaned = cleaned.slice(firstNewline + 1);
    } else {
      cleaned = cleaned.replace(/^```[a-zA-Z]*/, '');
    }
  }

  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }

  cleaned = cleaned.trim();

  // Remove trailing commas before closing braces/brackets
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');

  return cleaned;
}
