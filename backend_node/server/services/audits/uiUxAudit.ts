/**
 * Analyzes elements for potential UI/UX design or layout checks.
 */
export function runUiUxAudit(elements: any[]): string {
  const warnings: string[] = [];

  // Warn about small interactive elements (accessibility guidelines: target size >= 44x44)
  const smallTargets = elements.filter(
    (el) =>
      (el.role === 'button' || el.role === 'link') &&
      el.bounds &&
      (el.bounds.width < 44 || el.bounds.height < 44)
  );

  if (smallTargets.length > 0) {
    warnings.push(
      `Detected small interactive elements (target size < 44px): ${smallTargets
        .map((t) => `"${t.name || t.role}"`)
        .join(', ')}.`
    );
  }

  return `UI/UX Audit Guidelines:
- Verify that touch targets are large enough (>= 44x44px).
- Verify color contrast and alignment.
- Checks: ${warnings.length > 0 ? warnings.join(' ') : 'Ensure visual alignment of all elements on screen.'}`;
}
