/**
 * Analyzes elements for journey, workflow, and navigational steps.
 */
export function runFlowAudit(elements: any[]): string {
  const navigationLinks = elements
    .filter((el) => el.role === 'link' || el.role === 'menuitem')
    .map((el) => el.name)
    .filter(Boolean);

  return `Flow Audit Guidelines:
- Validate multi-page navigation flows, redirections, and session preservation.
- Test links to details pages, lists, or menus.
- Navigational anchors found: ${
    navigationLinks.length > 0 ? navigationLinks.map((l) => `"${l}"`).join(', ') : 'Direct page actions'
  }`;
}
