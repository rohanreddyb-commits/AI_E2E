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
        const intentScore = this.scoreIntent(el, intentWords);
        const accessibilityScore = this.scoreAccessibility(el);
        const workflowScore = this.workflowEngine.scoreCandidate(el, workflowIntent);
        const historicalScore = historicalSelector && el.xpath === historicalSelector ? 1 : 0.2;
        const domSimilarityScore = this.scoreDomSimilarity(el, originalTagGuess);
        const textSimilarityScore = this.scoreTextSimilarity(el, outcomeWords);

        const score =
          intentScore * WEIGHTS.intent +
          accessibilityScore * WEIGHTS.accessibility +
          workflowScore * WEIGHTS.workflow +
          historicalScore * WEIGHTS.historical +
          domSimilarityScore * WEIGHTS.domSimilarity +
          textSimilarityScore * WEIGHTS.textSimilarity;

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

  private scoreIntent(el: ElementSnapshot, intentWords: string[]): number {
    if (intentWords.length === 0) return el.testId ? 0.6 : 0.3;
    const text = `${el.text || ''} ${el.ariaLabel || ''} ${el.testId || ''} ${el.placeholder || ''} ${el.name || ''}`.toLowerCase();
    const matches = intentWords.filter(w => text.includes(w)).length;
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
    return el.tag === originalTagGuess ? 1 : 0.3;
  }

  private scoreTextSimilarity(el: ElementSnapshot, outcomeWords: string[]): number {
    if (outcomeWords.length === 0) return 0.5;
    const text = `${el.text || ''} ${el.ariaLabel || ''}`.toLowerCase();
    const matches = outcomeWords.filter(w => text.includes(w)).length;
    return matches / outcomeWords.length;
  }

  private guessTagFromSelector(selector: string): string | null {
    const lower = selector.toLowerCase();
    if (lower.includes('button') || lower.includes('btn')) return 'button';
    if (lower.includes('input') || lower.includes('field')) return 'input';
    if (lower.includes('select')) return 'select';
    if (lower.includes('link') || lower.startsWith('a[') || lower.startsWith('a.') || lower.startsWith('a#')) return 'a';
    return null;
  }
}
