import { ElementSnapshot, HealingContext } from './types';
import { WorkflowContextEngine, WorkflowIntent } from './workflow-context';

export interface RankedCandidate {
  xpath: string;
  element: ElementSnapshot;
  score: number;
  breakdown: {
    intent: number;
    accessibility: number;
    workflow: number;
    historical: number;
    domSimilarity: number;
    textSimilarity: number;
  };
}

// 35% Intent / 20% Accessibility / 15% Workflow / 15% Historical success / 10% DOM similarity / 5% Text similarity
const WEIGHTS = {
  intent: 0.35,
  accessibility: 0.20,
  workflow: 0.15,
  historical: 0.15,
  domSimilarity: 0.10,
  textSimilarity: 0.05
};

/**
 * Deterministic, weighted scoring over the already-captured DOM snapshot.
 * Replaces "ask the LLM to pick" with "rank what we can already see" -
 * the LLM is only consulted when nothing here clears the bar.
 */
export class CandidateRanker {
  private workflowEngine = new WorkflowContextEngine();

  public rank(
    context: HealingContext,
    workflowIntent: WorkflowIntent,
    historicalSelector: string | null
  ): RankedCandidate[] {
    const intent = context.intent!;
    const intentWords = (intent.targetType || '').toLowerCase().split('_').filter(w => w.length > 2);
    const outcomeWords = (intent.expectedOutcome || '').toLowerCase().split(/\W+/).filter(w => w.length > 3);
    const originalTagGuess = this.guessTagFromSelector(context.failedSelector);

    return context.snapshot.elements
      .filter(el => !!el.xpath)
      .map(el => {
        // Container Rejection & Semantic Mismatch Penalties
        const containerPenalty = this.calculateContainerPenalty(el, context, originalTagGuess);
        
        const intentScore = this.scoreIntent(el, intentWords);
        const accessibilityScore = this.scoreAccessibility(el);
        const workflowScore = this.workflowEngine.scoreCandidate(el, workflowIntent);
        const historicalScore = historicalSelector && el.xpath === historicalSelector ? 1 : 0.2;
        const domSimilarityScore = this.scoreDomSimilarity(el, originalTagGuess);
        const textSimilarityScore = this.scoreTextSimilarity(el, outcomeWords);

        let rawScore =
          intentScore * WEIGHTS.intent +
          accessibilityScore * WEIGHTS.accessibility +
          workflowScore * WEIGHTS.workflow +
          historicalScore * WEIGHTS.historical +
          domSimilarityScore * WEIGHTS.domSimilarity +
          textSimilarityScore * WEIGHTS.textSimilarity;

        // Apply container penalty (multiplier)
        const score = Math.max(0, rawScore * containerPenalty);

        return {
          xpath: el.xpath,
          element: el,
          score,
          breakdown: {
            intent: intentScore,
            accessibility: accessibilityScore,
            workflow: workflowScore,
            historical: historicalScore,
            domSimilarity: domSimilarityScore,
            textSimilarity: textSimilarityScore
          }
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  private calculateContainerPenalty(
    el: ElementSnapshot,
    context: HealingContext,
    originalTagGuess: string | null
  ): number {
    const intent = context.intent;
    const action = intent?.action || 'UNKNOWN';

    // 1. Semantic Type Mismatch Check:
    const isOriginalLink = originalTagGuess === 'a' ||
      /\b(a|h2 a|product_link|search_result)\b/i.test(context.failedSelector) ||
      /PRODUCT|SEARCH_RESULT|NAVIGATION_LINK/i.test(intent?.targetType || '');

    const isOriginalButton = originalTagGuess === 'button' || originalTagGuess === 'input' ||
      /button|btn|submit|input|add-to-cart|add_to_cart/i.test(context.failedSelector);

    const isCandidateLink = el.tag === 'a' || (el.role === 'link') || el.xpath.includes('/a[');
    const isCandidateButton = el.tag === 'button' || el.role === 'button' || el.xpath.includes('autoid');

    if (isOriginalLink && isCandidateButton) {
      return 0.05; // 95% penalty for mapping product link to button overlay
    }

    if (isOriginalButton && isCandidateLink && action !== 'NAVIGATE' && intent?.targetType !== 'NAVIGATION_LINK') {
      return 0.05; // 95% penalty for mapping button/input to navigation link A
    }

    // 2. Reject Generic Top-Level Layout Containers & Global Nav Bars:
    // When searching for component-level targets (e.g. Add to Cart, Search Bar, Submit Button),
    // penalize global header/footer/nav links and containers.
    const isGlobalLayoutElement = el.parentContainer?.tag === 'nav' || el.parentContainer?.tag === 'header' ||
      el.parentContainer?.tag === 'footer' ||
      /\b(nav-cart|nav-logo|header-cart|global-header|main-nav)\b/i.test(el.className || '') ||
      /\b(nav-cart|nav-logo|header-cart|global-header|main-nav)\b/i.test(el.id || '');

    const isComponentTarget = /ADD_TO_CART|SUBMIT|SEARCH|INPUT|CHECKOUT|FORM/i.test(intent?.targetType || '') ||
      /add-to-cart|submit|search|cart/i.test(context.failedSelector);

    if (isGlobalLayoutElement && isComponentTarget && action !== 'NAVIGATE') {
      return 0.1; // 90% penalty for layout containers / global nav bars for component actions
    }

    // 3. Reject Accessory Carousels & Secondary Recommendation Widgets:
    // When searching for product search results, penalize elements residing in recommendation carousels,
    // sponsored sections, or attachment/accessory widgets (which often match different products e.g. mouse).
    const isCarouselOrWidget = /anonCarousel|dp_atch|rhf|ad-widget|sponsored|frequently_bought|recommendation/i.test(
      `${el.xpath} ${el.id || ''} ${el.className || ''}`
    );
    const isProductLinkTarget = /PRODUCT|SEARCH_RESULT/i.test(intent?.targetType || '') ||
      /search-result/i.test(context.failedSelector);

    if (isCarouselOrWidget && isProductLinkTarget) {
      return 0.1; // 90% penalty for carousel/accessory widgets when intent is selecting a main product link
    }

    return 1.0;
  }

  private scoreIntent(el: ElementSnapshot, intentWords: string[]): number {
    if (intentWords.length === 0) return el.testId ? 0.6 : 0.3;
    // Multi-Attribute Intent Matching across text, ariaLabel, title, placeholder, name, testId, value, type
    const fullText = `${el.text || ''} ${el.innerText || ''} ${el.ariaLabel || ''} ${el.testId || ''} ${el.placeholder || ''} ${el.name || ''} ${el.value || ''} ${el.type || ''} ${el.role || ''}`.toLowerCase();
    const matches = intentWords.filter(w => fullText.includes(w)).length;
    const score = matches / intentWords.length;
    return el.testId ? Math.min(1, score + 0.2) : score;
  }

  private scoreAccessibility(el: ElementSnapshot): number {
    let score = 0;
    if (el.testId) score += 0.4;
    if (el.role || ['button', 'a', 'input', 'select', 'textarea'].includes(el.tag)) score += 0.3;
    if (el.ariaLabel) score += 0.15;
    if (el.isClickable || (el.tabIndex ?? -1) >= 0) score += 0.15;
    return Math.min(1, score);
  }

  private scoreDomSimilarity(el: ElementSnapshot, originalTagGuess: string | null): number {
    if (!originalTagGuess) return 0.5;
    return el.tag === originalTagGuess ? 1 : 0.2;
  }

  private scoreTextSimilarity(el: ElementSnapshot, outcomeWords: string[]): number {
    if (outcomeWords.length === 0) return 0.5;
    const text = `${el.text || ''} ${el.innerText || ''} ${el.ariaLabel || ''}`.toLowerCase();
    const matches = outcomeWords.filter(w => text.includes(w)).length;
    return matches / outcomeWords.length;
  }

  private guessTagFromSelector(selector: string): string | null {
    const lower = selector.toLowerCase();
    if (lower.includes('button') || lower.includes('btn') || lower.includes('add-to-cart')) return 'button';
    if (lower.includes('input') || lower.includes('field') || lower.includes('search')) return 'input';
    if (lower.includes('select')) return 'select';
    if (lower.includes('link') || lower.startsWith('a[') || lower.startsWith('a.') || lower.startsWith('a#')) return 'a';
    return null;
  }
}
