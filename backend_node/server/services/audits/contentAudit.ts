/**
 * Analyzes elements for spelling, labels, and copy alignment.
 */
export function runContentAudit(elements: any[]): string {
  const ctas = elements
    .filter((el) => el.role === 'button' || el.role === 'link')
    .map((el) => el.name || el.text)
    .filter(Boolean);

  return `Content Audit Guidelines:
- Inspect texts and labels for typos, spelling errors, and correct grammar.
- Ensure CTAs are clear and descriptive.
- Target elements to inspect: ${ctas.length > 0 ? ctas.map((c) => `"${c}"`).join(', ') : 'All readable page texts'}`;
}
