import { ElementState, BusinessIntent, RankedCandidate, SemanticSnapshot, ElementSnapshot, RankingScores, HealingCandidate } from './types';
import { generateCompletion } from '../../../utils/ai';

export class RankingEngine {
  /**
   * Ranks elements from the semantic snapshot based on the business intent.
   * This combines fast heuristic scoring with deeper LLM reasoning.
   */
  public async rankCandidates(
    snapshot: SemanticSnapshot,
    intent: BusinessIntent,
    topK: number = 5
  ): Promise<HealingCandidate[]> {
    const scoredCandidates = snapshot.elements.map(el => {
      const scores = this.calculateHeuristicScores(el, intent);
      return {
        element: el,
        scores,
        // Placeholders until LLM reasoning fills them in
        reasoning: '',
        confidence: scores.totalScore, // Initial confidence based purely on heuristics
        risk: 'MEDIUM',
        expectedOutcome: intent.expectedOutcome || 'Action completes'
      };
    });

    // Sort by initial heuristic score
    scoredCandidates.sort((a, b) => b.scores.totalScore - a.scores.totalScore);
    
    // Take Top K candidates for deeper LLM evaluation
    const topCandidates = scoredCandidates.slice(0, topK);

    try {
      const systemPrompt = `You are an expert QA Automation Engineer attempting to self-heal a broken test script.
We have determined the following business intent for the failed action:
Target Type: ${intent.targetType}
Action: ${intent.action}
Context: ${intent.context}

Analyze each candidate against the business intent. Provide a final reasoning score (0.0 to 1.0) on how likely it is the exact correct element to fulfill the intent.
Return a JSON array of objects matching the candidates order:
[
  { "index": 0, "reasoning": "Explain why this is or isn't a perfect match", "llmScore": 0.95 }
]`;

      const candidatesPayload = topCandidates.map((c, i) => ({
        index: i,
        tag: c.element.tag,
        role: c.element.role,
        text: c.element.text,
        ariaLabel: c.element.ariaLabel,
        id: c.element.id,
        testId: c.element.testId,
        heuristicScore: c.scores.totalScore
      }));
      
      const userMessage = `Here are the top candidate elements found in the active DOM that passed our fast heuristic filters:\n${JSON.stringify(candidatesPayload, null, 2)}`;

      console.log(`[RankingEngine] Calling LLM to evaluate top ${topCandidates.length} candidates...`);
      const responseText = await generateCompletion(systemPrompt, userMessage, true);
      let llmEvaluations = JSON.parse(responseText);

      // Unpack if LLM wrapped it in an object (e.g. { "evaluations": [...] })
      if (!Array.isArray(llmEvaluations)) {
        llmEvaluations = llmEvaluations.evaluations || llmEvaluations.candidates || llmEvaluations.results || Object.values(llmEvaluations)[0];
      }

      if (Array.isArray(llmEvaluations)) {
        // Merge LLM scores back into the candidates
        llmEvaluations.forEach((evalItem: any) => {
          const candidate = topCandidates[evalItem.index];
          if (candidate) {
            candidate.scores.llmReasoningScore = evalItem.llmScore || 0;
            candidate.scores.totalScore = (candidate.scores.totalScore * 0.4) + (candidate.scores.llmReasoningScore * 0.6); // LLM gets more weight
          }
        });
      }
      
      // Re-sort after LLM scoring
      topCandidates.sort((a, b) => b.scores.totalScore - a.scores.totalScore);
    } catch (err: any) {
      console.warn('[RankingEngine] LLM evaluation failed, relying purely on heuristics:', err.message);
    }

    return topCandidates;
  }

  private calculateHeuristicScores(el: ElementSnapshot, intent: BusinessIntent): RankingScores {
    let semanticSimilarity = 0;
    let accessibilityMatch = 0;
    let roleMatch = 0;
    let textSimilarity = 0;
    let visualSimilarity = 0.5; // Default middle
    let clickableScore = 0;
    let historicalSuccess = 0; // Would be pulled from Memory Engine

    // Basic Role Matching
    if (intent.action === 'CLICK' && (el.role === 'button' || el.tag === 'button' || el.tag === 'a')) {
      roleMatch = 1;
      clickableScore = 1;
    }
    if (intent.action === 'INPUT' && (el.tag === 'input' || el.tag === 'textarea' || el.role === 'textbox')) {
      roleMatch = 1;
      if (el.isEnabled) clickableScore = 1;
    }

    // Accessibility & Text matching
    let targetPhrase = (intent.originalText || intent.targetType).toLowerCase();
    if (targetPhrase === 'interactive_element' || targetPhrase === 'element') {
      // If we only have a generic type, try to extract quotes from context if possible
      const quotes = intent.context.match(/'([^']+)'/);
      if (quotes && quotes[1]) {
        targetPhrase = quotes[1].toLowerCase();
      }
    }

    const elTextLower = el.text.toLowerCase();
    const elAriaLower = el.ariaLabel?.toLowerCase() || '';
    const elIdLower = el.id.toLowerCase();
    const elTestIdLower = el.testId?.toLowerCase() || '';

    if (targetPhrase && targetPhrase.length > 2) {
      if (elAriaLower.includes(targetPhrase) || elTestIdLower.includes(targetPhrase) || elIdLower.includes(targetPhrase)) {
        accessibilityMatch = 0.9;
      }
      if (elTextLower.includes(targetPhrase)) {
        textSimilarity = 0.8;
      }
    }

    // Tie-breaker: prefer elements that actually have text or aria labels
    if (accessibilityMatch === 0 && textSimilarity === 0) {
      if (elTextLower.length > 0 || elAriaLower.length > 0) {
        textSimilarity = 0.1; 
      }
    }

    // Weighted Total Score Formula
    const totalScore = 
      (roleMatch * 0.3) + 
      (accessibilityMatch * 0.25) + 
      (textSimilarity * 0.2) + 
      (clickableScore * 0.15) + 
      (visualSimilarity * 0.1);

    return {
      semanticSimilarity,
      accessibilityMatch,
      roleMatch,
      textSimilarity,
      visualSimilarity,
      clickableScore,
      historicalSuccess,
      llmReasoningScore: 0,
      totalScore
    };
  }
}
